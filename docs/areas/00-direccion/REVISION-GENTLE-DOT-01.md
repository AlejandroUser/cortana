# Gentle Dot: revisión y adaptación para Cortana

Fecha: 2026-11-16. Origen: usuario comparte repositorio y video y solicita tomar lo necesario. Entrega documental; no instala Gentle Dot, cambia el motor, reinicia Cortana ni activa capacidades nuevas.

## Evidencia y límites

- [Repositorio](https://github.com/Gentleman-Programming/gentle-dot), revisión de fuentes fijada al commit `f97d56d884b1d3c178f415b95d486464e7b220bf`. Lectura de README, diseño, licencia, parte de la guía Windows y fragmentos de `bridge.ts`. No auditoría completa ni ejecución del proyecto.
- [Video: «Me hice mi propio asistente de IA (open source). Por qué y cómo»](https://www.youtube.com/watch?v=mXQEpPqhOqU). Revisadas descripción y transcripción automática completa, duración 12:55; no prueba propia de sus demostraciones. Los nombres transcritos pueden contener errores; para componentes prevalecen las fuentes del repositorio.
- Contraste local: `src/app.cjs`, `public/app.js`, gestor `laboratorio/herramienta.cjs`, `docs/USO-LOCAL.md` y registros de CIR-01. No se consultaron recuerdos personales. Las 190 pruebas registradas de CIR-01 son evidencia anterior; no se repitieron ni se presentan como validación de Gentle Dot.

## Qué aporta y qué tomamos

| Patrón | Evidencia externa | Aplicación a Cortana | Situación |
|---|---|---|---|
| Interfaz, coordinador y motor separados | Video 3:17–5:10 y diseño §2–3 | Mantener interfaz cliente y motor intercambiable. Evaluar adaptador de proceso solo cuando haya un segundo motor que lo necesite | Criterio de diseño; no migración a Gentle Shell |
| Permisos fuera del agente | Video 5:10–6:09 y diseño de conectores | Validación y autorización en código del coordinador, incluso para futuros agentes auxiliares. El texto del modelo no concede permisos | Mantiene alcance cerrado de laboratorio/circuitos; faltan conectores generales |
| Identificador para evitar envíos duplicados | `bridge.ts`, líneas 124, 398 y 1364–1369 | Diseñar creación de encargos que devuelva el mismo trabajo ante la misma solicitud, también tras reinicio | Brecha local identificada; especificación abajo, sin implementar |
| Contexto limitado y resúmenes | Video 6:09–7:24 | Separar contexto temporal de recuerdos confirmados y referencias. Cualquier resumen debe respetar materias y olvido | Memoria propia conservada; resumen automático pendiente de evaluación |
| Objetivo, especificación y comprobaciones antes de cerrar | Video 7:24–8:25 | Plantilla propia para nuevas capacidades, con alcance, evidencia, fallo y reversión | Incorporada en `PLANTILLA-ENTREGA-CAPACIDAD.md` |
| Cliente de escritorio sobre servicio existente | Video 3:17–5:10, diseño §2 | Posible envoltorio Tauri de la interfaz actual después de estabilizar contratos | Propuesta futura, sin Rust/Tauri instalados por esta revisión |

La protección observada en Gentle Dot guarda los últimos 500 identificadores en una lista del objeto `Bridge`, descarta repeticiones y elimina los más antiguos. No demuestra idempotencia durable ni entrega exactamente una vez. Adoptamos la idea, no esa garantía ni su implementación literalmente.

## Próximo incremento propuesto: encargos sin duplicados

Problema observado: `POST /api/lab/jobs` invoca `lab.start()` y cada inicio admitido crea un UUID nuevo. El botón bloquea dobles clics mientras espera, pero no existe clave durable para reconocer la misma petición. Los `requestId` del chat progresivo sirven para correlación y no resuelven este caso.

Contrato a revisar antes de editar código:

1. La creación explícita genera una clave de solicitud opaca; confirmar una respuesta perdida reutiliza esa clave. Una acción deliberadamente nueva obtiene otra. No agregar reintento automático de acciones.
2. Servidor valida formato y vincula clave a operación, parámetros y ámbito autorizado. Misma clave y contenido devuelve el mismo ID/estado; contenido incompatible se rechaza. No es una credencial ni reemplaza autenticación.
3. Persistir la asociación antes de iniciar el analizador. Consultar la asociación antes del cupo de trabajos. Reinicio, archivo, fallo o cancelación no autorizan nueva ejecución con la misma clave.
4. No guardar mensajes o secretos en esa asociación ni exportarla sin necesidad. Mantener compatibilidad con registros anteriores; acordar duración de conservación y comportamiento al expirar. No prometer cobertura ilimitada si se elimina la asociación.
5. Ante almacenamiento no disponible, no iniciar. Conservar consulta de estado y cancelación existentes.

Aceptación: dos solicitudes concurrentes equivalentes producen un trabajo y una ejecución; respuesta perdida y reintento conservan ID; reinicio no reejecuta; clave con contenido distinto falla; trabajos archivados/cancelados no se duplican; errores y cuotas siguen siendo veraces. Usar almacenamiento y datos sintéticos, nunca el historial personal. Dirección coordinará servidor/gestor, Interfaz el gesto de confirmación y Calidad la revisión; todavía no se enviaron encargos ni comenzó implementación.

## Qué dejamos fuera de esta incorporación

- No sustituir memoria propia por Engram global. El diseño de Gentle Dot usa memoria compartida por defecto y ofrece privada; Cortana conserva su política explícita y SQLite. No adoptar bitácoras con mensajes personales.
- No activar shell general, control de escritorio, modo sin confirmaciones o instalación de herramientas por el modelo. La separación de procesos/configuración no equivale a un sandbox contra código hostil.
- No asumir que una demostración macOS acredita voz, almacén de secretos o parada global en Windows. README y guía Windows reflejan distintos niveles de avance; cada capacidad necesita prueba local independiente.
- No atribuir a inferencia local el uso de un modelo abierto a través de un proveedor remoto. El demo no acredita que el modelo mostrado corra en nuestro equipo. Cortana sigue con Ollama; precisión de voz pendiente.
- No comprar VPS ni adoptar el proveedor patrocinador del video. La sección de despliegue no es un requisito de nuestro asistente local.
- No instalar todo el proyecto como dependencia: añade cadena Node/pnpm/Rust y otros componentes. Su puerto local documentado `4317` coincide con el de Cortana; cualquier ensayo futuro debe usar carpeta, datos y puerto aislados.

## Licencia y referencias precisas

La [licencia MIT](https://github.com/Gentleman-Programming/gentle-dot/blob/f97d56d884b1d3c178f415b95d486464e7b220bf/LICENSE) permite reutilizar código con sus condiciones, incluida conservación del aviso cuando corresponda; no concede derechos sobre marcas. Esta entrega contiene síntesis y diseño propios, sin fuentes copiadas ni dependencias incorporadas.

- [Arquitectura y protocolo](https://github.com/Gentleman-Programming/gentle-dot/blob/f97d56d884b1d3c178f415b95d486464e7b220bf/docs/design.md).
- [Código de identificación de peticiones](https://github.com/Gentleman-Programming/gentle-dot/blob/f97d56d884b1d3c178f415b95d486464e7b220bf/packages/daemon/src/bridge.ts#L1364).
- [Guía de pruebas Windows](https://github.com/Gentleman-Programming/gentle-dot/blob/f97d56d884b1d3c178f415b95d486464e7b220bf/docs/windows-testing.md).
- [Video: arquitectura](https://www.youtube.com/watch?v=mXQEpPqhOqU&t=197s), [permisos](https://www.youtube.com/watch?v=mXQEpPqhOqU&t=310s), [método de desarrollo](https://www.youtube.com/watch?v=mXQEpPqhOqU&t=444s).

## Seguimiento GD-01 · 2026-11-16
Incremento de encargos sin duplicados implementado, integrado y activado con211/211 pruebas y ensayo real de API. Actualiza las menciones anteriores de propuesta todavía sin implementar; evidencia RESULTADOS-GD01.md y contrato LAB-v4. Interfaz validada con DOM simulado, navegador pendiente; clave pendiente cliente solo en RAM. Resto de propuestas (Tauri/resúmenes/segundo motor) continúa condicionado, sin activación automática.
