-- A visible publication must always declare its estimated availability date.
-- Future dates are interpreted by clients as "Preventa"; today is "Disponible".

alter table product_publications
  drop constraint if exists product_publications_published_required_fields;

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
      and available_from is not null
      and (available_until is null or available_until >= available_from)
      and cardinality(photo_urls) between 1 and 4
    )
  ) not valid;

comment on column product_publications.available_from is
  'Estimated harvest availability date. Future dates represent a presale.';
