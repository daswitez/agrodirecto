-- ============================================================
-- AgroDirecto — Producer order actions: confirm + reject (US11)
-- confirm_order: open → confirmed (no stock change)
-- reject_order:  open/confirmed → cancelled + stock restored
-- ============================================================

-- ── confirm_order ─────────────────────────────────────────────────────────────
create or replace function confirm_order(
  p_order_id  uuid,
  p_actor_id  uuid
)
returns setof orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order  orders%rowtype;
  v_pub    product_publications%rowtype;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado.';
  end if;

  select * into v_pub from product_publications where id = v_order.publication_id;
  if v_pub.producer_id <> p_actor_id then
    raise exception 'No tenés permiso para confirmar este pedido.';
  end if;

  if v_order.status not in ('open', 'negotiating') then
    raise exception 'Este pedido no puede confirmarse en su estado actual.';
  end if;

  update orders
     set status     = 'confirmed',
         updated_at = now()
   where id = p_order_id
   returning * into v_order;

  return next v_order;
end;
$$;

-- ── reject_order ──────────────────────────────────────────────────────────────
create or replace function reject_order(
  p_order_id  uuid,
  p_actor_id  uuid
)
returns setof orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order  orders%rowtype;
  v_pub    product_publications%rowtype;
begin
  select * into v_order from orders where id = p_order_id for update;
  if not found then
    raise exception 'Pedido no encontrado.';
  end if;

  select * into v_pub from product_publications where id = v_order.publication_id;
  if v_pub.producer_id <> p_actor_id then
    raise exception 'No tenés permiso para rechazar este pedido.';
  end if;

  if v_order.status not in ('open', 'negotiating', 'confirmed') then
    raise exception 'Este pedido no puede rechazarse en su estado actual.';
  end if;

  -- Restore stock atomically
  update product_publications
     set quantity_kg = quantity_kg + v_order.requested_quantity_kg,
         updated_at  = now()
   where id = v_order.publication_id;

  update orders
     set status         = 'cancelled',
         payment_status = 'cancelled',
         updated_at     = now()
   where id = p_order_id
   returning * into v_order;

  return next v_order;
end;
$$;

-- ── GRANTs ────────────────────────────────────────────────────────────────────
grant execute on function confirm_order(uuid, uuid) to authenticated;
grant execute on function reject_order(uuid, uuid)  to authenticated;
