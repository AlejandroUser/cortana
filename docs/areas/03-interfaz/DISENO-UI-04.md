# UI-04 · memoria académica: propuesta de interfaz

2026-11-15. Entrega documental según `docs/DIRECTRICES-MEMORIA-VOZ-01.md`, apartado Interfaz. No implementa controles, rutas ni migraciones; no incorpora voz. Las firmas MEM-02 son normativas para almacenamiento; las rutas HTTP siguientes siguen propuestas para Dirección.

## Fuentes, partida y alcance

Leídos: instrucciones/registros raíz de Mecatrónica, `docs/EQUIPO.md`, directriz nueva, `docs/areas/02-memoria/MEM-01.md`, registros del área y `docs/areas/00-direccion/VERIFICACION-DIR08.md`. DIR08 registra aceptación/inicio de progresivo; las notas del área que lo declaraban pendiente son históricas. No se comprobó servicio activo ni se repitieron pruebas antiguas para aceptar este diseño.

SHA-256 antes de editar registros propios (rutas relativas a Cortana):

| Ruta | Hash inicial |
|---|---|
| docs/areas/03-interfaz/ESTADO.md | 13A2937A86403E10E87E679CF03871E626C22818014469AA0BB2C05B92C9EF5D |
| docs/areas/03-interfaz/BACKLOG.md | 7FE4DC741FE19B4D437F5FC603EA2016D384F47FB910927BBF5CF7C65F5DE248 |
| docs/DIRECTRICES-MEMORIA-VOZ-01.md (solo lectura) | 3716051C4008FBF3C9C0949D02AF8CE92B70F89BBFC818B803ED56F2DB25D1B1 |
| docs/areas/02-memoria/MEM-01.md (solo lectura) | 78A07D9E5B10C410E48FFCA8BBFAA5480166C431D7F6AB9C778DAC3591547A52 |

Este archivo es nuevo. Solo se actualizan documentos propios. La autorización local de instalaciones no se usa en este encargo.

## Selección de ámbito de consulta

Proponer sobre el editor «Ámbito de consulta» con dos modos explícitos: **General** y **Académico**. General mantiene la recuperación existente, sin prometer que excluye notas clasificadas si el servidor actual no lo hace. Académico exige materia elegida por ID; tema opcional «Todos los temas de esta materia». No existe opción que combine automáticamente General con una consulta académica.

En modo académico mostrar siempre «Materia: Circuitos ficticios · Período: sin período · Tema: Modelos». Mostrar nombres/períodos sin ocultar ámbito cuando no hay resultados. Etiquetar la respuesta con el ámbito capturado al enviar, no con el selector que se cambie después. Fuentes confirmadas provienen del servidor; elegir un tema no significa que hubo recuerdos recuperados.

Materia cambia → vaciar tema anterior inmediatamente y cargar solo temas de la materia nueva. Respuestas de carga tardías se descartan por ID/versión de selección. No elegir primer tema ni materia por coincidencia de nombre. Nombres repetidos son válidos: mostrar período y un identificador distinguible (ID disponible, sin recortarlo como clave lógica); temas homónimos se muestran con materia/período. No usar `scope` textual como sustituto del ID.

Durante petición de chat bloquear cambio de ámbito desde esta página junto con Enviar/Reiniciar; conservar borrador editable. Tras finalizar, cambiar ámbito inicia contexto conversacional separado y retira historial temporal visible del ámbito anterior antes del siguiente envío; conserva el borrador. No reutilizar contexto general al consultar materia ni contexto de otra materia/tema. La separación local requiere que Dirección garantice la misma restricción en servidor para chat JSON y progresivo. Hasta contar con ese contrato, el selector puede diseñarse pero no debe enviar consultas académicas por una ruta que ignore IDs.

## Crear materia y tema

Acciones manuales «Crear materia» y «Crear tema» junto a sus selectores, como formularios etiquetados, sin prompts del navegador. Materia: nombre obligatorio (máximo 100 caracteres), período opcional (máximo 100; ausencia → null según MEM-02). Tema: materia obligatoria y nombre obligatorio máximo 100. Espacios solos no son nombre; servidor confirma validación/cómputo de longitud. Nombres repetidos no se bloquean por heurística del cliente.

Crear tema muestra materia/período de destino y envía su ID capturado. No se puede cambiar ese destino durante guardado. Solo tras éxito confirmado actualizar opciones y seleccionar el nuevo objeto; no presentar creación optimista. Creación de materia/tema no clasifica ni guarda un recuerdo. Error conserva campos y destino para revisión; deshabilitar doble envío mientras espera. Tras fallo de red no reintentar automáticamente: la entidad pudo crearse; ofrecer recargar lista antes de repetir, pues nombres duplicados son legales.

## Clasificar un recuerdo existente

En tarjeta elegible ofrecer «Clasificar», con texto de recuerdo actual y destino materia/tema para revisión. Solo categoría academic activa, confirmada y recuperable; no modificar categoría, vigencia ni consentimiento para hacerla elegible. El servidor valida elegibilidad aunque la tarjeta esté desactualizada. Si el cliente no recibe metadatos suficientes, no inferir elegibilidad por texto: falta acordar contrato de tarjeta.

Elegir destino no escribe. «Asignar a este tema» envía memoryId/topicId explícitos; si reemplaza vínculo, mostrar destino anterior y nuevo antes de confirmar. Confirmación exitosa muestra ámbito y usa memoria/IDs devueltos, sin copiar texto a otra nota. Repetir la misma clasificación no duplica vínculo, pero se evita doble envío en UI. Los nombres del modelo no ejecutan esta operación.

«Quitar clasificación» indica «Conserva el recuerdo; retira su enlace académico» y solicita acción explícita. No equivale a Olvidar. Corrección y olvido conservan sus acciones existentes: tras corrección el servidor entrega el nuevo ID y mantiene únicamente vínculo raíz; tras olvido se retira tarjeta/vínculo sin borrar materia/tema. No mover temas, borrar materias, olvidar por materia ni crear notas nuevas en esta entrega.

Clasificar, reclasificar, desclasificar, corregir y olvidar requieren invalidación de contexto por Dirección después del commit. Propuesta de primera UI: bloquear escrituras de clasificación mientras esta página espera chat; cambios confirmados desde otro cliente siguen exigiendo invalidación/discard de respuesta. No afirmar que desactivar controles resuelve carreras entre pestañas. Si falla refrescar lista tras escritura confirmada, avisar «Cambio confirmado; falta actualizar la vista», sin ofrecer repetir escritura como si hubiera fallado.

## Llamadas propuestas y correspondencia exacta MEM-02

Prefijo propuesto `/api/academic`; protección/origen igual al servidor actual. IDs opacos de servidor; no convertirlos a números ni derivarlos de nombres. Los wrappers y estados HTTP deben ser aprobados por Dirección; no son APIs ya publicadas.

| Acción UI / HTTP propuesto | Firma de módulo normativa | Resultado consumido |
|---|---|---|
| GET /subjects | listSubjects() | Lista de {id,name,period}; wrapper propuesto {items} |
| POST /subjects con {name,period?} | createSubject(name,period?) | {id,name,period}; wrapper propuesto {subject}, 201 |
| GET /topics?subjectId=S | listTopics(subjectId) | Lista de {id,subjectId,name}; wrapper propuesto {items} |
| POST /topics con {subjectId,name} | createTopic(subjectId,name) | {id,subjectId,name}; wrapper propuesto {topic}, 201 |
| PUT /notes/:memoryId con {topicId} | classify(memoryId,topicId) | {memoryId,topicId,subjectId}; wrapper propuesto {note} |
| DELETE /notes/:memoryId | unclassify(memoryId) | No asumir retorno del módulo; HTTP propuesto 204 como MEM-01 |
| GET /notes?subjectId=S&topicId=T&q=Q | academicRelevant({subjectId?,topicId?,q?}) | Lista con memoryId/subjectId/topicId/content/source, máximo 8; wrapper propuesto {items,limit:8} |

`q` opcional, hasta 2000 caracteres según MEM-01; exige materia o tema para recuperar. La UI propone materia obligatoria para facilitar elección; el módulo permite tema solo. Consulta bien formada de ID inexistente o pareja incompatible produce lista vacía sin respaldo general según MEM-01. Escritura a referencia inexistente → 404; entrada inválida → 400; categoría/estado incompatible → 409, con code fijo seguro. No adivinar códigos concretos de MEM-02 aún no publicados.

No hay llamada UI a enableAcademic(): activar/migrar es operación explícita de Dirección, posterior a MEM-02/QA-06 y procedimiento de reversión. Constructor, entrada a página o primer selector no deben migrar base. Capacidad académica desactivada/ausente mantiene modo General actual; si se desactiva durante selección académica, conservar el rótulo y bloquear envío académico con explicación, nunca reconvertirlo silenciosamente a General.

## Estados y accesibilidad propuestos

| Estado | Conducta requerida |
|---|---|
| Capacidad no habilitada | Controles académicos no activos; General existente disponible, sin intentar migración |
| Cargando materias/temas | Estado accesible breve; selector dependiente deshabilitado; no mostrar catálogo previo como vigente |
| Sin materias / materia sin temas | Mensaje específico y acción manual Crear; no inventar opciones |
| Listo sin notas | «Sin recuerdos recuperables en este ámbito»; no afirmar que no existe ningún recuerdo ni buscar en General |
| Error de lectura | Conservar ámbito seleccionado y borrador, mostrar Reintentar lectura; envío filtrado bloqueado si no puede validarse |
| Escritura en curso | Formulario/destino bloqueados, indicador sin porcentajes inventados; foco estable |
| 400/404/409 | Error junto al campo/destino; conservar texto; refrescar referencias tras acción del usuario; sin selección automática alternativa |
| Escritura con resultado incierto | Revisar listas/panel antes de reenviar; sin reintento automático ni confirmación optimista |
| Ámbito/contexto cambia | Invalidar cargas y parciales anteriores; próxima consulta con sesión separada, sin texto obsoleto |

Selectores nativos etiquetados y formularios operables por teclado. Explicar dependencia materia→tema y destino antes de guardar; errores enlazados a campos. Región de estado anuncia cargas/resultados/cambio de ámbito una vez, sin anunciar cada opción o fragmento. No robar foco al refrescar; si se retira un control, devolverlo al selector/acción de origen. Verificar lector real, zoom 200 % y pantalla estrecha antes de afirmar accesibilidad.

## Criterios para futura implementación y Calidad

Fixtures exclusivamente sintéticos; S1 «Circuitos ficticios» y S2 «Control ficticio», ambos con tema «Modelos», R1/R2 clasificados y G1 académico sin enlace.

| Caso | Criterio verificable |
|---|---|
| Elegir S1/T1 y preguntar «modelo» | Solo R1 como contexto académico; R2/G1 fuera. Respuesta identifica ámbito capturado; sin mezclar historial general |
| Cambiar S1→S2 con carga de temas S1 tardía | Tema anterior vacío; ignorar carga vieja. IDs, no nombres, determinan destino |
| Materias con mismo nombre/período y tema homónimo | Usuario distingue entidades y elige; no primer resultado implícito |
| Sin notas, ID inexistente, pareja incompatible o q sin coincidencia | Vacío estricto y ámbito visible, sin fallback ni admisión por palabra «estudiar» |
| Crear materia/tema con período omitido, vacío o nombre excesivo | Validación y null según contrato; éxito confirmado agrega objeto por ID; error no altera selección/destino |
| Clasificar dos veces, reclasificar y desclasificar R1 | Un vínculo, destino cambiado solo por acción explícita; desclasificar conserva contenido |
| Tarjeta candidata/vencida/no academic o vínculo desactualizado | Rechazo seguro sin cambiar categoría/estado; UI conserva datos para revisión |
| Corregir u olvidar R1 con petición en vuelo en otra pestaña | Parcial/contexto obsoleto descartados; ID nuevo/vínculo raíz confirmado o tarjeta retirada; sin resucitar derivados |
| Error de red o refresco posterior a escritura | Sin reintentos de escritura automáticos; distinguir confirmación de fallo de vista; borradores conservados |
| JSON y progresivo con mismo ámbito y capacidad académica retirada | Misma restricción e invalidación; ninguna ruta ignora filtro o convierte selección a General |

## Dependencias pendientes y entrega

Antes de implementar, Dirección debe aprobar: endpoints/wrappers, señal de capacidad académica sin migración implícita, campos subjectId/topicId y confirmación de ámbito en chat JSON/progresivo, separación/invalidez del historial y metadatos de tarjetas para elegibilidad/vínculo/ID corregido. Memoria entrega MEM-02 y Calidad valida QA-06 antes de integración. No son bloqueos para este diseño documental, sí condiciones de implementación que no se sustituyen por llamadas inventadas.

Verificación realizada: revisión documental de firmas, límites y escenarios contra MEM-01/directriz; no pruebas ejecutadas, consultas personales, servicios ni instalaciones. Archivos entregados: este diseño, ESTADO.md y BACKLOG.md del área. Próximo paso: Dirección concilia contrato HTTP y autoriza una entrega acotada; la voz permanece fuera de UI hasta evaluación de motores.
