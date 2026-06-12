# Registro de Riesgos Inicial

| ID | Riesgo | Prob. | Impacto | Exposición | Respuesta | Dueño |
| --- | --- | --- | --- | --- | --- | --- |
| R1 | No definir backend oficial y duplicar esfuerzo entre Supabase/Firebase/Sheets | Alta | Alta | Crítica | Decidir stack único antes de construir tablas | Tech Lead |
| R2 | Productores no comparten ubicación exacta por desconfianza | Media | Alta | Alta | Consentimiento claro, granularidad configurable y explicación de uso | Product Owner |
| R3 | Coordenadas inválidas o fuera de Santa Cruz | Alta | Media | Alta | Validación por límites geográficos y revisión manual en piloto | Dev + Data |
| R4 | Catálogo geográfico inconsistente (municipio/provincia) | Media | Alta | Alta | Catálogo maestro y campos normalizados | Data Lead |
| R5 | El perfil no alcanza para publicar productos | Alta | Media | Alta | Definir campos mínimos obligatorios por rol | Product Owner |
| R6 | Dependencia de mapas/API con costo no previsto | Media | Media | Media | Evaluar Expo Maps vs React Native Maps + proveedor tiles | Tech Lead |
| R7 | Sin políticas de acceso, un rol ve/edita datos que no debe | Media | Alta | Alta | Reglas RBAC y policies en backend | Tech Lead |
| R8 | Adopción baja por onboarding largo | Media | Media | Media | Registro en dos pasos: básico + enriquecimiento progresivo | UX / Producto |
| R9 | Fallas de conectividad en campo afectan captura de ubicación | Alta | Media | Alta | Guardado local temporal y reintento diferido | Mobile Lead |
| R10 | Uso de Google Sheets como base operativa rompe escalabilidad y seguridad | Media | Alta | Alta | Reservarlo para pilotos muy chicos o integraciones manuales | Arquitectura |

## Riesgos prioritarios del sprint
- R1 Definición de backend.
- R2 Confianza/privacidad de ubicación exacta.
- R3 Validación geográfica Santa Cruz.
- R7 Control de acceso por rol.
