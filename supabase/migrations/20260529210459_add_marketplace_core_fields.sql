-- ============================================================
-- AgroDirecto — Marketplace Core Fields
-- Tasks 1.2–1.5: enums, columnas, RPC Haversine, RLS, GRANTs, storage policy
-- CRÍTICO: GRANTs explícitos para sobrevivir el flip auto_expose_new_tables (2026-05-30)
-- DB vacía → swap limpio de category text → enum, sin backfill
-- ============================================================

-- ============================================================
-- 1. ENUM TYPES
-- ============================================================
create type unit_of_measure as enum
  ('kg','arroba','quintal','tonelada','unidad','caja','docena');

create type product_category as enum
  ('verdura','fruta','tuberculo','grano','legumbre','otro');

-- ============================================================
-- 2. NUEVAS COLUMNAS en product_publications
-- ============================================================
alter table product_publications
  add column description text,
  add column unit_of_measure unit_of_measure not null default 'kg',
  add column deleted_at timestamptz null;

-- DB vacía: swap limpio de category text → product_category enum
alter table product_publications
  alter column category type product_category using category::product_category;

-- ============================================================
-- 3. RPC HAVERSINE — search_publications_by_distance
-- ============================================================
create or replace function search_publications_by_distance(
  buyer_lat double precision,
  buyer_lng double precision,
  radius_km double precision default 50,
  max_results integer default 100
)
returns table (
  id uuid,
  producer_id uuid,
  product_name text,
  category product_category,
  quantity_kg numeric,
  unit_price numeric,
  currency text,
  unit_of_measure unit_of_measure,
  available_from date,
  available_until date,
  photo_urls text[],
  description text,
  producer_name text,
  latitude numeric,
  longitude numeric,
  municipality text,
  distance_km double precision
)
language sql stable as $$
  select
    p.id,
    p.producer_id,
    p.product_name,
    p.category,
    p.quantity_kg,
    p.unit_price,
    p.currency,
    p.unit_of_measure,
    p.available_from,
    p.available_until,
    p.photo_urls,
    p.description,
    pr.full_name  as producer_name,
    pr.latitude,
    pr.longitude,
    pr.municipality,
    (6371 * acos(least(1, greatest(-1,
      cos(radians(buyer_lat)) * cos(radians(pr.latitude)) *
      cos(radians(pr.longitude) - radians(buyer_lng)) +
      sin(radians(buyer_lat)) * sin(radians(pr.latitude)))))) as distance_km
  from product_publications p
  join profiles pr on pr.id = p.producer_id
  where p.status = 'published'
    and p.deleted_at is null
    and pr.geo_status = 'verified'
    and pr.latitude is not null
    and pr.longitude is not null
    and (6371 * acos(least(1, greatest(-1,
      cos(radians(buyer_lat)) * cos(radians(pr.latitude)) *
      cos(radians(pr.longitude) - radians(buyer_lng)) +
      sin(radians(buyer_lat)) * sin(radians(pr.latitude)))))) <= radius_km
  order by distance_km asc
  limit max_results;
$$;

-- ============================================================
-- 4. RLS + GRANTs en product_publications
-- CRÍTICO: explícitos para sobrevivir flip auto_expose_new_tables 2026-05-30
-- ============================================================
alter table product_publications enable row level security;

-- INSERT solo si el productor está verificado y es su propia fila
create policy pub_insert_verified on product_publications
  for insert to authenticated
  with check (
    producer_id = auth.uid()
    and exists (
      select 1 from profiles
      where id = auth.uid()
        and geo_status = 'verified'
    )
  );

-- UPDATE / soft-delete sobre filas propias
create policy pub_update_own on product_publications
  for update to authenticated
  using (producer_id = auth.uid())
  with check (producer_id = auth.uid());

-- SELECT: dueño ve todo lo suyo; cualquiera ve publicado y no borrado
create policy pub_select_published on product_publications
  for select to anon, authenticated
  using (
    (status = 'published' and deleted_at is null)
    or producer_id = auth.uid()
  );

-- GRANTs de tabla (CRÍTICO — flip 2026-05-30)
grant select, insert, update on product_publications to authenticated;
grant select on product_publications to anon;

-- GRANT de RPC (CRÍTICO — flip 2026-05-30)
grant execute on function search_publications_by_distance(double precision, double precision, double precision, integer)
  to anon, authenticated;

-- ============================================================
-- 5. STORAGE POLICY — publication-images
-- ============================================================
-- Usuarios autenticados pueden subir solo a su propia carpeta {userId}/...
create policy pub_images_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'publication-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
