# DIR-08 · aceptación e inicio progresivo

2026-11-15. Dirección revisa MOD-04, UI-03 y QA-05. Proveedor/UI coinciden con hashes finales de sus informes; servidor incorporó ruta estática `/progressive.js` sin ampliar acceso al disco.

## Resultado verificado

- Suite integrada repetida tras añadir estático: 106/106, cero fallidas/omitidas. Después de configurar inicio por variable de entorno y lanzador, repetición: 106/106, 1175,13 ms, Node 24.22.1. Incluye contenedores/subcasos y tres auxiliares DIR07, no 106 escenarios de IA independientes.
- Prueba de navegador integrado con servidor efímero, SQLite en memoria, `enableStreaming:true` y Ollama real: consulta académica mostró burbuja parcial mientras generación seguía, controles bloqueados y borrador preservado; después formato final con cinco pasos y cálculo 2 A × 3 Ω = 6 voltios. Final observado 36,5 s, sin corte ni errores de consola. No es benchmark comparable al piloto por distinta consulta/salida/condición de carga.
- Capturas aisladas `stream-parcial-DIR08.png` y `stream-final-DIR08.png`; solo datos sintéticos. Texto parcial es plano, con delimitadores visibles hasta confirmación; final se formatea mediante render seguro. No se certifica lector de pantalla ni zoom 200 %.
- Comprobación HTTP real adicional desde `verificar-progresivo-real.cjs`: primer contenido no blanco recibido 774,0152 ms; total 3387,7592 ms; 19 deltas; cálculo correcto, texto final igual a deltas con trim, sin truncamiento y contexto confirmado. Datos numéricos en `progresivo-real-DIR08.json`, sin contenido de respuestas. Una sola muestra, no tiempo de pintura DOM ni promesa de velocidad general.

## Aplicación a instancia habitual

`createApp` sigue desactivado por defecto para integraciones programáticas. Ejecutable `src/app.cjs` habilita solo si `CORTANA_STREAMING=1`. El lanzador habitual asigna esa variable al proceso nuevo, restaura entorno de su invocador y permite `-SinProgresivo` para inicio tradicional. No instala nada ni cambia modelo/opciones.

Aplicación coordinada tras pruebas: comprobar salud en puerto 4317; si había servidor, identificar único proceso node con comando src/app.cjs antes de detenerlo. Ejecutar lanzador actualizado y comprobar salud sin leer recuerdos: application=cortana, modelo qwen3:4b-instruct, ready=true, streamingAvailable=true. Servidor de ensayo detenido al terminar. La aplicación abre su base existente para uso normal; no se inspeccionó contenido personal, no se reemplazó ni migró la base. Reinicio limpia conversación temporal, conserva recuerdos persistentes.

Página abierta previamente debe recargarse para recibir token del proceso nuevo y scripts actualizados. No se enviaron preguntas de ensayo a la instancia personal.

## Alcance y reversión

Aceptación funcional local del prototipo v1 bajo evidencia anterior. No garantiza parar cómputo del motor al cerrar cliente, lectura accesible completa, todas las carreras o comportamiento de red remota. Texto ya mostrado no puede olvidarse retroactivamente; invalidación retira parcial y evita commit de contexto obsoleto, sin prometer borrar lo leído/copiadо. Sin pausa/cancelación de usuario, voz, Android remoto ni conectores activos.

Reversión sin tocar datos: detener únicamente proceso de Cortana identificado y ejecutar `INICIAR-CORTANA.ps1 -SinProgresivo`. Mientras exista servidor, el lanzador lo reutiliza: el parámetro no cambia un proceso ya activo. Arranque directo sin variable conserva JSON. Mantener módulos presentes permite recuperación reversible sin restaurar SQLite. Copia del lanzador anterior en `INICIAR-antes-DIR08.ps1` y servidor preprototipo en `app-antes-DIR07.cjs`; comparar cambios posteriores antes de restaurar código, no ejecutar copias desde docs.

Pendientes: lector real/zoom y revisión adicional de backpressure/fronteras exactas de envelopes HTTP como señaló QA-05; no declarar cobertura exhaustiva. La identificación de versión sigue 0.3.1 por compatibilidad de la base, con incremento funcional DIR08 registrado explícitamente; todavía no una publicación versionada externa.
