# DIR-04 · aceptación de texto y preparación de métricas

2026-11-15. Dirección revisa QA-02 y corrección UI-01. Sin datos personales, migraciones o reinicio de la instancia habitual.

## Resultado

Aceptados QA-02 y corrección de respuestas/errores obsoletos en UI-01 para uso local por texto, con límites de accesibilidad declarados. No se certifica conformidad de accesibilidad ni se considera comprobado lector de pantalla. La aplicación a la instancia habitual y revisión completa de accesibilidad siguen pendientes; no se declara completada toda la ventana de semana 1.

## Evidencia

- Código revisado: src/app.cjs SHA256 20973FB8155EFE852B51F2E24F5C64CE082F1346236B2E50AE3490706D470540; public/app.js 1DEDACD10050DD509625048D1123B3870E7B78A8B3C843844340B04E16A3D8BC. Coinciden con QA-02.
- Dirección repite `node --test tests/*.test.cjs`: 50 aprobadas, cero fallidas/omitidas, Node 24.22.1, duración runner 309,3154 ms. Proveedor sigue cubierto por dos rutas a la misma fábrica, no dos motores.
- Navegador integrado con instancia efímera de `servidor-verificacion.cjs`: observados espera y botones deshabilitados; respuesta con títulos/lista/fórmula; corte/Continuar; borrador conservado; fallo y recuperación explícita en sesión nueva sin reenvío; Enter envía, Shift+Enter añade salto y Tab llega a Enviar.
- Comprobación a 360 × 800: innerWidth 360 y ancho de documento 345, sin desborde horizontal en esa vista. No representa teléfono físico, zoom 200 % ni auditoría de todos los estados. Viewport restaurado al terminar.
- Captura sintética: `verificacion-ui-DIR04.png`. Sin recuerdos reales. Comprobación de layout en tamaño normal observada; accesibilidad se limita a estados/roles y teclado probado, no anuncios efectivos de lector.
- Ollama disponible con qwen3:4b-instruct. `node docs/areas/00-direccion/verificar-real-DIR04.cjs` aprobado: SQLite en memoria, guardar/corregir recuerdo ficticio vía HTTP, verificar que contexto incluye corrección y excluye texto anterior; respuesta real recupera el dato corregido y calcula 6 V para 2 A y 3 ohmios; sin truncamiento, 32,9 s. Olvido vía HTTP deja memoria vacía. No se hizo segunda consulta tras olvido en esta prueba real; esa exclusión se cubre con tests simulados y evidencia histórica separada.

Solo una consulta real; no benchmark ni prueba de exactitud general o mejora de velocidad. Script no escribe mensajes/recuerdos/respuestas en logs; salida agregada numérica/booleana. Instancia de prueba real cerrada al finalizar; servidor sintético detenido mediante interrupción. La base personal no se abrió.

## Siguiente entrega

MOD-02 y QA-03 enviados a los chats existentes con confirmación de herramienta. Alcance y contrato en DIRECTRICES-02.md: normalizar métricas numéricas opcionales, sin cambios de parámetros ni benchmark todavía. Dirección espera evidencia para integrar; no exponer métricas al navegador antes de revisión. Voz, Android, memoria académica e integraciones siguen diferidos.
