# Dirección técnica · backlog

Actualizado: 2026-11-15. Todo lo siguiente es propuesta pendiente; ninguna función nueva se implementó en este encargo.

| ID | Entregable | Estado / dependencia | Criterio de aceptación |
|---|---|---|---|
| D01 | Especificar contrato mínimo del proveedor para extraer Ollama | Propuesto; Modelos y Calidad | Documento revisable con entrada, salida, errores, plazo, cancelación y traducción de truncamiento; ejemplos sintéticos de éxito, corte y fallo; conserva las variantes actuales de chat y la invalidación por memoria. Sin código en esta primera entrega. |
| D02 | Acordar reserva de archivos y orden de integración | Propuesto; áreas participantes | Una entrega declara ID, área, archivos exactos, revisión o hashes de partida, contrato, pruebas y reversión; Dirección registra reserva exclusiva antes de editar; ninguna reserva se solapa. |
| D03 | Integrar extracción de Ollama como único cambio funcional interno | Pendiente de D01–D02 y tarea autorizada | Modelos entrega módulo en su área; Dirección integra `src/app.cjs`; Calidad verifica regresiones con datos sintéticos, incluidos corte, errores e invalidación en vuelo. API y memoria conservan comportamiento. Prueba real se distingue de simulaciones y se coordina sin tocar recuerdos reales. |
| D04 | Reconciliar arquitectura y versión declarada | Pendiente de coordinación de documentos comunes | Arquitectura separa implementado de futuro y describe recorrido real; servidor, README y paquete declaran una versión coherente con la entrega verificada. |
| D05 | Elegir mejora siguiente a partir de mediciones comparables | Posterior al primer hito; Modelos, Interfaz y Calidad | Consultas sintéticas y condiciones documentadas, mediciones repetibles y criterio de mejora acordado antes de prometer velocidad; solo una ampliación integrada por vez. |

## D01 · primer entregable propuesto

Contrato a discutir: `generate({messages, signal, options})` devuelve texto y motivo de finalización normalizado; el servidor conserva sesiones, construcción de contexto, fuentes y medición del tiempo. El proveedor no recibe acceso a SQLite, permisos ni rutas personales. Definir explícitamente límite alcanzado, salida vacía, indisponibilidad y plazo excedido; no aceptar salida parcial como respuesta completa. Nombres y campos definitivos pendientes de acuerdo: esta firma es un borrador, no una interfaz existente.

## Mecanismo explícito contra colisiones · propuesta

1. Cada área prepara su entrega en su propio backlog, con archivos exactos y cambios de contrato. Dirección consulta esos registros en una tarea posterior; no hay sincronización automática ni mensajes enviados por este encargo.
2. Antes de editar, Dirección registra en su backlog la reserva `ID | área | archivos | revisión/hash inicial | estado`. Una ruta compartida tiene una sola reserva activa. Cambios de contrato o migración esperan acuerdo de las áreas consumidoras. No hay reservas activas en esta configuración.
3. El área vuelve a leer los archivos y compara la revisión inicial. Si cambiaron, suspende esa edición y coordina la reconciliación; no sobrescribe cambios ajenos. Una reserva es un acuerdo operativo, no un bloqueo técnico.
4. Entregar módulo, contrato, evidencia, límites y reversión. Calidad modifica sus pruebas; Dirección integra los archivos comunes. Cambios que requieran otra área se solicitan a su área propietaria.
5. Solo después de verificar la entrega se coordina una ventana de reinicio por Dirección. Registrar resultado y liberar la reserva; si falla, revertir únicamente los cambios de la entrega preservando datos locales y trabajo ajeno.

Secuencia sugerida: contrato → módulo Ollama → integración → regresión sintética → comprobación real coordinada → documentación coherente. Las siguientes etapas de memoria académica, voz/Android e integraciones conservan el orden propuesto en `docs/EQUIPO.md`; no se activan aquí.

## Entrega DIR-01 · 2026-11-15
Autorizada por el usuario en este chat. Reserva activa de Dirección: src/app.cjs (SHA256 inicial 673A189F099E46A208923D2A289C71B9BC8BD691F541F35FD8F6C0DC94423340), docs/CONTRATO-MOTOR.md y registros propios. Alcance: punto de sustitución del motor dentro del coordinador; no editar src/providers/ ni tests/. Extracción física pendiente de Modelos. Línea base: 17/17 pruebas aprobadas con permiso de conexiones locales; primer intento restringido bloqueó cinco casos HTTP con EACCES. Sin Git en esta carpeta; conservar copia técnica antes de editar.


DIR-01: preparación del contrato y punto de conexión completados; reserva liberada. Suite existente 17/17 aprobada. Prueba propia: node --test docs/areas/00-direccion/contrato-motor.test.cjs (corregida ruta de importación tras primer intento). D01 tiene contrato concreto; revisión interáreas pendiente. D03 sigue pendiente de módulo del área Modelos. Sin despliegue, reinicio ni prueba real. Copia técnica preservada y procedimiento de reversión en docs/CONTRATO-MOTOR.md.


## DIR-02 · 2026-11-15
Directrices emitidas en documento local; recepción por chats pendiente. D04: arquitectura y versión de paquete reconciliadas. D03 pendiente de MOD-01/QA-01. Próxima reserva de src/app.cjs corresponde a Dirección para integración tras entrega; no hay edición activa. Nuevos pendientes: semántica de reset entre pestañas e idempotencia de operaciones tras fallo de red. Se decide posponer instrumentación hasta separar proveedor. Reserva documental de DIR-02 liberada al verificar archivos.


2026-11-15: seis encargos enviados a chats existentes con autorización humana. Seguimiento pendiente de entregas; envío no equivale a finalización. Dirección integrará MOD-01 tras revisión y pruebas.


## DIR-03 · revisión e integración · 2026-11-15
Reserva activa exclusiva src/app.cjs, SHA256 AF412C093E0985F29E76B2BF2702BE658652B5B5FEC34EEB89EB2BBE558B1097. Módulo MOD-01 coincide con hash entregado y comprobador literal aprobado. Copia previa app-antes-DIR03.cjs. Cambio acotado: sustituir fábrica interna por import; preservar export, contrato y salud.


DIR-03: reserva liberada, integración MOD-01 verificada 42/42. D03 completada en código con simulaciones; prueba real pendiente. UI-01/QA-02 en corrección/revisión. D05 métricas espera cierre de estabilidad. Especificaciones MEM/VA/INT aceptadas documentalmente.


2026-11-15: ruta de objetivos documentada con ventanas orientativas, dependencias y aceptación. Revisar rango al cerrar cada hito; no convertir en fecha acordada. QA-02 recibido como evidencia del área, pendiente de revisión final y comprobación real/visual.


DIR-04: revisión sintética/visual básica/real aprobada; QA-02 y corrección aceptados. Pendientes lector de pantalla, zoom 200 % y aplicación a instancia habitual. MOD-02 y QA-03 en ejecución en áreas respectivas; integración de métricas pendiente. No se comprometieron fechas.


2026-11-15 · DIR-05: MOD-02/QA-03 completados y aceptados como instrumentación sintética (58/58). D05 sigue pendiente: construir y ejecutar ensayo real secuencial, registrar primera consulta/repeticiones y revisar calidad; después decidir una optimización. Sin benchmark iniciado.


DIR-06 en curso: piloto reproducible real (3 repeticiones/caso) con memoria efímera, tiempos monotónicos y métricas. Comprobaciones de salida heurísticas; no equivalen a calidad semántica aprobada. Resultado y decisión posteriores al cierre.


DIR-06 completado como piloto: datos y límites en RESULTADOS-DIR06.md. Corrección metodológica C con IDs/orden fijos separada del piloto original; no sobrescribir evidencia. Pendientes revisión por Modelos/Calidad y contrato experimental de entrega progresiva. No implementar streaming sin contrato y pruebas.


DIR-07: reserva exclusiva src/app.cjs para ruta experimental progresiva conforme CONTRATO-PROGRESIVO-v1.md. Copia app-antes-DIR07.cjs. Hash inicial 20973FB8155EFE852B51F2E24F5C64CE082F1346236B2E50AE3490706D470540. MOD-04/UI-03/QA-05 enviados, sin reinicios ni activación por defecto.


2026-11-15 · Auditoría de chats: MOD-04/UI-03/QA-05 pendientes, interrumpidos por uso de cuenta. DIR-07 conserva reserva de integración, código experimental sin aceptación. No declarar pruebas nuevas ejecutadas. Retomar con hashes actuales; preservar parciales e informes; probar después.


2026-11-15: reanudación de MOD-04/UI-03/QA-05 solicitada por usuario y despachada. Esperar entregas; si reaparece límite de uso, registrar bloqueo concreto. No asumir finalización por envío.


DIR07/08: reserva liberada. Prototipo integrado, 106/106 y verificación real/navegador aprobada, activado localmente con reversión documentada. Pendientes: lector/zoom, fronteras exactas de envelopes/backpressure y siguiente hito académico; no mezclar activación con certificación exhaustiva.


2026-11-15 · Investigación GitHub completada como primera selección documental; pendiente ensayo autorizado de un componente/versionado concreto y elección final. No instalar todos ni sustituir coordinador/memoria sin necesidad probada. Fuente REPOSITORIOS-CANDIDATOS-01.md.


2026-11-15 · Comparativa de cinco sistemas completada como investigación. Siguiente propuesta: concretar MEM-01 y contrato de capacidades antes de audio/móvil, usando patrones documentados sin sustituir núcleo. Implementación y cambios de ruta pendientes de siguiente entrega.


2026-11-15: MEM-02/QA-06/VA-02/UI-04 despachados. Dirección prepara integración HTTP después de estabilizar almacenamiento; voz evalúa motores sin integrar. Cierre: pruebas de migración/ámbito/olvido y ensayo de voz reproducible, luego revisión. No declarar capacidades activas por envío.


2026-11-15: revisión completa de entregas. MEM-02 requiere guarda de versiones antes de no-op; QA agrega regresión. Después HTTP/ámbito/UI aislados. Voz: escucha y criterio de calidad antes de nuevo ensayo; no ganador por velocidad.


2026-11-15: guarda de versiones resuelta y 16/16 repetidas por Dirección. Siguiente trabajo: contrato HTTP e integración académica aislada. Voz no integrada; esperar evaluación auditiva y criterios de precisión.


2026-11-15: reserva src/app.cjs/lanzador para integración académica solicitada por usuario. Copia app-antes-ACADEMICO.cjs. UI-05/QA-07 enviados; base habitual no migrada hasta aceptación sintética. Contrato CONTRATO-ACADEMICO-HTTP-v1.md.


DIR09 cerrado 2026-11-15: servidor, lanzador, migración y aceptación integrada verificados; 130/130. Pendiente evaluación académica real y voz.

2026-11-15 · LAB-01 entregado con línea base real 2/4. LAB-02 pendiente: corrección de estrategia y reserva; prompt docente pendiente de aplicación/prueba real. Ver laboratorio/RESULTADOS-01.md.

LAB-02 cerrado como evaluación, no como mejora: 2/4 práctica y 1/2 reserva. LAB-03 propuesto: extracción/verificación y nueva reserva. Evidencia laboratorio/RESULTADOS-02.md.

LAB-03: verificador 14/14 dentro de formato sintético; tres discrepancias offline bloqueadas. Pendiente nueva reserva y fuente real; no atribuir aciertos al modelo.

LAB-04 entregado: reserva 8/8, lector SARIF 11/11. Pendiente productor real de informes sobre fixture, integración posterior coordinada. Ver laboratorio/RESULTADOS-04.md.

LAB-05 cerrado: Bandit real B307/B324 antes, cero después, SARIF aceptados y 12/12. Pendiente integración de herramienta acotada. Ver laboratorio/RESULTADOS-05.md.

LAB-06 entregado experimental: 132/132 y UI. Próximo: revisar herramienta con área responsable y completar cancelación/concurrencia antes de promoción. Ver laboratorio/RESULTADOS-06.md.

LAB-07 implementado/verificado/activado: 148/148 y navegador, estado cancelación tras cierre. QA-08 final pendiente; siguiente propuesta retención/persistencia y nuevas evaluaciones antes de ampliar alcance.

LAB-08 cerrado: 159/159 y dos reinicios con recuperación de trabajos. QA-09 aceptado con límites. Próximo propuesto: archivo/exportación y paginación sin borrado automático; no ampliar permisos.

LAB-09 cerrado e integrado:172/172, QA-10/UI-07 revisados, navegador archivo/restauración/exportación. Retención/optimización almacenamiento pendientes como propuestas, no limpieza automática.

DOC-01 integrado:175/175 y respuestas reales sin corte en tres repeticiones+A04. Pendiente corpus y exactitud/pertinencia fuentes antes de declarar docencia fiable. Ver academico/RESULTADOS-DOC01.md.

CIR-01 entregado/activado:190/190 y prueba sin modelo, condiciones ideales y validación estricta. Futuro propuesto: evaluación de casos/selección de herramienta; mantener alcance acotado.

2026-11-16 · Gentle Dot revisado; plantilla propia incorporada, sin nuevo runtime. Propuesta GD-01: contrato e implementación de encargos sin duplicados según REVISION-GENTLE-DOT-01.md. Pendiente; no activar conectores, shell, Tauri o memoria compartida por esta revisión.

2026-11-16 · AG-01 prototipo de coordinador entregado, 6/6 propias y169/169 selección; ensayo Ollama sin informes válidos. AG-02 pendiente: causas de error y corpus real, luego integración coordinada/GD-01. No activar ni ampliar permisos con este resultado.

GD-01 (2026-11-16): integrado/activado211/211, API real un trabajo por clave, datos conservados. Pendiente gesto en navegador y recuperación cliente tras recarga. Tauri/resúmenes/AG-02/retención no cerrados.

2026-11-16 · Auditor independiente configurado y revisión DOCX/video cerrada documentalmente; primera revisión en curso. Revisar evidencia y reproducir hallazgos antes de coordinar correcciones. No incorporar stack/modelo comercial ni atribuir ahorro de tokens sin medición.

2026-11-16 · AUD-01 aplicado216/216: preservar sesiones activas y validar tamaño real NDJSON antes de commit. Pendiente revalidación independiente; próximos AG-02 y navegador GD-01, sin ampliar permisos.

2026-11-16 · AG-02 entregado: códigos/duración, esquema y modo compacto3/3 en ajuste;180/180 selección. Pendiente nueva reserva/cobertura y calidad de propuestas de prueba, sin activación. Formato de cierre Logros/Desafíos confirmado por usuario.

2026-11-16 · AG-03 seis casos nuevos evaluados,2/4 positivos y2/2 controles falsos en revisión Dirección; sin promoción, pendiente revisión Calidad. API OpenAI sigue opción futura documentada, no integración autorizada ni consumo.

2026-11-16 · Red/Blue: diseño y árbitro offline2/2 entregados, sin activar campaña. Pendientes calidad Blue, contrato de campaña y presupuesto API acordado. Ver docs/RED-BLUE-v1.md.

2026-11-16 · CAM-01 base y replay cerrados, sin integración. Prioridad siguiente Blue con evidencia y revisión de campañas/persistencia/cierre proveedor; ver PRIORIDADES-DESARROLLO.md. No autonomía o gasto nuevo.

2026-11-16 · SIGMA-01 probado offline6 eventos+condición inválida, pySigma2.1.0 aislado. Próximo: contrato evidencia/desconocido y campaña/revisión. Promptfoo ensayo posterior simulado; resto candidatos sin instalación. Ver REPOSITORIOS-RED-BLUE-02.md.

2026-11-16 · SIGMA-02 entregado en laboratorio:3estados/procedencia,192 Node+6 Python,10fixtures. Pendiente revisión final, integración tipada CAM y persistencia. No calidad libre AG-03 aceptada ni app activada.

2026-11-16 · SIGMA-03 base tipada persistente verificada196Node+6Python, demo real recuperada. Cierre independiente en curso; siguiente contrato HTTP/UI, mantener ámbito fijo y no generalizar calidad.
