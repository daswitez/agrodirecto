-- Publishing requires both the producer role and verified geolocation.

drop policy if exists pub_insert_verified on product_publications;

create policy pub_insert_verified on product_publications
  for insert to authenticated
  with check (
    producer_id = auth.uid()
    and origin_profile_id = auth.uid()
    and exists (
      select 1
      from profiles
      where id = auth.uid()
        and role = 'producer'
        and geo_status = 'verified'
    )
  );
