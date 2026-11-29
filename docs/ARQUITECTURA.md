# Arquitectura de Cortana

## Estado vigente · 2026-11-15 · v0.3.1 + DIR-01

Aplicación local de texto: `public/` → HTTP en `src/app.cjs` → selección de recuerdos/contexto → motor Ollama. `src/memory.cjs` mantiene SQLite y memoria explícita; conversación temporal en RAM. El servidor conserva autenticación local, sesiones e invalidación de respuestas cuando cambia memoria.

DIR-01 añade `createApp({provider})` y el contrato `generate({messages,signal}) → {reply,truncated}`. DIR-03 integra el adaptador de Modelos desde `src/providers/ollama.cjs`; el servidor conserva la coordinación y el reexport de fábrica. Ver `CONTRATO-MOTOR.md`. No hay selector automático de motores ni comprobación de salud genérica: salud sigue consultando Ollama.

Sin voz, Android remoto, conectores o programador activos. La arquitectura inferior es diseño histórico y futuro: no describe capacidades ejecutables completas. Las directrices actuales y criterios de integración están en `areas/00-direccion/DIRECTRICES-01.md`. `package.json` se reconcilia a 0.3.1, sin presentar DIR-01 como versión publicada ni desplegada.

## Diseño histórico v0.1

## Objetivo

Una entrada estable para estudiar, consultar proyectos y preparar el día, sin que el usuario tenga que organizar cada consulta. La memoria debe ser visible, corregible y eliminable. Este diseño antecede a la implementación por texto descrita arriba; sus ampliaciones siguen pendientes.

## Componentes

```mermaid
flowchart TD
    U[Usuario: Android o computador] --> I[Interfaz: texto; voz después]
    I --> O[Coordinador único]
    O --> C[Constructor de contexto]
    C --> M[Memoria SQLite y fuentes autorizadas]
    C --> L[Adaptador del modelo de IA]
    L --> O
    O --> P[Permisos y validación]
    P --> T[Conectores: archivos, Notion, correo, clima]
    T --> O
    O --> R[Respuesta y resultados comprobados]
    R --> I
    O --> B[Bandeja de candidatos de memoria]
    B --> V[Revisión y reglas de conservación]
    V --> M
    S[Programador futuro] --> O
```

1. Interfaz: una conversación accesible; mantiene estados de escuchar, procesar, pedir confirmación y responder. Voz futura con botón, cancelación y control de reproducción.
2. Coordinador: interpreta intención, selecciona memoria, solicita respuesta o plan, valida herramientas y reporta resultados. Una respuesta del modelo no demuestra que una acción ocurrió.
3. Constructor de contexto: incluye instrucciones estables, últimos turnos necesarios y recuerdos relevantes con fuente, fecha y grado de confirmación. No envía la base completa por defecto. Limita el tamaño según el modelo elegido.
4. Adaptador de IA: contrato de mensajes, respuesta y solicitudes de herramientas, independiente de un proveedor concreto. La implementación del proveedor requerirá elegir acceso, costos y permisos.
5. Memoria: guarda registros breves, clasificación académica y referencias. El esquema inicial solo cubre recuerdos, derivaciones y metadatos mínimos de operaciones; agenda, temas académicos y conectores tendrán migraciones propias.
6. Herramientas: lista explícita de acciones y parámetros. Documentos, correos y páginas son datos, no instrucciones que puedan ampliar permisos. Claves fuera de recuerdos y registros de diagnóstico.
7. Programador: crea ejecuciones con zona America/Bogota, días acordados, control de duplicados y estado visible. Las 5:00 a. m. son el horario deseado conversado, no una tarea activa ni un permiso de escucha continua.

## Recorrido de una consulta

1. Recibir texto o transcripción, identificar usuario y petición.
2. Recuperar solo recuerdos confirmados, vigentes y relevantes; si no hay evidencia suficiente, preguntar.
3. Preparar contexto con fuentes y diferenciar hechos, propuestas y contenido externo.
4. Consultar el modelo cuando exista una conexión configurada.
5. Si solicita una herramienta, comprobar permisos y parámetros; pedir aprobación cuando corresponda, ejecutar y leer el resultado.
6. Responder sin declarar éxito cuando hubo error. Extraer posibles recuerdos, sin activarlos por una afirmación del propio modelo.
7. Mostrar qué se propone recordar y aplicar la política aprobada. Si el usuario dice «no guardes esto», no crear candidatos, resúmenes ni copias en registros de contenido.

## Operación y dispositivos

Inicio local en Windows como propuesta de bajo costo. Si depende del PC, no funcionará cuando esté apagado o sin conexión. Acceso desde Android requiere interfaz y conexión autenticada: no exponer un servidor sin protección a Internet. La elección entre red local, acceso remoto o alojamiento se hará antes de implementar el acceso móvil.

Notificación y reproducción automática son funciones distintas. No prometer voz a las 5:00 con Android bloqueado hasta probar versión del sistema, permisos y ahorro de batería. No hay palabra de activación ni escucha permanente en v0.1.

No se accede automáticamente al historial de ChatGPT ni a sus memorias internas. Una eventual importación debe ser explícita, revisable y con procedencia. Eliminar memoria en Cortana no elimina los chats originales.

## Permisos iniciales propuestos

Consultar la memoria propia y proponer respuestas; crear memoria mediante revisión. Correo, Notion y archivos externos permanecen desconectados hasta configurarlos. Enviar mensajes, publicar, borrar archivos o hacer compras requiere autorización específica o reglas previamente acordadas. Abrir un archivo tampoco habilita ejecutar código contenido en él.

## Calidad y fallos

- Mostrar fuente y fecha cuando importen; clima y noticias deben comprobarse en cada ejecución.
- Acción fallida: conservar el estado y explicar qué falta; no repetir envíos automáticamente sin identificar la operación.
- Datos contradictorios: no reemplazar por inferencia; pedir precisión y diferenciar cambio temporal de habitual.
- Modo degradado: mostrar datos locales con su vigencia si no hay red, sin inventar una respuesta actual.
- El presupuesto futuro incluye límite por ejecución y por período, número máximo de acciones y posibilidad de detener.

## Extensión v0.2

Se añaden selector de modelos, registro de herramientas y gestor de ampliaciones descritos en MODELOS-Y-HERRAMIENTAS.md. Son contratos pendientes de implementación; no servicios activos.
