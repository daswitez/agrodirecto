# Design: Marketplace Core Loop

## Technical Approach

Cerrar el loop publicar → descubrir por cercanía → ver detalle (US05/US21/US23/US07) sobre el stack actual (Expo + Supabase). Una sola migración nueva (append-only) agrega columnas, enums, una RPC Haversine y **RLS + GRANTs explícitos** (el flip de `auto_expose_new_tables` el 2026-05-30 obliga a esto). La capa de servicio mantiene la convención (`publicationService`, throw Error, strings en español); se extiende con soft delete, listado de marketplace y búsqueda por proximidad vía RPC. DB vacía → el cambio de `category` a enum es swap limpio, sin backfill.

## Architecture Decisions

| Decisión | Opción elegida | Rechazado | Rationale |
|----------|----------------|-----------|-----------|
| Gate verificado | Servicio + RLS (ambas) | Solo UI | UI da feedback inmediato en español; RLS es la garantía real. RLS ya es obligatorio por el flip → costo marginal sumar `geo_status='verified'` al INSERT. |
| Distancia | RPC Postgres Haversine | Filtro client-side | Filtra/ordena en DB, payload mínimo (clave en móvil boliviano), escala. Sin PostGIS: Haversine en SQL puro. |
| Service shape | Extender `publicationService` | Nuevo `marketplaceService` | Misma entidad (`product_publications`), mismos tipos/normalizadores. Un servicio nuevo duplicaría helpers sin ganancia. Métodos nuevos: `listMarketplace`, `searchByProximity`, `softRemove`. |
| Soft delete | `deleted_at timestamptz null` | Flag boolean | Preserva timestamp para auditoría; todos los listados filtran `deleted_at is null`. |
| Validación imagen | En `EditPublicationScreen` (pre-upload) | En servicio | `expo-image-picker` ya expone `fileSize`/`mimeType` en el asset; validar antes de subir evita gasto de red. Bucket (50MiB, mime allowlist) es la segunda barrera. |

## Migration Plan

`supabase migration new add_marketplace_core_fields` → un archivo SQL:

```sql
create type unit_of_measure as enum
  ('kg','arroba','quintal','tonelada','unidad','caja','docena');
create type product_category as enum
  ('verdura','fruta','tuberculo','grano','legumbre','otro');

alter table product_publications
  add column description text,
  add column unit_of_measure unit_of_measure not null default 'kg',
  add column deleted_at timestamptz null;
-- DB vacía: swap limpio de category text -> enum
alter table product_publications
  alter column category type product_category using category::product_category;

-- RPC Haversine (sin PostGIS)
create or replace function search_publications_by_distance(
  buyer_lat double precision, buyer_lng double precision,
  radius_km double precision default 50, max_results integer default 100)
returns table (
  id uuid, producer_id uuid, product_name text, category product_category,
  quantity_kg numeric, unit_price numeric, currency text, unit_of_measure unit_of_measure,
  available_from date, available_until date, photo_urls text[], description text,
  producer_name text, latitude numeric, longitude numeric,
  municipality text, distance_km double precision)
language sql stable as $$
  select p.id, p.producer_id, p.product_name, p.category, p.quantity_kg,
    p.unit_price, p.currency, p.unit_of_measure, p.available_from, p.available_until,
    p.photo_urls, p.description, pr.full_name, pr.latitude, pr.longitude, pr.municipality,
    (6371 * acos(least(1, greatest(-1,
      cos(radians(buyer_lat)) * cos(radians(pr.latitude)) *
      cos(radians(pr.longitude) - radians(buyer_lng)) +
      sin(radians(buyer_lat)) * sin(radians(pr.latitude)))))) as distance_km
  from product_publications p
  join profiles pr on pr.id = p.producer_id
  where p.status = 'published' and p.deleted_at is null
    and pr.geo_status = 'verified'
    and pr.latitude is not null and pr.longitude is not null
    and (6371 * acos(least(1, greatest(-1,
      cos(radians(buyer_lat)) * cos(radians(pr.latitude)) *
      cos(radians(pr.longitude) - radians(buyer_lng)) +
      sin(radians(buyer_lat)) * sin(radians(pr.latitude)))))) <= radius_km
  order by distance_km asc
  limit max_results;
$$;
```

**RLS + GRANTs (CRÍTICO — sobrevive al flip):**

```sql
alter table product_publications enable row level security;

-- INSERT solo si el productor es verificado
create policy pub_insert_verified on product_publications for insert to authenticated
  with check (
    producer_id = auth.uid() and
    exists (select 1 from profiles where id = auth.uid() and geo_status = 'verified'));
-- UPDATE / soft-delete sobre filas propias
create policy pub_update_own on product_publications for update to authenticated
  using (producer_id = auth.uid()) with check (producer_id = auth.uid());
-- SELECT: dueño ve todo lo suyo; cualquiera ve publicado y no borrado
create policy pub_select_published on product_publications for select to anon, authenticated
  using ((status = 'published' and deleted_at is null) or producer_id = auth.uid());

grant select, insert, update on product_publications to authenticated;
grant select on product_publications to anon;
grant execute on function search_publications_by_distance(double precision,double precision,double precision,integer)
  to anon, authenticated;
```

**Storage:** bucket `publication-images` ya existe (público, mime allowlist). Para upload autenticado, policy sobre `storage.objects`:

```sql
create policy pub_images_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'publication-images' and (storage.foldername(name))[1] = auth.uid()::text);
```

(El path ya es `{userId}/...` — la policy ata el upload a la carpeta del usuario.)

## Data Flow — Proximity Search (US07)

```
BuyerMarketplaceScreen          publicationService        Postgres
  expo-location (live)  ──┐
  fallback: profile lat ──┴─► searchByProximity(lat,lng,radius)
        │ radio 10/25/50/100        │ supabase.rpc(...)
        │                           └──► search_publications_by_distance()
        │                                  filtra: published, !deleted,
        │                                  verified, coords no null, <=radio
        │                                  ordena distance_km asc
        ▼                                       │
  lista ordenada + "X km" ◄──────── rows[{...,distance_km}] ◄──┘
  tap card ──► ProductDetailScreen (recibe row vía route param)
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `supabase/migrations/<ts>_add_marketplace_core_fields.sql` | Create | Enums, columnas, RPC, RLS, GRANTs, storage policy |
| `src/services/publicationService.ts` | Modify | `softRemove` (set `deleted_at`); `listMarketplace`; `searchByProximity` (rpc); gate verificado en `create`; nuevos campos en payload; filtrar `deleted_at is null` en listados |
| `src/types/auth.ts` | Modify | `UnitOfMeasure`, `ProductCategory` types; `description`/`unit_of_measure`/`deleted_at` en `ProductPublication`+`PublicationForm`; `MarketplaceResult` (extiende con `distance_km`, datos del productor) |
| `src/data/profileOptions.ts` | Modify | `UNIT_OF_MEASURE_OPTIONS`, `PRODUCT_CATEGORY_OPTIONS` (labels español) |
| `src/utils/geo.ts` | Modify | `formatDistanceKm()`, `formatAvailability()` ("Disponible en X días") |
| `src/screens/app/EditPublicationScreen.tsx` | Modify | Campos descripción + unidad de medida; categoría usa `PRODUCT_CATEGORY_OPTIONS`; validación imagen (size/mime) y de campos obligatorios; bloqueo si no verificado con mensaje español |
| `src/screens/app/ProducerPublicationsScreen.tsx` | Modify | `handleDelete` llama `softRemove`; texto "se archivará" en vez de "no se puede deshacer" |
| `src/screens/app/BuyerMarketplaceScreen.tsx` | Create | Lista marketplace, selector de radio, permiso ubicación, orden por proximidad |
| `src/screens/app/ProductDetailScreen.tsx` | Create | US23: fotos, ubicación, distancia, disponibilidad, datos del productor |
| `src/navigation/roleNavigation.ts` | Modify | Rutas `Marketplace: undefined`, `ProductDetail: { result }` en `RoleStackParamList` |
| `src/navigation/BuyerNavigator.tsx` | Modify | Registrar `Marketplace` y `ProductDetail`; CTA en BuyerHome → `Marketplace` |

## Interfaces / Contracts

```ts
export type UnitOfMeasure = 'kg'|'arroba'|'quintal'|'tonelada'|'unidad'|'caja'|'docena';
export type ProductCategory = 'verdura'|'fruta'|'tuberculo'|'grano'|'legumbre'|'otro';

export interface MarketplaceResult extends ProductPublication {
  distance_km: number;
  producer_name: string;
  latitude: number | null;
  longitude: number | null;
  municipality: string | null;
}
// publicationService
searchByProximity(lat:number, lng:number, radiusKm:number): Promise<MarketplaceResult[]>
listMarketplace(): Promise<ProductPublication[]>
softRemove(id:string): Promise<void>   // update { deleted_at: now() }
```

## Distance UX

- Selector de radio: chips 10/25/50/100 km (default 50).
- Permiso: `expo-location` `requestForegroundPermissionsAsync`; si concede → `getCurrentPositionAsync`. Si no → fallback a `profile.latitude/longitude`; si tampoco hay → `SANTA_CRUZ_CENTER` con aviso "Mostrando zona Santa Cruz".
- Labels: `formatDistanceKm` → "A 12 km"; disponibilidad → "Disponible desde DD/MM" o "Disponible en X días".

## Edge Cases & Error Handling

| Caso | Manejo |
|------|--------|
| Sin permiso de ubicación | Fallback profile → `SANTA_CRUZ_CENTER`; banner español, no bloquea |
| Sin productores en radio | Empty state "No hay productos en X km. Probá ampliar el radio." |
| Productor sin coords | Excluido por la RPC (`latitude/longitude is not null`) |
| Publicar sin verificar | UI bloquea + mensaje; RLS rechaza el INSERT como segunda barrera |
| Imagen muy grande / mime inválido | Validación pre-upload (`asset.fileSize > 50MiB` o mime fuera de allowlist) → Alert español |
| RPC inaccesible tras flip | Mitigado por `grant execute ... to anon, authenticated` en la migración |

## Testing Strategy

| Layer | What | Approach |
|-------|------|----------|
| Manual | RLS/GRANT post-flip, RPC distancia, soft delete | `supabase db reset` + queries de verificación; sin test runner (`has_test_runner:false`) |
| QA pantalla | Publicar verificado/no, marketplace radio, detalle | Pasos documentados en tasks |

## Migration / Rollout

DB vacía → sin backfill. Append-only. Rollback: migración de reversa que dropea columnas/enums/RPC/policies, o `supabase db reset` en local.

## Open Questions

- Ninguna que bloquee. (Distancia productor↔comprador asume coords del comprador; orden ya resuelto por RPC.)
