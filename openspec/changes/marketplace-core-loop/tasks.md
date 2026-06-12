# Tasks: Marketplace Core Loop

<!-- US05=Publicar cosecha, US21=CRUD productor, US23=Detalle comprador, US07=Búsqueda por cercanía -->

---

## Batch 1: Migración DB + RLS + GRANTs + RPC (CRÍTICO — primer paso)

> Satisface: diseño § Migration Plan + RLS/GRANTs + storage policy. Requerimiento previo a TODO lo demás.

- [x] 1.1 Ejecutar `supabase migration new add_marketplace_core_fields` para crear el archivo SQL vacío en `supabase/migrations/`.
- [x] 1.2 Escribir el SQL completo en `supabase/migrations/<ts>_add_marketplace_core_fields.sql`: enums `unit_of_measure` y `product_category`; columnas `description text`, `unit_of_measure unit_of_measure not null default 'kg'`, `deleted_at timestamptz null`; swap `category → product_category` (DB vacía, sin backfill). _(design.md § Migration Plan)_
- [x] 1.3 Agregar al mismo archivo SQL: RPC `search_publications_by_distance` (Haversine sin PostGIS, parámetros `buyer_lat`, `buyer_lng`, `radius_km`, `max_results`). _(design.md § Migration Plan — RPC)_
- [x] 1.4 Agregar al mismo archivo SQL: `enable row level security`; policies `pub_insert_verified`, `pub_update_own`, `pub_select_published`; `GRANT select/insert/update` a `authenticated`; `GRANT select` a `anon`; `GRANT EXECUTE` en `search_publications_by_distance` a `anon, authenticated`. _(design.md § RLS+GRANTs — CRÍTICO flip 2026-05-30)_
- [x] 1.5 Agregar al mismo archivo SQL: policy `pub_images_insert` en `storage.objects` (bucket `publication-images`, folder = `auth.uid()`). _(design.md § Storage)_
- [x] 1.6 Ejecutar `supabase db reset` para aplicar migraciones desde cero y verificar que no hay errores SQL.
- [ ] 1.7 **Verificación post-reset (HUMANO):** En Supabase Studio (http://127.0.0.1:54323) → Table Editor → `product_publications`: confirmar columnas `description`, `unit_of_measure`, `deleted_at` presentes y `category` es enum. En SQL Editor ejecutar `select search_publications_by_distance(0,0,50,10)` — debe retornar 0 filas sin error. Verificar que las 3 policies RLS aparecen en Authentication → Policies. _(Mitiga riesgo flip `auto_expose`)_

---

## Batch 2: Tipos TypeScript + Listas de opciones

> Satisface: US05/R02/R03/R04 (tipos), US07 (MarketplaceResult).

- [x] 2.1 Agregar a `src/types/auth.ts`: tipos `UnitOfMeasure` y `ProductCategory` (literales de enum); extender `ProductPublication` con `description`, `unit_of_measure`, `deleted_at`; extender `PublicationForm` con `description`, `unit_of_measure`; agregar interfaz `MarketplaceResult` (extiende `ProductPublication` + `distance_km`, `producer_name`, `latitude`, `longitude`, `municipality`). _(design.md § Interfaces/Contracts)_
- [x] 2.2 Agregar a `src/data/profileOptions.ts`: `UNIT_OF_MEASURE_OPTIONS` (kg/arroba/quintal/tonelada/unidad/caja/docena con labels español) y `PRODUCT_CATEGORY_OPTIONS` (verdura/fruta/tuberculo/grano/legumbre/otro con labels español). _(US05/R03, US05/R04)_
- [x] 2.3 Agregar a `src/utils/geo.ts`: `formatDistanceKm(km: number): string` → "A X km"; `formatAvailability(from: string, until?: string | null): string` → "Disponible desde DD/MM" o "Disponible en X días". _(design.md § Distance UX; US23/R01)_

---

## Batch 3: Capa de servicio

> Satisface: US21/R03 (softRemove), US07/R03 (searchByProximity), US05/R01 (gate verificado).

- [x] 3.1 Modificar `publicationService.listByProducer` en `src/services/publicationService.ts`: agregar filtro `.is('deleted_at', null)` al query. _(US21/R01)_
- [x] 3.2 Agregar método `softRemove(id: string): Promise<void>` en `src/services/publicationService.ts`: `update({ deleted_at: new Date().toISOString() })` donde `id = publicationId`. _(US21/R03)_
- [x] 3.3 Agregar método `listMarketplace(): Promise<ProductPublication[]>` en `src/services/publicationService.ts`: select `*`, `status = 'published'`, `deleted_at is null`, orden `created_at desc`. _(US23/R04)_
- [x] 3.4 Agregar método `searchByProximity(lat, lng, radiusKm): Promise<MarketplaceResult[]>` en `src/services/publicationService.ts`: llama `supabase.rpc('search_publications_by_distance', {...})`, retorna rows tipadas como `MarketplaceResult[]`. _(US07/R03)_
- [x] 3.5 Modificar `publicationService.create` en `src/services/publicationService.ts`: verificar `profile.geo_status === 'verified'` al inicio y lanzar `new Error('Tu ubicación debe estar verificada para publicar')` si no. Incluir `description` y `unit_of_measure` en el payload. _(US05/R01, US05/R02)_
- [x] 3.6 Modificar `publicationService.update` en `src/services/publicationService.ts`: incluir `description` y `unit_of_measure` en el payload. _(US21/R02)_

---

## Batch 4: Pantallas del productor — US05 + US21

> Satisface: US05/R01–R05, US21/R01–R04.

- [x] 4.1 Modificar `src/screens/app/EditPublicationScreen.tsx`: agregar campo `description` (TextInput multiline, obligatorio). _(US05/R02)_
- [x] 4.2 Modificar `src/screens/app/EditPublicationScreen.tsx`: reemplazar `PRODUCTION_TYPE_OPTIONS` por `PRODUCT_CATEGORY_OPTIONS` en el SelectField `category`; agregar `SelectField` para `unit_of_measure` usando `UNIT_OF_MEASURE_OPTIONS`. _(US05/R03, US05/R04)_
- [x] 4.3 Modificar `src/screens/app/EditPublicationScreen.tsx`: en `handlePickImages`, validar `asset.fileSize > 52_428_800` o `!asset.mimeType?.startsWith('image/')` → `Alert.alert('Formato o tamaño de imagen no válido', ...)` y no adjuntar. _(US05/R05)_
- [x] 4.4 Modificar `src/screens/app/EditPublicationScreen.tsx`: en `onSubmit`, agregar validaciones para `description`, `category`, `unit_of_measure` obligatorios y `photo_urls.length === 0` → "Agregá al menos una foto del producto". _(US05/R02)_
- [x] 4.5 Modificar `src/screens/app/EditPublicationScreen.tsx`: al inicio de `onSubmit`, si `profile.geo_status !== 'verified'` → `Alert.alert('Verificación pendiente', 'Tu ubicación debe estar verificada para publicar')` y retornar sin submit. _(US05/R01)_
- [x] 4.6 Modificar `src/screens/app/EditPublicationScreen.tsx`: actualizar `toForm()` para incluir `description` y `unit_of_measure` desde `ProductPublication`. _(US21/R02)_
- [x] 4.7 Modificar `src/screens/app/ProducerPublicationsScreen.tsx`: reemplazar llamada a `publicationService.remove()` por `publicationService.softRemove()`; cambiar texto de confirmación de diálogo a "La publicación se archivará y no aparecerá en el marketplace". _(US21/R03)_

---

## Batch 5: Pantallas del comprador — US07 + US23 + Navegación

> Satisface: US07/R01–R06, US23/R01–R04.

- [x] 5.1 Modificar `src/navigation/roleNavigation.ts`: agregar rutas `Marketplace: undefined` y `ProductDetail: { result: MarketplaceResult }` a `RoleStackParamList`. _(US07, US23)_
- [x] 5.2 Crear `src/screens/app/BuyerMarketplaceScreen.tsx`: chips de radio 10/25/50/100 km (default 25); pedir permiso con `expo-location`; fallback a `profile.latitude/longitude`; fallback final a `SANTA_CRUZ_CENTER` con banner "Mostrando zona Santa Cruz"; llamar `publicationService.searchByProximity`; lista ordenada por `distance_km`; empty state "No hay productos disponibles en este radio"; tap card navega a `ProductDetail`. _(US07/R01–R06)_
- [x] 5.3 Crear `src/screens/app/ProductDetailScreen.tsx`: mostrar `product_name`, `category`, `unit_price` en BOB, `quantity_kg` + `unit_of_measure`, `description`, `available_from` (usar `formatAvailability`), galería `photo_urls`; mostrar `available_until` solo si no es null. _(US23/R01)_
- [x] 5.4 Completar `src/screens/app/ProductDetailScreen.tsx`: mostrar datos del productor (`producer_name`, `municipality`, `farm_name` si existe). _(US23/R02)_
- [x] 5.5 Completar `src/screens/app/ProductDetailScreen.tsx`: si `result.latitude` y `result.longitude` son no-null y hay ubicación del comprador → mostrar `formatDistanceKm(result.distance_km)`; si no hay coords del productor → NO mostrar campo distancia (ni "0 km"). _(US23/R03)_
- [x] 5.6 Completar `src/screens/app/ProductDetailScreen.tsx`: si `deleted_at IS NOT NULL` o `status !== 'published'` → mostrar "Este producto ya no está disponible" sin datos del producto. _(US23/R04)_
- [x] 5.7 Modificar `src/navigation/BuyerNavigator.tsx`: importar y registrar `BuyerMarketplaceScreen` (ruta `Marketplace`) y `ProductDetailScreen` (ruta `ProductDetail`). _(US07, US23)_
- [x] 5.8 Modificar `src/screens/app/BuyerHomeScreen.tsx`: CTA "Buscar productos" navega a `Marketplace`. _(US07/R01)_

---

## Batch 6: QA Manual — Verificación por historia de usuario

> Sin test runner (`has_test_runner: false`). Pasos concretos para cada US.

- [ ] 6.1 **QA US05 — Productor no verificado bloqueado:**
  1. Registrar usuario productor. NO setear `geo_status='verified'`.
  2. Intentar guardar publicación completa → verificar Alert "Tu ubicación debe estar verificada para publicar".
  3. En SQL Editor (Studio): intentar `INSERT INTO product_publications(producer_id,...)` con el uid → verificar error RLS 42501. _(US05/R01)_

- [ ] 6.2 **QA US05 — Publicación completa por productor verificado:**
  1. En Studio → Table Editor → `profiles`, setear `geo_status='verified'` para el productor de prueba.
  2. Abrir `EditPublicationScreen`, completar todos los campos obligatorios (incluir descripción, categoría enum, unidad de medida, ≥1 foto válida), estado = `published`.
  3. Guardar → verificar que aparece en la tabla `product_publications` con `deleted_at = null`. _(US05/R02–R05)_

- [ ] 6.3 **QA US05 — Validación de imagen:**
  1. Intentar adjuntar archivo no-imagen o mayor a 50 MiB → verificar Alert "Formato o tamaño de imagen no válido".
  2. Intentar guardar sin fotos → verificar mensaje "Agregá al menos una foto del producto". _(US05/R05)_

- [ ] 6.4 **QA US21 — Soft delete:**
  1. Desde `ProducerPublicationsScreen`, eliminar una publicación, confirmar diálogo "se archivará".
  2. Verificar que desaparece de la lista del productor.
  3. En Studio → SQL Editor: `SELECT id, deleted_at FROM product_publications WHERE deleted_at IS NOT NULL` → confirmar registro presente con timestamp. _(US21/R03)_

- [ ] 6.5 **QA US07 — Búsqueda por cercanía:**
  1. Asegurarse de tener al menos 1 publicación `published` de un productor con `geo_status='verified'` y coords de Santa Cruz.
  2. Abrir `BuyerMarketplaceScreen` con GPS activo (o simular coordenadas Santa Cruz).
  3. Seleccionar radio 25 km → verificar publicación aparece ordenada por `distance_km`.
  4. Cambiar a 10 km → verificar que el listado se actualiza.
  5. Sin resultados en radio chico → verificar empty state "No hay productos disponibles en este radio". _(US07/R01–R06)_

- [ ] 6.6 **QA US07 — Fallback de ubicación:**
  1. Denegar permiso GPS. Verificar banner "Usando tu ubicación guardada" si el perfil tiene coords.
  2. Sin GPS y sin coords en perfil → verificar banner "Mostrando zona Santa Cruz". _(US07/R01)_

- [ ] 6.7 **QA US23 — Detalle de producto:**
  1. Desde `BuyerMarketplaceScreen`, tocar una publicación → verificar que `ProductDetailScreen` muestra nombre, categoría, precio BOB, cantidad+unidad, descripción, foto, datos del productor y distancia en km.
  2. Publicación sin `available_until` → verificar que no aparece campo fecha fin.
  3. Productor sin coords → verificar que campo distancia no aparece (ni "0 km"). _(US23/R01–R03)_

- [ ] 6.8 **QA US23 — Producto eliminado:**
  1. Setear `deleted_at = now()` en Studio para una publicación.
  2. Intentar acceder al detalle → verificar mensaje "Este producto ya no está disponible". _(US23/R04)_

- [ ] 6.9 **QA RPC + flip auto_expose:**
  1. En SQL Editor (http://127.0.0.1:54323): `SELECT * FROM search_publications_by_distance(-17.8, -63.2, 50, 10)` como rol `anon` → debe retornar filas sin error de permisos.
  2. Verificar en Studio → Authentication → Policies que las 3 policies de `product_publications` están activas. _(Mitiga riesgo flip `auto_expose_new_tables` 2026-05-30)_
