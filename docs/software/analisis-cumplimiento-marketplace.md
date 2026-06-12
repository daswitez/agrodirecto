# Análisis de cumplimiento — Marketplace + Identidad Geográfica

Fecha de verificación: 2026-05-04
Base verificada en código: `src/`, `package.json`

## Resumen ejecutivo
Hoy el proyecto CUMPLE PARCIALMENTE con el módulo de perfiles y NO cumple todavía con marketplace ni identidad geográfica exacta. Sí cuenta ahora con una regla de negocio inicial para bloquear la publicación de cosecha cuando el perfil productivo no alcanza el mínimo requerido.

## Qué sí cumple hoy

### 1. Registro con roles diferenciados — Parcialmente cumplido
Evidencia:
- `src/screens/auth/RegisterScreen.tsx`
- `src/types/auth.ts`
- `src/navigation/AppNavigator.tsx`
- `src/components/auth/RoleGuard.tsx`

Estado:
- Hay registro con roles `producer`, `buyer`, `carrier`.
- La navegación cambia según rol.
- Existe perfil base con `full_name`, `email`, `phone`, `role`.

Brecha:
- No hay campos de negocio por rol.
- No hay estado de completitud del perfil.
- No hay identidad geográfica estructurada.

### 2. Modelo de datos — Parcialmente cumplido
Evidencia:
- `src/services/authService.ts`
- `src/lib/supabase.ts`

Estado:
- Ya existe backend activo en **Supabase**, no Dataverse/Firebase/Google Sheets.
- Solo se observa la tabla lógica `profiles` usada desde la app.

Brecha:
- No existen, al menos desde este repositorio, tablas para publicaciones, pedidos, logística o geodatos.
- No hay catálogos territoriales visibles en el código.

### 3. Geolocalización exacta en mapa — No cumplido
Evidencia:
- `package.json`
- `src/screens/app/ProfileScreen.tsx`

Estado:
- No hay dependencia de mapas.
- No hay captura de latitud/longitud.
- No hay validación territorial para Santa Cruz.

## Qué NO cumple hoy
1. WBS/EDT formal.
2. Matriz de interesados.
3. Registro de riesgos.
4. Modelo de datos del marketplace.
5. Perfil extendido por rol.
6. Mapa para marcar ubicación exacta.
7. Reglas para validar si la ubicación está dentro de Santa Cruz.

## Recomendación técnica
Acá hay que ponerse las pilas con la FUNDACIÓN, no con maquillaje visual.

### Opción recomendada: seguir con Supabase
¿Por qué?
- Ya está integrado en la app.
- Evita meter otra plataforma sin necesidad.
- Permite auth + perfiles + marketplace + RLS en un mismo stack.

### Alternativas
- **Firebase**: bueno para tiempo real, pero hoy implicaría duplicar auth/datos y rehacer integración.
- **Dataverse**: útil si el ecosistema principal fuera Microsoft/Power Platform. En este repo no hay evidencia de eso.
- **Google Sheets**: solo sirve para piloto mínimo/manual. Para identidad geográfica y permisos es débil.


## Regla implementada: completitud mínima para publicar

Fecha de verificación: 2026-05-04

Se implementó una validación inicial en la app para el flujo de **productor**. La acción **"Publicar cosecha"** queda gobernada por un mínimo de datos obligatorios. Si faltan datos, la app bloquea la acción y dirige al usuario a completar su perfil.

### Campos mínimos exigidos hoy
- Nombre completo
- Teléfono
- Departamento
- Provincia
- Municipio
- Nombre del predio
- Rubro productivo
- Superficie cultivada
- Capacidad estimada
- Latitud
- Longitud
- Ubicación no rechazada (`geo_status != rejected`)

### Evidencia en código
- `src/utils/profileCompletion.ts`
- `src/screens/app/ProducerHomeScreen.tsx`
- `src/components/home/RoleHomeLayout.tsx`

### Alcance real
- **Sí** bloquea la intención de publicar desde la experiencia actual del productor.
- **No** reemplaza todavía una validación backend/SQL sobre inserción real en `product_publications`.
- **No** crea todavía la pantalla real de publicación; gobierna el CTA existente del esqueleto.


## Avance implementado: ubicación exacta en formulario del productor

Fecha de verificación: 2026-05-04

Se integró selección de ubicación exacta dentro del formulario de edición de perfil del **productor**.

### Qué hace ahora
- Muestra un mapa interactivo dentro del formulario.
- Permite fijar un pin tocando el mapa.
- Permite usar la ubicación actual del dispositivo mediante `expo-location`.
- Guarda `latitude`, `longitude`, `location_source` y `location_precision_meters` en `profiles`.
- Valida en frontend que el punto caiga dentro del bounding box de Santa Cruz.

### Evidencia en código
- `src/screens/app/EditProfileScreen.tsx`
- `src/services/authService.ts`
- `src/utils/geo.ts`
- `app.json`

### Alcance real
- **Sí** resuelve la captura de coordenadas exactas en el formulario del productor.
- **Sí** funciona con Expo Go usando `react-native-maps`, según la documentación oficial de Expo para SDK 54.
- **No** reemplaza una validación geográfica avanzada con polígonos municipales.
- **No** cubre todavía configuración de Google Maps para binarios de tiendas; eso requiere pasos extra al desplegar.


## Avance implementado: gestión de cosecha CRUD

Fecha de verificación: 2026-05-04

Se implementó un CRUD inicial para que el **productor** cree, edite, liste y elimine publicaciones de cosecha.

### Qué hace ahora
- Crea publicaciones con nombre, rubro, cantidad, precio, moneda y fechas de disponibilidad.
- Permite subir hasta 4 fotos por publicación.
- Guarda las imágenes en Supabase Storage (`publication-images`) y persiste sus URLs en `product_publications.photo_urls`.
- Lista publicaciones del productor y permite editar/eliminar.

### Evidencia en código
- `src/screens/app/ProducerPublicationsScreen.tsx`
- `src/screens/app/EditPublicationScreen.tsx`
- `src/services/publicationService.ts`
- `src/navigation/ProducerNavigator.tsx`
- `app.json`

### Alcance real
- **Sí** cubre el CRUD principal de cosecha para productor.
- **Sí** usa la base de datos y storage real ya alineados con Supabase.
- **No** incluye todavía cámara directa ni compresión avanzada de imágenes.
- **No** resuelve el problema de seguridad de usar una key con privilegios altos en cliente; eso requiere backend seguro en una siguiente iteración.
