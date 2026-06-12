-- ============================================================
-- AgroDirecto — Preventa Orders: Payment State Machine (US06 Phase B)
-- Adds payment_status enum + new columns to orders + RLS + GRANTs
-- CRÍTICO: GRANTs explícitos para sobrevivir flip auto_expose_new_tables (2026-05-30)
-- DB vacía → supabase db reset es seguro
-- ============================================================

-- ============================================================
-- 1. ENUM payment_status
-- ============================================================
create type payment_status as enum (
  'pending_advance',   -- Seña pendiente (estado inicial de una reserva preventa)
  'advance_paid',      -- Seña pagada — saldo aún no vencido
  'balance_due',       -- Saldo pendiente (advance paid, balance owed)
  'completed',         -- Pago completo
  'cancelled'          -- Reserva cancelada
);

-- ============================================================
-- 2. ALTER orders — nuevas columnas de preventa + pagos
-- ============================================================
alter table orders
  add column is_preventa      boolean           not null default false,
  add column unit_price       numeric(12,2)     null,
  add column total_amount     numeric(12,2)     null,
  add column advance_amount   numeric(12,2)     null,
  add column balance_amount   numeric(12,2)     null,
  add column payment_status   payment_status    not null default 'pending_advance',
  add column advance_paid_at  timestamptz       null,
  add column balance_paid_at  timestamptz       null,
  add column available_from   date              null;

-- ============================================================
-- 3. RLS en orders
-- ============================================================
alter table orders enable row level security;

-- Comprador puede insertar sus propias órdenes
create policy orders_insert_buyer on orders
  for insert to authenticated
  with check (buyer_id = auth.uid());

-- Comprador puede ver sus propias órdenes
create policy orders_select_buyer on orders
  for select to authenticated
  using (buyer_id = auth.uid());

-- Comprador puede actualizar sus propias órdenes
create policy orders_update_buyer on orders
  for update to authenticated
  using (buyer_id = auth.uid())
  with check (buyer_id = auth.uid());

-- Productor puede ver las órdenes cuya publicación le pertenece
create policy orders_select_producer on orders
  for select to authenticated
  using (
    exists (
      select 1 from product_publications pp
      where pp.id = orders.publication_id
        and pp.producer_id = auth.uid()
    )
  );

-- ============================================================
-- 4. GRANTs explícitos (CRÍTICO — flip auto_expose_new_tables 2026-05-30)
-- ============================================================
grant select, insert, update on orders to authenticated;
grant select on orders to anon;
