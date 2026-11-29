# SIGMA-03 · campañas Blue persistentes

2026-11-16. Usuario solicita continuar y probar enfoques. Desarrollo de laboratorio, fuera de aplicación habitual; sin modelo, API, permisos nuevos o instalaciones.

## Enfoques contrastados

| Enfoque | Evidencia y utilidad | Límite |
|---|---|---|
| BlueEngine directo dentro de Python | Seis unittest verifican reglas, datos y fallos en RAM; adecuado para probar semántica | No ofrece por sí solo historial o ciclo de vida para servidor Node |
| Python fijo como proceso hijo de Node | Campaña real y pruebas de aborto/cierre; permite encapsular pySigma sin reescribirlo o embutir otro runtime | Coste de arranque, dependencias locales y necesidad de comprobar cierre |
| Gestor nuevo desde cero | Considerado como alternativa de diseño | Duplica persistencia/cancelación ya construidas; no se implementa ni se afirma probado |

Se elige proceso fijo + reutilización del gestor existente para integración experimental. No se midió una comparación estadística de rendimiento ni se ejecutó Python embebido en Node. La elección se basa en límites funcionales y evidencia de cancelación/recuperación, no en prometer mayor velocidad.

## Implementación

`gestor-blue.cjs` reutiliza gestor y almacén de laboratorio con ejecutor Blue fijo. Una campaña activa,100 no archivadas, resultados tipados blue-sigma/fixed-synthetic-events y jobId. Nueva base prevista `.local/blue-state/jobs.sqlite` separada de memoria e historial habituales, no abierta por la aplicación en esta entrega.

Tabla de marca blue_meta e identificador de formato impiden adoptar un archivo ajeno antes de abrirlo con el gestor. Archivo nuevo interrumpido antes de marcarse queda rechazado, sin adopción/reparación automática. El PID de Python se informa al gestor y persiste hasta close. Recovery conserva UUID/clave/resultado; running tras interrupción termina failed sin reintentar, o se bloquea si el hijo parece vivo. Identidad por PID es conservadora, no prueba criptográfica de proceso.

Misma clave de creación devuelve mismo encargo incluso después de reabrir/archivar. Sin clave todavía crea un encargo nuevo; cliente futuro debe preservarla. No se extiende promesa de idempotencia a un archivo restaurado/borrado o a gestores antiguos. Archivo conserva evidencias y no libera disco. No datos personales, conversaciones o credenciales.

Contrato: `docs/CONTRATO-BLUE-v2.md`. No cambia el formato de propuesta del modelo ni lo habilita como autoridad. CAM-01 genérico de texto se conserva; integrar fuentes tipadas distintas exige API/UI explícita, no empaquetar señales como si fueran inferencia del LLM.

## Evidencia

- Cuatro pruebas nuevas: campaña pySigma real y recuperación de resultado/clave tras cierre y archivo; cancelación real con PID del hijo persistido y ausencia del proceso tras wait; archivo ajeno conserva su tabla original; salida abrupta antes de ejecutar recupera failed/misma clave sin repetición.
- Siete pruebas conjuntas de gestor/adaptador aprobadas. Suite final principal y módulos de agentes/árbitro/campañas/Blue: **196/196 Node**, sin fallos/omisiones. Python **6/6** aparte. No repetición de todos los auxiliares216 del servidor; ese código no cambia.
- `demostrar-persistencia.cjs` ejecuta fixture real10/10, cierra gestor y reabre SQLite, recupera mismo ID/resultado al usar clave previa. Evidencia `resultado-sigma03.json`, persistent=true, tool=blue-sigma, modelCalls0. Datos de esa demo en `.local/blue-demo-state/jobs.sqlite`, no base habitual.

Repetir demostración desde Cortana:

    node docs/areas/00-direccion/agentes/sigma/demostrar-persistencia.cjs

Cada ejecución manual crea una campaña nueva de fixtures y sobrescribe su resumen de demo; no es orden de monitor continuo. No ejecutar para evaluar datos del equipo. Las pruebas automatizadas usan carpetas sintéticas temporales separadas y las retiran con ruta comprobada.

Revisión independiente de Calidad en `SIGMA-03-REVISION.md` leída:4/4 y tres rechazos adicionales sin modificar bases; aceptable como laboratorio acotado, con límites por PID/marca/ventanas de interrupción. Señaló etiqueta genérica de export heredado: Dirección la corrigió a blue-sigma/fixed-synthetic-events y repitió4/4 con aserción de tipo y ausencia de clave. Adenda independiente leída: observación de export cerrada por contraste de código/contrato/prueba final, sin otra ejecución por Calidad. No se reinició Cortana ni se migraron recuerdos o trabajos habituales. No nueva medición de calidad AG-03, de virus o vulnerabilidades reales.

## Logros

Evidencia Blue tipada y persistente, recuperación de encargo sin duplicar, rechazo de almacén ajeno y cancelación comprobada con proceso real.196 pruebas Node y6 Python aprobadas; demo local recuperada tras reapertura.

## Desafíos

Contrato HTTP/UI antes de activación habitual; límites por PID y archivos sin marca requieren revisión manual. Revisión independiente y adenda de export completadas en sus alcances. Persistencia no mejora razonamiento del agente ni resuelve falsas alarmas de AG-03.
