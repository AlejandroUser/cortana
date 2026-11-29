# Contrato del motor · DIR-01

2026-11-15. Primera preparación autorizada por el usuario en Dirección técnica.

## Implementado en el coordinador

`createApp({provider})` acepta un objeto con `async generate({messages, signal})`.
`messages` contiene objetos `{role, content}` ya preparados por el servidor. `signal` es un AbortSignal con plazo de 180 segundos. El proveedor debe respetar la señal y no mutar mensajes.

Salida: `{reply: string, truncated: boolean}`. `reply` debe contener texto no vacío; `truncated` indica que pudo agotarse la generación. Ejemplos sintéticos: `{reply:'Hola.',truncated:false}` y `{reply:'Explicación parcial',truncated:true}`. Fallos se rechazan mediante Error; timeout conserva nombre `TimeoutError`. No devolver un mensaje de éxito para ocultar indisponibilidad o salida vacía. La aplicación valida la forma de salida y mantiene su respuesta HTTP de error.

Sin proveedor inyectado, `createOllamaProvider` conserva URL, modelo, opciones y transporte previos. DIR-03 integra la fábrica entregada por Modelos desde `src/providers/ollama.cjs`; `src/app.cjs` conserva el reexport. `/api/health` sigue comprobando Ollama; este cambio no habilita un selector general ni una comprobación de salud de otros motores. Inyección para integración programática local, sin selección desde el navegador.

## Límites entre áreas

- Dirección conserva HTTP, autenticación local, sesiones, construcción de contexto, memoria, fuentes y tiempo transcurrido.
- Modelos prepara el futuro módulo en `src/providers/` contra este contrato; no recibe objeto Memory, base de datos, permisos ni acceso al sistema de archivos por esta interfaz. Los mensajes sí incluyen los fragmentos seleccionados: solo usar motores autorizados.
- La interfaz pública continúa recibiendo `session`, `reply`, `truncated`, `elapsedSeconds` y `sources`; guardado explícito conserva su variante `saved` sin llamar al motor. No requiere cambios de Interfaz.
- Calidad conserva la propiedad de `tests/`. Verificar motor simulado, fallo, corte/continuación, olvido e invalidación de respuestas en vuelo. La revisión formal del contrato y pruebas persistentes específicas del proveedor quedan pendientes de esas áreas.

## Coordinación y reversión

Reservar rutas exactas en el backlog de Dirección antes de integrar; releer y comparar revisión/hash inicial. No editar rutas ajenas. Una reserva es acuerdo de coordinación, no un bloqueo del sistema.

DIR-01 no modifica SQLite, parámetros del modelo ni la instancia activa. Copia técnica previa: `docs/areas/00-direccion/app-antes-DIR01.cjs`; no ejecutarla desde allí. Para revertir, comparar primero cambios posteriores y restaurar únicamente la parte de DIR-01 en `src/app.cjs`. Sin reinicio ni migración automática.

## MOD-02 aceptado por Dirección · 2026-11-15
El proveedor externo puede añadir metrics con lista cerrada opcional de números: totalMs, loadMs, promptEvalMs, evalMs, promptTokens, outputTokens y tokensPerSecond. Ausencias/valores inválidos se omiten. No cambia contrato HTTP: app.cjs aún no expone ese campo. Normalizador en src/providers/ollama-metrics.cjs; evidencia y límites en areas/00-direccion/REVISION-MOD02-QA03.md. Preparado para ensayo aislado, sin mejora de velocidad demostrada.

