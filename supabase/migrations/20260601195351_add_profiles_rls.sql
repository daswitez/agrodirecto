-- ============================================================
-- AgroDirecto — RLS en tablas de identidad (cierre de agujero)
-- profiles, producer_profiles, buyer_profiles, carrier_profiles
-- quedaron SIN RLS desde el init (2026-05-29). Esta migración:
--   1) Activa RLS owner-only en las 4 tablas → corta fuga de PII.
--   2) Bloquea auto-verificación: authenticated NO puede tocar
--      geo_status / role / email → corta escalada de privilegios.
--   3) Pasa el RPC de marketplace a SECURITY DEFINER para que la
--      búsqueda por cercanía siga funcionando con profiles bloqueada.
-- Append-only. No edita migraciones previas.
-- ============================================================

-- ── 1. profiles ─────────────────────────────────────────────
alter table profiles enable row level security;

create policy profiles_select_own on profiles
  for select to authenticated
  using (id = auth.uid());

create policy profiles_insert_own on profiles
  for insert to authenticated
  with check (id = auth.uid());

create policy profiles_update_own on profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- GRANTs (CRÍTICO — flip auto_expose_new_tables 2026-05-30).
-- INSERT: solo las columnas que escribe el registro (ensureProfileForUser).
grant insert (id, email, full_name, phone, role) on profiles to authenticated;
-- UPDATE: solo columnas editables por el dueño. geo_status / role / email
-- quedan AFUERA → nadie se auto-verifica ni se cambia el rol. Eso lo hace
-- un admin con service_role (que bypassa RLS y estos grants de columna).
grant update (
  full_name, phone, department, province, municipality, community,
  farm_name, latitude, longitude, location_notes, location_source,
  location_precision_meters, updated_at
) on profiles to authenticated;
grant select on profiles to authenticated;
-- A anon NO se le otorga NADA: profiles tiene PII (email, phone).

-- ── 2. producer_profiles ────────────────────────────────────
alter table producer_profiles enable row level security;
create policy producer_profiles_all_own on producer_profiles
  for all to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
grant select, insert, update on producer_profiles to authenticated;

-- ── 3. buyer_profiles ───────────────────────────────────────
alter table buyer_profiles enable row level security;
create policy buyer_profiles_all_own on buyer_profiles
  for all to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
grant select, insert, update on buyer_profiles to authenticated;

-- ── 4. carrier_profiles ─────────────────────────────────────
alter table carrier_profiles enable row level security;
create policy carrier_profiles_all_own on carrier_profiles
  for all to authenticated
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
grant select, insert, update on carrier_profiles to authenticated;

-- ── 5. RPC marketplace → SECURITY DEFINER ───────────────────
-- Sin esto, el join a profiles (corriendo como el comprador) chocaría
-- contra el RLS owner-only y el marketplace quedaría VACÍO para todos.
-- Definer + search_path fijo = bypass controlado; el RPC ya expone solo
-- columnas seguras (full_name, lat, lng, municipality), nunca email/phone.
alter function search_publications_by_distance(
  double precision, double precision, double precision, integer, product_category
)
  security definer
  set search_path = public;
