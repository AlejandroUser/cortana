# UI-07 · archivo, paginación y exportación

2026-11-15. Partida SHA-256: public/app.js `1BAC656285C521EDE8F7E822FE5296688F01C46F5F4E44FEF4F063E6AD4D7DFF`; public/index.html `28A1E056452D25CB93B28E1DB34B1C7EF89A625DBD28626BD454466D4124ADE9`. Fuentes: contrato LABORATORIO-v3 y registros propios. Solo public/ y área; sin servicios/datos personales. En curso.

## Entrega terminada del cliente

Principal/Archivados/Todos y Anterior/Siguiente con pageSize=20, totales y límites visibles. Polling conserva consulta y descarta respuestas por versión de filtro/página; cambiar vista limpia tarjetas previas antes de cargar. Si cambia durante lectura, solicita después la consulta vigente, sin solapar lecturas de lista. Página fuera de rango muestra vacío y permite retroceder, sin inventar resultados.

Archivar/Restaurar y Exportar resumen JSON solo en terminales. Archivo es POST {} explícito sin reenvío, con aviso de que conserva informes. Mutaciones no insertan tarjetas de otro filtro/página: se actualiza lista vigente. Error y exclusión de acciones por ID; un trabajo no borra errores de otro. Cancelación/lectura tardía no repone tarjetas de otra vista. Chat/académico sin cambios funcionales.

Exportación solo tras acción manual: fetch con X-Cortana-Token en cabecera, sin token en URL, valida formatVersion/scope/job-ID/terminal; crea Blob JSON y enlace download temporal, retira enlace y revoca URL. Nombre local fijo saneado. Sin cuentas ni transmisiones externas; no descarga al cargar/listar, no reintenta automáticamente. No importa ni ejecuta archivos.

## Evidencia actual

Node v24.22.1; sintaxis app.js aprobada. `node --test docs/areas/03-interfaz/verificar-ui-01.cjs docs/areas/03-interfaz/verificar-ui-03.cjs docs/areas/03-interfaz/verificar-ui-05.cjs docs/areas/03-interfaz/verificar-ui-06.cjs docs/areas/03-interfaz/verificar-ui-07.cjs` → **30/30 aprobadas**, sin omisiones. Tres grupos nuevos: respuesta obsoleta y página20, archivo/restauración y errores por ID, Blob manual/token sin query. Regresión UI-06 adaptada a lista v3 paginada y espera de refresco de creación; primer ensayo falló dos casos del fixture anterior por esas diferencias, corregidos sin simular aceptación del árbol viejo. Se añadió guarda para cancelar ID no visible.

DOM/fetch/descarga y timers simulados; no prueba descarga real de navegador ni endpoint de archivo persistente. Dirección informó backend y demo-archivo.cjs con 23 trabajos disponibles; no se ejecutaron desde esta área. Pendientes navegador/descarga/foco, integración persistente y lectura accesible. No se reinició ni leyó base personal ni ejecutó analizador/modelo.

Hashes finales SHA-256: public/app.js `B5B4FF19A2BDA4C1B252EF824A3CEA3D7B2FB7F0FE30FE9AAF9CBE72F3119635`; public/index.html `5CF46F082890AE7FD6DF5D4AB33750900890DFBBA2DE66420913C9BDCACE6E50`. Sin nuevos estáticos. Comprobadores propios: verificar-ui-07.cjs nuevo y adaptación de verificar-ui-06.cjs. ESTADO/BACKLOG releídos antes de actualizar. Implementación entregada para revisión integrada de Dirección/Calidad; sin activación desde este chat.
