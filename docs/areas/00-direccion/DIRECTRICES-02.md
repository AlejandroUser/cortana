# MOD-02 · observabilidad mínima

2026-11-15. Dirección habilita preparar medición tras integrar MOD-01 y aceptar QA-02 sintético. No habilita benchmark pesado simultáneo, instalación, cambios de modelo ni cuentas. Revisión visual sintética realizada; lector real y aplicación a instancia personal se registran aparte.

## Contrato aditivo para revisión

`generate` conserva `{reply,truncated}` y puede añadir `metrics` con lista cerrada de campos numéricos: `totalMs`, `loadMs`, `promptEvalMs`, `evalMs`, `promptTokens`, `outputTokens`, `tokensPerSecond`. Todos opcionales; ausencia se omite, nunca se convierte a cero. Duraciones finitas no negativas; contadores enteros seguros no negativos; tasa solo con duración de generación positiva y contador válido. No admitir strings, Infinity, NaN, booleanos o claves desconocidas; la conversión de unidades se verifica contra documentación oficial de Ollama. Métricas inválidas no rompen texto válido.

Sin cambios de opciones, errores, cortes, memoria o sesiones. Sin persistencia ni logs de mensajes, respuestas, IDs personales o credenciales. No devolver el objeto bruto de Ollama. Medición monotónica del tiempo del coordinador se reserva a Dirección; no requiere cambiar `elapsedSeconds` existente en esta entrega.

Modelos implementa normalizador y campo opcional en `src/providers/`; documenta unidades con enlaces oficiales, ejemplo sintético y fallos. No editar app.cjs ni tests/. Calidad prepara casos sobre normalizador/módulo, sin editar proveedor. Entregas y hashes en registros propios. Modelos puede preparar comprobador auxiliar propio; pruebas oficiales pertenecen a Calidad. Ambas áreas pueden leer la entrega de la otra sin enviar mensajes.

Aceptación: respuesta sin métricas sigue idéntica; valores conocidos convierten unidades/tasa correctamente; valores inválidos se omiten; cero duración no divide; errores/timeout siguen rechazándose; objeto de salida carece de texto extra/credenciales. Suite integrada y contrato público preservados. No activar exposición de métricas al navegador hasta revisión de Dirección.

Después de aceptación: Dirección integra únicamente campos permitidos en herramienta de ensayo aislada y coordina línea base secuencial. El benchmark y cualquier optimización son encargos posteriores; no ejecutar consultas repetidas a Ollama en este encargo.
