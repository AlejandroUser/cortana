# Trabajo diario breve

2026-11-16. Aplicado por petición del usuario de simplificar y medir. No añade modelos, servicios, chats o instalaciones. Ejecutar desde Cortana.

## Tres pasos

1. **Retomar:** `node scripts/jornada.cjs resumen`. Un JSON con rama, cambios, vigencia de pruebas por grupo, tareas abiertas, tiempo y correcciones. Leer las instrucciones/estado requeridos y solo contrato/código relevante; no todos los informes anteriores.
2. **Acotar:** objetivo y criterio de cierre en el encargo. `node scripts/jornada.cjs iniciar codigo` devuelve ID. Tipos permitidos: codigo, documentacion, diagnostico, verificacion. No incluir conversaciones o datos personales; registro solo de metadatos. Una entrega pequeña por vez. El script permite tareas simultáneas: revisar abiertas para no duplicarlas.
3. **Cerrar:** comprobación pertinente y `node scripts/jornada.cjs cerrar ID aprobado 0`. Estados: aprobado, fallido, bloqueado. Último número: correcciones/retrabajos observados declarados por responsable, sin inferirlos automáticamente. Enlazar comprobación en entrega/registro de área. Cierre rechazado si ID inválido, estado incorrecto o tarea ya cerrada.

El estado «aprobado» se declara, no es un sello automático de calidad. El registro no ejecuta pruebas al cerrar ni permite atribuir cuota; usar la evidencia de verificación por separado. Retomar la misma tarea abierta cuando corresponda en vez de crear otra para mejorar una métrica.

## Verificación y diagnóstico

- `node scripts/verificar.cjs core|extended|python`: grupo pertinente. Sin grupo ejecuta los tres; reservarlo para cambios transversales o riesgo que lo justifique.
- `node scripts/consultar-evidencia.cjs RUN_ID GRUPO "texto"`: consulta acotada sobre logs técnicos, avisa truncamiento. Inspeccionar más cuando haga falta.
- sourceMatches compara huella de fuentes técnicas, no dependencias, configuración ni servicios. Informes antiguos sin huella no prueban coincidencia. Un cambio en script también invalida comparación global aunque no cambie producción: decidir según alcance, sin repetir todas las suites por reflejo.

## Qué se mide

Archivos `.local/workflow/UUID.json`: tipo, inicio/cierre, resultado declarado, milisegundos transcurridos y correcciones. El tiempo incluye espera e inactividad; no representa trabajo humano activo ni latencia exclusiva de IA. `quota:null`/`quotaSavings:null` significa desconocido. No se registran prompts, recuerdos o secretos. Sin compra/API. Cierres usan archivo de bloqueo exclusivo; si un proceso se interrumpe puede quedar lock y requerir revisión, nunca se borra automáticamente una tarea para desbloquear.

Comparar próximas tareas de alcance equivalente, incluyendo fallos y retrabajo. No mezclar implementación completa con una verificación breve. No convertir caracteres a cuota; separar coste de instrumentación del trabajo de producto. Mantener registros sin generar un informe largo por cada tarea.

## Primera observación real

ID da60856b-6dd6-4775-b294-e78632b5cc1b, tipo verificacion,20.966ms transcurridos, aprobado,0correcciones declaradas. El registro se inició tras construir la herramienta: mide solo el tramo de validación, NO esta entrega completa. Suite focalizada extended82/82, `.local/verification/2026-11-16T19-50-05-343Z.json`,6.956ms del proceso de pruebas. No modelo/API/reinicio. Core y Python no repetidos: scripts de desarrollo/documentación no afectan aplicación; su coincidencia de fuentes global aparece false y se conserva esa incertidumbre.

Prueba nueva de registro en persistencia temporal verifica creación/cierre, duración no negativa, acumulación de correcciones y rechazo de doble cierre, rutas y tipos no admitidos. Datos sintéticos de la prueba fuera del registro real.

## Logros y desafíos

Flujo utilizable de tres pasos y primera tarea medida. Ahorro neto de cuota y calidad independiente siguen pendientes de varias entregas comparables; no se añade más infraestructura para medir una sola tarea.

## Retoma compacta CTX01 · 2026-11-17

Ejecutar `node scripts/contexto.cjs` para recibir objetivo, prioridades, criterios de cierre, archivos y evidencia. Mantener CONTINUIDAD.json al cambiar de entrega. Es un índice curado, no reemplaza las instrucciones ni las lecturas obligatorias; consultar de los registros requeridos el tramo vigente y ampliar si hay ambigüedad. No pegar el historial entero, bases personales ni logs aprobados. El script avisa cuando la huella técnica difiere del informe: determinar alcance antes de repetir pruebas. Los scripts de desarrollo también afectan esa huella global.

Cada encargo contiene solo objetivo, alcance, criterio de cierre, fuentes y evidencia necesaria. Usar este chat para dirección; cuando el usuario trabaje en otro chat existente, entregar ese encargo y un enlace al contexto, no toda la conversación. No crear chats, subagentes o automatizaciones para cada tarea. Este resumen no borra ni reduce el historial que la aplicación ya haya incorporado; sirve para nuevas retomas y encargos. No prometer control sobre la cuota interna ni modificar configuraciones globales.

Alternativas por responsabilidad: Node/PowerShell y pruebas para comprobaciones mecánicas; Gemini web para borradores de estudio y análisis de documentos seleccionados; Ollama para propuestas acotadas, aún sin aplicación automática; Codex para contratos, código crítico e integración; auditor externo solo cuando exista una entrega revisable. Más herramientas o agentes también añaden contexto y coste de coordinación. No instalar un framework nuevo para resolver una lectura de registros.

Medición reproducible: `node scripts/contexto.cjs --medir`. Primera lectura: 94.469 bytes de tres registros raíz frente a 2.221 bytes del paquete, 97,65% menos bytes frente a esa referencia hipotética. Tamaños cambian al actualizar registros. No es ahorro de tokens, cuota ni comparación de tareas completas; se siguen leyendo las fuentes necesarias. Medir próximos encargos comparables con retrabajo y cuota si se dispone de una lectura atribuible. Documentación consultada: https://openai.com/index/harness-engineering/ y https://learn.chatgpt.com/docs/learn/best-practices .

Prioridad de producto: comprobar Drive y Tasks con datos ficticios antes de integrarlos; después importar planes revisados a Agenda sin duplicados y mejorar recuperación de biblioteca. No duplicar una tarea en Agenda y Tasks sin una relación explícita. Google Workspace observado conectado en Gemini; no demuestra operación real ni conexión directa desde Cortana.

## Propuesta de reparto con Google Antigravity · 2026-11-17

Objetivo: reservar Codex para contratos, riesgos, cambios transversales, integración y activación. Aplicar Antigravity a un encargo acotado con criterio comprobable, como pruebas de interfaz, estilos o documentación. Node y PowerShell conservan verificación y recogida mecánica de evidencia. Esta propuesta no cambia herramientas de ejecución de Cortana.

### Aislamiento y entrega

1. Para un primer encargo, preparar una copia local por lista de archivos permitidos con estado vigente, instrucciones breves y datos ficticios. Abrir en Antigravity solo esa copia. Excluir `.local`, bases, claves, configuraciones de cuenta y repositorio habitual. En Windows usar los controles de permisos y revisión de la edición instalada. No conceder acceso adicional para una prueba de interfaz.
2. El repositorio en uso tiene cambios y archivos no seguidos. En la inspección, `public/agenda.js`, `src/planning/study-import.cjs` y `docs/areas/00-direccion/agenda.test.cjs` no estaban versionados; `src/app.cjs` estaba modificado. Un worktree desde HEAD perdería parte del estado vigente. Tras revisar y versionar una base de código, usar un worktree por encargo con nombre y referencia de base. Evitar publicar el árbol o incorporar archivos ignorados por reflejo.
3. Entrada breve: objetivo, archivos permitidos, ejemplo ficticio, criterio de cierre y comando de prueba. Salida: diff, resultado de la prueba y límites, sin historial. Revisar el diff antes de aplicar. Codex decide integración y conserva control de Agenda/SQLite, memoria, OAuth, Groq, gateway y despliegue.
4. Piloto sugerido: añadir comprobaciones de interfaz para importación Markdown inválida de Agenda. Casos: duración ilegible y etiqueta duplicada. Cierre: mensaje útil y ninguna solicitud de guardado; cambios circunscritos a la prueba. Entregar el diff y la salida focalizada.

### Medición

Comparar tres encargos pequeños de alcance similar. Usar el registro de jornada para tiempo transcurrido y correcciones. Anotar cuántas veces intervino Codex, el tamaño del contexto enviado, el retrabajo y si pasó la primera revisión. Bytes y número de intervenciones son indicadores, no equivalen a tokens internos. Registrar cuota exacta solo si la interfaz la expone con atribución suficiente; Antigravity CLI documenta `/usage` para sus propios créditos. La división de trabajo no se ha ensayado y el ahorro no está medido.

Fuentes: [Antigravity y worktrees](https://antigravity.google/docs/getting-started?tab=ide), [Reglas de proyecto](https://antigravity.google/docs/rules/), [Permisos](https://antigravity.google/docs/permissions), [Revisión](https://antigravity.google/docs/artifact-review) y [CLI](https://antigravity.google/docs/getting-started?tab=cli).

### Conexión directa comprobada

Descargado `agy.exe` 1.5.10 en `.local/antigravity-cli/` a partir del manifiesto oficial para Windows, con SHA-512 coincidente. La CLI respondió por JSON desde la copia de Escritorio sin pedir otro inicio de sesión. Una segunda prueba con `--mode accept-edits --sandbox` cambió solo el contenido esperado de un archivo sintético, sin aprobación intermedia. No se usaron permisos globales ni se modificó el PATH.

Para delegar, ejecutar una llamada acotada desde la copia aislada, contrastar archivos modificados y ejecutar la prueba pertinente localmente. Codex revisa y decide la integración. Una salida SUCCESS por sí sola no demuestra que haya archivos editados ni pruebas ejecutadas. No hay automatización de fondo. Antigravity reportó 10.186 y 15.865 tokens para las dos comprobaciones, correspondientes a sus propias sesiones. El ahorro de Codex aún no está medido. [Modo sin interfaz](https://antigravity.google/docs/cli/headless/).

### Dirección · contexto y skills · 2026-11-20

Antes de delegar, usar CONTINUIDAD.json para localizar el estado, el contrato y la evidencia. Enviar el objetivo, los archivos pertinentes y el criterio de cierre. Comparar encargos equivalentes con el mismo modelo y registrar entrada, salida, caché, llamadas y retrabajo por entrega aceptada. El ahorro de bytes del paquete no mide cuota. Engram es una opción si la recuperación entre sesiones o equipos se vuelve necesaria.

Skills revisadas para Dirección. cortana-verificar conserva evidencia y selecciona pruebas. cortana-diseno-visual ayuda a evaluar las propuestas que afecten la interfaz. security-best-practices se reserva para revisiones de seguridad solicitadas. skill-creator es pertinente si aparece un procedimiento repetido que las guías actuales no cubren.
