# Blue HTTP v3 · revisión sintética

2026-11-16. Contrato docs/CONTRATO-BLUE-v3.md y equivalencia LAB-v4 leídos. Entrega propia: nuevo tests/blue-http.test.cjs y este informe; no backend/UI/lanzador modificados. Sin base habitual/default/demo, modelos/API externas o servicios habituales. Servidores HTTP efímeros; campañas Blue reales únicamente sobre diez fixtures fijos, no eventos personales.

## Partida y revisión final

Partida app.cjs SHA256 `20095198180DE081AC5111A57D73FD67314F19ADE98540241806CE336704ABBD`, todavía sin rutas Blue. Test no existía; no se omitieron casos por esa ausencia. Backend apareció antes de ejecución. Gestor real leído y utilizado con hash `8B5320D9D218B5BB34E6720EB8D5AFF00FB1E3B860134A28A2F666FAB5C38430`.

Revisión final probada app.cjs `6A327B4F631FA261634EDF6E2E2EC2B741CCFE95C7DD73E5D3F4C4A015F99AE3`. Test final SHA256 `DDCED9417EEE0200215515AAF373F266EC678F052266838FE967050BE890C627`.

## Aislamiento de pruebas

Cada fixture crea persistenceFile absoluto único bajo `.local/blue-tests/qa-http-*/synthetic.sqlite`, lo entrega explícitamente a createBlueManager, e inyecta blueManager/bluePersistence a createApp con database=':memory:'. También apagado usa gestor temporal explícito, nunca un default. Proveedor de chat lanza si se invoca; contador final0. Fetcher de salud simula models vacío. No servidor habitual iniciado/reiniciado.

El cleanup espera cierre de HTTP y gestor antes de borrar directorio y verifica padre de temporales. Inicialmente el orden de hooks intentaba retirar SQLite antes de cerrar: cuatro fallos de teardown y runner sin terminar. Se interrumpió únicamente ese runner con su sesión, sin tocar procesos habituales, y se corrigió fixture; no prueba de defecto del backend. Pueden quedar temporales de ese intento interrumpido, exclusivamente sintéticos; no se borraron carpetas ajenas por patrón. Ejecuciones finales retiran sus propios temporales normalmente.

Un segundo fallo de fixture exigía Host403 con fetch, que no transmitía el encabezado como se esperaba. Se sustituyó solo esa comprobación por node:http nativo; backend no cambió por ello. Una ejecución diagnóstica usó --test-force-exit; las dos últimas terminaron normalmente sin esa opción.

## Evidencia y casos

Node v24.22.1, PYTHONDONTWRITEBYTECODE=1; `node --test tests/blue-http.test.cjs`, permiso para loopback efímero: **4/4 aprobadas, cero fallidas/omitidas**, última duración859,1444ms. No suite global repetida. La repetición final refuerza cancelación para no aceptar silenciosamente una carrera completed como prueba de cancelled.

1. Flag apagado: salud blueLabAvailable/blueIdempotencyAvailable false; GET/POST Blue404, cero jobs.
2. Habilitado: ambos flags true. Token ausente, origen ajeno y host ajeno403. Extras/rutas/comandos en cuerpo, array/null y clave inválida400, antes de crear. Page0/pageSize51/filtro desconocido/clave query extra/duplicado400; UUID desconocido404. Gestor vacío y llamadas modelo0.
3. Dos POST concurrentes con misma clave normalizada devuelven202/mismo ID. wait real de gestor produce completed, tool blue-sigma, scope fixed-synthetic-events, passed10, un job. GET detalle coincide. Archive200 y export attachment tipado correcto sin requestKey. Cierre/reapertura del mismo persistenceFile temporal: misma clave devuelve mismo ID/completed/archived y un job; restore200 y listado total1. No reejecución observable por creación de ID/estado, según asociación persistente del gestor ya revisada; este test no instrumenta el contador interno de procesos para reopen.
4. POST seguido de lectura de child_pid persistido>0, cancelHTTP202 y wait real cancelled/result null. process.kill(pid,0) exige ESRCH. Misma clave recupera ese ID/cancelled, sigue un registro y llamadas modelo0. No se afirma cierre solo por estado; se comprueba ausencia del PID observado. La prueba depende de que el fixture fijo no haya concluido antes de cancelar: si una máquina más rápida gana esa carrera, el caso fallará explícitamente, no se contará completed como cancelación válida.

## Límites y conclusión

No defecto concreto del backend observado en los casos finales. No abrir almacenamiento habitual, arrancar sin flags ni integrar UI desde Calidad. Flags de salud de gestor real y API comprobados; no navegador/Blob, accesibilidad, polling, persistencia de clave en RAM de UI o carrera visual de vistas. Export afirma tool/scope y no clave interna; no se validó de nuevo cada campo de los diez eventos porque BlueEngine/campaña tienen revisión separada.

No garantía de cupo global entre distintos persistenceFile ni todos los fallos de disco/transporte. Estas pruebas no cubren todas las acciones terminales en todos los estados, salida de processo por caída de sistema o matriz UI completa. La vía sin clave conserva LAB-v4; interfaz futura debe enviarla y conservarla manualmente. UUID es asociación interna, no permiso/token. No comando de chat Blue o elección por modelo aceptados en esta etapa.

## Logros

Pruebas HTTP persistentes con gestor Blue real entregadas,4/4 sin skips. Demostrados flags/protección, dedupe, detalle/archivo/export, reopen/restauración y cancelación con evidencia PID, siempre persistencia temporal explícita.

## Desafíos

Dirección debe revisar la integración final y cerrar navegador/gestos/carreras antes de activar lo habitual. Mantener separación entre estado del job y match/no_match/unknown de eventos, sin presentarlos como seguridad del equipo. No extrapolar aprobación HTTP a UI o datos reales.
