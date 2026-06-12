# Product Publication Specification

## Purpose

Permite a un productor **verificado** publicar su cosecha en el marketplace con campos completos, validación de imágenes y campos obligatorios.

## Requirements

### Requirement R01: Gate de productor verificado (ADDED)

El sistema MUST bloquear la publicación si el `profiles.geo_status` del productor no es `'verified'`. El bloqueo MUST aplicarse tanto en la capa de servicio/UI (con mensaje en español) como en la RLS de Postgres (policy en INSERT sobre `product_publications`).

#### Scenario: Productor verificado puede publicar

- GIVEN el productor autenticado tiene `geo_status = 'verified'`
- WHEN envía el formulario de publicación con todos los campos obligatorios
- THEN la publicación se crea con `status = 'published'` y aparece en el marketplace

#### Scenario: Productor no verificado es bloqueado

- GIVEN el productor autenticado tiene `geo_status != 'verified'` (pending, rejected o null)
- WHEN intenta guardar una publicación
- THEN el sistema muestra el mensaje "Tu ubicación debe estar verificada para publicar" y no crea el registro
- AND la RLS de Postgres rechaza el INSERT aunque se omita la validación de UI

---

### Requirement R02: Campos obligatorios (ADDED)

El formulario de publicación MUST incluir los siguientes campos obligatorios: `product_name`, `category` (enum), `quantity_kg`, `unit_of_measure` (enum), `unit_price`, `available_from`, `description`, y al menos 1 imagen en `photo_urls`. Los campos `currency`, `available_until` y `status` son opcionales o tienen valor por defecto.

#### Scenario: Guardado incompleto es bloqueado

- GIVEN el productor está en el formulario de publicación
- WHEN intenta guardar sin completar uno o más campos obligatorios
- THEN el sistema muestra mensajes de validación por campo y NO envía la petición al backend

#### Scenario: Publicación completa es guardada

- GIVEN todos los campos obligatorios están completos y hay al menos 1 imagen
- WHEN el productor guarda
- THEN la publicación se crea y queda visible en el marketplace

---

### Requirement R03: Enum `category` (ADDED)

`category` MUST ser uno de los valores del enum `product_category`: `verdura`, `fruta`, `tuberculo`, `grano`, `legumbre`, `otro`. El UI MUST presentar la categoría como un selector cerrado (no texto libre).

#### Scenario: Selección de categoría válida

- GIVEN el productor abre el selector de categoría
- WHEN selecciona una opción de la lista cerrada
- THEN el valor enviado al backend coincide con el literal del enum

---

### Requirement R04: Enum `unit_of_measure` (ADDED)

`unit_of_measure` MUST ser uno de los valores del enum `unit_of_measure`: `kg`, `arroba`, `quintal`, `tonelada`, `unidad`, `caja`, `docena`. El UI MUST presentar un selector cerrado.

#### Scenario: Selección de unidad válida

- GIVEN el productor abre el selector de unidad
- WHEN selecciona una opción de la lista cerrada
- THEN el valor queda reflejado en el formulario y se persiste en la publicación

---

### Requirement R05: Validación de imágenes (ADDED)

El sistema MUST aceptar solo imágenes con `mimeType` `image/*` y tamaño de archivo ≤ 50 MiB. Si se adjunta un archivo fuera de rango, MUST mostrar error antes del upload y bloquear el guardado.

#### Scenario: Imagen válida es adjuntada

- GIVEN el productor selecciona una imagen con `mimeType = 'image/jpeg'` y `fileSize < 50MiB`
- WHEN confirma la selección
- THEN la imagen aparece en la vista previa del formulario

#### Scenario: Imagen inválida es rechazada

- GIVEN el productor selecciona un archivo con `mimeType` no imagen o `fileSize > 50MiB`
- WHEN confirma la selección
- THEN el sistema muestra "Formato o tamaño de imagen no válido" y no adjunta el archivo

#### Scenario: Guardado sin imágenes es bloqueado

- GIVEN el formulario no tiene ninguna imagen adjunta
- WHEN el productor intenta guardar
- THEN el sistema muestra "Agregá al menos una foto del producto" y bloquea el envío
