-- ============================================================
-- AgroDirecto — Fix timezone preventa (hora de Bolivia)
-- La DB corre en UTC. Comparar available_from contra current_date (UTC)
-- desfasa la preventa entre 20:00 y medianoche hora Bolivia (UTC-4).
-- Se reemplaza la comparación por la fecha real de Bolivia (America/La_Paz).
-- Solo cambia la validación de fecha; el resto de la RPC queda igual.
-- ============================================================

create or replace function reserve_preventa(
  p_publication_id  uuid,
  p_buyer_id        uuid,
  p_quantity        numeric
)
returns setof orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pub         product_publications%rowtype;
  v_total       numeric(12,2);
  v_advance     numeric(12,2);
  v_balance     numeric(12,2);
  v_order       orders%rowtype;
  v_today       date := (now() at time zone 'America/La_Paz')::date;
begin
  -- ── 1. Lock la fila de la publicación para evitar race conditions ──────────
  select *
    into v_pub
    from product_publications
   where id = p_publication_id
     for update;

  -- ── 2. Validaciones de negocio ─────────────────────────────────────────────
  if not found then
    raise exception 'La publicación no existe.';
  end if;

  if v_pub.deleted_at is not null then
    raise exception 'La publicación no está disponible.';
  end if;

  if v_pub.status <> 'published' then
    raise exception 'La publicación no está disponible.';
  end if;

  -- Es preventa: available_from debe ser una fecha futura (en hora de Bolivia)
  if v_pub.available_from is null or v_pub.available_from <= v_today then
    raise exception 'Este producto no está en preventa.';
  end if;

  if p_quantity <= 0 then
    raise exception 'La cantidad debe ser mayor a cero.';
  end if;

  if v_pub.quantity_kg < p_quantity then
    raise exception 'No hay suficiente stock disponible.';
  end if;

  if v_pub.unit_price is null then
    raise exception 'Este producto no tiene precio definido.';
  end if;

  -- ── 3. Cálculo de montos (seña 40%) ────────────────────────────────────────
  v_total   := round(p_quantity * v_pub.unit_price, 2);
  v_advance := round(v_total * 0.40, 2);
  v_balance := v_total - v_advance;

  -- ── 4. Decremento atómico del stock (seguro: bajo row lock) ────────────────
  update product_publications
     set quantity_kg = quantity_kg - p_quantity,
         updated_at  = now()
   where id = p_publication_id;

  -- ── 5. Insertar la orden ───────────────────────────────────────────────────
  insert into orders (
    publication_id,
    buyer_id,
    requested_quantity_kg,
    status,
    is_preventa,
    unit_price,
    total_amount,
    advance_amount,
    balance_amount,
    payment_status,
    available_from,
    updated_at
  ) values (
    p_publication_id,
    p_buyer_id,
    p_quantity,
    'open',
    true,
    v_pub.unit_price,
    v_total,
    v_advance,
    v_balance,
    'pending_advance',
    v_pub.available_from,
    now()
  )
  returning * into v_order;

  -- ── 6. Retornar la orden creada ────────────────────────────────────────────
  return next v_order;
end;
$$;

-- ── GRANT explícito (CRÍTICO — flip auto_expose_new_tables 2026-05-30) ────────
grant execute on function reserve_preventa(uuid, uuid, numeric) to authenticated;
