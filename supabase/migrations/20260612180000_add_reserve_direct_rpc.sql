-- ============================================================
-- AgroDirecto — Atomic direct-sale reservation RPC (US10/US12)
-- Handles immediate (non-preventa) purchases:
--   · Enforces available_from <= today (or null)
--   · Full payment: advance_amount = total_amount, balance_amount = 0
--   · Sets is_preventa = false on the order
-- ============================================================

create or replace function reserve_direct(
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
  v_pub     product_publications%rowtype;
  v_total   numeric(12,2);
  v_order   orders%rowtype;
  v_today   date := (now() at time zone 'America/La_Paz')::date;
begin
  -- ── 1. Lock la fila para evitar race conditions ────────────────────────────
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
    raise exception 'La publicación no está activa.';
  end if;

  -- Solo productos disponibles hoy (no preventa)
  if v_pub.available_from is not null and v_pub.available_from > v_today then
    raise exception 'Este producto es preventa. Reservalo con seña desde el detalle del producto.';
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

  -- ── 3. Monto total (pago completo, sin split) ──────────────────────────────
  v_total := round(p_quantity * v_pub.unit_price, 2);

  -- ── 4. Decremento atómico del stock ───────────────────────────────────────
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
    false,
    v_pub.unit_price,
    v_total,
    v_total,
    0,
    'pending_advance',
    v_pub.available_from,
    now()
  )
  returning * into v_order;

  return next v_order;
end;
$$;

grant execute on function reserve_direct(uuid, uuid, numeric) to authenticated;
