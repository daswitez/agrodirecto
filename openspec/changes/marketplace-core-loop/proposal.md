# Proposal: Marketplace Core Loop

## Intent

Cerrar el bucle central del marketplace: productor verificado **publica** cosecha → comprador la **descubre por cercanía** → ve el **detalle** para decidir. Conecta productor↔comprador directo, elimina intermediarios y reduce costos logísticos priorizando proximidad geográfica (agro boliviano, Santa Cruz, BOB). Cubre exactamente US05, US21, US23 y US07.

## Scope

### In Scope
- **US05** — Publicación de cosecha: solo productor **verificado** (`geo_status='verified'`). Campos obligatorios: nombre, categoría (enum verdura/fruta/etc.), precio, cantidad, **unidad de medida** (incl. locales: arroba, quintal), descripción, ≥1 imagen. Validación de formato/tamaño de imagen y de campos bloquea guardado incompleto. Al publicar, queda visible en marketplace.
- **US21** — CRUD completo de productos del productor con **soft delete** (`deleted_at`, preserva historial; sin hard delete).
- **US23** — Pantalla de detalle de producto para el comprador: fotos, ubicación, distancia, fecha de disponibilidad, datos del productor.
- **US07 (CRÍTICA)** — Buscador por cercanía: detectar ubicación del comprador (o zona predefinida), filtro por radio (10/25/50/100 km), cálculo de distancia geográfica (Haversine), mostrar solo productos dentro del radio, ordenar por proximidad (más cercano primero).

### Out of Scope (cambios futuros separados)
- **US06** — preventa + anticipo 40% (subsistema de pagos).
- **US08** — alertas push estacionales (requiere expo-notifications).
- **US09** — comparación de precios. **US22** — validación de stock. (sprint siguiente).

## Capabilities

### New Capabilities
- `product-publication`: publicar cosecha con campos obligatorios, gate de productor verificado, validación de imágenes y campos (US05).
- `product-management`: CRUD + soft delete de productos del productor (US21).
- `product-detail`: vista de detalle del producto para el comprador con distancia y datos del productor (US23).
- `proximity-search`: detección de ubicación del comprador, filtro por radio, cálculo Haversine y orden por proximidad (US07).

### Modified Capabilities
- None (no existe spec previa en `openspec/specs/`).

## Approach

1. **Migración DB** (append-only): agregar a `product_publications` → `description text`, `unit_of_measure text/enum`, convertir `category` a enum `product_category`, agregar `deleted_at timestamptz null`. Crear enum de unidades (kg, arroba, quintal, unidad, caja, tonelada, etc.).
2. **Servicio**: `publicationService.remove()` pasa a soft delete (set `deleted_at`); listados filtran `deleted_at is null`. Listado público nuevo (publicados, no borrados) con join al productor para lat/long y datos.
3. **Pantallas comprador**: nueva `BuyerMarketplaceScreen` (lista + filtro radio) y `ProductDetailScreen`; registrar rutas en `RoleStackParamList` y `BuyerNavigator`.
4. **Geo**: extender `src/utils/geo.ts` con `haversineKm()` y orden por distancia.

### Decisión 1 — Gate de productor verificado
| Opción | Tradeoff |
|--------|----------|
| **A. Validación en servicio/UI** (chequear `profile.geo_status==='verified'` antes de crear) | Rápido, sin migración; defensa débil (cliente puede saltarse). |
| **B. RLS en Postgres** (policy que exige `geo_status='verified'` en INSERT) | Seguridad real en DB; requiere policies (necesario igual por el cambio de `auto_expose`). |
| **C. Ambas (A + B)** | UX clara (A bloquea y avisa en español) + seguridad (B). Más trabajo. |

**Recomendado: C.** A da feedback inmediato en UI; B es la garantía real. Como el flip de `auto_expose_new_tables` (ver Riesgos) obliga a definir RLS de todas formas, sumar la condición de verificación al INSERT es costo marginal.

### Decisión 2 — Cálculo de distancia (US07, sin PostGIS)
| Opción | Tradeoff |
|--------|----------|
| **A. RPC Postgres Haversine** (función SQL `nearby_publications(lat,lng,radius)`) | Filtra/ordena en DB, payload mínimo, escala con miles de filas; requiere migración + GRANT EXECUTE. |
| **B. Filtro client-side** (traer publicados, Haversine en JS) | Cero backend; no escala (descarga todo), peor con datos crecientes y datos móviles caros. |

**Recomendado: A (RPC Haversine).** Mantiene la convención de capa de servicio, minimiza datos por red (clave en móvil boliviano) y ordena en DB. B queda como fallback inicial solo si la migración se bloquea.

## Affected Areas

| Área | Impacto | Descripción |
|------|---------|-------------|
| `supabase/migrations/` | New | Migración: `description`, `unit_of_measure`, enum `category`, `deleted_at`, enum unidades, RPC `nearby_publications`, RLS/GRANTs, policy verificación |
| `src/services/publicationService.ts` | Modified | Soft delete, listado público, llamada RPC cercanía, nuevos campos |
| `src/types/auth.ts` | Modified | `ProductPublication`/`PublicationForm` + `description`, `unit_of_measure`, `deleted_at`; tipos de unidad/categoría |
| `src/screens/app/EditPublicationScreen.tsx` | Modified | Campos descripción + unidad, validación imagen, gate verificado |
| `src/screens/app/ProducerPublicationsScreen.tsx` | Modified | Soft delete en UI |
| `src/screens/app/BuyerMarketplaceScreen.tsx` | New | Lista + filtro por radio + orden por proximidad |
| `src/screens/app/ProductDetailScreen.tsx` | New | Detalle US23 |
| `src/navigation/BuyerNavigator.tsx` + `roleNavigation.ts` | Modified | Rutas `Marketplace`, `ProductDetail` |
| `src/utils/geo.ts` | Modified | `haversineKm()`, helpers de radio/orden |
| `src/data/profileOptions.ts` | Modified | Opciones de categoría y unidad de medida |

## Risks

| Riesgo | Prob. | Mitigación |
|--------|-------|------------|
| **`auto_expose_new_tables` → `false` el 2026-05-30**: tablas/funciones nuevas (RPC) post-fecha necesitan GRANT/RLS explícitos o quedan inaccesibles | Alta | Diseño DEBE incluir GRANT EXECUTE en la RPC y RLS/policies explícitas. Verificar antes de aplicar. |
| **Sin test runner** (`has_test_runner: false`) | Alta | Validación manual + QA por pantalla; documentar pasos de verificación en tasks. |
| Cambiar `category` a enum rompe filas existentes con texto libre | Media | Migración con mapeo/backfill o columna nueva + transición; default seguro. |
| Productores sin lat/long quedan fuera del filtro de cercanía | Media | Excluir de resultados geo o marcar "ubicación pendiente"; documentar en spec. |
| Validación de tamaño/formato de imagen no nativa en Expo | Media | Usar metadata de `expo-image-picker` (fileSize, mimeType) + límite bucket (50MiB, image/*). |

## Rollback Plan

- DB: nueva migración de reversa que dropea columnas/enum/RPC/policies agregados (o `supabase db reset` en local). Migraciones son append-only — no se editan las previas.
- Código: revertir el commit/PR del cambio. Pantallas nuevas y rutas son aditivas; quitar entradas de `BuyerNavigator`/`roleNavigation`. Soft delete es retrocompatible (columna nullable).

## Dependencies

- Productores con `geo_status='verified'` y lat/long cargados para que US07 tenga datos.
- `expo-location` (ubicación del comprador) y bucket `publication-images` ya disponibles.

## Success Criteria

- [ ] Productor verificado publica con todos los campos obligatorios; no verificado es bloqueado con mensaje en español.
- [ ] Validación de campos e imagen impide guardar datos incompletos; publicado aparece en marketplace.
- [ ] Productor edita y elimina (soft delete) sus productos; el historial se preserva y el eliminado no aparece en listados.
- [ ] Comprador abre detalle con fotos, ubicación, distancia, disponibilidad y datos del productor.
- [ ] Comprador filtra por 10/25/50/100 km y ve solo productos dentro del radio, ordenados por cercanía.
- [ ] RPC/tablas nuevas accesibles tras el flip de `auto_expose_new_tables` (GRANT/RLS verificados).
