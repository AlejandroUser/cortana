# Dirección técnica · estado

Actualizado: 2026-11-15.

## Responsabilidad y alcance

Arquitectura, contratos entre módulos, secuencia de entregas e integración. Según `docs/EQUIPO.md`, esta área tiene asignados para futuros trabajos `src/app.cjs`, `package.json`, scripts de inicio y documentos comunes. Este encargo solo crea este estado y `BACKLOG.md`: no implementa ni modifica archivos compartidos.

## Diagnóstico observado

- `src/app.cjs` declara v0.3.1 y coordina HTTP, sesiones en RAM, contexto, memoria explícita y llamada directa a Ollama; usa por defecto `qwen3:4b-instruct`, `stream:false` y escucha en 127.0.0.1. No hay adaptador intercambiable separado.
- El contrato actual de chat recibe `message` y `session`; devuelve `session`, `reply`, `truncated`, `elapsedSeconds` y `sources`. La orden explícita de recordar devuelve además `saved` y sigue una rama sin generación. Los errores usan `{error}` y estado HTTP. Interfaz y pruebas dependen de estas variantes.
- La corrección, el olvido y el guardado invalidan sesiones; una respuesta en vuelo se descarta si cambia la versión de memoria. Esta garantía debe conservarse al separar módulos.
- `README.md` distingue aplicación funcional de diseños futuros. `docs/ARQUITECTURA.md` sigue como v0.1 con afirmaciones históricas de componentes no implementados; `package.json` declara 0.3.0 frente a 0.3.1 en servidor y README. Requieren reconciliación posterior, sin corregirlos aquí.
- `docs/REVISION-v031.md` registra 17 pruebas aprobadas y una respuesta real completa en 31,6 s; es evidencia previa, no una ejecución ni un benchmark nuevos. `tests/app.test.cjs` confirma casos con motor simulado, memoria temporal e invalidación en vuelo.
- Voz, Android remoto y conectores no están implementados en el recorrido inspeccionado. La latencia actual y disponibilidad del servicio no se comprobaron.

## Fuentes y límites

Leídos: `AGENTS.md`, `README.md`, `ESTADO.md`, `TAREAS.md` y `DECISIONES.md` de Mecatrónica; en Cortana: `docs/EQUIPO.md`, `README.md`, `docs/ARQUITECTURA.md`, `docs/USO-LOCAL.md`, `docs/REVISION-v031.md`, `src/app.cjs`, `public/app.js`, `tests/app.test.cjs`, `package.json` e `INICIAR-CORTANA.ps1`. Las notas antiguas no se toman como estado vigente. No se consultaron `data/` ni logs personales; no se iniciaron servicios ni ejecutaron pruebas.

## Próximo hito propuesto · pendiente de confirmación

Contrato mínimo del proveedor y separación de la llamada Ollama sin cambiar la API pública, el contexto ni las reglas de memoria. Primero acordar el contrato con Modelos y Calidad; después, en una tarea autorizada, integrar una sola entrega. No incluye streaming, modelos múltiples ni promesa de menor latencia.

Dependencias: Modelos propone módulo y contrato; Calidad define regresiones sintéticas; Interfaz confirma compatibilidad del chat. No hay fechas ni responsables individuales acordados. El procedimiento de reserva de archivos propuesto figura en `BACKLOG.md`; todavía no está activado como proceso de equipo.

## Entrega DIR-01 · 2026-11-15
El usuario autoriza ejecutar el plan y utilizar herramientas necesarias. Preparado contrato en docs/CONTRATO-MOTOR.md y punto de inyección provider.generate en src/app.cjs, con adaptador Ollama provisional dentro del mismo archivo. No se editaron archivos de Modelos, Interfaz, Memoria o Calidad. 17/17 pruebas existentes aprobadas antes y después. Prueba propia de contrato con base en memoria, sin motor real. No se reinició la instancia ni se consultó data/. La extracción física y revisión por Modelos/Calidad siguen pendientes. No se necesitan instalaciones ni cuentas para esta entrega.


## Dirección delegada y DIR-02 · 2026-11-15
Usuario autoriza continuar y tomar decisiones técnicas. Directrices concretas preparadas para seis áreas en DIRECTRICES-01.md; no enviadas ni iniciadas automáticamente. Prioridad: extracción Ollama, regresión y espera/recuperación de interfaz. Resto con entregas documentales acotadas. Arquitectura distingue implementación e historia; package.json alineado a 0.3.1. Sin cambios de aplicación en esta entrega. Pendiente recepción de entregas para integrar.


## Encargos enviados · 2026-11-15
Con confirmación del usuario en Dirección, enviados mediante herramienta de chats los seis encargos: MOD-01, QA-01, UI-01, MEM-01, VA-01 e INT-01. Herramienta confirmó los seis envíos sin error. Entregas y aceptación aún pendientes. No se crearon chats ni subagentes; prioridad de integración conserva Modelos/Calidad/Interfaz.


## Revisión DIR-03 · 2026-11-15
Seis entregas revisadas. MOD-01 integrado en código y QA-01 aceptado: 42/42 tras integración. MEM-01, VA-01 e INT-01 aceptados como especificaciones. UI-01 parcial: 3/3 auxiliares, corrección solicitada por estados obsoletos durante cambio de sesión; QA-02 encargado. Informe REVISION-ENTREGAS-01.md. Sin reinicio, prueba real ni cierre total del hito.


## Ruta de objetivos · 2026-11-15
Preparada RUTA-OBJETIVOS.md: horizonte orientativo de diez semanas con cuatro sesiones activas semanales como supuesto no confirmado. Texto estable, medición, memoria académica, voz PC, Android y una integración. Fechas y disponibilidad no comprometidas. QA-02 informa 50/50 sintéticas y UI corregida; revisión final de Dirección/visual/real pendientes. Próximo paso: cerrar texto antes de ampliar.


## DIR-04 · 2026-11-15
QA-02 y corrección UI aceptados para texto con límites. 50/50 repetidas, navegador sintético y consulta real aislada aprobados (32,9 s, no benchmark). Memoria personal intacta; instancias de ensayo cerradas. Pendientes lector real/zoom y aplicación coordinada a instancia habitual. MOD-02/QA-03 enviados: métricas opcionales numéricas sin logs de contenido ni benchmark. Evidencia VERIFICACION-DIR04.md.


## DIR-05 · 2026-11-15
MOD-02 y QA-03 aceptados tras inspección, hashes y repetición de 58/58 sin omisiones. Unidades contrastadas con documentación oficial. Métricas internas listas, no expuestas al navegador. Próximo paso: línea base real secuencial aislada; no ejecutada aquí. Sin cambio de parámetros/modelo ni reinicio. Informe REVISION-MOD02-QA03.md.


## DIR-06 · piloto en curso · 2026-11-15
Usuario autoriza seguir. Ensayo real secuencial aislado con tres casos sintéticos, tres repeticiones por caso y primera consulta separada (10 consultas). Se acota como piloto, menor que protocolo propuesto de cinco repeticiones; no benchmark estable. Código en medir-linea-base.cjs, métricas agregadas en linea-base-piloto.json. No se guardan respuestas ni recuerdos. Sin cambios de modelo/opciones ni instancia personal. Revisión final pendiente al terminar.


## DIR-06 · piloto finalizado · 2026-11-15
13 consultas reales aisladas, cero errores/cortes: saludo repetido mediana 0,85 s, plan 20,55 s, continuación con IDs variables 16,02 s. Control de contexto fijo: primera 15,42 s y siguientes 8,11/7,74 s. No es mejora de producto ni benchmark general. Informe RESULTADOS-DIR06.md y JSON sin contenido personal. Mantener modelo/opciones; siguiente diseño: entrega progresiva con medición al primer contenido y garantías de memoria. Sin reinicios ni instancia personal modificada.


DIR-06: enviados y confirmados encargos documentales MOD-03, QA-04 y UI-02 para revisión de evidencia/contrato progresivo; no se autoriza implementación de streaming por esos mensajes.


## Revisión de chats · 2026-11-15
Consultados los seis chats existentes y archivos. MOD-04, UI-03 y QA-05 interrumpidos por límite de uso de la cuenta: sus turnos terminaron failed, no entregas completas. Existen fuentes parciales ollama-stream.cjs, progressive.js y tests de stream; informes solo registran partida. DIR-07 añadió ruta experimental desactivada y 58/58 de regresión pasaron antes de esos cambios parciales; no extrapolar ese resultado al árbol actual. La prueba auxiliar verificar-DIR07.test.cjs quedó creada pero su ejecución no ocurrió: revisión automática de aprobación falló por límite de uso, no por riesgo. Memoria/VA/INT conservaron entregas documentales completadas y aceptadas. No se reactivaron chats ni se reinició/activó streaming. Próximo paso: retomar tres encargos desde sus archivos, completar integración y repetir suite/aceptación antes de activar.


## Reanudación solicitada · 2026-11-15
Usuario solicita que retomen los tres chats. Enviados y confirmados mensajes a Modelos MOD-04, Interfaz UI-03 y Calidad QA-05 para continuar desde parciales y verificar hashes. Sin activar streaming ni reiniciar. Entregas y aceptación pendientes.


## DIR08 · 2026-11-15
MOD-04/UI-03/QA-05 aceptados e integrados. 106/106 repetidas; navegador y dos consultas reales aisladas aprobados (parcial durante generación; otra muestra primer recibido 0,774 s/total 3,388 s, sin generalizar). Ruta estática integrada. Lanzador habilita progresivo en procesos nuevos, modo tradicional -SinProgresivo. Aplicado a instancia habitual y salud ready/streamingAvailable true; recargar página. Base existente conservada sin inspección/migración. Lector/zoom y cobertura exhaustiva pendientes. Informe VERIFICACION-DIR08.md.


## Investigación de repositorios · 2026-11-15
Usuario solicita investigar GitHub antes de continuar. Ocho candidatos revisados documentalmente, sin instalar/clonar/ejecutar ni conectar cuentas. Informe REPOSITORIOS-CANDIDATOS-01.md con fuentes, licencias y límites: voz local prioritaria para ensayo futuro, red/móvil y memoria semántica posteriores. No son elecciones confirmadas ni capacidades activas; no se cambia ruta por la lista.


## Proyectos similares · 2026-11-15
Investigación documental de Leon, Home Assistant Assist, OpenVoiceOS, Pipecat y Letta. Informe PROYECTOS-SIMILARES-01.md distingue hechos publicados/adaptaciones y límites. Propuestas: memoria por ámbito bajo demanda, capacidades deterministas y voz por etapas. Sin implementación, instalación, nuevas políticas de memoria o conexión de cuentas. Estado vigente de Cortana no modificado.


## Inicio académico y voz · 2026-11-15
Usuario confirma comenzar ambos puntos e instalaciones necesarias. Directriz docs/DIRECTRICES-MEMORIA-VOZ-01.md creada y verificada. Enviados MEM-02 (almacenamiento/migración opt-in), QA-06 (tests), VA-02 (comparativa local STT/TTS con modelos ligeros y fixtures sintéticos) y UI-04 (solo diseño). .local/ ignorado por control de versiones para herramientas/ensayos. Sin migrar data, reiniciar o integrar todavía. Entregas pendientes; autorización no cubre cuentas/compras/micrófono personal.


## Revisión académico/voz · 2026-11-15
Repetidas 120/120 y hashes MEM-02/QA-06 coincidentes. Corrección de guardas de esquema futuro solicitada a Memoria/Calidad antes de aceptación final. UI-04 aceptada como diseño. VA-02 ensayo ejecutado y agregados recalculados: faster más rápido en corpus sintético, ambos con errores críticos de unidades/números; no elegir motor ni integrar voz. Piper WAV generado, claridad sin escucha. Informe REVISION-MEMORIA-VOZ-01.md; sin migrar base habitual.


## Corrección académica revisada · 2026-11-15
Memoria y Calidad finalizaron guarda de versiones. Dirección inspeccionó supportedVersion y repitió tests/academic.test.cjs: 16/16, cero omisiones. Aceptación de almacenamiento MEM-02 corregido; falta integración de endpoints/contexto/UI antes de función habitual. Voz mantiene ensayo no aceptado para integración por precisión y escucha pendientes. No migración o reinicio.


## Memoria académica integrada · DIR09 · 2026-11-15
Por solicitud explícita «integra la memoria y ejecuta a cortana», se integran MEM-02, UI-05 y QA-07 con rutas HTTP, clasificación manual y contexto/historial separado por materia y tema. Dirección repite 130/130 pruebas, sin fallos ni omisiones, y verifica en navegador una materia, tema, recuerdo y consulta progresiva con datos sintéticos en base aislada. Migración habitual v1→v2 ejecutada: filas previas idénticas por huella en RAM, integridad SQLite y claves foráneas correctas; sin clasificación automática. Cortana reiniciada y abierta mediante lanzador: ready, streamingAvailable y academicAvailable true con qwen3:4b-instruct. Sin prueba nueva del razonamiento académico con modelo real ni voz integrada. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/VERIFICACION-DIR09.md. Próximo paso: uso del usuario y evaluación de recuperación; voz sigue pendiente por errores de precisión.

## Cortana Laboratorio v1 · 2026-11-15
Usuario autoriza comenzar la siguiente etapa. Dirección crea laboratorio de informes sintéticos en 02-proyectos/cortana/docs/areas/00-direccion/laboratorio: cuatro casos de práctica, dos reservados, runner local y evaluador. Línea base real qwen3:4b-instruct: 2/4 clasificaciones correctas, media estructural 65/100 (no precisión); dos alucinaciones EICAR. Sin casos reservados ejecutados. 130/130 regresiones y seis comprobaciones del evaluador aprobadas. Sin herramientas de sistema, datos personales, malware, red externa ni API de pago. Se modifica prompt docente en código para retirar límite de 120 palabras; no aplicado a instancia abierta para conservar conversación. Próximos pasos: corregir confusión de etiquetas, repetir práctica, evaluar reserva y probar/aplicar prompt docente. No aceptado para diagnóstico autónomo. Evidencia: laboratorio/RESULTADOS-01.md.

## Cortana LAB-02 · 2026-11-15
Continuación autorizada por usuario. Política de clasificación versionada, runner inicial conservado y hashes de política/corpus registrados. Evaluación real: práctica 2/4 (igual a línea base), primera reserva 1/2; explicaciones revisadas. Sin mejora de precisión demostrada; se rechaza promoción a diagnóstico autónomo. Seis comprobaciones del evaluador aprobadas y sintaxis correcta. No cambia aplicación estable ni datos personales. Reserva ya expuesta, requiere nuevos casos para próximos ajustes. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/laboratorio/RESULTADOS-02.md. Próximo paso propuesto: extracción estructurada y verificador determinista, ampliación de corpus; API todavía sin activar.

## Cortana LAB-03 · 2026-11-15
Usuario solicita mejorar resultados e investigar repositorios/apps/skills. Se investigan Promptfoo y su skill evals, garak, Sigma y Wazuh con fuentes primarias; sin instalaciones. Verificador determinista del formato sintético implementado en laboratorio de Dirección: 6/6 casos previos y 8/8 robustez, no reserva independiente. Reproducción offline bloquea tres categorías erróneas de seis respuestas lab-02. Mejora del verificador, no del modelo; no nuevas llamadas al modelo ni entrenamiento. Sin integración en app, diagnóstico real o cambios de permisos. Evidencia laboratorio/INVESTIGACION-LAB03.md, resultado-lab03.json y comparacion-lab03.json. Pendiente revisión independiente/nueva reserva, formato real y verificación de explicaciones.

## Cortana LAB-04 · 2026-11-15
Continuación e instalación autorizadas. Reserva nueva de ocho casos pasa 8/8 con SHA256 del verificador intacto; mismo autor, no evaluación externa. jsonschema 4.25.1 instalado en .local/lab-tools/python-packages, sin modificar entorno de voz ni app. Esquema oficial OASIS descargado. Lector SARIF de perfil limitado valida, resume y distingue fallo/desconocido sin ejecutar mensajes o fixes. Once comprobaciones aprobadas y ejemplo sintético leído. Sin nuevas llamadas al modelo, datos personales, análisis real o reinicio. Evidencia 02-proyectos/cortana/docs/areas/00-direccion/laboratorio/RESULTADOS-04.md. Próximo paso: generar SARIF con herramienta real sobre proyecto ficticio y revisar precisión antes de integrar.

## Cortana LAB-05 · 2026-11-15
Bandit 1.9.4 instalado aislado y ejecutado sobre dos fixtures Python, sin ejecutarlos. SARIF real antes: B307 eval y B324 MD5; después: cero hallazgos. Ambos válidos y aceptados tras soporte de nivel warning por defecto de SARIF en perfil acotado. Lector 12/12; runner compara hallazgos exactos y comprueba aceptación. Evidencia laboratorio/RESULTADOS-05.md y sarif/resultado-bandit.json. No detección de malware, aprendizaje del modelo o garantía de seguridad general; sin app habitual alterada ni datos personales. Próximo paso: contrato e integración de herramienta acotada.

## Cortana LAB-06 · 2026-11-15
Integración experimental de herramienta con comando /laboratorio seguridad, API autenticada y parámetros fijos. 132/132 pruebas finales aprobadas y navegador real verificado tras corregir contrato progresivo; resultado muestra 2→0 hallazgos con evidencia. Demo separada http://127.0.0.1:50074 con memoria efímera, abierta al usuario; instancia habitual no reiniciada. No análisis del equipo, APIs ni aprendizaje de parámetros. Contrato docs/CONTRATO-LABORATORIO-v1.md; evidencia laboratorio/RESULTADOS-06.md. Pendiente revisión de área de herramientas, aislamiento/cancelación/concurrencia entre procesos antes de ampliar alcance o activar instancia habitual.

## Cortana LAB-07 · 2026-11-15
Gestor de trabajos, panel UI-06, cancelación tras cierre real y carpetas UUID integrados. Dirección repite 148/148 incluyendo QA actual, pruebas de proceso real y dos gestores simultáneos; navegador confirma cancelado/completado separados. Activado en instancia habitual 4317 tras reinicio informado: ready/academic/securityLab/streaming true, conteo de recuerdos preservado. Encargo real del fixture completado 2→0, sin modelo. Demos cerradas. QA-08 final pendiente; sus tests ya repetidos por Dirección. Alcance solo fixtures, estado de trabajos no persistente, informes locales sin limpieza automática. Evidencia laboratorio/RESULTADOS-07.md. Próximo: cerrar revisión QA y definir retención/persistencia antes de ampliar herramientas.

## Cortana LAB-08 · 2026-11-15
Historial de laboratorio persistente separado en .local/lab-state/jobs.sqlite, sin mensajes/credenciales/recuerdos personales. Terminales restaurados sin ejecutar, interrumpidos failed y bloqueo conservador por PID vivo; sin limpieza automática. Dirección repite 159/159 y acepta QA-09 acotado 6/6. Dos trabajos previos preservados al activar; encargo nuevo completado conserva ID/resultado tras segundo reinicio real. ready y conteo de recuerdos preservados. Evidencia laboratorio/RESULTADOS-08.md. QA-08 cerrado. Pendiente política de retención/archivo y paginación antes de llegar a cien registros persistentes; no ampliar alcance por esta entrega.

## Cortana LAB-09 · 2026-11-15
Archivo reversible, restauración, exportación JSON manual y paginación integrados/activados en 4317. 172/172 pruebas finales, QA-10 revisado y UI-07 aceptada. Navegador con23 fixtures verifica páginas20+3, archivo/restauración del mismoID y descarga real validada. Tres IDs previos y conteo de recuerdos conservados tras reinicio; demo cerrada. Archivo persiste sin borrar SARIF ni liberar disco; cupo100 ahora no archivados. Exporta solo resumen fijo, no sanitizador arbitrario. Evidencia laboratorio/RESULTADOS-09.md. Plazo de retención y escalabilidad de almacenamiento siguen pendientes; no nuevas APIs/cuentas/permisos.

## Cortana DOC-01 · 2026-11-15
Retomada calidad docente: evaluación real aislada tres preguntas antes/después y un caso nuevo. Cortes2/3→0/3; A02 corriente/potencia y A04serie correctos, texto simple. Persisten reservas en A01 redacción/no linealidad y A03 cobertura de fuente. Instrucciones diferenciadas puntual/lección y referencia estática OpenStax revisada; no Internet de Cortana ni cambio de modelo/parámetros.175/175 regresiones. Calidad revisó con límites; aplicado4317 tras reinicio informado, recuerdos y trabajos conservados por conteo. Evidencia academico/RESULTADOS-DOC01.md. No calidad docente general aprobada ni aprendizaje del modelo; pendiente corpus ampliado y verificación de fuentes/cálculos.

## Cortana CIR-01 · 2026-11-16
Segundo brazo de cálculo determinista de resistencias ideales serie/paralelo implementado e iniciado en4317. Comandos /circuito con V y R explícitos; resultados/unidades/balances numéricos, sin modelo o memoria automática. QA-12/Integraciones/UI-08 revisados;190/190 regresiones y navegador sin motor. Corregidos footer0s y errores visibles mediante JSON para comandos. Instancia habitual estaba apagada: iniciada sin matar procesos; filas de memoria/trabajos e integridad preservadas. Alcance no incluye lámparas/mixtos/montajes reales. Evidencia academico/RESULTADOS-CIR01.md y CIR01-smoke.json. Próximo propuesto: ejercicios variados y uso real antes de selección automática de herramientas.

## Cortana · revisión Gentle Dot · 2026-11-16
Revisados repositorio, diseño/licencia y transcripción completa del video facilitado por usuario. Referencia de código fijada a f97d56d884b1d3c178f415b95d486464e7b220bf; sin ejecución de Gentle Dot ni auditoría completa. Incorporada plantilla propia de entregas verificables. Identificada brecha de deduplicación durable al crear encargos; contrato y aceptación propuestos, todavía sin implementar. Se conservan Ollama/SQLite y permisos actuales; sin instalaciones, reinicios, cuentas o llamadas API de modelos. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/REVISION-GENTLE-DOT-01.md. Próximo propuesto: acordar e implementar protección contra encargos duplicados antes de ampliar herramientas.

## Cortana AG-01 · 2026-11-16
Usuario solicita especialistas dedicados con Cortana como coordinadora y autoriza continuar. Creado prototipo aislado de revisión de código y seguridad defensiva sobre texto ficticio, con mismo modelo por perfiles y sin herramientas/escritura/memoria. Seis pruebas de coordinación y selección de regresión 169/169 aprobadas. Ensayo real con Ollama: ambos perfiles sin informe válido; causa detallada no discriminada, no mejora de calidad demostrada. No integrado ni activado en interfaz habitual; sin reinicio ni instalaciones. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/agentes/RESULTADOS-AG01.md. Próximo propuesto: diagnóstico no sensible por etapa, formato estructurado y evaluación real antes de integración/GD-01.

## Cortana GD-01 · 2026-11-16
Protección de encargos duplicados integrada/activada4317, con clave UUID durable, confirmación manual y guarda de servidor compatible. Suite final211/211, revisión independiente Calidad y cliente aceptadas con límites. Reinicio coordinado sin análisis activos; integridad y conteos de recuerdos/trabajos preservados. Ensayo habitual: dos POST y confirmación, un ID/un nuevo trabajo ficticio, Bandit2→0 y modelo0. Interfaz probada en DOM simulado, navegador pendiente; recargar pierde clave pendiente del cliente. Sin nuevos permisos/dependencias. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/RESULTADOS-GD01.md. Próximos pendientes: gesto en navegador, AG-02 y política de retención; escritorio/resúmenes siguen propuestas.

## Cortana · auditor independiente y nueva revisión · 2026-11-16
Leídos DOCX aportado (319 párrafos no vacíos, sin modificarlo) y transcripción completa del tutorial UoS_LP-PCG8; contrastados repositorios y tarifas oficiales. Incorporadas observaciones de contexto mínimo/SDD y errores aritméticos de costo Haiku/caché; modelo comercial B2B y previsiones siguen hipótesis, no decisiones ni presupuesto. Usuario confirma crear chat independiente con revisiones diarias. Chat[identificador local omitido] creado sin reenviar conversación; automatización auditor-a-diaria-de-cortana ACTIVE diaria09:00 Bogotá, horario inicial elegido. Revisión inicial despachada y progreso confirmado, todavía sin cierre aceptado. Alcance: lectura técnica y reproducciones puras, solo informes propios; sin datos personales, cambios, servicios o API. Contexto separado no garantiza vacío por pasada ni sandbox de permisos. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/REVISION-ECOSISTEMA-AUDITOR-01.md y docs/AUDITOR-INDEPENDIENTE.md. Sin reinicio o instalación; pendientes primeros hallazgos, AG-02 y navegador GD-01.

## Cortana AUD-01 · 2026-11-16
Revisado informe inicial del auditor: AI-001 exclusión de sesiones activas y AI-002 límites serializados de salida progresiva. Dirección corrige servidor: no expulsa ocupadas, rechaza nuevas429 al cupo; valida línea/cuerpo JSON y terminal antes de commit. Cinco pruebas nuevas con servidor/lector reales y modelo simulado;216/216 regresiones. Aplicado4317 con reinicio coordinado, cero análisis activos y conteos/integridad preservados. Sin nueva llamada modelo, navegador o permisos. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/RESULTADOS-AUD01.md. Revalidación independiente pendiente; AG-02, navegador GD-01 y retención siguen abiertos.

## Cortana AG-02 · 2026-11-16
Diagnóstico por especialista con códigos no sensibles/duración. Intento proveedor habitual:TIMEOUT25s. Adaptador experimental Ollama estructurado y modo compacto, sin modificar producción. Tanda inicial2/3 informes válidos con truncamiento y control señalado sin evidencia suficiente; compacto3/3 válidos, eval/lista vacía identificados y control sin hallazgos, tiempos7,297/6,290/2,052s. Casos de ajuste, no reserva independiente ni mejora general acreditada; narrativas/pruebas aún débiles. Selección180/180 (tests principales+11 de agentes), no repetición de216 auxiliares AUD-01. Sin reinicio/API de pago/dependencias/datos personales; siete intentos locales. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/agentes/RESULTADOS-AG02.md. Próximo: congelar variante y evaluar corpus nuevo independiente antes de activar. Preferencia confirmada: cerrar entregas con Logros y Desafíos.

## Cortana AG-03 y API futura · 2026-11-16
Seis casos nuevos preparados por Calidad con oráculos previos, variante AG-02 congelada por SHA256 y una llamada Ollama por caso, sin ajustes/repeticiones. Seis formatos admitidos; revisión semántica Dirección:2/4 positivos detectados,2/5 defectos cubiertos y2/2 controles con falsas alarmas; R03 ubicación pertinente pero mecanismo incorrecto no aceptado. Reserva expuesta, no usar como nueva tras ajustar. Producción sin cambios/reinicio; no modelo o cuenta/API nuevos. Documentada API OpenAI opcional futura con proveedor intercambiable, facturación separada y presupuesto/datos pendientes, sin activación. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/agentes/RESULTADOS-AG03.md y docs/OPENAI-FUTURO.md. Mantener especialistas fuera de app; revisión semántica Calidad solicitada, pendiente cierre. Logros: medición nueva y límites visibles. Desafíos: diagnóstico/controles insuficientes y comparación independiente de modelo.

Cierre AG-03 2026-11-16: Calidad confirma calificación2/4 positivos,2/5 defectos y2/2 controles falsos. No promoción. Ver AG-03-REVISION.md.

## Cortana · Red Blue y presupuesto · 2026-11-16
Usuario solicita estructurar Red/Blue, explicar mejora y estimar API mensual. Definidos coordinador, Red de casos sintéticos, Blue de diagnóstico y árbitro con oráculos/revisión, sin campañas activas o permisos nuevos. Añadido árbitro offline y adjudicación AG-03 de revisión previa:6 formatos,2/4 positivos,2/5 defectos,2/2 controles falsos,4 hallazgos no sustentados; dos pruebas nuevas aprobadas. Tarifas oficiales Standard verificadas; ejemplo3 llamadas/ciclo de4k entrada+1k salida facturable cada una,2sol+1astra:0,126USD/ciclo;100/300/1000 ciclos=16,38/49,14/163,80USD con30% reserva. Propuesto20–50USD mes inicial, no presupuesto acordado ni gasto activado. Sin llamadas/modelos/red de laboratorio, instalaciones o reinicio. Evidencia: 02-proyectos/cortana/docs/RED-BLUE-v1.md y resultado-arbitro-ag03.json. Logros: estructura y medición concreta. Desafíos: fiabilidad Blue, modelo/presupuesto/política de datos y consumo real antes de conectar.

## Cortana CAM-01 y prioridades · 2026-11-16
Usuario delega establecer prioridades y continuar. Orden técnico: fiabilidad/controles, campañas acotadas, Blue apoyado en evidencia, comparación de motores/API con presupuesto y datos acordados, interfaz/capacidades personales; autonomía general posterior. Implementado gestor offline de campañas con máximo6 revisiones, clave+contenido contra duplicados en RAM, cancelación pendiente hasta resolución de review y parada por informe inválido. Replay AG-03 completo sin modelo/API, métricas previas conservadas. Selección189/189 y siete pruebas del módulo final aprobadas; no repetición de216 auxiliares de servidor. Sin integración/reinicio/dependencias/permisos nuevos. Persistencia y cierre físico de proveedor real no acreditados. Evidencia: 02-proyectos/cortana/docs/PRIORIDADES-DESARROLLO.md y docs/areas/00-direccion/agentes/RESULTADOS-CAM01.md. Logros: base medible y límites explícitos. Desafíos: calidad Blue, revisión/integración y persistencia.

## Cortana · repositorios Red/Blue y SIGMA-01 · 2026-11-16
Usuario autoriza investigar e instalar herramientas necesarias. Comparados seis repositorios con commits/metadatos: pySigma/Sigma para Blue; Promptfoo próximo candidato evaluación; PyRIT arquitectura Red; garak alternativa; Atomic/Caldera futura VM. Instalado pySigma2.1.0 y14 dependencias en .local/blue-tools/python-packages desde PyPI con wheels, sin alterar paquetes del entorno de voz. Ensayo propio matcher real:6/6 eventos ficticios correctos y condición inválida SigmaConditionError; cero eventos reales, modelos/API o reinicio. No se instala skill global/framework Red/C2. Evidencia: 02-proyectos/cortana/docs/areas/00-direccion/REPOSITORIOS-RED-BLUE-02.md y agentes/sigma/resultado-sigma01.json; versiones/procedencia registradas. Logros: referencia técnica y base Blue comprobada. Desafíos: integración/revisión, campos incompletos y calidad Blue siguen pendientes; coincidencia de regla no prueba bloqueo o infección.

## Cortana SIGMA-02 · 2026-11-16
Implementado Blue de perfil fijo con match/no_match/unknown, procedencia por regla/versión y campaña Node→Python→pySigma. Diez fixtures:2match2no_match6unknown, todos esperados. Selección192/192 Node y6/6 Python aprobadas; sin repetir216 auxiliares servidor. Corregido aborto prematuro del adaptador inicial: ahora espera close del hijo y pipes;3 pruebas de integración. Calidad revisa versión final tras reproducir defecto inicial. Sin modelo/API/eventos personales, instalaciones o reinicio; todavía fuera de app habitual. Evidencia: 02-proyectos/cortana/docs/CONTRATO-BLUE-v1.md y docs/areas/00-direccion/agentes/sigma/RESULTADOS-SIGMA02.md. Logros: distingue falta de datos de ausencia de coincidencia y mantiene trazabilidad. Desafíos: revisión final, CAM/HTTP/UI/persistencia y nueva evaluación antes de activar.

SIGMA-02 revisión final cerrada2026-11-16: adenda Calidad acepta tres estados/procedencia/cierre. Pendientes CAM/UI/persistencia y nuevo corpus.

## Cortana SIGMA-03 · 2026-11-16
Contrastados BlueEngine directo en Python y ejecución de proceso fijo desde Node; elegido proceso aislado para integración y gestor existente reutilizado, sin duplicar planificador. Base Blue separada con marca de tipo, límite1activo/100noarchivados, UUID durable, PID persistido y recuperación sin reejecutar; archivos ajenos rechazados sin mutar. Cuatro pruebas nuevas, suite196/196 Node +6/6 Python. Demo real10/10 en base experimental propia, misma clave recupera ID/resultado después de cierre/reapertura. Sin API/modelos/instalaciones/reinicio o datos personales. Calidad repite4/4, cierre de revisión en curso. Evidencia: 02-proyectos/cortana/docs/CONTRATO-BLUE-v2.md y docs/areas/00-direccion/agentes/sigma/RESULTADOS-SIGMA03.md. Logros: campaña tipada persistente y cancelación real. Desafíos: revisión final/API/UI y calidad libre AG-03; no activar por persistencia sola.

SIGMA-03 Calidad acepta laboratorio acotado; export wrapper corregido a tipo Blue y4/4 repetidas. Adenda de lectura solicitada; integración habitual pendiente.

Cierre SIGMA-03: adenda export leída, observación5 resuelta. Sin bloqueo de revisión para laboratorio; HTTP/UI pendientes.

## Cortana BLUE-04 · 2026-11-16
Campañas Blue integradas/activadas en interfaz4317 con alcance fijo ficticio, API/token/origen, historial separado, creación por clave, consulta/cancelación/archivo/restauración/export.245/245 integrada y8/8 repetidas tras avisosUI; navegador aislado comprueba2/2/6 y archivo/restauración/evidencia. Descarga navegador rechazada/no confirmada, sin alternativa; HTTP/DOMexport aprobados antes. ChatsUI/QA interrumpidos por límites; Dirección completa cambiosfinales coordinados sin atribuirlesrevisiónindependiente. Reinicio habitual conconteos/integridad memoria/lab/Blue preservados; campañarealfixture unID/unregistro, modelo0. Evidencia docs/areas/00-direccion/RESULTADOS-BLUE04.md y BLUE04-panel.jpg. Logros: primerpanelBlueactivo. Desafíos: descarga visual, claveRAM, retención y calidadAG03. Usuario pidió primero cerrar esto y luego revisar brief: integración completada antes de leerlo.

## Optimización del desarrollo · 2026-11-16
Petición usuario de reservar Codex para trabajo complejo: implementado ejecutor determinista scripts/verificar.cjs y skill local .agents/skills/cortana-verificar.248/248 Node+6/6 Python, modelo0; skill validada. Informe OPTIMIZACION-01.md en Dirección. Node directo funciona, npm ausente en esta terminal. Aider/Continue/Biome candidatos, no instalados; Antigravity no conectado. Cuota/ahorro sin medición, AG03 no promovido. Próximo versiones locales y piloto acotado.


## Optimización 02 · 2026-11-16
Autorización usuario de continuar priorizando ahorro: Git local parcial basef34d8de, rama optimizacion-local, sin remoto/publicación; exclusiones y restauración aislada de app con hash normalizado comprobadas. Resumen scripts/estado-trabajo.cjs, piloto Ollama extracción fija3/3,11024ms,225entrada/27salida locales; no mide ahorro Codex ni habilita edición autónoma. Sin instalaciones nuevas/reinicio/API. Evidencia OPTIMIZACION-02.md en Dirección. Pendiente evaluación documental independiente y medición de retrabajo.


## Medición de optimización · 2026-11-16
Medición solicitada: misma ejecución254/254 compara logs completos18759caracteres con stdout515, reducción97,25% de salida, no de tokens/cuota.8102ms, modelo0 desdeejecutor. Uso cuenta300min20→21%,10080min19→19%; sin atribución exclusiva ni línea base de tareas. Evidencia MEDICION-AHORRO-01.md y .local/optimization/measurement-2026-11-16T19-36-37-085Z.json. Próximo registrar tareas comparables/retrabajo sin duplicar ejecuciones.


## Repositorios de ahorro · 2026-11-16
RTK,ContextMode,Aider,TokenEconomizer contrastados con fuentes primarias/revisiones; sin instalar plugins, copiar código o importar sesiones. Implementada consulta literal acotada de logs con conteo/truncamiento,5 casos nuevos,extended80/80. Informe REPOSITORIOS-AHORRO-01.md.97,25% previo sigue siendo salida de pruebas, no cuota. Próximo medir diagnóstico/retrabajo en tareas reales, sin muestras artificiales.


## Flujo de optimización operativo · 2026-11-16
Usuario pide enfoque en objetivo: sin investigación/instalaciones nuevas, vinculadas verificaciones a huella de fuentes antes/después y resumen por grupo.260/260 aprobadas,139fuentes estables, coincidencia confirmada; dependencias/configuración externa no cubiertas. Corrida19-46-22-055Z;OPTIMIZACION-02.md adenda. Usar ahora flujo en entregas reales, no repetir por rutina; ahorro total/retrabajo siguen por medir.


## Trabajo diario simplificado · 2026-11-16
Implementados jornada.cjs resumen/iniciar/cerrar y resumen estado breve en un JSON; registros locales metadatos sin mensajes. Primera tarea real mide solo validación:20.966ms transcurridos,0correcciones declaradas;extended82/82,6956ms. No cuota atribuida, no nuevo modelo/API/reinicio. Guía FLUJO-DIARIO.md; comenzar próximas tareas antes del tramo medido y registrar resultados incluyendo fallos. No generar informes largos por tarea.


## Respuestas01 y auditor Claude · 2026-11-16
Evaluación HTTP aislada6casos con memoria ficticia:4aceptadas,1parcial,1fallida;105485ms de consultas. Ajuste de estilo no corrige2casos en repetición expuesta y se revierte exactamente;8llamadas Ollama totales,0API, sin reinicio/datos habituales. Core173/173 aprobado para candidato no promovido. Jornada80db68da cerrada bloqueada para mejora de calidad,2correcciones declaradas; diagnóstico/investigación completados. Claude viable como segunda perspectiva, usuario sin acceso; fuentes/modalidades y encargo listo en AUDITOR-CLAUDE-01.md, sin conexión. Siguiente ensayo estructurado/coherencia con casos nuevos, no añadir prompts indefinidamente.


## IA delictiva y defensas · 2026-11-16
Investigación solicitada de noticias/fuentes primarias DOJ2026,Anthropic2026/2025,FBI2024; fechas, atribuciones y acusaciones diferenciadas. Informe IA-DELICTIVA-DEFENSAS-01.md: prioridad propuesta fidelidad de alcance y piloto manual antiestafas con controles, no detector de autoríaIA. Sin implementación/escaneo/conexión/instalación ni gasto. Cortana aún no monitoriza correo,voz,equipo y Blue siguefixtures.


## Revisión Claude contrastada · 2026-11-16
DOCX usuario leído sin modificar. Confirmada hipótesisT1 sinmodelo: Brisa seleccionada por ficticio en seguridad y con en lección; memory.relevant usa subcadenas/términos comunes. No demuestra causalidad. Evaluador Dirección registra sources/session/academicScope en próximas corridas, sin rellenar historia. Diagnóstico propio y sintaxis aprobados; memoria/producción intactas. Evidencia CONTRASTE-CLAUDE-01.md. Prioridad propuesta contrato/pruebas recuperación con Memoria/Calidad antes de modelos/prompts; corpus nuevo sin pistas y tolerancia docente explícita.


## REC01 activo · 2026-11-16
Usuario pide prioridades y continuar. Dirección coordina con Memoria y corrige solo relevant: palabras completas/stopwords, proyecto identificado requiere scope explícito y consultas generales acotadas.266/266,3seleccionesBrisaajenas eliminadas y2pertinentes conservadas,HTTPsimulado. Activado4317ready/integridad/conteosconservados,Blueactivo,0modelos/API. Evidencia RESULTADOS-REC01.md/REC01-activacion.json. Próximo calidad semántica con casos nuevos y fuentes; luego pilotoantiestafas,Claude segunda revisión. No ahorrocuotani mejorasemántica aún demostrados;pronombres/sinónimos/nombrescortoslimitados.


## RESP02 y definicionesBlue · 2026-11-16
Seis preguntas nuevas sin pistas con fuentes/contexto exacto:2aceptadas,3parciales,1fallida;103079ms,6Ollama,0API. Memoria fuenteFaro soloen2consultas pertinentes. Limitaciones persisten en plan,autodescripción,extensión y alcanceBlue. Implementado/activado comando /blue significado match|no_match|unknown de definición fija sin modelo/análisis/historial.269/269,smoke4317,ready e integridad/conteosconservados. Evidencia RESPUESTAS-02.md/RESP02-activacion.json. No mejora semántica general acreditada ni ahorrocuota. Próximo respuesta estructurada/validación separada;pilotoantiestafasaúnpendiente.


## Organización por demanda y planes · 2026-11-16
Usuario autoriza reorganizar solo si útil o continuar. EQUIPO.md mantiene7áreas/propiedad y adopta una entrega por demanda; no nuevoschats/apps/automatizaciones/permisos. Ensayo2planes estructurados conqwenlocal:JSON2/2,contenido0/2 aceptado,umbral térmico inventado e igualdadtiempos injustificada.53659ms,2llamadaslocales,0API. Validador1/1focalizado,producciónsin cambios. Evidencia PLANES-ESTRUCTURADOS-01.md; no promover por estructura. Siguiente confirmar requisitos/recursos y comparación controlada de calidad antes de cambiar motor.


## PLAN02 activo · 2026-11-16
Pendientes de planificación: implementado /plan comparar con campos tipados de usuario; si faltan datos/pendientes devuelve cero pasos, completo solo borrador no verificado/ejecutable. No valida verdad/viabilidad ni corrige planificación libre.274/274,smoke4317,readyintegridadconteosconservados,0modelo/API/instalaciones. Evidencia RESULTADOS-PLAN02.md/PLAN02-activacion.json. Próximo utilidad independiente y docencia/plan libre;antiestafasaúnpendiente. Sin ahorrocuotaatribuido.


## ANTI01 e informe general · 2026-11-16
Activa revisión manual /revisar mensaje: reglasliterales+dominioURL, sin red/IA/acciones/historial; fraude/autoríaindeterminados incluso sinindicadores. Corpus7sintéticos y4tests nuevos,278/278globales,smoke4317readyintegridadconteosconservados. Guía USO-LOCAL y CONTRATO-REVISION-MENSAJE-v1.md. Informe INFORME-GENERAL-2026-11-16.md en Dirección compara antes/ahora y hitos futuros. No monitorcorreo/voz/equipo, sin API/instalaciones; preguntaslibres siguenlimitadas y ahorrocuota no demostrado. Próximo utilidad/errores con revisión independiente, no autonomía nueva.


## Plan integrado tras dos DOCX Claude · 2026-11-16
Leídos originales desarrollo/BlueRed sin modificar. Contrastados con REC01/trazabilidad/planesJSONrechazados/278tests históricos y fuentes primariasNIST/FIRST/OSV/KEV. Plan propuesto PLAN-INTEGRADO-CLAUDE-02.md con10pasos, responsablesporárea, dependencias ycierres. Próximo propuesto: modeloamenazas/inventariotécnicomínimo y diseño evaluación; seguridadapp antes de colector/Blue real/Purple. Sin implementar fases, instalar, escanear, nuevas pruebas o ampliar permisos. EstadísticaNVDsecundaria no adoptada; separaciónprocesos no equivale aislamiento. Propuestas de Claude noautorizanacciones.


## BASE01: paso1 y diseño2 · 2026-11-16
Inventario software mínimo observado+16SHA y listeners4317/11434loopback; MODELO-AMENAZAS-01.md conactivos/fronteras/propietarios/10escenarios y huecos, no auditoría. Batería16casos8ajuste8reserva/4familias conoráculos separados y diseño de ejecución/reintento. Consistencia/negativoduplicados,16fuentesRAM y16hashes comprobados;0IA/APIexterna,sinproducción/datos/reinicio. Evidencia ENTREGA-BASE01.md/evaluacion-v1/MANIFIESTO.json. CorpusDirección noindependiente, privacidadOS/ACL/backupnoverificados. Próximo runner simulado y verificador deextensión antespiloto.


## SIM01 runner simulado · 2026-11-16
Runner HTTPefímero con proveedor fijo ySQLiteRAMporintento,oráculosfuera depayload,presupuesto/deadlines,fuentes/cambiosdeestado ycancelaciónesperaasentamiento. Verificadorextensión yúnicoreintentoopcionales conservansalidas/fallos.8/8tests focalizadas;demo8invocacionessimuladas,2fallosextensiónobservados,0IA/API,semánticanovaluada. Corpus16yhashesintactos. Evidencia evaluacion-v1/RESULTADOS-SIM01.md. Producción sin cambios/reinicio. Siguiente revisión independiente/adaptadorlocalconcancelación real ycomparaciónA/B antespiloto;no transferir garantías delsímulador.


## Dirección de producto confirmada · 2026-11-16
Usuario prioriza Cortana como brazo derecho para día a día en PC y ciberseguridad; tutoría es apoyo. Servicio existente4317 comprobado ready=true,qwen3:4b-instruct,Blue/labactivos,sinreinicio. Orden de apertura de navegador rechazada por política; enlace entregado sin reintentar. No nuevas cuentas/APIs/lecturas personales o acciones del sistema. Agenda,correo,controlPCymonitorreal siguenpendientes; definir utilidad operativa acotada antes de ampliación.



## Agenda local · 2026-11-16

Agenda con fecha/hora de Bogotá y avisos mientras la página está abierta; temario convertido en encargo revisable para copiar y abrir en otra IA. Activada en el servidor local. Ver docs/AGENDA-v1.md. Pendientes: validación visual con el usuario, notificación real y futura importación del plan. Sin garantía con PC apagado.


## Atajo y Android · 2026-11-16

Ctrl+Alt+C registrado en esta sesión; activar de nuevo tras reiniciar Windows mediante ACTIVAR-ATAJO.ps1 o el lanzador habitual. Actividades futuras permiten preparar borrador en Google Calendar; el usuario debe guardarlo, configurar el aviso y comprobarlo en Android. No hay sincronización automática. 293 pruebas aprobadas, registro/parada/registro único del atajo comprobados; apertura por pulsación y aviso real pendientes. Ver docs/ATAJO-Y-CELULAR.md.


## OAuth Google preparado · 2026-11-16

Flujo de escritorio PKCE y tokens DPAPI preparado y probado; aún sin credenciales ni cuenta autorizada. Usuario necesita crear proyecto, habilitar Calendar API y guardar cliente de escritorio en .local/google/client.json. Ejecutar CONECTAR-GOOGLE.ps1 después. No crea calendarios/eventos ni sincroniza todavía. Guía docs/GOOGLE-OAUTH.md. Atajo confirmado funcional por el usuario.


## OAuth Google · configuración web · 2026-11-16
Google Calendar API habilitada y registro OAuth creado, confirmados en consola. Cliente Cortana PC de escritorio creado; cliente guardado en .local/google/client.json, validado sin imprimir secretos. Una cuenta propia añadida como usuario de prueba; alcance calendar.app.created declarado. No tokens guardados todavía. Autorización local iniciada, pendiente de consentimiento en navegador habitual; enlace temporal no se registra aquí. Sin calendarios/eventos creados ni sincronización. Evidencia visual sin secreto: docs/areas/00-direccion/GOOGLE-oauth-configurado.jpg.



## OAuth autorizado · 2026-11-16
Usuario completó consentimiento. Proceso de autorización terminó correctamente; tokens guardados con DPAPI CurrentUser. Verificación local sin revelar contenido: descifrado correcto, alcance calendar.app.created, refresh token presente y access token no vencido al verificar. Cliente y tokens excluidos de Git. No se han creado calendarios/eventos ni probado Calendar API o recepción Android; la sincronización sigue pendiente. No registrar URL de retorno, códigos o tokens.



## Agenda Google y diseño · 2026-11-16

Calendario Google Cortana creado y existencia remota comprobada. Envío explícito desde cada actividad futura; repetir actualiza, no hay sincronización de eliminaciones/completado. Recargar página. 303 pruebas aprobadas, datos conservados. Skill de proyecto cortana-diseno-visual creada y validada; tres direcciones propuestas, rediseño pendiente. Ver docs/GOOGLE-OAUTH.md y docs/DIRECCION-VISUAL-01.md.


## Nueva interfaz · 2026-11-16

Centro de operaciones activo: Hoy, Agenda, Conversación, Memoria y Seguridad. Agenda con formulario a demanda; los borradores permanecen al cambiar de espacio. Revisión real de escritorio/móvil y teclado; 303 pruebas aprobadas. Evidencia y límites: docs/areas/00-direccion/UI-CENTRO-01.md. Recargar pestañas antiguas para cargar la interfaz nueva.


## Mejoras de interfaz NEXUS · 2026-11-16

Ctrl+K abre búsqueda de espacios; Escape cierra y devuelve foco. Hoy ofrece detalle de actividad local. Botón Contraste activa preferencia visual local. Modal y navegación verificados a 1280 y 390 px; borradores conservados. Pruebas por grupos 306 aprobadas tras repetir extended por un fallo temporal del simulador. Integridad de datos comprobada; usuario confirmó ediciones concurrentes durante conteo de agenda. Ver docs/areas/00-direccion/UI-NEXUS-02.md.


## Prueba real de aviso Google · 2026-11-16
Usuario solicita prueba en agenda y aviso por Google Calendar. Creada actividad sintética Prueba de aviso Cortana para 2026-11-16 21:56 America/Bogota, guardada mediante API local y enviada a Google. Lectura posterior del mismo evento confirma status=confirmed, inicio correcto y popup con minutes=0, useDefault=false. Sin actividades ajenas modificadas. Recibo Android pendiente de confirmación del usuario; la API no lo certifica. Evidencia privada mínima en .local/google/notice-test.json; no contiene tokens ni credenciales. El evento no se elimina antes del aviso.


## Biblioteca de estudio · 2026-11-17

Implementada y activa STUDY01: materias, copias PDF/DOCX/TXT/MD, notas compatibles con Obsidian, encargos para NotebookLM/Gemini y resultados aportados sin verificar. Examen se prepara como borrador de Agenda. Suite completa core/extended/Python aprobada, informe 2026-11-17T11-24-10-405Z con fuentes estables y cero llamadas a modelos. Flujo de navegador probado con material ficticio aislado; instancia habitual abierta con Biblioteca vacía. No se subieron documentos personales ni se conectaron APIs de IA. Obsidian instalado, registro de la bóveda pendiente: controles de ventana no produjeron cambio verificable. Próximo paso: registrar bóveda y recorrido con material elegido por el usuario. Contrato y limitaciones: 02-proyectos/cortana/docs/ESTUDIO-v1.md.

## Cortana móvil · 2026-11-17

Prioridad actual: prueba Android con Tailscale, elegido por usuario. Implementados gateway privado en loopback, autenticación por identidad más código temporal, sesiones con caducidad/cierre y scripts de inicio/parada. Tres pruebas nuevas y suite completa aprobadas; guía docs/MOVIL-v1.md. Instalación Tailscale descargada y validada por winget; pendiente autorización Windows observada en ventana del sistema. Sin enlace móvil activo ni prueba Android todavía. Contexto de retoma reducido a objetivo móvil y dos prioridades en CONTINUIDAD.json; historial conservado, no se puede borrar desde estos scripts el contexto ya incorporado a la conversación. Próximo: usuario acepta instalación, autoriza cuenta/HTTPS y prueba enlace privado. No se expuso Cortana a Internet ni se cambió el servidor habitual.

## Acceso móvil HTTPS verificado · 2026-11-17

Tailscale Running con un dispositivo adicional. Serve configura HTTPS 443 hacia 127.0.0.1:4318, sin AllowFunnel en su configuración. Lectura HTTPS real devuelve 200 y formulario de acceso, sin token local; navegador confirma página Cortana móvil. Acceso directo al gateway sin identidad devuelve 403. Código temporal existe, no se imprime ni se guarda en registros. Pendiente usuario entra desde Android y comprueba agenda; conexión de red y formulario no demuestran todavía sesión móvil funcional.

## Corrección origen móvil · 2026-11-17

Fallo reproducido en navegador HTTPS real: formulario POST devolvía Origen no permitido. Referrer-Policy no-referrer convertía Origin en null; se cambia a same-origin conservando comprobación exacta de origen. Inicio de sesión real confirmado, Biblioteca abierta y captura MOVIL01-acceso-corregido.png sin códigos. Cuatro pruebas de gateway aprobadas, incluida regresión de cabecera y rechazo de null/origen ajeno. Suite completa 2026-11-17T21-16-39-370Z aprobada. Corregida comparación de fecha del proceso para PowerShell; parada/inicio probados sin afectar Cortana local. Código regenerado después de prueba y sesiones anteriores revocadas. Pendiente confirmación de entrada desde Android.

## Acceso Android confirmado · 2026-11-17

Usuario confirma «ya puedo entrar desde android» tras corregir el rechazo de origen. MOBILE01: acceso autenticado desde Android confirmado por usuario; no es observación directa del asistente. Pendiente MOBILE02: probar guardado de actividad ficticia, recuerdo ficticio, consulta desde PC, pérdida de red y cierre de sesión. Sin afirmar todavía aviso recibido, calidad de respuesta, voz o funcionamiento con PC apagado.

## Retoma mínima de ocho chats · 2026-11-17

Usuario solicita reiniciar contexto conservando lo necesario. Dirección envió encargo documental explícitamente autorizado a seis áreas y auditor independiente; siete respuestas completadas. Con Dirección, ocho fichas CONTEXTO-MINIMO.md verificadas, 164–176 palabras cada una. Propiedad, evidencia, pendientes y criterio de cierre conservados; historial intacto. EQUIPO.md incorpora retoma mínima por demanda. No se ejecutaron pruebas ni se modificó código/servicios en este encargo. No hay operación de compactación en las herramientas de coordinación: NO se ha reiniciado el contexto interno ni medido ahorro real de cuota. Próximo trabajo usa ficha de área y fuentes relevantes; ampliar cuando haya incertidumbre. No se tocaron chats de otros proyectos.
