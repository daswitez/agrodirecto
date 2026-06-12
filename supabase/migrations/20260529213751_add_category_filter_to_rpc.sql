-- ============================================================
-- AgroDirecto — Category filter for search_publications_by_distance
-- GAP 2 / US07: filtro opcional por product_category en el RPC de proximidad
-- Se revoca el GRANT previo (firma antigua sin filter_category)
-- y se concede sobre la nueva firma.
-- ============================================================

-- Drop old 4-param signature to avoid overload ambiguity with PostgREST
-- (create or replace keeps old overload; must drop explicitly)
drop function if exists search_publications_by_distance(double precision, double precision, double precision, integer);

-- Replace function — add optional filter_category param
create or replace function search_publications_by_distance(
  buyer_lat        double precision,
  buyer_lng        double precision,
  radius_km        double precision default 50,
  max_results      integer          default 100,
  filter_category  product_category default null
)
returns table (
  id               uuid,
  producer_id      uuid,
  product_name     text,
  category         product_category,
  quantity_kg      numeric,
  unit_price       numeric,
  currency         text,
  unit_of_measure  unit_of_measure,
  available_from   date,
  available_until  date,
  photo_urls       text[],
  description      text,
  producer_name    text,
  latitude         numeric,
  longitude        numeric,
  municipality     text,
  distance_km      double precision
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
    and (filter_category is null or p.category = filter_category)
    and (6371 * acos(least(1, greatest(-1,
      cos(radians(buyer_lat)) * cos(radians(pr.latitude)) *
      cos(radians(pr.longitude) - radians(buyer_lng)) +
      sin(radians(buyer_lat)) * sin(radians(pr.latitude)))))) <= radius_km
  order by distance_km asc
  limit max_results;
$$;

-- Re-grant on the new signature (CRÍTICO — flip auto_expose_new_tables 2026-05-30)
grant execute on function search_publications_by_distance(double precision, double precision, double precision, integer, product_category)
  to anon, authenticated;
