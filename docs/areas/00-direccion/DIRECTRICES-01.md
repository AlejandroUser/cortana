# Primeras directrices de desarrollo

2026-11-15. Dirección técnica. Origen: el usuario autoriza continuar y tomar decisiones de dirección dentro del alcance del proyecto. Estos encargos se entregan para trasladarlos a los chats existentes; este documento no los inicia ni acredita recepción.

## Decisión de secuencia

Objetivo inmediato: base de texto modular y predecible ante espera, fallo y reinicio. Primero contrato y extracción de Ollama; después métricas y medición. Interfaz puede trabajar en sus archivos en paralelo a esa extracción. Calidad mantiene las pruebas. No incorporar streaming, cambio automático de modelo, migraciones académicas, voz o conectores en esta entrega.

Se acepta el enfoque de observabilidad de Modelos, pero se pospone su instrumentación hasta cerrar la extracción para separar causas de regresión. La siguiente medición debe determinar si la demora proviene de carga, contexto o generación; no cambiar modelo por intuición.

## Instrucción común para todos los chats

Leer instrucciones raíz, registros vigentes y `docs/EQUIPO.md`. Consultar esta directriz y, cuando aplique, `docs/CONTRATO-MOTOR.md`; releer código actual porque los diagnósticos iniciales son históricos. Registrar archivos exactos y hash de partida en el registro propio antes de editar. Si una ruta cambia durante el trabajo, detener su edición y reportar la divergencia. Editar únicamente rutas asignadas. No reiniciar servicios ni usar datos personales. Entregar resultado, archivos, contrato, evidencia, límites y siguiente paso. Las pruebas con HTTP temporal y datos sintéticos son admisibles; pruebas reales y cargas pesadas requieren ventana coordinada por Dirección. No crear chats ni subagentes.

## 01 · Modelos y rendimiento · MOD-01

Ejecutar extracción del adaptador provisional `createOllamaProvider` de `src/app.cjs` a `src/providers/ollama.cjs`, exportando `{createOllamaProvider}`. Mantener firma de fábrica `{fetcher, ollama, model}` y contrato `generate({messages,signal}) → {reply,truncated}`. Conservar exactamente opciones, URL, modelo, mensajes de error y detección de corte actuales. No editar `src/app.cjs`: entregar a Dirección el import y sustitución requeridos. Mantener salud de Ollama como está; no ampliar contrato para otros motores todavía.

Aceptación: módulo importable, sin efectos al importar ni acceso a memoria, disco o cuentas; errores/timeout y señal preservados, sin logs de contenido. Coordinar fixtures con Calidad. No añadir métricas ni optimizaciones en MOD-01. Registrar evidencia estática y pruebas disponibles; la entrega no está integrada hasta que Dirección conecte el módulo.

## 06 · Calidad · QA-01

Revisar DIR-01 y MOD-01. Preparar pruebas persistentes bajo `tests/` para proveedor: éxito, corte por motivo o contador, respuesta vacía/malformada, HTTP fallido y propagación de la señal/timeout. Revisar el caso provisional `docs/areas/00-direccion/contrato-motor.test.cjs` y llevar su cobertura útil a `tests/` sin borrar ni editar el archivo de Dirección. Mantener pruebas de memoria e invalidación en vuelo.

Primera entrega puede comprobar DIR-01 con export actual; pruebas del módulo externo esperan MOD-01. Reportar por separado resultados de cada revisión, con hashes y Node. No declarar aceptación de IA real. Preparar también casos de UI para fallo, doble envío y reinicio en vuelo; no modificar `public/`. Coordinar fixtures con Interfaz mediante sus registros; no presentar aprobación visual si solo hubo inspección estática.

## 03 · Interfaz y experiencia · UI-01

Implementar espera accesible y recuperación del texto fallido en `public/`, conservando API. Separar anuncio accesible de inicio/fin del contador visual de segundos. Impedir dobles envíos, conservar borrador nuevo y restablecer controles tras fallo.

Decisión de Dirección para esta entrega: reintento siempre manual, con aviso de que puede repetir una operación cuyo resultado se perdió. Reutilizar el texto en el editor para revisión y permitir enviarlo en una conversación nueva, sin reenvío automático. No prometer ejecución exactamente una vez; el servidor aún no tiene idempotencia. Para texto `recuerda:`, pedir revisar primero el panel de recuerdos si hubo error de red. No repetir guardados automáticamente.

Reinicio: deshabilitar el control mientras hay petición en vuelo y bloquear también su manejador; conservar el comportamiento existente fuera de esa espera. Esto evita la carrera desde esta página sin introducir cancelación de servidor. No afirmar cancelación del motor. Mantener aviso de truncamiento y botón Continuar. Calidad acuerda evidencias sintéticas y visuales. Alcance de reinicio global entre pestañas queda pendiente de Dirección; no cambiarlo desde UI.

## 02 · Memoria y aprendizaje · MEM-01

Redactar en el registro propio un contrato mínimo para materia → tema → nota enlazada a un recuerdo existente, con IDs y filtro por ámbito estricto. Limitar esta entrega al diseño; errores, repasos y programación van después. Resolver qué pasa con enlaces al corregir/olvidar y cómo conviven recuerdos generales. Incluir estrategia de migración reversible probada en una base sintética como requisito futuro, no ejecutarla todavía.

Aceptación documental: ejemplos sintéticos de temas homónimos en materias distintas, ámbito inexistente, corrección y olvido; ninguna clasificación ni dato real inferidos. Indicar llamadas propuestas al servidor y criterios para que Calidad prepare pruebas. No modificar `storage/`, `src/memory.cjs` ni bases en este encargo.

## 04 · Voz y Android · VA-01

Preparar especificación en el registro propio para primer uso en primer plano: pulsar → transcribir → revisar → enviar → reproducción voluntaria → detener audio. Mantener alternativa de texto. Separar detener audio, descartar respuesta y cancelar generación: ninguna equivale automáticamente a las otras.

Documentar requisitos de acceso autenticado y cifrado sin abrir puertos. Enumerar datos del teléfono realmente necesarios y aún desconocidos; no bloquear el diseño por ellos. Entregar matriz de restricciones y pruebas futuras, sin instalar motores de voz ni probar cuentas/dispositivos. Implementación diferida hasta estabilizar texto.

## 05 · Integraciones y herramientas · INT-01

Preparar contrato de lectura de una noticia a partir de RSS sintético, dentro del registro propio: petición, permiso, origen, fecha publicada o desconocida, fecha de consulta, resultado y errores. Tratar contenido externo como datos sin autoridad sobre instrucciones o permisos. Definir límites de tamaño/tiempo y comportamiento sin fuente verificable.

Aceptación: ejemplos sintéticos de éxito, permiso denegado, fecha ausente, respuesta malformada y timeout, sin inventar noticias. No elegir noticias como necesidad confirmada del usuario ni conectar fuentes/cuentas. El caso sirve para validar el contrato; activación del primer conector se decide después.

## Dirección · DIR-02

Reconciliar documentación actual y versión de paquete; integrar MOD-01 únicamente tras revisar su entrega y pruebas de Calidad. Mantener reserva exclusiva sobre `src/app.cjs` para integración, sin bloquear el módulo de Modelos ni `public/`. Preparar revisión de sesiones entre pestañas e idempotencia como trabajo posterior; no mezclarla con la extracción.

Condición de cierre del hito: proveedor separado e integrado, pruebas de regresión aprobadas en esa revisión y comportamiento de espera/fallo verificado con datos sintéticos. Prueba real y aplicación a la instancia del usuario se registran aparte. Una especificación entregada por las demás áreas no activa su capacidad.
