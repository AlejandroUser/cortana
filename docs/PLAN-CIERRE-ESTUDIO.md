# Cortana Estudio · Entrega y cierre

29 de noviembre de 2026. Expediente de Factory CT-ESTUDIO-01.

**Recorrido objetivo.** Recibo en Android «19:00 · Circuitos I · 120 min», abro el cuaderno correcto y retomo el punto que dejé. NotebookLM proporciona el plan y los recursos. Cortana organiza horarios y próximos pasos. Obsidian conserva material y resultados.

| Fase | Entrega | Evidencia de cierre |
| --- | --- | --- |
| 1 · Una sesión completa | Agenda permite asociar un cuaderno exacto y guardar una nota breve de reanudación por bloque. Google Calendar recibe el vínculo con autorización explícita. El aviso local lleva al bloque cuando sigue disponible. | Edición persistente; URL validada; sin nota privada en Calendar; mismo evento al reenviar; recorrido de PC y móvil emulado. |
| 2 · Una semana fácil de preparar | Reusar la importación de Agenda. Proponer asignar un cuaderno común a varios bloques y conservar ajustes al revisar el plan de NotebookLM. Mostrar previo de fecha, materia, duración y cuaderno. Guardar localmente una sola vez por sesión. | Importar los siete días dos veces y cotejar los mismos identificadores. La revisión revela fechas duplicadas, enlaces inválidos y bloques sin cuaderno. |
| 3 · Entrega del aviso y continuidad | Probar un evento enviado al calendario privado ya configurado con Cortana cerrada. Mostrar estados locales separados de confirmación de Google y de recepción comprobada. Recuperar desde Hoy o Agenda el próximo bloque y su nota; conservar el diagnóstico si el enlace deja de abrir. | Android físico recibe el aviso, abre el evento y llega al cuaderno. Probar cambios de hora, autorización vencida, cierre de Cortana y apertura desde un segundo dispositivo. |
| 4 · Evaluación de producto | Medir durante una semana avisos recibidos, cuadernos correctos y bloques iniciados. La recepción se declara o se verifica en el móvil. Revisar el flujo con los resultados y aplicar solamente mejoras que ahorren pasos. | Las fracciones tienen denominadores y casos pendientes. Umbral propuesto para el piloto: al menos seis avisos comprobados y seis destinos correctos de siete. |

## Referencias aplicadas

- [Hermes Agent](https://hermes-agent.nousresearch.com/docs/user-guide/features/cron). Separar horario y canal de entrega. Cortana usa Agenda para programar y Calendar como canal cuando el usuario confirma el envío.
- [n8n](https://docs.n8n.io/workflows/executions/). Mostrar etapas observables del flujo y preservar la identidad al reintentar.
- [Khoj](https://github.com/khoj-ai/khoj). Mantener un enlace concreto entre una tarea y el contexto que la acompaña. Aquí el cuaderno es el destino y la nota de reanudación es local.

## Integración y roles

Astra mantiene la especificación de Factory, Sol implementa el cambio acotado y Terra revisa la misma revisión. El registro conserva la aprobación por revisión. Usar las skills cortana-coordinacion y cortana-verificar y las pruebas existentes de Agenda, Google Calendar y Playwright/Edge. La primera fase amplía los contratos existentes con dos campos opcionales. Los bloques anteriores siguen siendo válidos. El alcance actual no requiere un orquestador externo ni migración destructiva de datos.

Para pasar a uso habitual, completar pruebas aisladas, activar el backend y comprobar con un cuaderno real cuyo enlace el usuario haya elegido. Si falla la autorización de NotebookLM, el vínculo de Agenda puede abrirse en la cuenta del usuario. El enlace del cuaderno y la autorización de Calendar tienen mecanismos separados. No enviar sesiones de prueba al calendario real durante la validación.
