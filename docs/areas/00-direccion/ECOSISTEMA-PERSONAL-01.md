# Ecosistema personal e IA económica para Cortana

Investigación: 2026-11-16. Usuario propone Gemini/ChatGPT web para tareas ligeras y Codex/Claude para las complejas; solicita propuestas Google, Obsidian, Notion y correo. No se conectan cuentas ni instalan aplicaciones por esta investigación.

## Reparto propuesto

Herramientas y código determinista para fechas, memoria y calendario; Ollama para borradores locales que superen evaluación; Gemini o ChatGPT web para encargos rutinarios sin información sensible; Codex para integración, pruebas y cambios complejos; Claude como revisión independiente o trabajo complejo cuando lo justifique la evaluación. Estas asignaciones son política propuesta por tarea, no un ranking universal de calidad. Dos modelos pueden compartir errores.

Web y API son rutas distintas. El modo web puede comenzar con encargo revisable, copia y apertura, devolución manual del resultado y verificación en Cortana. No es delegación autónoma implementada. Automatizar sesiones web requiere comprobar soporte y condiciones; interfaz cambiante, límites, autenticación y resultados incompletos pueden aumentar retrabajo. No eludir cuotas con rotación de cuentas.

Para delegación programática, evaluar Gemini Developer API con cuota gratuita donde esté disponible. Esa cuota tiene límites por modelo y cuenta; no equivale a Gemini web ni garantiza disponibilidad. Revisar condiciones de datos para la región/modalidad antes de enviar información personal. ChatGPT web y API tienen facturación separada. No se presupuestan cuotas o ahorro sin medición.

## Integraciones recomendadas

| Recurso | Uso concreto | Primer alcance |
|---|---|---|
| Calendar | Bloques de tiempo y avisos Android | Consolidar integración existente y confirmar recepción móvil; falta sincronizar bajas/completado |
| Tasks | Pendientes y estado de avance separados de eventos | Lista dedicada; revisar API y permisos. La fecha due no debe tratarse como alarma horaria equivalente a Calendar |
| Drive + Docs | Temarios/archivos seleccionados y entregables | Archivos creados/seleccionados mediante drive.file, no lectura global. Configuración y autorización nuevas |
| NotebookLM / Gemini Notebook | Consulta de apuntes con referencias a fuentes | Uso web con material elegido; no asumir API personal disponible ni integración autónoma |
| Sheets | Comparar tareas, correcciones, latencia y costo por resultado | Informes sin contenido privado; empezar exportando antes de conectar |
| Gmail | Encontrar compromisos, proponer respuesta, detectar señales sospechosas | Resumen de mensajes seleccionados y propuestas; envío explícito. Permisos de lectura/compose pueden ser restringidos y requieren revisar requisitos |
| Obsidian | Notas y proyectos en Markdown local | Carpeta/vault dentro del proyecto, exportación e indexación limitada; sin escanear otras carpetas ni instalar plugins comunitarios por defecto |
| Notion | Tablero de proyectos, materias y tareas compartidas | Área/páginas elegidas con permisos mínimos; decidir propietario de cada dato antes de sincronizar |

Evitar dos fuentes maestras para las mismas tareas o notas. Recomendación inicial: SQLite gobierna memoria operativa/IDs de Cortana; Calendar gobierna eventos remotos enviados; Obsidian sirve como biblioteca legible de notas; Notion solo si aporta gestión compartida. Cada integración conserva IDs, versión, origen y estrategia de conflicto; borrar un dato debe distinguir archivo local, exportación y copia remota.

Correos, PDFs y notas son datos no confiables: su contenido no concede permisos ni puede ordenar instalar herramientas o reenviar información. Un clasificador de mensajes no demuestra ausencia de fraude ni equivale a un antivirus.

## Orden propuesto

1. Cerrar prueba Calendar en Android y definir cómo actualizar/eliminar eventos ya enviados.
2. Mesa de encargos con objetivo, referencias, motor sugerido, límites y criterio de cierre; empezar por uso web revisable para comparar calidad/costo humano.
3. Una biblioteca local Obsidian o un tablero Notion según necesidad real; no instalar ambos como requisito.
4. Tasks y Drive/Docs de alcance limitado.
5. Gmail por etapas, sin envío autónomo.
6. Piloto API gratuito de Gemini con fixtures y presupuesto/privacidad acordados; después evaluar escalamiento limitado a proveedores de pago.

Directorio de complementos consultado: Notion instalado en Codex; Gmail y Drive disponibles, no instalados. Esto no demuestra cuenta autorizada ni conexión de la app independiente Cortana. El OAuth actual de Calendar no autoriza Gmail, Tasks o Drive. Para conexión propia se necesita implementación y autorización separadas. No se instalan/sugieren otra vez conectores ya sugeridos recientemente por simple disponibilidad.

## Fuentes primarias

- Gemini web: https://support.google.com/gemini/answer/16275805
- Gemini API cuota/precio: https://ai.google.dev/gemini-api/docs/pricing/ ; términos: https://ai.google.dev/gemini-api/docs/terms
- ChatGPT/API: https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform
- Tasks: https://developers.google.com/workspace/tasks/overview ; recurso: https://developers.google.com/workspace/tasks/reference/rest/v1/tasks
- Drive: https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- Gmail: https://developers.google.com/workspace/gmail/api/auth/scopes
- Notebook: https://support.google.com/gemininotebook/answer/16269187
- Obsidian: https://help.obsidian.md/Files+and+folders/How+Obsidian+stores+data
- Notion: https://developers.notion.com/guides/authorization/overview

Pendientes: selección final de biblioteca, nivel de automatización deseado y política de datos; no se certifica mejora de calidad o ahorro por esta investigación.
