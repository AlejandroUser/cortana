# 04 · Voz y Android

Actualizado: 2026-11-20. Estado vigente: comparador Dora ejecutado y documentado; no cambia la voz activa.

## Dora · comparador vigente

Encargo de Dirección e insumo `../02-memoria/VOZ-SONIDO-01.md`. Referencia actual de código: `src/voice/kokoro-briefing.py`, Dora ef_dora/es/0,95; supera el diagnóstico histórico de voz no integrada de VA-02. No se inspecciona proceso activo ni se afirma escucha de producción.

Comparador `src/voice/compare-dora.py`: control y variantes breve/serena, corpus ficticio, pausas, colas y latencias. Evidencia en `comparaciones/dora-20261120-01/`; informe `DORA-COMPARADOR-01.md`. Cuatro pruebas focalizadas aprobadas; 108 WAV originales verificados, nueve vacíos omitidos y 36 copias de escucha. Fuentes antes/después coincidentes. Igualdad binaria con script actual falló; mismo formato/duración de F01 y variación interna entre repeticiones documentados, sin atribuir equivalencia exacta. Sin evaluación humana ni ganador. Sin public/, instalaciones, voz activa o reinicios modificados.

Pendiente: revisión de Dirección y escucha voluntaria PC/Android con mismo volumen/dispositivo; adopción tras errores críticos, finales y preferencias registrados. Cola de reproductor simulada, no prueba de red/audio audible. Las secciones siguientes son antecedentes, no describen producción actual.

## Entrega VA-02 vigente

Autorización local de instalación/ensayo en `docs/DIRECTRICES-MEMORIA-VOZ-01.md`. Informe [VA-02.md](VA-02.md) y [evidencia reproducible](EVIDENCIA-VA02.json). Python/venv, whisper.cpp, faster-whisper y Piper instalados solo en `.local/voice-eval/`; scripts y lock en `src/voice/`. Descargas conservadas 497.420.615 bytes, más licencias pequeñas (<2 GB). Hashes iniciales registrados y archivos propios releídos sin divergencias antes de editar.

Seis frases sintéticas españolas, silencio y fórmula TTS generados. Tres rondas finales por STT completadas (6/6 procesos, 42 transcripciones). Medianas por corpus de 18,968 s: cpp 10,732 s, faster 5,204 s. WER léxico 34,55 % / 38,18 %, con errores críticos de unidades/números y falso positivo de silencio en cpp. No hay ganador para integrar. Compatibilidad PyAV corregida a 16.0.1; medición del trabajador Python corregida y repetida, con intentos anteriores conservados. No se usan pruebas históricas de texto como aceptación.

Piper genera WAV válidos; claridad/acento/fórmulas no escuchados. Pendientes: revisión de Dirección, escucha voluntaria de sintéticos, criterio de precisión y posterior ventana de contención con Ollama. Sin micrófono personal, cuentas, base personal, cambios al servidor/UI o reinicios. Android y reproducción/interrupción siguen sin validar. Las secciones siguientes son antecedentes de VA-01/configuración; sus límites históricos no describen las instalaciones autorizadas de VA-02.

## Entrega VA-01 vigente

Encargo recibido de Dirección conforme a `docs/areas/00-direccion/DIRECTRICES-01.md`, sección 04. Resultado en [VA-01.md](VA-01.md): flujo voluntario en primer plano, alternativa de texto, requisitos de acceso privado, datos mínimos desconocidos y matriz de pruebas futuras. Distingue detener audio, descartar presentación y cancelar generación, incluidos sus efectos distintos sobre contexto y cómputo.

Hashes iniciales de los registros propios constan en VA-01.md; se releyeron y cotejaron antes de editar, sin divergencias. Archivos de esta entrega: nuevo VA-01.md y actualización de ESTADO.md/BACKLOG.md. Verificación documental y estática únicamente, sin pruebas de voz, red o dispositivos. No se consultaron datos personales ni se modificó código, configuración o archivos ajenos.

Actualización respecto al diagnóstico inicial: `package.json` ya declara 0.3.1. `src/app.cjs` admite proveedor con `generate({messages,signal})`; no equivale a cancelación desde la interfaz. Siguiente paso: revisión de Dirección y acuerdos de contratos tras estabilizar texto; implementación, motores y validación Android diferidos. Los detalles siguientes conservan el diagnóstico histórico de configuración y sus propuestas iniciales; VA-01.md prevalece para este encargo.

## Responsabilidad y límites

Entrada y salida de voz, interrupción y acceso desde Android. Propiedad futura: `src/voice/` y `mobile/`, según `docs/EQUIPO.md`. Esta entrega solo crea los dos registros de esta área. No se consultan `data/` ni logs personales; no se instalan componentes, abren puertos, ejecutan servicios ni modifican archivos compartidos.

## Diagnóstico y fuentes locales

- `src/app.cjs`: escucha en `127.0.0.1:4317`, valida Host y Origin locales; usa Ollama local con `qwen3:4b-instruct`. El token por proceso se inserta en la página: no constituye autenticación de usuario remoto. `/api/health` es accesible sin token e informa cantidad de recuerdos; revisar su exposición antes de habilitar acceso móvil.
- `src/app.cjs` y `public/app.js`: conversación por texto, generación sin streaming, espera máxima de 180 s y bloqueo de otro envío mientras responde. No se observa captura, transcripción, síntesis ni cancelación iniciada por el usuario. Reiniciar contexto invalida respuestas en vuelo, pero no equivale a detener el cómputo del modelo.
- `README.md`, `docs/USO-LOCAL.md`, `docs/REVISION-v031.md`: voz y Android remoto pendientes. La revisión registra 17 pruebas aprobadas y una respuesta real en 31,6 s; evidencia histórica, no pruebas repetidas en este encargo ni garantía de latencia de voz.
- `docs/EQUIPO.md` define contratos y coordinación. Los registros raíz se leyeron: sus entradas iniciales son históricas. `package.json` declara 0.3.0; el servidor y la revisión identifican 0.3.1. No se corrigen desde esta área.

## Recorrido inicial propuesto, pendiente de acuerdo

1. Teléfono desbloqueado y página en primer plano: entrar mediante acceso privado autenticado y transporte cifrado, por definir con Dirección técnica. Mantener Ollama y servidor base en loopback; no exponerlos directamente.
2. Pulsar para iniciar captura y volver a pulsar para terminar; indicador visible y botón Cancelar. Sin escucha continua ni palabra de activación.
3. Transcribir con adaptador intercambiable; mostrar borrador editable y exigir Enviar. Un error de reconocimiento no debe convertirse automáticamente en una orden de guardar memoria.
4. Mostrar espera y respuesta en texto; ofrecer Reproducir y Detener para salida hablada. Nueva captura detiene primero la reproducción, para evitar capturar la propia respuesta.
5. Separar cancelar captura, detener reproducción y cancelar consulta. Una consulta cancelada no debe reaparecer ni contaminar el contexto; la detención real del cómputo requiere contrato del servidor y comprobación independiente.
6. Como objetivo inicial, al bloquear teléfono, ocultar página o perder sesión: detener captura y reproducción, descartar audio pendiente y exigir acción explícita al volver. No prometer funcionamiento con pantalla bloqueada; verificar comportamiento en el teléfono real.

## Dependencias y siguiente paso

- Dirección técnica: transporte privado, autenticación revocable por dispositivo, protección de todas las rutas y contrato de cancelación; integración en `src/app.cjs` bajo su coordinación.
- Interfaz: controles accesibles, estados y borrador en `public/`; Modelos: impacto de transcripción/síntesis y cancelación; Memoria: conservar guardado explícito; Calidad: casos sintéticos y evidencia de dispositivo.
- Por confirmar: teléfono, versión Android, navegador, uso en Wi-Fi o fuera de casa, disponibilidad del PC, auriculares, procesamiento de audio y conservación. No se ha elegido motor de voz ni proveedor; no enviar audio a terceros por defecto.

Primer entregable propuesto: especificación del recorrido y matriz de pruebas de BACKLOG.md, para acordar antes de implementar. Cierre: contratos revisables, decisiones pendientes identificadas y criterios comprobables de red, permisos, interrupción y bloqueo. Esta entrega solo verifica documentos y código estático; no acredita compatibilidad Android ni acceso remoto operativo.
