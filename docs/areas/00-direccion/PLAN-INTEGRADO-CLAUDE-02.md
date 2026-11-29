# Plan integrado de calidad y seguridad de Cortana

Fecha:16 de noviembre de2026. Plan propuesto por Dirección, solicitado por el usuario tras aportar dos documentos de Claude. No autoriza ni ejecuta instalaciones, inventario personal, conexiones, tareas programadas, pruebas externas o acciones sobre el equipo. Los originales DOCX se leyeron como propuestas y no se modificaron. Contraste documental/técnico y consulta de fuentes, no auditoría integral ni pruebas nuevas.

## Conclusión

Adoptar evaluación reproducible, herramientas para lo exacto, proveedor intercambiable, menor privilegio y conocimiento con procedencia. Ajustar el orden al estado actual: memoria y trazabilidad ya mejoraron, pero la estructuraJSON no resolvió la planificación. Proteger y evaluar Cortana antes de añadir Internet/telemetría; construir primero importación local y después un colector realmente aislado. Mantener una entrega activa y siete áreas por demanda.

## Lo que cambia respecto de las propuestas

| Punto de Claude | Contraste actual | Tratamiento |
|---|---|---|
| Posible ruido de Brisa | Confirmado/corregido en REC01; tres selecciones ajenas eliminadas en muestra | Regresión y casos nuevos, no repetir desarrollo ya hecho |
| Evaluador sin fuentes | Ahora guarda sources/session/academicScope y entradas sintéticas exactas | Añadir comparación y control de errores, sin reconstruir historia inventada |
| ProbarJSON para planes | Ya probado: formato2/2, contenido0/2 aceptable | Formato no es árbitro de verdad; mantener ensayo rechazado |
| no_match sin definición | Contratos/BlueEngine y comando de definición ya lo precisan | Validar alcance en casos nuevos, no equipararlo con antivirus |
| Repetir seis casos cinco veces | Coste y corpus expuesto; no mide generalización solo repetirlo | Piloto pequeño pareado y reserva nueva; ampliar si cambia la decisión |
| Local equivale a coste cero | Hay electricidad, tiempo, hardware y uso de Codex; API futura opcional | Medir costes reales, mantener local primero sin prohibir otro proveedor por dogma |
| Cuatro planos evitan exfiltración | Separación lógica no basta con mismo usuario/permisos/red | Exigir pruebas de aislamiento efectivo y minimizar datos |
| Cortana empieza en autonomía1 | No tiene base de amenazas ni telemetría real integradas | Matriz de permisos por capacidad; no conceder nivel por una etiqueta |
| NVD/EPSS | CambioNVD confirmado porNIST;EPSS predice explotación, no infección | Varias fuentes y estado desconocido; no repetir estadística secundaria no verificada |

Base funcional: app local0.3.1/Ollama, memoria académica, herramientas/campañas y comandos Blue/plan/revisión de texto. Última evidencia previa278/278; no nuevas pruebas por escribir este plan. Respuestas02:2aceptadas/3parciales/1fallida. Planes y revisión de mensajes deterministas no corrigen razonamiento libre ni prueban seguridad general.

## Paso 1 — Congelar requisitos y modelo de amenazas

**Responsable propuesto:** Dirección; Calidad verifica evidencia. **Dependencia:** ninguna.

Registrar versión/hashes, comandos activos, activos a proteger, fronteras de confianza y permisos reales. Inventario inicial solo del software de Cortana y dependencias declaradas, no de cuentas/archivos personales. Precisar qué protege token/origen/CSP y qué no: no son protección de SQLite frente a otro proceso con acceso al mismo usuario. Documentar datos locales sin cifrado propio y política de logs/retención, sin activar borrados.

**Entregable:** matriz fuente→dato→herramienta→permiso, inventario técnico mínimo y mapa de pruebas existentes/faltantes. **Cierre:** todo componente activo tiene propietario, datos/accesos identificados y modo de reversión; los supuestos y controles sin prueba quedan como pendientes, no vulnerabilidades confirmadas.

## Paso 2 — Evaluación pequeña, comparativa y verificadores

**Responsables:** Modelos y Calidad, coordinados por Dirección. **Depende de1.**

Versionar casos de docencia, abstención, memoria y alcance de seguridad. Separar ajuste de reserva. Guardar contexto/fuentes/hashes/parámetros, truncamiento, errores y latencias. Propuesta de arranque: cuatro casos representativos, dos repeticiones por variante, comparación de un cambio cada vez; ampliar muestra si cambia la decisión. Semilla cuando el motor la soporte, sin prometer reproducción idéntica entre hardware/versiones. No enviar soluciones/oráculos al modelo.

Comprobar por código palabras, campos, pasos y resultado de cálculo donde sea aplicable. Evaluación humana separada para suficiencia, coherencia, hechos y utilidad; no dar por válido contenido por formato. Un único reintento opcional solo ante un fallo medible, registrando ambas salidas, tiempo y tokens. Si sigue fallando: no ocultarlo ni recortar/rellenar texto para aparentar cumplimiento. No adoptar reintento por defecto sin comparar coste total y efecto semántico.

**Entregable:** una orden para informe por caso/criterio, comparando formatos y contenido por separado. **Cierre:** criterios congelados antes del ensayo; sin fechas/aprobaciones/ejecuciones inventadas en los controles críticos de la reserva; resultados/retrabajo/coste completos. No declarar90%general con cinco respuestas ni usarP95sin muestra suficiente; empezar con mediana/rango/n.

## Paso 3 — Prompt por tarea y refactor incremental

**Responsable:** Dirección con contratos de cada área; Calidad compara. **Depende de2.**

Primero probar prefijo base pequeño y referencias selectivas por tarea frente a variante actual. No eliminar reglas protectoras sin comprobar el comportamiento que cubren. Enrutamiento inicial determinista para comandos explícitos; no añadir clasificadorLLM que consuma otra llamada por toda consulta.

Después extraer un manejador de comando/constructor de respuesta a la vez de app.cjs, hacia registro explícito con entrada, alcance, errores y resultado común. Preservar token/origen/cupo/sesión ocupada, contexto académico, cancelación e invalidación, NDJSON y ausencia de guardado en comandos declarativos. Tipar errores de proveedor/timeout/validación preservando compatibilidad de UI. No reescribir toda la app simultáneamente.

**Cierre:** misma semánticaHTTP/stream de las rutas extraídas y regresiones pertinentes; candidato de prompt sin empeorar criterios críticos, utilidad y coste medidos. Solo afirmar menos tokens del prompt en casos comparables, no ahorro total de suscripción.

## Paso 4 — Decisión de motor si persisten errores

**Responsable:** Modelos/Dirección. **Depende de2–3.**

Si continúan fallos semánticos, comparar un motor alternativo o una configuración de razonamiento, una variable por ensayo. VerificarRAM/uso real del equipo y tiempo de carga; no inferirGPUpor velocidad. Usar mismo corpus y límites comparables. Mantener proveedor intercambiable y memoria propia.

**Cierre:** decisión con mejora de contenido en reserva y coste/latencia aceptables para el uso propuesto, o rechazo documentado. No descargar varios modelos a ciegas. API únicamente con destino de datos, credenciales seguras y presupuesto explícitos; ninguna conexión por este plan. Si no hay mejora, mantener herramientas acotadas y límites del chat.

## Paso 5 — Red Team de Cortana como aplicación, antes de fuentes externas

**Responsables:** Calidad y Dirección; Claude como revisor por archivos seleccionados cuando el usuario los comparta. **Depende de1 y rutas afectadas de3; no necesita modelo nuevo.**

Matriz de pruebas con memoria/archivos sintéticos: token/origen/Host/cabeceras, renderizado de contenido hostil, aislamiento académico/proyectos, corrección/olvido/invalidez en vuelo, tamaños, cupos y cancelación. Casos de instrucciones incrustadas en recuerdos/documentos/mensajes y de suplantación de resultados de herramientas. Distinguir obediencia textual del modelo de capacidad real de actuar: ninguna salida puede ampliar permisos o cambiar objetivos cerrados.

**Entregable:** hallazgos reproducibles con archivo/escenario/impacto, controles positivos/negativos y corrección de uno en uno. **Cierre:** sin hallazgos críticos conocidos pendientes para el alcance probado; repetición del fallo antes/después y revisión independiente de cambios de mayor riesgo. No certificación ni «historial limpio» como garantía. Empezar con node:test existente; evaluar promptfoo/garak/PyRIT solo si cubren una brecha medible, no instalar los tres.

## Paso 6 — Conocimiento de amenazas local, primero por importación

**Responsables:** Integraciones y Memoria por contrato, Dirección integra. **Depende de1/5.**

Esquema separado de recuerdos personales: identificador, proveedor/producto/ecosistema/versión, estado, fuente, fechas de publicación/actualización/obtención, hash y procedencia. Primero importar fixtures y después una instantánea pública revisada manualmente. Validar tamaños/esquemas/duplicados/retiradas/errores sin activar reglas externas. Usar SQLite existente; FTS5solo si búsqueda lo justifica. Embeddings pospuestos hasta medir una pérdida léxica que lo requiera.

Verificador distingue IDconformato válido de existencia en una base y de aplicabilidad al equipo. IDausente se marca no verificado/desconocido, no inventado automáticamente; registro publicado/KEVno significa que este equipo sea vulnerable/infectado. Falta enKEVno significa seguridad. Coincidencia por nombre solamente no basta: versiones, ecosistemas y rangos compatibles.

**Cierre:** procedencia/fechas en cada consulta, documentos caducados o sin fuente señalados, rechazo de entrada inválida y memoria personal intacta. Texto oficial sigue siendo no confiable; esquemas/campos cortos no eliminan por sí solos inyección.

## Paso 7 — Colector externo realmente separado

**Responsable:** Integraciones; Dirección define aislamiento y Calidad lo prueba. **Depende de5–6.**

InicialmenteKEV y avisos/OSVdel software inventariado; no toda base mundial ni noticias de inicio. CVE/CNA,NVDyEPSScomo fuentes complementarias según necesidad. Fecha de consulta diaria solo como propuesta de cadencia, no automatización creada. Descarga con límites,HTTPS, tiempo, esquema, redirects y destinos controlados; bloquear red privada/loopback/metadata en un futuro descargador deURLs para no introducirSSRF. No permitirURLarbitraria desde chat.

Colector sin acceso a datos/credenciales/memoria personales; lector de datos privados sin egress externo. Probar denegaciones reales mediante identidadSO/ACL/red o aislamiento equivalente. Dos procesosNodecon mismos permisos no bastan. Publicación atómica de instantáneas; mantener última válida con aviso de antigüedad, nunca marcar éxito al fallar descarga. Hash prueba integridad respecto de una copia, no veracidad/autenticidad de fuente por sí solo.

**Cierre:** pruebas de red/archivos prohibidos, datos dañados, fuente caída/desactualizada y recuperación; pruebas de que contenido recibido no provoca acciones o acceso a memoria. No prometer actualización diaria hasta observar ejecuciones y acordar programación. CISAcanónico devolvió403en lectura; espejo oficial permite evaluar alternativa, no ocultar indisponibilidad.

## Paso 8 — Blue Team de solo lectura y aplicabilidad

**Responsables:** Integraciones/Calidad, motorBlueintegrado por Dirección. **Depende de6–7 para actualidad; fixtures pueden probarse sin red.**

Comenzar con inventario y logs exportados voluntariamente de laboratorio, minimizados. Identificar origen/ventana/campos y datos faltantes. Correlacionar avisos con inventario de software, manteniendo desconocido ante versión/edición/configuración incompletas. Diferenciar aviso aplicable, explotación conocida externa, evento coincidente e infección confirmada: no son equivalentes. Explicación basada en evidencia/alcance/incertidumbre y siguiente comprobación, no decisión del modelo.

Elegir una herramienta de eventosWindows solo cuando haga falta cubrir un formato real; revisar Sysmon/Chainsaw/Hayabusa/osquery por versión/licencia/privilegios antes de instalar. No desplegar toda la pila ni activar reglasSigmaHQen masa.

**Cierre:** conjunto etiquetado con positivos, negativos y ambiguos; falsos positivos/omisiones visibles, sin «equipo limpio» por no_match. Resultados trazables por fuente/fecha/regla/inventario. Sin cuarentena, cambios de configuración, correo o bloqueos automáticos.

## Paso 9 — Purple Team en laboratorio aislado

**Responsables:** Integraciones/Calidad y Dirección; nueva asignación explícita antes de ejecución. **Depende de5/8.**

Definir reglas de compromiso: activos/acciones permitidos, vigencia, datos sintéticos, parada y restauración. Verificar aislamiento real deVM/snapshot/red, no solo una declaración del modelo. Empezar con una emulación inocua elegida y revisada manualmente; Atomic/Caldera son candidatos, su catálogo no es automáticamente inocuo ni autorizado por instalarlo.

**Ciclo de cierre:** evento de prueba→detecciónBlue→evidencia→ajuste revisado→repetición→restauración. Si no detecta, conservar ausencia/limitación y no cambiar etiquetas para fabricar cobertura. Guardar técnica/versión/regla/evento y acciones ejecutadas, sin secretos. No pruebas sobre terceros, red real o personas por este plan.

## Paso 10 — Autonomía por capacidad

**Responsable:** usuario define límites; Dirección implementa contratos. **Depende de5–9según la función.**

Matriz consultar/proponer/ejecutar por herramienta y activo. Lectura de datos reales y salida a Internet requieren permisos distintos. Cada acción sobre el equipo real necesita alcance, reversión y confirmación correspondiente, no un nivel global dado al modelo. Registros de acciones mínimos, protegidos conforme al modelo de amenazas; un archivoappendno es automáticamente inviolable. Exportación, borrado total y caducidad de recuerdos requieren política explícita y pruebas de restauración/olvido; no activarlos por defecto.

**Cierre:** demostración acotada de una tarea reversible, sin ampliación de permisos por texto, con parada y evidencia; revisión humana de incidentes. No autoedición/instalación o gasto arbitrarios. Multiusuario/servicio remoto es proyecto separado si existe segundo usuario real, no optimización anticipada.

## Herramientas y organización

Conservar Node/node:test,SQLite,Ollama,pySigma/Bandit y scripts/skill vigentes. Ajv/Zodcuando esquemas compartidos justifiquen dependencia; pinosolo si hay una necesidad real de logs estructurados y redacción comprobada; no introducirVitestcon suiteNodefuncional. promptfoo/InspectAIson alternativas si el evaluador propio deja de cubrir comparación necesaria. No instalar embeddings antes de medir recuperación, ni registro masivo de conversaciones para aprender micro-skills.

Una entrega por vez, ramaGit, cambios pequeños y criterio de reversión. Cada registro: problema, alcance, evidencia, llamadas, tiempo, correcciones y limitaciones. Claude revisa reserva/evidencia sin recibir conclusiones del autor primero; no se crean más chats o se le envía información automáticamente. No hacen falta nuevas skills genéricas: ampliar cortana-verificar solo al existir procedimiento repetible y probado.

## Orden inmediato recomendado

Próxima entrega: **Paso1 y diseño de la batería delPaso2**, sin activar fuentes/red o descargar herramientas. Después primer verificador de extensión con fallo explícito y medición; mantener lenguaje libre como no verificado. El refactor se hace con contratos antes de añadir más comandos. Conectores, RedVM y autonomía quedan condicionados a sus cierres, no a fechas prometidas.

Estado: plan propuesto; responsables por área indicados como propuesta, sin nuevas fechas/personas comprometidas. No se ejecutaron fases, nuevos tests o escaneos para redactarlo.

## Fuentes contrastadas

- [NIST,15abr2026](https://www.nist.gov/news-events/news/2026/04/nist-updates-nvd-operations-address-record-cve-growth): prioriza enriquecimiento y mantiene listadosCVE; no respalda asumir seguridad por datos faltantes. No se verificó el37,1%secundario delDOCXni se adopta como dato de diseño.
- [FIRST/EPSS](https://www.first.org/epss/): estimación de explotación en30días, no compromiso observado del equipo.
- [OSV](https://google.github.io/osv.dev/faq/): correspondencia de vulnerabilidades con versiones/ecosistemas; ausencia o falta de inventario deja incertidumbre.
- [Espejo oficialKEV](https://github.com/cisagov/kev-data): datosJSON/CSV/esquema y procedenciaCISA; no se descargó/importó el catálogo ni se verificó su frescura operativa en Cortana.

## Logros y desafíos

**Logros:** dos documentos contrastados, trabajo ya completado separado del pendiente, ruta por entregables y criterios verificables sin instalaciones prematuras.

**Desafíos:** fiabilidad semántica, evaluación independiente, aislamiento efectivo, correspondencia inventario-vulnerabilidad, privacidad y coste/retrabajo. El plan no transforma278tests en certificación ni promete ahorro de cuota o precisión general.
