# Cortana · organización del desarrollo por chats

15 de noviembre de 2026. Autorización: el usuario solicita dividir el desarrollo en chats especializados. Todos pertenecen a Mecatrónica y trabajan en 02-proyectos/cortana. Son chats de trabajo, no agentes implementados dentro de la aplicación Cortana.

## Base observada al organizar

Cortana v0.3.1, aplicación local por texto, Ollama con qwen3:4b-instruct, SQLite y memoria explícita. Diecisiete pruebas aprobadas en la revisión previa; guía académica completa observada en 31,6 s. Sin voz, acceso remoto Android, conectores de cuentas ni resumen diario activos. Consultar docs/REVISION-v031.md. Los registros contienen notas históricas: esta referencia no reemplaza verificar el código actual.

## Chats y responsabilidades

| Área y título | Responsabilidad | Registro propio | Archivos de implementación asignados para trabajos posteriores |
|---|---|---|---|
| Cortana · 00 Dirección técnica | Arquitectura, prioridades técnicas, contratos e integración | docs/areas/00-direccion/ | src/app.cjs, src/planning/, src/review/, package.json, scripts de inicio y documentos comunes |
| Cortana · 01 Modelos y rendimiento | Adaptadores, selección de motores, latencia y presupuesto de contexto | docs/areas/01-modelos/ | futuros src/providers/ y src/routing/ |
| Cortana · 02 Memoria y aprendizaje | Recuerdos, olvido, materias, temas, errores y repasos | docs/areas/02-memoria/ | src/memory.cjs, storage/ y futuros src/learning/ |
| Cortana · 03 Interfaz y experiencia | Conversación visual, accesibilidad, formato y claridad de estados | docs/areas/03-interfaz/ | public/ |
| Cortana · 04 Voz y Android | Voz, interrupciones, acceso móvil y restricciones del dispositivo | docs/areas/04-voz-android/ | futuros src/voice/ y mobile/ |
| Cortana · 05 Integraciones y herramientas | Notion, correo, calendario, clima, noticias y capacidades ampliables | docs/areas/05-integraciones/ | futuros src/connectors/ y src/capabilities/ |
| Cortana · 06 Pruebas y calidad | Regresiones, verificación real, criterios de entrega y evidencia | docs/areas/06-calidad/ | tests/ y futuros docs/validaciones/ |

Las rutas futuras son asignaciones de diseño, no componentes ya construidos. El chat 00 · Dirección de Mecatrónica mantiene la dirección general de Mecatrónica. Centro de operaciones coordina el portafolio; Cortana · 00 Dirección técnica coordina el producto.

## Operación por demanda · 16 de noviembre de 2026

Usuario autoriza reestructurar solo si mejora calidad/optimización. Dirección mantiene las siete áreas y su propiedad de archivos: no hay evidencia de que más chats o apps resuelvan los fallos observados. Se adopta un objetivo activo por entrega, coordinado por Dirección; el área pertinente interviene por necesidad concreta y Calidad revisa cambios revisables. No activar todos los chats para cada petición ni repetir su diagnóstico inicial. El estado de trabajo y contratos compartidos son la referencia breve; las conversaciones no se sincronizan.

Modelos/rendimiento se consulta para experimentos de motor, no como segundo autor de cada cambio. Memoria/Interfaz/Voz/Integraciones conservan responsabilidades y trabajan bajo encargo acotado. Claude aporta una revisión externa cuando el usuario comparte evidencia; no recibe archivos automáticamente ni sustituye pruebas. Auditoría programada existente no se modifica por esta decisión. Sin nuevos chats, modelos, plugins, suscripciones o permisos en esta etapa. Medir calidad, retrabajo y tiempo antes de ampliar equipo/herramientas.

## Primer encargo al organizar los chats (histórico)

Leer instrucciones, este documento y archivos relevantes. Preparar únicamente ESTADO.md y BACKLOG.md de su área: diagnóstico con fuentes, límites, dependencias, primer entregable propuesto y criterio de aceptación. No implementar funciones ni ejecutar servicios en este primer encargo de organización. No consultar la base personal ni registros de conversaciones para ello.

## Trabajo sin colisiones

- Todos los chats comparten la carpeta: no hay copias aisladas ni sincronización automática de conversaciones.
- Cada área modifica su propio registro. No reescribe registros raíz, documentos comunes ni código asignado a otra área.
- Las interfaces compartidas y cambios en src/app.cjs se coordinan en Dirección técnica. El área propone contrato y cambio requerido antes de la integración; esto no impide preparar y probar su módulo en tareas autorizadas.
- Antes de editar, volver a leer el archivo para detectar cambios de otro chat. Evitar trabajos simultáneos sobre el mismo archivo o migraciones incompatibles.
- Las pruebas de un módulo se acuerdan con Calidad. Los datos de prueba son sintéticos y van a bases temporales; no usar ni eliminar recuerdos reales para probar.
- Solo Dirección técnica coordina reinicios y aplicación de cambios a la instancia que utiliza el usuario. No reiniciar Ollama, descargar modelos ni correr pruebas pesadas simultáneamente desde varios chats.
- No crear otros chats, subagentes o automatizaciones a partir de este encargo. Conexiones de cuentas, permisos sensibles, gastos y publicación mantienen sus requisitos de autorización.
- No enviar mensajes a otros chats automáticamente como parte de la configuración inicial. El usuario puede trabajar en cada uno; la coordinación posterior puede apoyarse en los registros compartidos y herramientas de consulta cuando corresponda.

## Entrega de un área

Indicar problema y resultado, archivos modificados, contrato con otras áreas, evidencia y pruebas, fallos o límites pendientes y siguiente paso. Registrar progreso observado, no porcentajes inventados. Un diseño no es una función activa; una prueba con motor simulado no equivale a prueba real de IA.

## Orden técnico propuesto

1. Modelos + Interfaz + Calidad: mejorar espera, respuestas completas y medir latencia sin prometer un resultado antes de medir.
2. Memoria: organización académica estructurada y recuperación verificable.
3. Voz y Android: entrada y salida de voz y acceso autenticado desde el teléfono.
4. Integraciones: una fuente a la vez, con permisos y pruebas.

Esta secuencia es recomendación técnica; no compromete fechas ni activa todos los frentes simultáneamente. Mantener una entrega integrada pequeña por vez.


Agenda 2026-11-16: Dirección mantiene src/agenda.cjs y su contrato. Entrega transversal public/agenda.js e integración mínima coordinada previamente con Interfaz; no implica reasignar el resto de public/.

## Retoma mínima autorizada · 2026-11-17

Usuario solicita reiniciar contexto de los chats conservando lo necesario. Cada área mantiene CONTEXTO-MINIMO.md (máximo 180 palabras): responsabilidad, evidencia confirmada, pendientes y criterio siguiente. Dirección tiene su ficha y CONTINUIDAD.json. Consultar ficha y tramos vigentes requeridos antes de fuentes detalladas; no volcar informes históricos por rutina. Actualizar ficha al cerrar un encargo. No todos los chats trabajan en cada tarea. La auditoría mantiene independencia y verifica sus conclusiones.

Las fichas no borran ni compactan por sí mismas el historial interno de Codex. La coordinación disponible permite enviar encargos y revisar estados, pero no ofrece operación de compactación. No borrar chats, modificar archivos internos de la app o crear reemplazos automáticamente. Documentación oficial describe /compact donde esté disponible en la interfaz; su ejecución y resultado requieren confirmación observable, no basta enviarlo como texto a otro agente.

## Flujo de desarrollo por entrega · 2026-11-22

Dirección coordina cada entrega según FLUJO-DESARROLLO.md. Las áreas existentes conservan la propiedad de sus archivos. Los roles de revisión se registran por revisión Git junto a su evidencia. La base técnica del flujo es local; los chats no sincronizan automáticamente sus conversaciones.
