# Cortana: avance, resultados y dirección

Corte:16 de noviembre de2026. Informe de Dirección basado en código, contratos, ensayos y activaciones locales. Distingue funciones activas de experimentos y propuestas; no representa auditoría externa integral.

## Situación actual

Cortana pasó de una base de conversación local con memoria explícita a un prototipo con memoria académica, herramientas deterministas, laboratorios persistentes y controles de desarrollo. Sigue usando Ollama/qwen3:4b-instruct y la versión declarada de package.json es0.3.1; las entregas posteriores no implican una versión comercial nueva.

La mejora más sólida está en lo que el software puede comprobar y ejecutar bajo un contrato. La calidad de las respuestas libres sigue limitada: no hemos entrenado pesos, añadido inteligencia por premios ni demostrado un agente autónomo fiable. Más chats de desarrollo no equivalen a más agentes dentro de Cortana.

## Qué logramos que antes no estaba

| Área | Avance comprobado | Límite relevante |
|---|---|---|
| Conversación | Interfaz local, estados de espera/respuesta progresiva y manejo de errores | Texto generado falible; latencia variable en este equipo |
| Memoria | Guardar, corregir/olvidar; materias/temas y recuperación acotada | SQLite sin cifrado propio; no guardar secretos; memoria no equivale a entrenamiento |
| Pertinencia | REC01 eliminó tres selecciones ajenas de Brisa en la muestra y conservó dos pertinentes | Léxica, sin resolución fiable de pronombres/sinónimos; no prueba calidad general |
| Cálculo | Herramienta explícita para resistencias ideales en serie/paralelo | No simulación electrónica general o componentes no lineales |
| Laboratorio de código | Bandit real sobre proyecto ficticio, informeSARIF y ejercicios de corrección | Laboratorio limitado; no escaneo del PC ni ausencia garantizada de vulnerabilidades |
| Blue | pySigma real sobre eventos ficticios, match/no_match/unknown e historial de campañas | Diez fixtures fijos; no monitor de seguridad real |
| Trabajos | IDs, recuperación de resultados, cancelación, archivo/restauración y creación sin duplicar por clave | No garantía universal ante cualquier pérdida/restauración de datos |
| Ayuda fiable | `/blue significado ESTADO` con definición por código | No arregla interpretación libre del modelo; no analiza eventos |
| Planificación | `/plan comparar` solicita requisitos y prepara borrador declarado | No verifica verdad, viabilidad o calidad del protocolo; no ejecuta ni aprueba |
| Revisión de mensajes | `/revisar mensaje` señala indicadores literales y destinos de enlaces sin abrirlos | Piloto básico; sin detector de IA, fraude, identidad o deepfakes |
| Desarrollo | Git local parcial, suites, huellas de fuentes, consultas acotadas de logs y registro diario | No remoto/CI/backup integral ni ahorro neto de cuota demostrado |
| Revisión externa | Claude revisó seis respuestas; su hipótesis de ruido en memoria se reprodujo y corrigió | Revisión manual por archivos; no cuenta/API/servicio continuo conectado |

## Evidencia de calidad y decisiones

Última suite: **278pruebas aprobadas**,173core+99extended+6Python, informe `.local/verification/2026-11-16T20-47-33-408Z.json`. Comprueba comportamientos específicos; no equivale a278preguntas reales bien respondidas ni certificación de seguridad.

RESP02 con seis preguntas nuevas:2aceptadas,3parciales,1fallida, con memoria pertinente y contexto registrado. Persisten problemas de planificación, extensión docente, autodescripción y alcance de seguridad. El ensayo estructurado de planes produjo JSON válido2/2 pero contenido aceptable0/2; se rechazó. Estas muestras pequeñas no permiten una tasa global ni comparación causal entre métodos.

Conservar esos fallos fue un avance de ingeniería: se evitó activar un planificador que inventaba umbrales o exigía igualdad de tiempos. Las rutas deterministas acotadas no ocultan esos límites del modelo.

## Entrega nueva: revisión manual de mensajes

Activo en General: escribir `/revisar mensaje`, Mayús+Enter y el texto en el mismo envío. Omitir códigos, contraseñas y datos personales. El comando busca peticiones de secretos, cambios de cuenta, instrucciones de omitir controles y usuario incrustado en URL; muestra dominio real con puntos desactivados. No visita enlaces, usa modelos, lee correo o guarda el mensaje en memoria/historial. Siempre mantiene indeterminados fraude y autoríaIA, incluso si no hay indicadores.

Cuatro pruebas nuevas incluyen corpus de siete mensajes sintéticos legítimos, sospechosos y ambiguos, límites y HTTPJSON/stream sin modelo o acciones. No es una medición de precisión sobre mensajes reales. Activación ANTI01-activacion.json: ready/integridad/conteos de memoria y laboratorios conservados; smoke de reunión urgente no produce indicadores ni falsa garantía. No nuevas cuentas, instalaciones o llamadasIA en esta entrega. Recargar página después del reinicio; contexto temporal RAM se pierde.

## Qué falta y hacia dónde vamos

1. **Confiabilidad cotidiana:** uso real acotado y revisión de Claude sobre evidencia seleccionada; medir utilidad, errores, falsas alarmas y retrabajo. Separar generación libre de funciones comprobables.
2. **Respuestas mejores:** criterios docentes claros y comparación controlada de motores/flujos cuando esté justificada. No asumir que más contexto, otro plugin o un esquemaJSON resuelve razonamiento.
3. **Defensa útil:** ampliar revisión manual de mensajes y después importación voluntaria de informes de seguridad. Correo/voz/equipo requieren conectores y evaluaciones específicos; no habilitados por el piloto.
4. **Asistente personal integrado:** una fuente/cuenta de lectura mínima y voz voluntaria en primer plano, con autorización y pruebas. Voz/Android siguen experimentales; correo, calendario, clima actual y control del equipo no están activos.
5. **Autonomía gradual:** tareas delimitadas, reversibles y medibles. Mantener decisiones de permisos/presupuesto fuera del modelo y no permitir instalación o autoedición arbitrarias. Red/Blue avanzado continúa como laboratorio autorizado, no operación en Internet.

Los hitos se cierran por evidencia, sin prometer fechas o porcentajes de avance que todavía no podemos sostener.

## Recursos y costes

Una medición de presentación de pruebas redujo salida de18759a515caracteres (97,25%). Es comparación con mostrar todos los logs de esa ejecución, no97%de ahorro total de tokens/cuota/dinero. Guardamos los originales y recuperamos fragmentos cuando hacen falta. El registro de tareas incluye tiempo transcurrido/correcciones, pero aún no hay conjunto comparable para atribuir ahorro neto.

No hay API pagada conectada a Cortana ni compras en estas entregas. Algunas funciones deterministas consumen cero llamadas de modelo, pero construirlas con Codex sí utiliza recursos de desarrollo. Git excluye datos y entornos: base técnica recuperable, no copia completa del asistente o sus recuerdos.

## Logros y desafíos

**Logros:** asistente local funcional, memoria corregida, laboratorios reales de alcance fijo, herramientas verificables y proceso que conserva evidencia y rechaza resultados deficientes.

**Desafíos:** inteligencia conversacional y planificación libres insuficientes, recuperación léxica limitada, evaluación independiente pequeña, privacidad local sin cifrado propio, conectores/voz/autonomía pendientes y ahorro neto aún sin demostrar.

Referencias técnicas: RESULTADOS-REC01.md, RESPUESTAS-02.md, PLANES-ESTRUCTURADOS-01.md, RESULTADOS-PLAN02.md, CONTRASTE-CLAUDE-01.md, MEDICION-AHORRO-01.md; contratos de revisión de mensajes/Blue/plan en docs/. Últimos datos de activación: ANTI01-activacion.json.
