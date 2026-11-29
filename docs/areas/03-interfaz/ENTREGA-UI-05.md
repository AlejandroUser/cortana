# UI-05 · integración académica cliente

2026-11-15. Encargo según CONTRATO-ACADEMICO-HTTP-v1.md; implementación del cliente entregada, pendiente de integración/aceptación de Dirección. Solo public/ y registros propios. No se migró ni reinició.

Partida SHA-256 antes de editar (rutas relativas a Cortana):

| Ruta | Hash |
|---|---|
| public/app.js | 44D630265D866D604F2162ED73719E53FDE86060EC5F44ACF4E8CD78F393F885 |
| public/index.html | AE918721D6C998ECB7A23E524650958E024CC2235081A641BDBA93C9396D7434 |
| public/progressive.js | 7C526939440A7EF8C3358F976698EEA5A534AB30172C3E346475196BFFF1B9C3 |
| public/review.css | F316490CFB0CB44858F17F185BCC5197ECDFA29024682473E119533CA938D230 |
| public/style.css | 464E86DC144D2CB30A3D128277E1F5940A6267FADACB681D2F4EA7C02C58CB68 |

Fuentes releídas: instrucciones/registros raíz, EQUIPO, contrato HTTP académico, MEM-02 corregido y registros propios/UI-04. Sin divergencia de public/ frente a última entrega. Registro de lectura y hashes no implica aceptación de pruebas antiguas.

## Resultado

- index.html añade panel oculto por defecto: General/Académico, materia/tema, estado, actualización de listas y formularios etiquetados de creación. Sin prompts para nombres; período omitido se envía null. Nombres homónimos muestran período e ID corto; valor lógico conserva ID entero.
- app.js inicializa capacidad solo si salud academicAvailable=true. Ausencia/false inicial no pide endpoints ni añade acciones a tarjetas. Si se pierde capacidad con académico elegido, el envío académico queda bloqueado, sin conversión a General. Error de listas conserva selección/ámbito y bloquea envío que no pueda validarse.
- Cambio de ámbito/materia/tema cambia UUID y limpia conversación temporal, preservando borrador, sin reset global. Tema se vacía antes de cargar nueva materia y cargas tardías se descartan por versión. Selectores y escrituras académicas se bloquean durante busy; doble escritura se rechaza también desde manejador.
- Tarjeta academic muestra clasificación confirmada y permite asignar al tema elegido con confirmación de destino/reemplazo. Quitar clasificación usa DELETE JSON, sin borrar recuerdo. Servidor sigue validando vigencia/confirmación; UI no cambia categoría para permitir clasificar. Escritura confirmada limpia contexto local y refresca tarjetas; fallo posterior de vista se distingue de fallo de escritura. No se escribe automáticamente desde texto del modelo.
- Chat captura IDs y rótulo antes de enviar; JSON agrega academic solo cuando existe; progressiveChat recibe academic como último argumento y lo incluye sin cambiar protocolo/commit. Respuesta académica lleva rótulo capturado; fuentes solo se muestran si existen. «recuerda:» sigue guardado sin clasificación, explicado en panel.

No hay archivo estático nuevo: se usan app.js/index.html/progressive.js ya servidos. No se ejecutó servidor-verificacion.cjs; Dirección informó endpoints y helper --academic --stream disponibles para su revisión posterior. No se modifica servidor, tests/, almacenamiento, modelo, permisos o voz.

## Verificación reproducible actual

Node v24.22.1. Sintaxis app.js/progressive.js aprobada. Comando:

`node --test docs/areas/03-interfaz/verificar-ui-01.cjs docs/areas/03-interfaz/verificar-ui-03.cjs docs/areas/03-interfaz/verificar-ui-05.cjs`

**23/23 aprobadas**: 14 regresiones auxiliares previas ejecutadas de nuevo y nueve grupos académicos. UI-05 reutiliza el DOM/fetch sintético auxiliar UI-03 sin registrar sus casos dos veces; no abre red ni SQLite. Cubre capacidad ausente, ámbito JSON y progresivo, sesión/borrador, vacío/capacidad retirada sin fallback, creación con error/success y período null, asignación/desclasificación, cargas de temas tardías, doble envío de tema y fallo de listas. No equivale a aceptación visual/HTTP/IA; no se usa la suite histórica para aceptar cambios actuales.

## Hashes finales SHA-256

| Ruta | Hash |
|---|---|
| public/app.js | 167F130C6EFAF5F0F561D2CB92E7F282656DC42FC0F9013855A7217157BD01FA |
| public/index.html | 23780A4A340590FD42E4BBDE065D1F12CB8D55F2FF69CBCC89D5367B3B749B77 |
| public/progressive.js | 386A7F1A7631CC600015AD16EE29F1ECA3D345854B3BE8E93255A6B6CA42BD60 |
| docs/areas/03-interfaz/verificar-ui-05.cjs | 4267FE12DAD59FE7CE814D4325E80CFE1C219D72C18629FB8A3C63C86688B253 |

CSS conserva hashes de partida. No se detectó divergencia ajena en archivos editados. ESTADO/BACKLOG releídos antes de actualizar; documentos propios adicionales a este informe/comprobador.

## Límites y siguiente paso

Dirección revisa integración real JSON/progresivo, aislamiento de historial, invalidación entre pestañas, fuente vacía, categoría incompatible y corrección/olvido contra endpoints. También requiere navegador, lector/zoom, foco y presentación de formularios en pantalla estrecha. La simulación no prueba esas garantías del servidor. No se accedió a datos/logs personales, modelo real, servicios o micrófono. Migración/activación/inicio de Cortana quedan exclusivamente a Dirección; cliente no tiene endpoint de migración. Sin bloqueo de implementación de esta área ni estáticos adicionales pendientes. Voz sin integrar.
