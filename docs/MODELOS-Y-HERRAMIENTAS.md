# Cortana · modelos intercambiables y ampliación de capacidades

Diseño v0.2 del 15 de noviembre de 2026. Especificación, sin proveedores conectados, instalaciones ni autonomía activa.

## Independencia de ChatGPT

Cortana será una aplicación propia: su identidad, memoria, interfaz, tareas y permisos no dependen del historial ni de la suscripción de ChatGPT. ChatGPT/Codex pueden ayudar a desarrollarla. El motor de IA se conecta por adaptadores intercambiables: modelos locales, servicios remotos o una combinación. No se transfiere automáticamente el acceso de Plus a APIs de otros proveedores.

No estar atada a ChatGPT no equivale a funcionar completamente sin Internet: correo, clima y noticias actualizados necesitan acceso a sus fuentes. Un modelo local requiere hardware adecuado, almacenamiento, energía y una licencia compatible. No se han comprobado RAM, GPU ni modelos instalados; no elegir tamaño ni prometer velocidad hasta medirlos.

## Arquitectura ampliada

```mermaid
flowchart TD
    U[Usuario: Android y Windows] --> C[Coordinador Cortana]
    C <--> M[Memoria propia y fuentes]
    C --> R[Selector de modelos]
    R --> L[Modelo local aprobado]
    R --> N[Proveedor remoto aprobado]
    C --> P[Políticas: datos, permisos y presupuesto]
    P --> T[Registro de herramientas verificadas]
    T --> C
    C --> G[Gestor de capacidades faltantes]
    G --> E[Evaluar y probar integración aislada]
    E --> A[Revisión y autorización de activación]
    A --> T
```

## Selección de modelos

Un registro describe modelo, capacidades verificadas, acceso local/remoto, categorías de datos permitidas, tamaño de contexto, costo conocido, licencia y resultados de pruebas. No basta con que un modelo afirme ser competente.

Orden de decisión propuesto:

1. Comprobar si una herramienta determinista resuelve la petición sin IA (por ejemplo, consultar una tarea).
2. Filtrar modelos habilitados por capacidades, política de datos, permisos y presupuesto disponible.
3. Elegir el modelo de menor costo/latencia que haya pasado las pruebas del tipo de tarea. Un modelo barato que no cumple no es elegible.
4. Evaluar el resultado mediante comprobaciones concretas: fuentes, formato válido, tests de código o resultado de herramienta. La confianza verbal del modelo no es una prueba.
5. Si falla, clasificar la causa: falta de datos, credenciales, herramienta, contexto, capacidad o error temporal. Preguntar por datos si eso basta; no escalar todo a un modelo más caro.
6. Reintentar o cambiar a un modelo aprobado con límite explícito. Agotado el límite, explicar la dificultad; no entrar en bucle.

Cambiar de proveedor reconstruye el contexto mínimo necesario y respeta las reglas de memoria. Datos no autorizados para salir del equipo no se envían a un proveedor remoto aunque el modelo local falle. Una restricción de permisos o seguridad no se trata como un fallo que se pueda evitar mediante otro modelo.

Ejemplos de rutas propuestas, sin modelos concretos elegidos: clasificación breve local; razonamiento complejo con motor probado; imágenes solo con motor de visión; audio con transcripción y voz separadas. La selección automática se limita al catálogo previamente configurado, no a cualquier servicio de Internet.

## Tres formas distintas de mejorar

1. Recordar: actualizar preferencias, conocimientos y procedimientos revisados. No cambia los parámetros del modelo.
2. Ampliar capacidades: añadir una herramienta o adaptador, con permisos y pruebas.
3. Cambiar el software o entrenar un modelo: proceso de desarrollo independiente; no ocurre por conversar. El entrenamiento no es necesario para la primera Cortana.

## Cuando falte una herramienta

Puede detectar la necesidad, investigar alternativas existentes y preparar una integración. Ejemplo: falta consultar el horario universitario; comparar calendario, importación de archivo y API institucional antes de proponer controlar el navegador.

Ciclo propuesto: necesidad reproducible → búsqueda de fuentes oficiales → comparación de licencia, mantenimiento, datos, costo y permisos → propuesta concreta → implementación aislada autorizada → pruebas con datos sintéticos → revisión del cambio → activación y monitoreo → reversión si falla.

Un documento externo no puede autorizar instalaciones. Descargar paquetes, ejecutar código, conceder acceso a correo o cambiar reglas son acciones distintas de descubrir una herramienta. La configuración inicial solo permite proponer. Se podrá preautorizar más adelante un catálogo acotado de herramientas, rutas y operaciones gratuitas; no hay autorización general para instalar cualquier cosa o modificar el núcleo en producción.

## Contenido mínimo de una propuesta de ampliación

- Necesidad y ejemplo que hoy falla.
- Alternativas y fuentes; por qué no basta una herramienta existente habilitada.
- Permisos, datos que se leen/escriben y destinos de red.
- Dependencias, licencia y versiones comprobadas.
- Costo inicial y recurrente; comportamiento si no hay presupuesto.
- Pruebas, criterio de éxito y plan de reversión.
- Estado: detectada, propuesta, autorizada, en prueba, aprobada, activa, deshabilitada o rechazada.

## Reutilización y tecnologías candidatas

Ollama puede servir modelos locales y soporta llamadas a herramientas en modelos compatibles. LiteLLM ofrece enrutamiento y alternativas entre modelos; no se incorpora hasta que simplifique una necesidad real. MCP puede estandarizar conectores; sus anotaciones no garantizan por sí solas seguridad o permisos.

Referencias oficiales consultadas el 15 de noviembre de 2026:

- https://docs.ollama.com/api/introduction
- https://docs.ollama.com/capabilities/tool-calling
- https://docs.litellm.ai/docs/router/learn/reliability
- https://blog.modelcontextprotocol.io/posts/2026-03-16-tool-annotations/

Ninguna de estas tecnologías está instalada o configurada por este cambio. Selección definitiva pendiente de requisitos, hardware y presupuesto.
