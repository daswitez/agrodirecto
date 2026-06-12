# Product Detail Specification

## Purpose

Pantalla de detalle de producto para el comprador: muestra fotos, datos del producto, distancia al productor y datos de contacto del productor.

## Requirements

### Requirement R01: Visualización de datos del producto (ADDED)

La pantalla de detalle MUST mostrar: `product_name`, `category`, `unit_price` (en BOB), `quantity_kg`, `unit_of_measure`, `description`, `available_from`, y la galería de `photo_urls`.

#### Scenario: Detalle muestra todos los campos

- GIVEN el comprador navega al detalle de una publicación activa
- WHEN la pantalla carga
- THEN se visualizan el nombre, categoría, precio en BOB, cantidad + unidad, descripción, fecha de disponibilidad y al menos la primera foto

#### Scenario: Publicación sin `available_until` no muestra fecha de cierre

- GIVEN la publicación tiene `available_until = null`
- WHEN la pantalla carga
- THEN solo se muestra `available_from`; el campo de fecha fin no aparece ni muestra "null"

---

### Requirement R02: Datos del productor (ADDED)

La pantalla MUST mostrar datos del productor vinculado: `full_name`, `municipality`/`department`, y `farm_name` si está disponible.

#### Scenario: Datos del productor visibles

- GIVEN la publicación tiene un `producer_id` vinculado a un perfil con `full_name` y `municipality`
- WHEN el comprador ve el detalle
- THEN el nombre del productor, municipio/departamento y nombre de finca (si existe) están visibles

---

### Requirement R03: Distancia al productor (ADDED)

Si la ubicación del comprador está disponible (GPS o perfil), la pantalla MUST mostrar la distancia al productor en kilómetros, calculada con Haversine usando `profiles.latitude/longitude` del productor.

Si el productor NO tiene `latitude/longitude` en su perfil, la distancia MUST NOT mostrarse (ni "0 km" ni error).

#### Scenario: Distancia mostrada con ubicación disponible

- GIVEN el comprador tiene ubicación GPS activa y el productor tiene `latitude/longitude` registrados
- WHEN la pantalla de detalle carga
- THEN se muestra la distancia en km al productor (ej. "12 km")

#### Scenario: Sin coords del productor no se muestra distancia

- GIVEN el productor no tiene `latitude` ni `longitude` en su perfil
- WHEN el comprador ve el detalle
- THEN el campo de distancia no aparece; no se muestra "0 km" ni texto de error

#### Scenario: Sin ubicación del comprador no se muestra distancia

- GIVEN el comprador denegó permisos de ubicación y no tiene ubicación guardada en perfil
- WHEN la pantalla de detalle carga
- THEN el campo de distancia no aparece

---

### Requirement R04: Solo publicaciones activas son accesibles (ADDED)

La pantalla de detalle MUST NOT ser accesible para publicaciones con `deleted_at IS NOT NULL` o `status != 'published'`. Si el comprador navega directamente por ID a un producto eliminado, MUST mostrar mensaje de "Producto no disponible".

#### Scenario: Producto eliminado muestra aviso

- GIVEN el comprador navega al detalle de una publicación con `deleted_at IS NOT NULL`
- WHEN la pantalla carga
- THEN se muestra "Este producto ya no está disponible" y no se muestran datos del producto
