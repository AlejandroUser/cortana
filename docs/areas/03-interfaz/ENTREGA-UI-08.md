# UI-08 · ayuda de circuitos

## Comandos inmediatos por JSON · 2026-11-16

Ajuste de Dirección aceptado e implementado: prefijo /circuito usa /api/chat JSON aun con streaming activo. No se altera parser ni API progresiva del servidor. Error conserva mensaje público 400 y muestra Revisa el comando de circuitos; no ofrece recuperación con posible guardado/operación repetida. Restaura comando al editor vacío si venía del editor, sin sobrescribir borrador nuevo. No reenvía automáticamente ni consulta modelo desde cliente.

Partida app.js `7B12FD864B07E11F92FCCD65B859740435A441FE22CA99FDC39B88F730CCF5BF`; hash final vigente `0E2C2F62080179BA13FD48409C656B1F004B1A5ACAD84CF2F5444502326C1FD7`. Sintaxis y 5/5 auxiliares UI08 aprobadas. Caso nuevo usa comando con lámpara, streaming activo, fetch JSON400 y borrador vacío/nuevo: una llamada al endpoint JSON, texto útil, sin botones de recuperación ni éxito/guardado. Simulación no acredita por sí misma ausencia de llamadas al modelo en backend; Dirección/Calidad verifican ese contrato. Sin servicios/base personal.

## Corrección del indicador de resultado · 2026-11-16

Dirección detectó en navegador elapsedSeconds=0 con toolResult y sin saved. Se usa Number.isFinite para aceptar cero como duración; sin duración, solo saved confirmado permite «Recuerdo guardado», en otro caso «Respuesta recibida». No se escribe memoria por este cambio. Partida app.js SHA-256 3159F253F96311DC586D602A9C56BE52ABF255FCBD6DB89D985B030DF73F376E; final vigente `7B12FD864B07E11F92FCCD65B859740435A441FE22CA99FDC39B88F730CCF5BF`. Sintaxis y cuatro grupos verificar-ui-08.cjs aprobados; nueva regresión cero/sin saved y ausencia de duración/sin saved. No se repitió suite completa tras este cambio acotado. Sin servicios/base personal.

2026-11-16. Encargo CIR-01, solo public/ y evidencia propia. Partida SHA-256: app.js `B5B4FF19A2BDA4C1B252EF824A3CEA3D7B2FB7F0FE30FE9AAF9CBE72F3119635`; index.html `5CF46F082890AE7FD6DF5D4AB33750900890DFBBA2DE66420913C9BDCACE6E50`. Contrato leído: docs/CONTRATO-CIRCUITOS-v1.md. Sin cambios ajenos detectados respecto a UI-07.

## Resultado y evidencia

Ayuda details breve junto al chat, oculta inicialmente y en salud ausente/false/error; visible solo booleano true. Ejemplos exactos `/circuito serie V=5 R=100,150` y `/circuito paralelo V=12 R=100,200`, con botones Copiar al editor, sin clipboard/permisos ni envío automático. Un borrador no vacío se conserva y se pide retirarlo antes de copiar. Copia deshabilitada y protegida por manejador durante busy o capacidad retirada. Mensaje de revisión accesible y foco al editor. Explica V en voltios, R en ohmios, punto decimal, comas y solo resistencias ideales DC íntegramente serie/paralelo, sin validar montaje físico. No formularios ni panel grande. Nodos opcionales no rompen harness que los omita.

Node v24.22.1. `node --check public/app.js` aprobado. `node --test docs/areas/03-interfaz/verificar-ui-01.cjs docs/areas/03-interfaz/verificar-ui-03.cjs docs/areas/03-interfaz/verificar-ui-05.cjs docs/areas/03-interfaz/verificar-ui-06.cjs docs/areas/03-interfaz/verificar-ui-07.cjs docs/areas/03-interfaz/verificar-ui-08.cjs` → **33/33**, sin omisiones. Tres nuevos grupos: health estricto/ausente/error, ejemplos exactos sin envío ni pérdida de borrador y bloqueo busy, nodos ausentes compatibles. DOM/fetch simulados; no endpoint ni cálculo/modelo real ni aceptación visual. No instala, reinicia ni consulta base personal.

Hashes finales SHA-256: public/app.js `3159F253F96311DC586D602A9C56BE52ABF255FCBD6DB89D985B030DF73F376E`; public/index.html `D97AFB2CACA239132AA3C669356A1DC5B1E969EBE97998AADBE1B09A1A72A3D2`. Sin cambios de progressive.js/CSS ni estáticos nuevos. Registros propios actualizados tras relectura, comprobador verificar-ui-08.cjs nuevo. Próximo paso: Dirección integra backend/capacidad y revisa navegador y cálculo con Calidad, sin que estas pruebas de UI acrediten física ni módulo CIR-01.
