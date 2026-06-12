-- Verification is not part of the current local MVP workflow. Producers can
-- publish with a complete geolocated profile while geo_status is still pending.

drop policy if exists pub_insert_verified on product_publications;
drop policy if exists pub_insert_producer on product_publications;

create policy pub_insert_producer on product_publications
  for insert to authenticated
  with check (
    producer_id = auth.uid()
    and origin_profile_id = auth.uid()
    and exists (
      select 1
      from profiles
      where id = auth.uid()
        and role = 'producer'
    )
  );

create or replace function search_publications_by_distance(
  buyer_lat        double precision,
  buyer_lng        double precision,
  radius_km        double precision default 25,
  max_results      integer default 100,
  filter_category  product_category default null,
  sort_order       text default 'nearest'
)
returns table (
  id                uuid,
  producer_id       uuid,
  product_name      text,
  category          product_category,
  quantity_kg       numeric,
  unit_price        numeric,
  currency          text,
  unit_of_measure   unit_of_measure,
  available_from    date,
  available_until   date,
  description       text,
  origin_profile_id uuid,
  status            publication_status,
  photo_urls        text[],
  deleted_at        timestamptz,
  created_at        timestamptz,
  updated_at        timestamptz,
  producer_name     text,
  latitude          numeric,
  longitude         numeric,
  municipality      text,
  distance_km       double precision
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if buyer_lat is null or buyer_lng is null
    or buyer_lat < -90 or buyer_lat > 90
    or buyer_lng < -180 or buyer_lng > 180 then
    raise exception 'La ubicación de referencia no es válida.';
  end if;

  if buyer_lat > -13.30 or buyer_lat < -20.60
    or buyer_lng < -65.80 or buyer_lng > -57.40 then
    raise exception 'La ubicación de referencia debe estar dentro de Santa Cruz.';
  end if;

  if radius_km not in (10, 25, 50, 100) then
    raise exception 'El radio debe ser 10, 25, 50 o 100 km.';
  end if;

  if sort_order not in ('nearest', 'farthest') then
    raise exception 'El orden de cercanía no es válido.';
  end if;

  return query
  with nearby as (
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
      and pr.latitude is not null
      and pr.longitude is not null
      and (filter_category is null or p.category = filter_category)
  )
  select *
  from nearby
  where nearby.distance_km <= radius_km
  order by
    case when sort_order = 'nearest' then nearby.distance_km end asc,
    case when sort_order = 'farthest' then nearby.distance_km end desc,
    nearby.created_at desc
  limit greatest(1, least(max_results, 100));
end;
$$;

revoke all on function search_publications_by_distance(
  double precision,
  double precision,
  double precision,
  integer,
  product_category,
  text
) from public;

grant execute on function search_publications_by_distance(
  double precision,
  double precision,
  double precision,
  integer,
  product_category,
  text
) to anon, authenticated;
