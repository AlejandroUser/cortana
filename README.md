# Cortana · Asistente local v0.3.1

Arquitectura v0.2 del 15 de noviembre de 2026. Proyecto técnico alojado en Mecatrónica por instrucción del usuario; antes llamado JARVIS. No se crea otro chat ni proyecto en la aplicación.

## Qué hay ahora

- [Arquitectura](docs/ARQUITECTURA.md): componentes, límites y recorrido de una petición.
- [Cerebro](docs/CEREBRO.md): modelo, contexto, memoria y personalidad explicados.
- [Memoria](docs/MEMORIA.md): propuesta de conservación, corrección, caducidad y borrado.
- [Plan](docs/PLAN.md): etapas y criterios para ampliar el sistema.
- [Esquema SQLite](storage/schema.sql): estructura inicial verificable de memoria local.
- [Pruebas](tests/schema.test.cjs): comprobaciones de las reglas de almacenamiento.

Actualización v0.3: hay aplicación por texto, servidor local, IA mediante Ollama y memoria explícita. Las secciones de arquitectura se conservan como antecedentes. Micrófono, notificaciones, conectores externos y limpieza programada siguen pendientes. No se han copiado correos, notas de Notion ni conversaciones a una base de datos. La política de plazos es propuesta y debe aprobarse antes de activar conservación o limpieza reales.

## Verificación sin servicios ni pagos

Desde esta carpeta, con Node 24 compatible con node:sqlite:

    node --test tests/schema.test.cjs

Las pruebas crean bases efímeras en memoria; no crean una base con información personal; la aplicación real sí crea data/cortana.sqlite para recuerdos guardados explícitamente. No se necesitan paquetes externos ni credenciales.

## Decisiones de diseño iniciales

Una sola aplicación coordinadora y un modelo intercambiable; memoria local separada; acciones mediante conectores con permisos definidos. Primero texto y memoria, después voz y acceso móvil, y finalmente herramientas y programación. Evitar múltiples agentes y servicios hasta que un caso concreto los justifique.

SQLite es el almacenamiento inicial propuesto. Notion puede ser una vista o integración posterior, con responsabilidades de escritura definidas para no crear dos fuentes contradictorias. La v0.3 usa Ollama local con qwen3:4b-instruct. El alojamiento remoto y presupuesto futuro quedan pendientes; no se ha configurado una API de pago.

## Extensión v0.2

Nombre confirmado: Cortana. Fuente técnica vigente: esta carpeta. Ver [Modelos y herramientas](docs/MODELOS-Y-HERRAMIENTAS.md) para independencia de ChatGPT, elección de motores y mejora supervisada.

## Versión funcional v0.3 · 15 de noviembre de 2026

Las notas anteriores describen la arquitectura histórica. Ahora hay una aplicación local por texto, conectada a Ollama y qwen3:4b-instruct, con memoria explícita SQLite. Conversación temporal en RAM; guardar, corregir y olvidar desde el panel. Ver docs/USO-LOCAL.md. Voz, conexión móvil remota, correo, Notion y noticias siguen pendientes. No hay inicio automático con Windows ni escucha continua.

Iniciar con INICIAR-CORTANA.ps1 o node src/app.cjs y abrir http://127.0.0.1:4317. El modelo debe estar descargado. El adaptador actual usa solo Ollama local; los modelos múltiples siguen como diseño. Las pruebas se ejecutan con node --test tests/*.test.cjs.


## Revisión v0.3.1 · 15 de noviembre de 2026

Corregidos formato de respuestas y corte silencioso de la generación. Ahora se piden planes iniciales breves, se muestran listas/títulos, tiempo de espera y opción de continuar al alcanzar el límite. Se acota el texto de contexto. Diecisiete pruebas aprobadas; respuesta académica real completa observada en 31,6 s. La memoria existente se conserva. Ver docs/REVISION-v031.md. No es una garantía de velocidad ni exactitud; voz, Android y conectores siguen pendientes.

## Desarrollo por áreas

El trabajo se organiza en siete chats del proyecto Mecatrónica. Leer docs/EQUIPO.md para responsabilidades, registros y coordinación de archivos. No son agentes autónomos dentro de Cortana.

## Entrega progresiva local · DIR08 · 2026-11-15
El lanzador habitual habilita respuestas por fragmentos tras verificación aislada de Dirección. Texto parcial hasta final confirmado; se conserva modo JSON y guardado explícito. Recargar página tras reiniciar servidor. Ver docs/areas/00-direccion/VERIFICACION-DIR08.md para evidencia y límites. Inicio tradicional: detener únicamente Cortana y ejecutar INICIAR-CORTANA.ps1 -SinProgresivo. La fábrica createApp sigue desactivada por defecto; inicio directo requiere CORTANA_STREAMING=1 para progresivo.


## Copia de desarrollo

Esta revisión contiene código, documentación técnica, ejemplos sintéticos y pruebas. Las credenciales de integraciones, bases personales y evidencias del equipo se conservan en su instalación local.

En Windows, usar Node 24 o posterior y ejecutar `npm ci`. Para lanzar la aplicación local, consultar [Uso local](docs/USO-LOCAL.md). El verificador de Blue también requiere Python 3.12 y las dependencias del [laboratorio defensivo](docs/areas/00-direccion/agentes/sigma/REGRESION-DEFENSIVA.md); el entorno Python se prepara localmente. Las integraciones de Google y Tailscale requieren autorización desde cada instalación.
