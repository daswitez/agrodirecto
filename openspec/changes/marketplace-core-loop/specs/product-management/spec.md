# Product Management Specification

## Purpose

CRUD completo de publicaciones para el productor, incluyendo soft delete con preservación de historial.

## Requirements

### Requirement R01: Listar propias publicaciones (ADDED)

El sistema MUST mostrar al productor autenticado solo SUS publicaciones, excluyendo las que tienen `deleted_at IS NOT NULL`.

#### Scenario: Lista muestra solo publicaciones activas propias

- GIVEN el productor tiene 3 publicaciones activas y 1 con `deleted_at` poblado
- WHEN accede a su pantalla de publicaciones
- THEN ve solo las 3 activas, no la eliminada

---

### Requirement R02: Editar publicación (ADDED)

El productor MUST poder editar cualquiera de sus publicaciones activas. Los mismos campos obligatorios que en la creación (R02 de product-publication) MUST validarse al guardar cambios.

#### Scenario: Edición con datos válidos

- GIVEN el productor abre una publicación activa para editar
- WHEN modifica campos y guarda con datos válidos
- THEN los cambios se persisten y se refleja `updated_at` nuevo

#### Scenario: Edición con campos incompletos es bloqueada

- GIVEN el productor está editando una publicación
- WHEN elimina un campo obligatorio e intenta guardar
- THEN el sistema muestra error de validación y NO persiste el cambio

---

### Requirement R03: Soft delete (ADDED)

El sistema MUST implementar eliminación lógica: al "eliminar" una publicación, MUST setear `deleted_at = now()` en lugar de borrar el registro. Hard delete MUST NOT estar disponible en ninguna interfaz del productor.

#### Scenario: Eliminar publicación aplica soft delete

- GIVEN el productor selecciona "Eliminar" en una publicación
- WHEN confirma la acción
- THEN la publicación recibe `deleted_at` con timestamp actual y desaparece del listado del productor
- AND el registro sigue presente en la base de datos con `deleted_at` poblado

#### Scenario: Publicación eliminada no aparece en marketplace

- GIVEN una publicación tiene `deleted_at IS NOT NULL`
- WHEN cualquier usuario consulta el marketplace
- THEN esa publicación NO aparece en los resultados

#### Scenario: Publicación eliminada no aparece en búsqueda por cercanía

- GIVEN una publicación tiene `deleted_at IS NOT NULL`
- WHEN el comprador ejecuta búsqueda por radio
- THEN esa publicación NO está en los resultados del RPC `nearby_publications`

---

### Requirement R04: Crear publicación desde CRUD (ADDED)

El productor MUST poder crear una nueva publicación desde la pantalla de gestión. Aplican los mismos requisitos de validación y gate de verificación que en product-publication.

#### Scenario: Nueva publicación desde pantalla de gestión

- GIVEN el productor está en la pantalla de gestión de productos
- WHEN toca "Nueva publicación" y completa el formulario válido
- THEN la publicación es creada y aparece en su lista y en el marketplace
