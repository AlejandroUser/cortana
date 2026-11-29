# Trabajo conjunto entre Codex y Antigravity

El piloto usa la CLI existente de Antigravity y archivos de entrega locales en Cortana.

1. Codex escribe el objetivo, el esquema de entrada, los casos ya cubiertos, los archivos permitidos y el criterio de cierre. El encargo debe contener solo material autorizado para compartir con Antigravity.
2. Desde la carpeta Cortana, ejecutar `node scripts/entrega-gravity.cjs ruta-del-encargo.md`. El script envía el texto del encargo y devuelve la ruta de una carpeta de trabajo propia bajo `.local/entregas-gravity/`.
3. Revisar `respuesta.md` y `estado.json`. Un proceso exitoso deja la respuesta pendiente de revisión. Codex comprueba el esquema, detecta duplicados, incorpora los cambios y ejecuta la prueba correspondiente.
4. Si hace falta una corrección, enviar un encargo nuevo con el hallazgo y el ejemplo mínimo. El registro de dirección conserva solo resultados verificados y decisiones reutilizables.

La CLI corre en modo de planificación con sandbox. Cada invocación empieza en una carpeta que contiene solo su encargo. Los archivos quedan fuera de Git. El flujo usa la sesión configurada de Antigravity.

## Piloto del 18 de noviembre de 2026

Antigravity recibió dos encargos. El primero propuso casos ya cubiertos y un esquema incompatible. Codex devolvió el esquema exacto y el hueco por cubrir. En el segundo encargo, Antigravity devolvió el caso de una decisión vacía. Codex adaptó su identificador, incorporó el caso y verificó 13 de 13 resultados, la suite Python y tres pruebas de integración Blue. El segundo encargo incluyó el registro esperado: el piloto valida el traspaso, la corrección y la integración de una tarea acotada. Queda por medir el ahorro de tiempo o cuota en entregas comparables.

## Flujo de desarrollo y medición · 2026-11-20

La primera entrega es GRAVITY-DESKTOP-01. Dirección mantiene el contrato y verifica el resultado. Antigravity propone pruebas de interfaz con datos ficticios. Una entrega de implementación posterior debe declarar archivos permitidos, cambios y prueba de aceptación. Cada invocación guarda modelo solicitado, bytes del encargo y duración. Para fijar el modelo, usa el segundo argumento del script entrega-gravity.cjs.

Comparar Gemini 3.8 Flash High con Gemini 4 Neon High usando el mismo encargo, contexto y criterios. Ejecutar en sesiones nuevas y alternar el orden. Registrar tokens de entrada, salida y caché si la CLI los informa, minutos, correcciones y casos aceptados. Marcar métricas no disponibles. Sumar los tokens de todos los intentos para obtener el consumo por entrega aceptada. Calidad del producto se mide por casos aprobados en Windows y Android antes y después de integrar, con los mismos criterios.

Google comunica 32 % menos coste por tarea frente a Carbon en su comparación, no una reducción de tokens frente a Flash. La ficha de Neon informa 65,2 % en Terminal-Bench 4.1 y 46,2 % en FrontierCode 2.0. Son resultados externos; no constituyen una medición de Cortana. La CLI 1.5.13 de la sesión actual solo mostró Gemini 3.8 Flash en el catálogo de Gemini. Neon se reevalúa cuando aparezca en la cuenta o en el cliente.

### Primera entrega observada

Gemini 3.8 Flash High devolvió seis casos en 21,23 s de ejecución reportada. La CLI informó 10 946 tokens de entrada, 2266 de salida y 13 212 en total; 1869 de razonamiento reportados por separado y cero tokens de caché. La primera invocación no devolvió respuesta ni métricas. El reintento en JSON funcionó. Se corrigió una afirmación de validación sin evidencia. La matriz revisada quedó en .local/entregas-gravity/encargo-Oqv4jg/matriz-revisada.md. Falta ejecutar esa matriz y repetir con Neon.
