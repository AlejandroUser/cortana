# MOD-02 · Métricas opcionales

2026-11-15. Encargo de Dirección según DIRECTRICES-02.md. Partida registrada antes de editar (SHA256; rutas relativas a Cortana):

- `src/providers/ollama.cjs`: `DE29158AC5AB7FE43E824C36967605974FF8F3F1B04C89FCE72AF9E539C8EF89`.
- `docs/areas/01-modelos/ESTADO.md`: `239DF2599C54E7BDFCCD98D64AB3DB06DD58103A7DEF744233915F3C8545EC8C`.
- `docs/areas/01-modelos/BACKLOG.md`: `F9EC0115A856A655A8F01191DED809B1843713920841CFBB81784EAA2491630B`.
- Nuevos: este informe, `src/providers/ollama-metrics.cjs` y comprobador auxiliar de área `verificar-mod02.cjs`.

## Fuente oficial verificada

[Ollama: Generate a chat message](https://docs.ollama.com/api/chat), consultada 2026-11-15: total_duration, load_duration, prompt_eval_duration y eval_duration se expresan en nanosegundos; prompt_eval_count cuenta tokens de entrada y eval_count tokens generados. La documentación consultada no prueba qué campos entrega la instalación local: no se consultó Ollama real.

## Resultado y contrato

Creado `src/providers/ollama-metrics.cjs`, export `{normalizeOllamaMetrics}`. Entrada: respuesta Ollama; salida: objeto nuevo con campos válidos o `undefined` cuando no hay ninguno. No muta entrada. Lista cerrada:

| Fuente Ollama | Salida | Conversión/validación |
|---|---|---|
| total_duration | totalMs | Número finito no negativo / 1e6 |
| load_duration | loadMs | Número finito no negativo / 1e6 |
| prompt_eval_duration | promptEvalMs | Número finito no negativo / 1e6 |
| eval_duration | evalMs | Número finito no negativo / 1e6 |
| prompt_eval_count | promptTokens | Entero seguro no negativo |
| eval_count | outputTokens | Entero seguro no negativo |
| Derivada | tokensPerSecond | outputTokens / evalMs × 1000, solo evalMs > 0 y resultado finito |

Sin redondeo adicional; cero informado se conserva, ausencia o valor inválido no se sustituye por cero. Strings, booleanos, NaN, infinitos y negativos se omiten; contadores fraccionarios o inseguros también. Una duración extremadamente pequeña puede subdesbordar a cero en Number; entonces no hay tasa. No se copian claves desconocidas, texto ni credenciales. Si falta un componente, no se inventan totales ni se calcula tasa. totalMs es duración informada por Ollama, no tiempo HTTP ni reloj del coordinador.

`ollama.cjs` añade `metrics` únicamente si el normalizador devuelve campos. `{reply,truncated}` permanece sin cambios, al igual que señal, opciones y mensajes de error. No cambia manejo previo de respuestas malformadas ni convierte errores en éxito. Normalizador sin efectos de importación ni dependencias; sin persistencia, logs o consultas.

Ejemplo sintético: eval_duration = 2000000000 y eval_count = 40 producen `{evalMs:2000,outputTokens:40,tokensPerSecond:20}`. No es un resultado de hardware real.

## Evidencia

Ejecutado `node docs/areas/01-modelos/verificar-mod02.cjs`: aprobado, Node v24.22.1. Verifica conversión completa, tasa, ceros, datos ausentes/invalidos, contadores fraccionarios/inseguros, claves extra, objeto congelado, opciones de petición, señal, respuesta sin métricas, corte por motivo y contador, vacío, HTTP fallido y propagación de TimeoutError. Transporte inyectado y fetch global bloqueado; cero llamadas reales. Las pruebas oficiales bajo tests/ pertenecen a Calidad; no se ejecutó suite global ni benchmark.

SHA256 de entrega:

- `src/providers/ollama.cjs`: `DD0AF4D91D263789AD183C2AF82B13840CEE3F3A46B8B63F0651BC50EB773E38`.
- `src/providers/ollama-metrics.cjs`: `79EA75E5E46F6DA760AE8F48D854B45BE9E4DE6CFDFDB7B10F317C436D5F45B5`.
- `docs/areas/01-modelos/verificar-mod02.cjs`: `B95C98D0EF3EFB7C3154234221E4F1FAD16A1F7D7C6F4CE031DE6092759FCF59`.

## Integración y límites

Solo se modificó el proveedor y registros propios; se crearon normalizador, comprobador e informe. Sin app.cjs/tests/, datos personales, servicios, instalaciones, reinicios o mensajes a otros chats. Estado y backlog actualizados; informes anteriores preservados como evidencia histórica.

Dirección debe revisar junto a Calidad antes de consumir métricas en ensayo aislado. No se requiere cambiar la firma de fábrica o generate; el campo es aditivo. No activar exposición al navegador por esta entrega. Medición monotónica, línea base y optimizaciones quedan a encargos posteriores. Reversión acotada: retirar import/normalización y campo opcional del proveedor tras revisar cambios posteriores; no hay migración ni parámetros nuevos. El auxiliar de MOD-01 era comparación histórica contra fábrica interna y no aplica después de integración/MOD-02.
