# Prioridades de desarrollo de Cortana

2026-11-16. Usuario delega establecer prioridades y continuar. Orden técnico adoptado por Dirección dentro del alcance autorizado; sin fechas comprometidas ni ampliación de gasto/permisos.

| Orden | Objetivo | Criterio para avanzar | Situación |
|---|---|---|---|
| P0 | Fiabilidad de diagnóstico y controles | Medir positivos, omisiones, falsas alarmas y utilidad de pruebas en casos nuevos; no promover por JSON válido | AG-03 evidencia insuficiente:2/4 positivos y2/2 controles falsos |
| P1 | Campañas Red/Blue acotadas y verificables | Límites, no duplicados, cancelación veraz, oráculos fuera del prompt y árbitro separado | Base offline CAM-01 implementada; no integrada en app |
| P2 | Mejorar Blue con evidencia determinista | Contrastar analizador/test con hallazgo y conservar contraejemplos; nueva reserva tras ajuste | Bandit/SARIF disponible para fixtures; adaptación de Blue pendiente |
| P3 | Comparar motores y posible API | Mismo protocolo/casos nuevos, calidad, latencia y costo; presupuesto y datos acordados antes de conectar | Ruta OpenAI documentada, no cuenta/clave/gasto activados |
| P4 | Interfaz de campañas y capacidades personales | Cerrar semántica y persistencia antes de UI; voz requiere números/unidades correctos; cuentas requieren flujo propio | Navegador GD-01, voz, correo/calendario siguen pendientes |
| Posterior | Autonomía y dispositivos | Evidencia sostenida, permisos externos al modelo, aislamiento y reversión | Sin control general, ataques o automodificación activados |

La prueba diaria del auditor continúa como revisión de desarrollo. Mantener revalidación independiente de AUD-01, retención y recuperación tras recarga de GD-01 en backlog; no declararlas cerradas por construir campañas.

## Entrega de esta etapa

CAM-01 permite recorrer casos y recuperar la misma campaña por clave, limita revisiones y mantiene cancelación pendiente hasta que la función de revisión termine. Replay de AG-03 comprueba recorrido y métricas sin nuevas llamadas. No reduce por sí solo falsas alarmas ni acredita especialista de ciberseguridad competente.

Próximo incremento concreto: Blue apoyado en resultados de herramienta verificada para fixtures, distinguiendo diagnóstico libre de hallazgos respaldados; preparar contrato y nueva evaluación antes de integración. Comparación con API queda disponible cuando se acuerde su activación, no como dependencia para completar el trabajo local.

## Logros

Orden explícito con criterios de salida; base de campañas verificable implementada y conservada fuera de producción.

## Desafíos

La calidad de Blue sigue siendo el principal bloqueo. Persistencia/cancelación del proveedor real, evaluación nueva y revisión de integración faltan antes de activar campañas en la aplicación habitual.
