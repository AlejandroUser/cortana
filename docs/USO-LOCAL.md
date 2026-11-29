# Cortana local v0.3

## Iniciar

Ejecutar INICIAR-CORTANA.ps1 con PowerShell, o desde esta carpeta:

    node src/app.cjs

Abrir http://127.0.0.1:4317 . Ollama debe estar disponible en http://127.0.0.1:11434 con qwen3:4b-instruct descargado. El lanzador intenta iniciar Ollama si hace falta; no descarga modelos por sí solo. Requiere Node 24 con node:sqlite; el lanzador usa Node disponible y una ruta de respaldo al runtime de Codex instalada al preparar esta versión. Una actualización del runtime puede requerir corregir esa ruta.

## Uso

### Herramientas explícitas incorporadas el 16 de noviembre de 2026

- `/blue significado match`, `/blue significado no_match` o `/blue significado unknown`: explica estados sin ejecutar análisis.
- `/plan comparar`: muestra formulario de comparación; si faltan datos no genera pasos, completo solo es un borrador declarado, no verificado o aprobado.
- `/revisar mensaje` seguido de Mayús+Enter y texto en el mismo envío: revisión local limitada de indicadores. Omite secretos/datos personales. No abre enlaces ni usa IA; no determina fraude, identidad o autoríaIA, y ausencia de indicadores no demuestra seguridad.

Estos comandos se usan en General y no guardan su contenido en memoria/historial. Los mensajes libres continúan con el modelo local falible. Enter envía; Mayús+Enter permite completar campos o pegar texto en varias líneas.

- Conversar por texto y pedir explicaciones o ejercicios. Enter envía; Mayús+Enter añade línea.
- «recuerda: Necesito practicar Kirchhoff» guarda esa frase por orden explícita en la categoría Estudio y ámbito general.
- El formulario permite elegir categoría y materia/proyecto antes de guardar.
- El panel permite corregir y olvidar. Ambas operaciones reinician el contexto del servidor para no volver a enviar el dato anterior al modelo.
- Reiniciar conversación elimina el contexto temporal, pero conserva los recuerdos. Recargar la página inicia una sesión nueva.
- Los mensajes no se escriben en una tabla de historial. Permanecen en RAM del proceso, con expiración por inactividad de 30 minutos, y se elimina el contexto al detenerlo. La limpieza de sesiones vencidas ocurre al recibir consultas; no es un borrado físico inmediato a los 30 minutos.
- La memoria confirmada se guarda en data/cortana.sqlite, sin cifrado propio. No introducir secretos o datos sensibles. No se importó información personal automáticamente.

## Límites veraces

Modelo local pequeño, respuestas falibles y posibles demoras en CPU. Búsqueda inicial por palabras y máximo ocho recuerdos: no es memoria semántica completa. No hay voz, correo, Notion, Android remoto, noticias/clima actualizados ni control del equipo. No se ejecuta código generado por el modelo. No hay cambio automático de modelos.

No hay limpieza de recuerdos por antigüedad ni política de retención activada. Solo se guardan datos cuando el usuario lo ordena y solo se eliminan/corrigen mediante controles explícitos. La eliminación cubre filas y derivados del esquema, e invalida contexto en RAM; no borra documentos externos, capturas, exportaciones ni garantiza borrado forense de discos. Los IDs opacos eliminados quedan como exclusiones.

## Acceso y parada

El servicio escucha únicamente en 127.0.0.1. No abrir puertos o usarlo desde otra máquina sin diseñar autenticación y transporte. No hay inicio automático con Windows. Se puede cerrar el servidor desde el proceso que lo ejecuta; con inicio oculto, finalizar únicamente el proceso node de Cortana identificado por su comando src/app.cjs y carpeta, sin cerrar otros procesos Node. Ollama permanece como aplicación independiente y se gestiona desde su bandeja.

## Verificación

    node --test tests/*.test.cjs

Las pruebas con simulación del motor se identifican como tales; la prueba real de Ollama se registra aparte. No se necesitan dependencias npm ni API de pago.

## Respuestas progresivas · DIR08
INICIAR-CORTANA.ps1 habilita progresivo en procesos nuevos. Mientras llega texto se marca parcial; final confirmado aplica formato. Error no equivale a respuesta completa y no se reenvía automáticamente. Corregir/olvidar invalida contenido pendiente; lo ya leído no puede retirarse retroactivamente. Tras reinicio recargar página. Para modo tradicional, cerrar solo proceso identificado de Cortana y ejecutar lanzador con -SinProgresivo; el parámetro no cambia un servidor ya abierto. Sin cambios de memoria persistente. Evidencia y límites: areas/00-direccion/VERIFICACION-DIR08.md.



## Agenda local · 2026-11-16

Agenda con fecha/hora de Bogotá y avisos mientras la página está abierta; temario convertido en encargo revisable para copiar y abrir en otra IA. Activada en el servidor local. Ver docs/AGENDA-v1.md. Pendientes: validación visual con el usuario, notificación real y futura importación del plan. Sin garantía con PC apagado.


## Atajo y Android · 2026-11-16

Ctrl+Alt+C registrado en esta sesión; activar de nuevo tras reiniciar Windows mediante ACTIVAR-ATAJO.ps1 o el lanzador habitual. Actividades futuras permiten preparar borrador en Google Calendar; el usuario debe guardarlo, configurar el aviso y comprobarlo en Android. No hay sincronización automática. 293 pruebas aprobadas, registro/parada/registro único del atajo comprobados; apertura por pulsación y aviso real pendientes. Ver docs/ATAJO-Y-CELULAR.md.


## OAuth Google preparado · 2026-11-16

Flujo de escritorio PKCE y tokens DPAPI preparado y probado; aún sin credenciales ni cuenta autorizada. Usuario necesita crear proyecto, habilitar Calendar API y guardar cliente de escritorio en .local/google/client.json. Ejecutar CONECTAR-GOOGLE.ps1 después. No crea calendarios/eventos ni sincroniza todavía. Guía docs/GOOGLE-OAUTH.md. Atajo confirmado funcional por el usuario.


## Agenda Google y diseño · 2026-11-16

Calendario Google Cortana creado y existencia remota comprobada. Envío explícito desde cada actividad futura; repetir actualiza, no hay sincronización de eliminaciones/completado. Recargar página. 303 pruebas aprobadas, datos conservados. Skill de proyecto cortana-diseno-visual creada y validada; tres direcciones propuestas, rediseño pendiente. Ver docs/GOOGLE-OAUTH.md y docs/DIRECCION-VISUAL-01.md.


## Nueva interfaz · 2026-11-16

Centro de operaciones activo: Hoy, Agenda, Conversación, Memoria y Seguridad. Agenda con formulario a demanda; los borradores permanecen al cambiar de espacio. Revisión real de escritorio/móvil y teclado; 303 pruebas aprobadas. Evidencia y límites: docs/areas/00-direccion/UI-CENTRO-01.md. Recargar pestañas antiguas para cargar la interfaz nueva.


## Mejoras de interfaz NEXUS · 2026-11-16

Ctrl+K abre búsqueda de espacios; Escape cierra y devuelve foco. Hoy ofrece detalle de actividad local. Botón Contraste activa preferencia visual local. Modal y navegación verificados a 1280 y 390 px; borradores conservados. Pruebas por grupos 306 aprobadas tras repetir extended por un fallo temporal del simulador. Integridad de datos comprobada; usuario confirmó ediciones concurrentes durante conteo de agenda. Ver docs/areas/00-direccion/UI-NEXUS-02.md.

## Biblioteca de estudio · 2026-11-17

Abre Biblioteca para crear una materia, importar documentos y preparar encargos para NotebookLM/Gemini. Las webs reciben archivos solo cuando tú los cargas. La bóveda está en .local/study-vault y debe abrirse una vez como bóveda existente de Obsidian. Respuestas guardadas sin verificar; examen pasa a Agenda como borrador. Guía y límites: docs/ESTUDIO-v1.md. El inicio normal habilita Biblioteca; -SinBiblioteca la desactiva en un proceso nuevo.
