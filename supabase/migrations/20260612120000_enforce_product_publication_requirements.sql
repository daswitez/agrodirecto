-- Enforce the minimum data required for products visible in the marketplace.
-- NOT VALID preserves compatibility with possible legacy rows while enforcing
-- the rule for every new or updated publication.

alter table product_publications
  add constraint product_publications_published_required_fields
  check (
    status <> 'published'
    or (
      btrim(product_name) <> ''
      and category is not null
      and description is not null
      and btrim(description) <> ''
      and quantity_kg > 0
      and unit_of_measure is not null
      and cardinality(photo_urls) between 1 and 4
    )
  ) not valid;

-- The TypeScript MarketplaceResult extends ProductPublication, so the RPC must
-- return every publication field used by the catalog and detail screens.
drop function if exists search_publications_by_distance(
  double precision,
  double precision,
  double precision,
  integer,
  product_category
);

create function search_publications_by_distance(
  buyer_lat        double precision,
  buyer_lng        double precision,
  radius_km        double precision default 50,
  max_results      integer default 100,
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
  description      text,
  origin_profile_id uuid,
  status           publication_status,
  photo_urls       text[],
  deleted_at       timestamptz,
  created_at       timestamptz,
  updated_at       timestamptz,
  producer_name    text,
  latitude         numeric,
  longitude        numeric,
  municipality     text,
  distance_km      double precision
)
language sql
stable
security definer
set search_path = public
as $$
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
    p.description,
    p.origin_profile_id,
    p.status,
    p.photo_urls,
    p.deleted_at,
    p.created_at,
    p.updated_at,
    pr.full_name as producer_name,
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
  limit greatest(1, least(max_results, 100));
$$;

revoke all on function search_publications_by_distance(
  double precision,
  double precision,
  double precision,
  integer,
  product_category
) from public;

grant execute on function search_publications_by_distance(
  double precision,
  double precision,
  double precision,
  integer,
  product_category
) to anon, authenticated;
