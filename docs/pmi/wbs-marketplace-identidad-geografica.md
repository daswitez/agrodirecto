# WBS / EDT — Marketplace + Gestión de Identidad Geográfica

## 1. Dirección del proyecto
### 1.1 Inicio y alcance
- 1.1.1 Definir visión del marketplace agro
- 1.1.2 Acordar objetivos del módulo geográfico
- 1.1.3 Identificar restricciones legales y operativas

### 1.2 Planificación
- 1.2.1 Elaborar EDT/WBS
- 1.2.2 Elaborar matriz de interesados
- 1.2.3 Crear registro inicial de riesgos
- 1.2.4 Definir hitos y criterios de aceptación

## 2. Producto marketplace
### 2.1 Descubrimiento funcional
- 2.1.1 Definir actores: productor, comprador, transportista, admin
- 2.1.2 Definir flujo publicar–buscar–negociar–transportar
- 2.1.3 Definir reglas de visibilidad por rol

### 2.2 Diseño de datos
- 2.2.1 Modelar perfiles base
- 2.2.2 Modelar identidad geográfica
- 2.2.3 Modelar publicaciones de productos
- 2.2.4 Modelar pedidos / intenciones de compra
- 2.2.5 Modelar trazabilidad logística

### 2.3 Diseño de experiencia
- 2.3.1 Diseñar onboarding por rol
- 2.3.2 Diseñar perfil y edición de cuenta
- 2.3.3 Diseñar captura de ubicación en mapa
- 2.3.4 Diseñar vista de catálogo marketplace

## 3. Módulo de perfiles
### 3.1 Identidad y acceso
- 3.1.1 Registro de usuarios
- 3.1.2 Inicio/cierre de sesión
- 3.1.3 Validación de rol por navegación

### 3.2 Perfil general
- 3.2.1 Datos personales
- 3.2.2 Datos de contacto
- 3.2.3 Estado del perfil

### 3.3 Perfil agro por rol
- 3.3.1 Productor: finca, rubro, superficie, capacidad
- 3.3.2 Comprador: empresa, tipo de demanda, volumen
- 3.3.3 Transportista: flota, cobertura, capacidad

## 4. Identidad geográfica
### 4.1 Datos estructurados
- 4.1.1 Departamento
- 4.1.2 Provincia
- 4.1.3 Municipio
- 4.1.4 Comunidad / zona
- 4.1.5 Nombre de predio / centro logístico

### 4.2 Coordenadas
- 4.2.1 Captura manual de latitud/longitud
- 4.2.2 Marcación exacta en mapa
- 4.2.3 Validación dentro de Santa Cruz
- 4.2.4 Precisión y fuente de ubicación

### 4.3 Gobernanza del dato
- 4.3.1 Consentimiento y privacidad
- 4.3.2 Política de uso de geodatos
- 4.3.3 Auditoría de cambios de ubicación

## 5. Marketplace operacional
### 5.1 Publicaciones
- 5.1.1 Crear publicación
- 5.1.2 Adjuntar ubicación del origen
- 5.1.3 Definir disponibilidad y precio

### 5.2 Búsqueda
- 5.2.1 Filtrar por producto
- 5.2.2 Filtrar por proximidad geográfica
- 5.2.3 Filtrar por ventana de entrega

### 5.3 Transacción
- 5.3.1 Expresar interés
- 5.3.2 Confirmar acuerdo
- 5.3.3 Coordinar logística

## 6. Tecnología
### 6.1 Backend y datos
- 6.1.1 Confirmar backend oficial (actualmente Supabase)
- 6.1.2 Crear tablas y relaciones
- 6.1.3 Definir políticas de acceso

### 6.2 Frontend móvil
- 6.2.1 Pantalla de registro extendido
- 6.2.2 Pantalla de perfil geográfico
- 6.2.3 Pantalla de mapa
- 6.2.4 Skeleton de catálogo

## 7. Calidad
### 7.1 Validación funcional
- 7.1.1 Casos de registro por rol
- 7.1.2 Casos de perfil incompleto
- 7.1.3 Casos de ubicación fuera de Santa Cruz

### 7.2 Validación de datos
- 7.2.1 Consistencia de catálogos geográficos
- 7.2.2 Integridad de coordenadas
- 7.2.3 Completitud mínima para publicar

## 8. Despliegue y adopción
### 8.1 Piloto
- 8.1.1 Selección de productores piloto
- 8.1.2 Capacitación a compradores y transportistas
- 8.1.3 Recolección de feedback

### 8.2 Mejora continua
- 8.2.1 Ajustes de UX
- 8.2.2 Ajustes del modelo geográfico
- 8.2.3 Roadmap de trazabilidad y pagos
