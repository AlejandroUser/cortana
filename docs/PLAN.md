# Desarrollo gradual

## Hoja de ruta propuesta · 23 de noviembre de 2026

Evaluación complementaria: [piloto de modelos NVIDIA](PLAN-NVIDIA.md).

La versión declarada en el código es **0.3.1**. Los números siguientes son hitos propuestos. Se asignan a la entrega cuando se cumple su criterio de cierre. Las etapas históricas se conservan abajo como referencia.

**Meta de producto.** Cortana debe convertir una intención expresada en PC o Android en trabajo que puedas retomar. Para estudiar, eso significa pasar de una idea a fuentes, un cuaderno, una nota en Obsidian y un repaso en Agenda. Para organizar el día, significa recibir un saludo con información reciente y acciones concretas. Defender debe explicar qué observó y qué acción puedes tomar.

| Prioridad y versión | Objetivo | Alcance | Evidencia para cerrar |
| --- | --- | --- | --- |
| P0 · **0.3.2 Estabilidad** | Volver confiable lo que ya usas | Ojos y NotebookLM, acceso Android, Amanecer y recuperación de ESP32 | Un cuaderno con fuentes importadas responde con citas desde Android. Tras reiniciar el servidor, el acceso y el borrador vuelven a estar disponibles. Amanecer despierta el PC desde suspensión y reproduce el saludo. El ESP32 retoma lecturas recientes de humedad y temperatura al cambiar de puerto. |
| P1 · **0.4 Flujo de estudio** | Retomar una sesión sin reconstruirla | CT-04, estado persistente de estudio, referencias a cuaderno y notas, repasos, mejoras de interfaz y tutor integrado | Tres recorridos completos desde Captura hasta repaso. Al cambiar de dispositivo o reintentar, se conserva el paso y no se duplican registros. El usuario puede encontrar la próxima acción, la fuente y el resultado. |
| P2 · **0.5 Cortana cotidiana** | Usar el asistente a diario desde PC y Android | Amanecer con agenda local y noticias públicas citadas, voz e interrupción, acceso móvil, estados de herramientas, seguimiento del IoT | Siete días de observación con resultados y fallos registrados. Validar recuperación tras pérdida de red, reproducción e interrupción en el teléfono, y un boletín con fecha, fuentes y distinción entre hechos e interpretación. El alcance de acceso móvil depende de las pruebas en Android físico. |
| P3 · **0.6 Defender** | Detectar señales y explicar cómo responder | Lectura autorizada de Gmail, análisis de EML y adjuntos inertes, señales defensivas de Windows y panel con evidencia | Batería etiquetada de correo normal y sospechoso. Registrar falsos positivos y negativos, validar alertas y recuperación, y comprobar que el panel distingue entre incidente, advertencia y estado desconocido. La etapa 3 de Defender mantiene su exclusión vigente; cualquier reanudación se acuerda aparte. |
| P4 · **1.0 Cortana integrada** | Tener una versión que pueda mantenerse y recuperarse | Arranque, empaquetado, copia externa restaurable, contratos por módulo y selección Ollama/Groq según tarea | Instalar desde instrucciones reproducibles, restaurar datos en una copia aislada y completar los recorridos principales en PC y Android. Comparar calidad, latencia, tokens y coste con pruebas equivalentes por proveedor, y demostrar el modo local cuando falla el externo. |

### Orden de trabajo

1. **Estabilidad.** Cargar el ajuste de Ojos conservando Groq. Probar Robótica con una fuente revisada, consulta confirmada e historial con cita. Validar inicio de sesión y reapertura desde Android físico. Observar Amanecer en condiciones reales y reconectar ESP32.
2. **Diseño de 0.4.** Tramitar CT-04 con [Elefante y Pez dorado](ELEFANTE-Y-PEZ-DORADO.md). Dirección mantiene el contexto, un revisor independiente evalúa la especificación y la implementación se verifica contra el contrato y el diff exacto.
3. **Medición transversal.** Registrar recorridos completos, duplicados, fallos de recuperación, latencia hasta la primera respuesta, tokens y retrabajo. Medir cada comparación con el mismo encargo y la misma rúbrica. Los tamaños de prueba de la tabla son objetivos propuestos.

### Dependencias

- Teléfono físico para acceso y voz. ESP32 conectado para validar detección y reconexión. PC en suspensión para el ensayo de Amanecer.
- Fuentes revisadas y sesión de Google disponible para la prueba real de NotebookLM. Usar datos ficticios para las pruebas repetibles.
- Destino independiente para la copia y restauración de 1.0. El Worker del boletín se evalúa según su configuración autorizada y el resultado de la alternativa directa.

## Hitos históricos

## Etapa 0 · completada

Arquitectura, política propuesta, esquema SQLite y pruebas locales. Sin datos personales importados ni conexión con IA.

## Etapa 1 · memoria y conversación por texto

Elegir proveedor y acceso solo cuando vayamos a integrar IA. Acordar plazos de memoria y fuente persistente. Implementar bandeja de candidatos, corrección, búsqueda, exportación y olvido con derivados. Añadir temas académicos y pruebas de que un dato vencido o borrado no reaparece en el contexto. Costos y credenciales se resuelven antes de trabajo de integración.

Criterio de avance: recuperar con fuente una duda de estudio, corregir un hábito sin perder excepciones y olvidar un registro y sus derivados de forma verificable. No simular conversación como si hubiera IA conectada.

## Etapa 2 · voz y Android

Interfaz móvil y acceso autenticado al coordinador. Pulsar para hablar, ver transcripción corregible, escuchar e interrumpir. Probar red, bloqueo, privacidad y batería. Proveedor de transcripción/voz por decidir.

Criterio: completar una consulta real desde el teléfono y explicar dónde se procesa el audio y cuánto se conserva.

## Etapa 3 · preparación diaria

Clima, agenda y resumen con fuentes y fecha. Confirmar días, traslados, prendas y fuentes académicas antes de programar. Programador resistente a duplicados, silencioso si no respondes y con modo sin red. Automatización a las 5:00 solo tras autorización y prueba del canal.

## Etapa 4 · herramientas y segundo cerebro

Conectar Notion y correo uno a uno. Definir fuente de verdad, permisos, revocación y tratamiento de información externa. Añadir acciones acotadas en Windows y Android según compatibilidad. No prometer control universal.

## Límites de alcance

No construir varios agentes, una plataforma multiusuario o una app nativa completa al inicio. Mantener el trabajo técnico en 02-proyectos/cortana de Mecatrónica, como solicita el usuario; Centro de operaciones conserva la coordinación. La autorización actual permite iniciar esta arquitectura; no implica compras, conexiones de cuentas, publicación o automatizaciones activas.
