# 05 · Backlog de integraciones

Actualizado: 2026-11-16. CIR-01 implementado; explicación ajustada con mA, balances y redondeo. Dirección comunica backend integrado; aceptación QA pendiente. INT-01 entregado como diseño documental. No hay permisos de conexión concedidos por esta entrega.

| ID | Entregable / pendiente | Estado y dependencia | Criterio de aceptación |
|---|---|---|---|
| CIR-01 | Módulo determinista de resistencias ideales | Implementado en `src/capabilities/circuits.cjs`; pendiente Calidad e integración por Dirección | solve/parseCommand/explain según contrato; sintaxis y comprobaciones locales aprobadas. Cierre integrado exige pruebas persistentes y separación de chat sin modelo, a verificar por las áreas propietarias. |
| I01 / INT-01 | Especificar contrato de conector y ejemplo de noticias con RSS sintético | Diseño entregado en `INT-01.md`; revisión de Dirección/Calidad pendiente | Petición, permiso, origen, fechas, resultado y errores documentados; casos A–I incluyen los cinco exigidos. Muestras JSON/XML verificadas localmente; sin pruebas de conector ni activación. |
| I02 | Evaluar una fuente RSS/Atom pública y alternativa | Pendiente de I01 y elección del caso de uso | URL y documentación oficiales verificadas; condiciones de uso, licencia, límites, datos enviados y costos conocidos o incertidumbres explícitas; propuesta de destino permitido. Ninguna activación implícita. |
| I03 | Preparar adaptador aislado de lectura de noticias | Fuera del encargo inicial; requiere autorización de implementación | Pruebas sintéticas con límites de tamaño/tiempo, fechas y enlaces verificables, contenido externo sin autoridad, errores sin invención y ausencia de persistencia/logs de contenido. Calidad acuerda las pruebas. |
| I04 | Integrar una consulta manual de noticias | Pendiente de I03, permiso de red y coordinación técnica | Servidor aplica permisos y destinos; interfaz muestra fuente, fecha y fallos; prueba real identificada aparte de fixtures; deshabilitar el conector revierte la capacidad sin afectar memoria. Solo Dirección técnica coordina cambios compartidos y reinicio. |
| I05 | Diseñar lectura de correo, Notion y calendario por separado | Pendiente de prioridad y recursos elegidos por el usuario | Para cada servicio: alternativas oficiales, recursos y campos mínimos, permisos de lectura separados de escritura, flujo de autorización/revocación y secretos fuera de logs. No leer cuentas para preparar el diseño. |
| I06 | Diseñar consulta de clima | Pendiente de ubicación aportada y proveedor evaluado | Contrato distingue observación/pronóstico, zona horaria, unidades, vigencia y procedencia; documenta datos de ubicación enviados y condiciones. No inferir ubicación ni obtenerla automáticamente. |
| I07 | Definir ampliación supervisada con herramientas existentes | Pendiente de contrato y necesidad reproducible | Ficha con capacidad faltante, alternativas, versión/licencia, permisos, destinos, costo, pruebas, aprobación, activación y reversión. Catálogo cerrado: el modelo no instala ni cambia presupuesto/permisos. MCP u otro mecanismo solo si aporta una ventaja demostrable. |

## Límites de entrega

La configuración inicial se cierra con `ESTADO.md` y este backlog verificados como archivos. El primer entregable funcional todavía no está autorizado por este encargo. No se crean automatizaciones ni se envían mensajes a otros chats. No hay responsables personales ni fechas de entrega acordados; la propiedad de área se rige por `docs/EQUIPO.md`.
