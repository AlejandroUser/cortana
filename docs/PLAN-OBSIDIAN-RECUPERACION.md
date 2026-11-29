# Plan de recuperación y uso real de Cortana + Obsidian

20 de noviembre de 2026 · Propuesta de Dirección tras la revisión independiente.

## Evidencia

El dictamen aprueba con reservas el prototipo y desaconseja usarlo para material real. El consultor ejecutó la prueba del paquete y reprodujo defectos del módulo. La revisión visual en Obsidian y el recorrido con usuarios no se realizaron.

En el código actual, Node 24.22.3 y una bóveda sintética confirmaron H1, H2, H3 y H5. Una bóveda nueva no recibió plantillas, una ficha se generó con UUID, reimportar fuente y resultado borrados devolvió duplicado sin restaurarlos y renombrar una materia conservó el título anterior en su propiedad. H4 se confirmó por inspección del orden de escritura; queda pendiente provocar cortes de proceso. Las cuatro pruebas de Biblioteca pasaron y no cubren esos fallos.

## Orden de ejecución y criterios de salida

| Bloque | Entrega | Criterio de salida |
| --- | --- | --- |
| P0-A · Protección y recuperación (H3, H4, H9, H12) | Respaldo previo de bóveda y Agenda, diagnóstico de solo lectura, recuperación de reimportaciones y protocolo recuperable para escrituras múltiples | Reimportar restaura ausentes y conserva archivos divergentes con aviso. Cada corte simulado deja una operación recuperable al reiniciar. El diagnóstico distingue ausentes, modificados y huérfanos. |
| P0-B · Plantilla y migración (H1, H2, H5) | Fuente versionada común para demo y producción. Identidad estable con nombres legibles. Migración sobre copia con inventario y respaldo | Una bóveda nueva abre con el cuaderno completo. Repetir el aprovisionamiento conserva notas y preferencias. Los IDs, títulos y enlaces se conservan tras migrar o renombrar, incluso con colisiones y títulos problemáticos en Windows. |
| P0-C · Reconstrucción y restauración (H4, H8, H9) | Metadatos portables, reconstrucción del índice en una base nueva y prueba de restauración | Una copia con índice ausente recupera materias, asociaciones, rutas y hashes a partir de los archivos disponibles. Se informa por separado de originales ausentes. La restauración comprueba también los compromisos de Agenda. |
| P1 · Cerrar el flujo de estudio (H6, H7, H8, H10, H11) | Resultados ligados a materia, estados definidos, vista Sin clasificar, vista de repasos previstos y texto visible sobre qué programa un aviso | En Obsidian de escritorio y en móvil o ventana estrecha se completa una sesión sintética. Un resultado revisado conserva fuente y evidencia. Una fecha en Obsidian solo genera aviso tras confirmación en Agenda. Se registran versiones mínimas efectivamente probadas. |
| P2 · Validación de uso y siguientes mejoras (H12, H13) | Recorrido con el usuario, paquete del consultor actualizado y revisión de destinos externos | Una persona completa el recorrido sin ayuda y quedan registradas sus fricciones. Las pruebas vigentes acompañan el paquete. Cualquier cambio de destino externo queda respaldado por verificación oficial. |

## Diseño propuesto

- Las notas y los adjuntos conservan el contenido. SQLite sirve de índice reconstruible cuando están presentes los archivos y sus metadatos. En registros antiguos estos datos pueden vivir solo en SQLite. Antes de habilitar la reconstrucción, migrar identificadores, asociaciones, nombres originales, fechas y hashes desde el índice existente y comprobar la cobertura.
- Para recuperar escrituras, combinar temporales y renombrado con registro persistente de operaciones. El renombrado por sí solo protege un archivo individual. Probar cortes en cada fase, repetición de operaciones y concurrencia. El diagnóstico observa; la reparación pide una acción explícita y preserva las variantes en conflicto.
- Separar el aprovisionamiento de la decoración del ejemplo. Generar ambos desde la misma plantilla y añadir contenido ficticio solo al paquete demo. Aplicar cambios a la bóveda existente mediante migración con inventario, sin sustituir archivos editados.
- Respaldar con servicios detenidos o con instantáneas coherentes. La ubicación predeterminada de Agenda en el código es .local/agenda-state/events.sqlite, separada de .local/study-vault. Confirmar la ubicación activa antes de generar el respaldo. El análisis no verificó si Obsidian Sync está configurado.
- La validación visual con datos sintéticos puede comenzar en paralelo. El uso con material real queda condicionado a una restauración aprobada y a que se pueda completar el recorrido en Obsidian. Repaso automatizado, sincronización y nuevas integraciones de IA quedan para decisiones posteriores.

## Primera intervención propuesta

Crear una copia aislada, preparar un informe de diferencias sin escribir en la bóveda, reproducir H3 con fuente y resultado, y probar la recuperación en ambos casos. Registrar reparación, ausencia y conflicto como resultados distintos. Después abordar cortes controlados y la migración de nombres.

## P0-A · Primera intervención aplicada · 2026-11-20

Desde la carpeta Cortana, ejecutar `node scripts/diagnosticar-boveda.cjs [ruta-de-la-boveda]`. Abre SQLite en modo de solo lectura y compara el índice con las rutas gestionadas. Reporta archivos ausentes, modificados, conflictos de tipo y archivos con nombre UUID sin registro. Los códigos de salida son 0 sin incidencias, 1 con incidencias y 2 si el diagnóstico no se pudo completar. Ejecutarlo con Cortana y Obsidian sin escribir para que el inventario sea estable. No comprueba aún enlaces internos ni reconstruye el índice.

Al reimportar un original o pegar nuevamente el resultado con su materia y origen, la Biblioteca recupera el archivo ausente con el mismo identificador. Conserva copias divergentes y avisa. La restauración usa un temporal en el mismo volumen y publicación exclusiva mediante enlace físico, verificada en el PC. La prueba focalizada pasó en una bóveda sintética. El diagnóstico de la bóveda habitual consultó cero registros. No se ejercitó una restauración con datos habituales.

Quedan pendientes el respaldo verificable de bóveda y Agenda, el registro persistente para operaciones de varios archivos, las pruebas de corte y la reconstrucción del índice.

## P0 · Respaldo y prueba de restauración · 2026-11-20

Con Cortana, Obsidian y la sincronización cerrados, desde la carpeta del proyecto ejecutar:

```powershell
node scripts/respaldo-estudio.cjs crear .local/study-vault .local/agenda-state/events.sqlite .local/respaldo-estudio-01
node scripts/respaldo-estudio.cjs verificar .local/respaldo-estudio-01
node scripts/respaldo-estudio.cjs restaurar .local/respaldo-estudio-01 .local/restauracion-estudio-01
```

Confirma las rutas activas si usas una configuración distinta. Los destinos deben ser nuevos y sus carpetas padre deben existir. El respaldo restaura a una carpeta separada para inspeccionar antes de cualquier sustitución. Se conserva la estructura de la bóveda, incluidas carpetas ocultas, y los compromisos locales de Agenda. Se omiten credenciales externas, envíos de Calendar y configuración fuera de la bóveda. Mantén el respaldo en almacenamiento privado.

El respaldo rechaza archivos laterales de SQLite, compara hashes antes y después, valida la copia y publica el manifiesto al final. Una carpeta creada durante una operación fallida puede quedar incompleta. Un manifiesto ausente, una base inválida o archivos alterados impiden restaurar. La comparación no reemplaza cerrar las aplicaciones durante el respaldo.

La prueba sintética reabrió ambas bases en la copia restaurada y recuperó una materia, su original, una nota personal y un compromiso con su identidad y contenido. También rechazó un respaldo alterado, un destino existente y una base con transacción pendiente. La instancia habitual continúa pendiente de un respaldo en una ventana sin escrituras y de las pruebas de recuperación tras cortes.

## P0 · Recuperación tras interrupciones · 2026-11-20

Las altas y ediciones de materias, la importación de originales y el guardado de resultados registran en SQLite el cambio y un plan pendiente en una misma transacción. El plan publica los archivos desde temporales y se elimina al completar todos los pasos. Al abrir la biblioteca se reanuda un plan pendiente. La comparación de huellas diferencia un archivo ya publicado de uno modificado externamente. Si hay conflicto, la Biblioteca informa la recuperación pendiente y conserva la edición local. El diagnóstico permite detectarlo sin ejecutar la reparación.

La prueba detuvo procesos Node separados antes de confirmar SQLite y antes o después de publicar archivos. Al reabrir comprobó la reversión de lo no confirmado, la recuperación de lo confirmado, la conservación de un apunte y la ausencia de enlaces repetidos. También verificó que un cambio externo posterior al corte bloquea la recuperación sin pisar la ficha.

La prueba acredita interrupciones de proceso en una bóveda ficticia. Quedan pendientes el procedimiento guiado para resolver conflictos, las pruebas de edición simultánea desde Obsidian, el respaldo de la instancia habitual y la reconstrucción desde archivos si SQLite se pierde. Un corte eléctrico y la pérdida física de disco quedan fuera de la prueba.

## P0 · Plantilla común · 2026-11-20

La Biblioteca y el generador de demo toman panel, vistas, guía, plantillas, estilos y el recorrido RC desde storage/vault-template. La demo agrega una materia, una fuente y un resultado ficticios desde storage/vault-demo. En la carpeta Cortana se puede generar con `node scripts/generar-demo-estudio.cjs .local/demo-estudio-v1`, usando un destino nuevo.

La marca .cortana/version-plantilla identifica la versión aprovisionada. En bóvedas existentes se instalan archivos faltantes, conservando el contenido y las preferencias de los archivos presentes. Sync viene desactivado en el perfil nuevo. La reparación automática de archivos parciales y la actualización selectiva de archivos antiguos hacia una versión nueva quedan fuera de esta versión. Las copias anteriores de archivos de almacenamiento quedan como referencia del paquete histórico.

La prueba verificó igualdad de los archivos comunes, contenido ficticio solo en los directorios gestionados de la demo, reposición de un archivo faltante y conservación de una portada y una configuración editadas. Quedan pendientes la validación visual, la migración de nombres y la activación en la instancia habitual.

## P0 · Nombres legibles y compatibilidad · 2026-11-20

Las nuevas materias, originales y resultados usan nombres legibles con un sufijo corto y ruta registrada en SQLite. Las fichas y los resultados nuevos también guardan su identificador en el frontmatter. Los resultados nuevos enlazan la materia y la plantilla incorpora esta columna. Al editar el título, Cortana actualiza la propiedad generada de la ficha y conserva la ruta para que los enlaces existentes sigan funcionando.

Las fichas antiguas en rutas UUID se siguen abriendo y editando en su ubicación actual. La prueba verificó títulos duplicados, caracteres reservados de Windows, enlaces con espacios y paréntesis, conservación de un apunte legacy y diagnóstico sin incidencias. El cambio de nombre físico de archivos antiguos se mantiene pendiente de un inventario de referencias y ensayo reversible en una copia. Los archivos de plantilla existentes conservan su configuración. La instancia habitual aún no se reinició para activar estos cambios.

## P0 · Migración física, reconstrucción y activación · 2026-11-21

- `node scripts/mantenimiento-estudio.cjs migrar-copia RESPALDO DESTINO_NUEVO` parte de un respaldo verificado, cambia nombres UUID en la copia y ajusta referencias Markdown y wikienlaces simples. Conserva identificadores, adjuntos y Agenda. Trata los originales como archivos inmutables. Los lienzos con referencias antiguas detectables requieren revisión. Si falla la migración, se conserva el respaldo y se descarta la copia incompleta.
- `node scripts/mantenimiento-estudio.cjs reconstruir BOVEDA` crea un índice nuevo cuando el anterior falta. Lee el catálogo portable de .cortana, verifica rutas y originales, comprueba SQLite e informa de archivos ausentes o alterados. No sustituye un índice existente ni recupera bytes de un original ausente. El catálogo conserva metadatos y el texto indexado de los resultados. Debe permanecer privado junto con la bóveda. Las ediciones libres de Obsidian no actualizan el catálogo.
- La prueba sintética migró una materia, un original y un resultado legacy, comprobó el enlace con encabezado y alias, retiró el índice de la copia y lo reconstruyó. La fuente, el resultado, el apunte y el compromiso de Agenda se conservaron.
- En la instancia habitual se verificó un respaldo de 22 archivos antes de reiniciar. El ensayo sobre una copia del respaldo terminó sin incidencias, con cero registros de Biblioteca que mover. Tras reiniciar, la API autenticada devolvió la configuración y la lista de Biblioteca, Agenda siguió disponible y el catálogo portable apareció en la bóveda activa. Se conservaron los estados de las capacidades observadas, incluido Groq desactivado. La aceptación visual en Obsidian y Android sigue pendiente.
