# Plantilla para una capacidad de Cortana

Incorporada: 2026-11-16. Inspiración: revisión Gentle Dot y método descrito en el video, adaptados a las políticas de Cortana. Copiar a un documento de entrega; completar con evidencia real. No concede permisos ni activa herramientas.

## Objetivo y autorización

- Problema del usuario y resultado observable:
- Solicitud que autoriza el trabajo:
- Área responsable y archivos asignados:
- Estado: propuesta / en prueba / integrada / activada / rechazada. Elegir uno y justificarlo:

## Alcance y contrato

- Entradas válidas, unidades, límites y esquema:
- Salida comprobable, estados y evidencia:
- Recursos accesibles, permisos exigidos y quién los valida fuera del modelo:
- Datos almacenados, ubicación, retención y forma de corregir/olvidar:
- Fuera de alcance:
- Dependencias, versiones, fuentes y licencia si se reutiliza material:

## Comportamiento ante fallos

- Cancelación: cómo se confirma que terminó la ejecución:
- Timeout y límites de concurrencia/recursos:
- Petición repetida o respuesta perdida: identidad de operación, consulta de estado y protección contra duplicados:
- Caída/reinicio: qué se recupera y qué nunca se reejecuta automáticamente:
- Motor no disponible: alternativa permitida y cómo se informa el fallo:

## Aceptación y comprobación

| Caso | Resultado exigido | Evidencia obtenida | Pendiente o límite |
|---|---|---|---|
| Entrada válida | Resultado contrastado con referencia | Completar | Completar |
| Entrada inválida o permiso ausente | Rechazo antes de ejecutar | Completar | Completar |
| Fallo, cancelación y reinicio | Estado veraz, sin éxito inventado | Completar | Completar |
| Duplicado o respuesta perdida | No repetir efectos por error de transporte | Completar | Completar |
| Aislamiento | Sin datos personales en pruebas ni logs | Completar | Completar |

Separar pruebas simuladas, ejecución de herramienta real, prueba con modelo real y revisión de interfaz. No intercambiar sus conclusiones. No declarar aprendizaje del modelo por cambios de prompt, reglas o memoria.

## Integración y reversión

- Cambios y contrato acordado entre áreas:
- Cómo desactivar o revertir conservando datos:
- Verificación de compatibilidad y registros previos:
- ¿Requiere reinicio coordinado? Indicar cuándo se realizó, si corresponde:
- Resultado final y límites que verá el usuario:

Cerrar solo los criterios con evidencia. Las propuestas futuras permanecen como pendientes; registrar decisiones confirmadas por separado.
