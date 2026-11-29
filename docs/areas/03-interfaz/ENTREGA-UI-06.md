# UI-06 · laboratorio v2

## Revisión de presentación solicitada por Dirección

Entrega final de alias reales: `variant:'antes'` → Versión inicial y `variant:'despues'` → Versión corregida. Partida app.js 805F95E0EED526F6DDC20E0C91D1F181FF11ABC73F2567BCBCDF611AD541C129; hash final vigente `1BAC656285C521EDE8F7E822FE5296688F01C46F5F4E44FEF4F063E6AD4D7DFF`. Sintaxis y 4/4 auxiliares del laboratorio aprobadas con esa forma exacta del fixture. Las 27/27 anteriores corresponden a revisión inmediatamente previa; solo se repitió laboratorio tras añadir alias. Dirección continúa verificación de navegador. Sin cambios adicionales ni reinicios.

2026-11-15. Partida app.js SHA-256 B4D6D7E53D862885CEF7532D09B159DBF16937B4FB34C0A6712BC0C171F274A3. Sustituida salida JSON principal por resumen de results: rótulo Versión inicial/corregida para variantes reconocidas (desconocidas conservan nombre), contador de hallazgos reportados, regla/nivel/evidencia. Ejecución no confirmada se advierte y no se interpreta como limpia. Aviso permanente: cero hallazgos no garantiza seguridad; alcance limitado a fixtures. JSON queda en details «Detalles técnicos». Todo contenido usa textContent; no se ejecuta HTML del informe. El resumen solo se reconstruye si cambia contenido, conservando details abierto durante polling sin cambios.

Sintaxis aprobada y 27/27 auxiliares repetidas en Node v24.22.1; fixture nuevo de presentación cubre ambas variantes, contador, evidencia con HTML como texto y aviso. Hash final vigente app.js: `805F95E0EED526F6DDC20E0C91D1F181FF11ABC73F2567BCBCDF611AD541C129`, reemplaza hash de entrega anterior. index.html sin cambios en esta revisión. Pendiente revisión visual/integrada de Dirección; sin reinicios ni datos personales.

2026-11-15. Partida antes de editar SHA-256: public/app.js `167F130C6EFAF5F0F561D2CB92E7F282656DC42FC0F9013855A7217157BD01FA`; public/index.html `23780A4A340590FD42E4BBDE065D1F12CB8D55F2FF69CBCC89D5367B3B749B77`. Progressive y CSS conservan hashes de UI-05. Fuentes: instrucciones/registros raíz, EQUIPO y CONTRATO-LABORATORIO-v2.md. Solo cliente y área; implementación en curso, sin reinicios ni datos personales.

## Entrega

Panel en index.html oculto salvo health.securityLabAvailable===true. app.js agrega gestor de vista independiente del chat/ámbito académico: iniciar POST {} explícito, listar trabajos y consultar ID, cancelar POST {} sin anticipar estado terminal. No admite rutas/comandos/modelos. Cada tarjeta muestra ID completo, estado confirmado, error seguro o resultado JSON como texto únicamente cuando completed. Resultados de failed/timed_out/cancelled nunca se presentan como éxito.

Polling GET cada dos segundos, sin lecturas de lista solapadas, detenido al retirar capacidad. Fallo de lectura señala posible estado desactualizado; no reenvía POST. Inicio serializa solo petición de creación para impedir doble clic, permite crear un segundo trabajo después de la aceptación del primero y deja 409/cupo al servidor. Cancelación se bloquea por ID pendiente y espera cancelling/cancelled o cualquier terminal real; puede terminar completed si carrera ya resuelta por servidor. Se ignoran regresiones de terminal a activo o cancelling a running por lectura vieja. Actualizaciones conservan nodos/controles, sin robar foco. Texto de tarjeta cambia solo al cambiar estado; región status separada para avisos de acciones/errores.

Sin estáticos nuevos, cambios de servidor/tests, cuentas, instalaciones, reinicios ni acceso a base/logs. Voz intacta. No se activó laboratorio desde cliente.

## Evidencia actual

Node v24.22.1, sintaxis app.js aprobada. `node --test docs/areas/03-interfaz/verificar-ui-01.cjs docs/areas/03-interfaz/verificar-ui-03.cjs docs/areas/03-interfaz/verificar-ui-05.cjs docs/areas/03-interfaz/verificar-ui-06.cjs` → **27/27**, sin omisiones. Cuatro grupos nuevos: capacidad/carga sin creación, dos trabajos y rechazo sin reenvío, cancelación pendiente/terminal/error/timeout sin éxito inventado, lectura por ID/resultado seguro y ocultación al retirar capacidad. Resto: regresiones actuales de chat/progresivo/académico. Fixtures DOM/fetch y timers simulados, sin sockets/procesos/analizador reales; suite oficial no ejecutada por esta área.

Hashes finales SHA-256: public/app.js `B4D6D7E53D862885CEF7532D09B159DBF16937B4FB34C0A6712BC0C171F274A3`; public/index.html `28A1E056452D25CB93B28E1DB34B1C7EF89A625DBD28626BD454466D4124ADE9`. Otros archivos de public/ sin cambios. Archivos propios adicionales: verificar-ui-06.cjs, ESTADO.md y BACKLOG.md, releídos antes de editar.

## Pendientes y límites

Dirección integra y prueba endpoints reales aislados: concurrencia efectiva de dos procesos, 409 por tercero/cien registros, cancelación real solo tras terminar hijo y carrera terminal/cancelar. Navegador, lector/zoom, foco durante reordenación y polling requieren evidencia separada. Sin medición de rendimiento, accesibilidad completa ni garantía de parada del proceso por el cliente. No hay bloqueo del área; aceptación y activación corresponden a Dirección/Calidad.
