# Proximity Search Specification

## Purpose

Permite al comprador descubrir publicaciones activas filtrando por radio de distancia (Haversine) y ordenadas por cercanía.

## Requirements

### Requirement R01: Detección de ubicación del comprador (ADDED)

El sistema MUST obtener la ubicación del comprador con la siguiente prioridad:
1. GPS en vivo via `expo-location` (si el permiso fue otorgado)
2. Ubicación guardada en `profiles.latitude/longitude` del comprador como fallback

Si ninguna fuente está disponible, MUST mostrar mensaje solicitando activar ubicación.

#### Scenario: GPS activo es usado

- GIVEN el comprador otorgó permisos de ubicación
- WHEN abre la pantalla de búsqueda por cercanía
- THEN el sistema usa la ubicación GPS actual como origen del cálculo

#### Scenario: Fallback a ubicación del perfil

- GIVEN el comprador denegó permisos GPS pero tiene `latitude/longitude` en su perfil
- WHEN abre la pantalla de búsqueda por cercanía
- THEN el sistema usa la ubicación del perfil como origen y notifica al usuario con "Usando tu ubicación guardada"

#### Scenario: Sin ubicación disponible

- GIVEN el comprador no tiene GPS activo ni ubicación en perfil
- WHEN abre la pantalla de búsqueda por cercanía
- THEN el sistema muestra "Activá tu ubicación para ver productos cercanos" y no ejecuta la búsqueda

---

### Requirement R02: Filtro por radio (ADDED)

El sistema MUST ofrecer exactamente cuatro opciones de radio: **10 km, 25 km, 50 km, 100 km**. El radio seleccionado MUST pasarse como parámetro al RPC `nearby_publications`. El radio por defecto SHOULD ser 25 km.

#### Scenario: Selector de radio visible

- GIVEN el comprador tiene ubicación disponible
- WHEN abre la pantalla
- THEN ve el selector de radio con las opciones 10 / 25 / 50 / 100 km

#### Scenario: Cambio de radio actualiza resultados

- GIVEN hay resultados para 50 km y el comprador cambia a 10 km
- WHEN selecciona 10 km
- THEN el listado se actualiza mostrando solo publicaciones dentro de 10 km

---

### Requirement R03: Cálculo Haversine vía RPC (ADDED)

El sistema MUST calcular distancias ejecutando el RPC `nearby_publications(lat, lng, radius_km)` en Postgres. El RPC MUST usar la fórmula Haversine usando `profiles.latitude/longitude` del productor, con JOIN a `product_publications`. El cliente MUST NOT hacer cálculos de distancia local.

#### Scenario: RPC devuelve publicaciones ordenadas por distancia

- GIVEN hay 3 publicaciones activas dentro del radio, a 5 km, 12 km y 20 km
- WHEN el RPC es ejecutado con radio 25 km
- THEN el resultado devuelve las 3 publicaciones en orden ascendente de distancia (5 → 12 → 20)

---

### Requirement R04: Exclusión de productores sin coordenadas (ADDED)

El RPC `nearby_publications` MUST excluir publicaciones cuyos productores no tienen `latitude` o `longitude` en `profiles`. Estos productos MUST NOT aparecer en resultados de búsqueda por cercanía.

#### Scenario: Productor sin coordenadas excluido

- GIVEN existe una publicación activa cuyo productor tiene `latitude = null`
- WHEN el comprador busca dentro de cualquier radio
- THEN esa publicación NO aparece en los resultados

---

### Requirement R05: Resultados vacíos (ADDED)

Si no hay publicaciones dentro del radio seleccionado, el sistema MUST mostrar el mensaje "No hay productos disponibles en este radio" sin error.

#### Scenario: Radio sin resultados

- GIVEN no hay productores con publicaciones activas dentro del radio seleccionado
- WHEN el RPC retorna 0 filas
- THEN la pantalla muestra "No hay productos disponibles en este radio" y no se muestra lista ni spinner infinito

---

### Requirement R06: Solo publicaciones activas en resultados (ADDED)

El RPC MUST filtrar `deleted_at IS NULL` y `status = 'published'` en `product_publications`. Publicaciones borradas (soft delete) o en estado distinto a `published` MUST NOT aparecer.

#### Scenario: Publicaciones no publicadas excluidas

- GIVEN existen publicaciones con `status = 'draft'` o `deleted_at IS NOT NULL` dentro del radio
- WHEN el comprador ejecuta la búsqueda
- THEN esas publicaciones NO aparecen en los resultados
