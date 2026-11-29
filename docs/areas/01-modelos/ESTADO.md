# 01 · Modelos y rendimiento

Actualizado: 2026-11-15. Estado vigente: MOD-04 completado en proveedor, verificado sintéticamente; revisión e integración por Dirección pendientes. Sin activación ni IA real.

## MOD-04 · actualización vigente

Retomados archivos parciales tras interrupción por límite de uso, sin sobrescribir rutas ajenas. `generateStream` y parser acotado en src/providers conservan generate/modelo/opciones y métricas. Contrato común v1 releído; comprobadas cotas de línea/cuerpo/texto, UTF-8 estricto, final único tras EOF, aborto, limpieza de lector e inactividad de 60 s simulada. Ejecución actual: 46/46 pruebas oficiales de proveedor/métricas y 9/9 auxiliares de área, cero omisiones. No se usa la antigua cifra 58/58 para aceptar el árbol nuevo. Hashes y límites en ENTREGA-MOD-04.md. Nota correctiva de la primera A añadida en MOD-03. Próximo paso: Calidad y Dirección revisan integración HTTP/DOM; sin llamadas reales, reinicios o activación por esta entrega. Secciones inferiores son históricas.

## MOD-03 · actualización vigente

MOD-02/QA-03 aceptados según Dirección. Revisados piloto DIR-06, protocolo, medidor y dos JSON: 13 éxitos sin cortes, sin mejora de producto demostrada. Recalculadas medianas B/C y corregido en la propuesta el rango HTTP menos motor: 5,19–14,83 ms en conjunto completo. Contrato opcional generateStream, compatibilidad generate, tiempos de primer contenido, terminales, cancelación e invalidación en `PROPUESTA-MOD-03.md`. Texto ya entregado no puede retirarse ni olvidarse retroactivamente. Solo documentos de área; sin nuevas consultas al motor. Siguiente paso: Dirección acuerda política de parciales y contrato con Calidad/Interfaz antes de prototipo. Secciones anteriores conservadas debajo como historia.

## MOD-02 · actualización vigente

Dirección comunica aceptación e integración de MOD-01 y revisión sintética 50/50. Encarga métricas opcionales mediante DIRECTRICES-02. `src/providers/ollama-metrics.cjs` normaliza únicamente siete campos numéricos permitidos y `ollama.cjs` añade `metrics` cuando hay valores válidos. Documentación oficial de unidades verificada; evidencia y contrato en `ENTREGA-MOD-02.md`. Comprobador auxiliar aprobado con Node v24.22.1, sin red. No se editaron app.cjs ni tests/. Dirección conserva integración pública y ensayo aislado; Calidad mantiene pruebas oficiales. Las secciones siguientes son historia de entregas anteriores, no estado vigente.

## MOD-01 · actualización vigente

Encargo posterior autorizado por Dirección: `src/providers/ollama.cjs` exporta `{createOllamaProvider}` con la fábrica provisional copiada literalmente. Conserva transporte, señal, opciones, errores y corte. `src/app.cjs` no se edita: continúa usando su fábrica interna hasta integración. Evidencia, hashes, comprobaciones sintéticas e instrucciones en `ENTREGA-MOD-01.md`. Métricas pospuestas por DIRECTRICES-01 hasta cerrar extracción. No se consultaron datos personales ni se ejecutaron servicios o llamadas reales.

Las secciones inferiores conservan el diagnóstico inicial como historia; la fábrica provisional y el punto de inyección introducidos por DIR-01 reemplazan su descripción inicial de llamada monolítica. El próximo paso es revisión de Calidad e integración por Dirección, antes de instrumentar métricas.

## Responsabilidad y alcance

Adaptadores intercambiables, selección de motores, costo y presupuesto de contexto. Propiedad futura: `src/providers/` y `src/routing/`. En este encargo solo se crean este registro y `BACKLOG.md`. `src/app.cjs` pertenece a Dirección técnica; las pruebas se coordinan con Calidad y la presentación de espera con Interfaz.

## Diagnóstico inicial observado (anterior a DIR-01/MOD-01)

- `src/app.cjs` selecciona por defecto Ollama en `http://127.0.0.1:11434` y `qwen3:4b-instruct`; permite inyectar URL, modelo y fetcher al crear la aplicación. No hay adaptador separado ni selector automático.
- `/api/chat` usa `stream:false`, `think:false`, `keep_alive:'5m'`, contexto 8192, máximo 700 tokens de salida, temperatura 0,4 y timeout de 180 s. La ruta de guardado explícito evita llamar al modelo.
- Contexto: hasta seis recuerdos, contenido limitado a 450 caracteres por recuerdo; historial hasta seis mensajes y aproximadamente 1800 caracteres; entrada hasta 6000 caracteres. Son cotas de caracteres, no garantía de cabida en tokens. La selección de recuerdos corresponde a Memoria.
- Solo se devuelve `elapsedSeconds`, desde antes de fetch hasta procesar la respuesta; no mide toda la ruta ni separa carga, evaluación del prompt y generación. No se exponen contadores de rendimiento del motor. Con respuesta no transmitida no se puede medir tiempo al primer token desde el navegador.
- El servidor declara v0.3.1; `package.json` conserva v0.3.0. La revisión documenta 17 pruebas aprobadas con HTTP simulado y una respuesta real completa en 31,6 s. No se ejecutaron pruebas ni se comprobó disponibilidad actual del motor en este diagnóstico.
- La ruta configurada es local, sin API de pago. No hay medición nueva de energía, RAM, velocidad o costo operativo; no equivale a costo total cero. Voz, Android remoto y conectores no están activos según las fuentes consultadas.

## Fuentes locales consultadas

- Raíz de Mecatrónica: `AGENTS.md`, `README.md`, `ESTADO.md`, `TAREAS.md`, `DECISIONES.md`.
- Cortana: `docs/EQUIPO.md`, `src/app.cjs`, `package.json`, referencias de `tests/app.test.cjs`.
- `docs/USO-LOCAL.md`, `docs/VERIFICACION-v03.md`, `docs/REVISION-v031.md`.
- `docs/MODELOS-Y-HERRAMIENTAS.md`: diseño histórico v0.2; su afirmación de ausencia de proveedores/hardware comprobado no representa el estado posterior.

## Propuesta inicial de entregable (pospuesta por Dirección)

Instrumentación opcional de métricas numéricas y un protocolo reproducible, antes de optimizar. Criterios y protocolo en `BACKLOG.md`. Requiere acordar contrato con Dirección y pruebas con Calidad. No se promete reducción de latencia antes de medir.

No se consultaron `data/` ni logs personales; no se llamó a Ollama, descargaron modelos, reiniciaron servicios ni cambiaron archivos compartidos. Sin bloqueo para el diseño; ejecución e integración quedan fuera de este encargo inicial.
