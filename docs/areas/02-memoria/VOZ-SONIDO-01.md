# Voz y sonido · investigación del chat 02

2026-11-20. Encargo expreso transmitido por Dirección: investigar Kokoro Dora, alternativas españolas y comparación PC/Android. Investigación documental; no ensayo auditivo ni decisión de adopción. Código de voz y voz activa no modificados.

## Recomendación para revisión de 04

Comparar primero **Kokoro `ef_dora`** con **Piper español**, conservando una muestra del sistema actualmente usado como control tras identificarlo con 04. Añadir **MeloTTS español** solo si los primeros candidatos no satisfacen pronunciación o calidez. Esta prioridad es una propuesta técnica, no un ganador probado. La voz activa no se identificó mediante inspección del proceso: los registros de 04 describen un ensayo histórico, no producción actual.

Para empezar, sintetizar en PC y reproducir el mismo archivo en PC y Android; esto separa calidad de voz y problemas del reproductor. Inferencia enteramente en Android constituye un segundo experimento, con memoria, batería y soporte de runtime propios.

## Candidatos y fuentes primarias consultadas

| Candidato | Confirmado documentalmente | Evaluación propuesta |
|---|---|---|
| Kokoro Dora | Voz española femenina `ef_dora`, idioma `e`, fonemización espeak-ng `es`; también existen `em_alex` y `em_santa`. [Voces oficiales](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) | Primera candidata para identidad de Cortana. Calidez, acento colombiano y finales aún sin escuchar. Comparar velocidad nativa y una variante moderada sin cambiar tono artificialmente. |
| Kokoro runtime | Modelo de 82 M; biblioteca y pesos Apache-2.0. [Repositorio original](https://github.com/hexgrad/kokoro) | Referencia inicial Python CPU; fijar versión, revisión del modelo, voz y fonemizador antes de ejecutar. Tamaño de parámetros no demuestra latencia local. |
| Piper | Motor local, repositorio OHF GPL-3.0. [Motor mantenido por OHF](https://github.com/OHF-Voice/piper1-gpl). Hay catálogo es_ES/es_MX/es_AR. [Voces](https://huggingface.co/rhasspy/piper-voices/tree/main/es) | Referencia CPU. Mantener carlfm del ensayo 04 como control histórico si sigue disponible; evaluar otra voz por oído, sin asumir que `high` implica más calidez. |
| Piper `es_MX-claude-high` | Ficha declara un hablante, 22.050 Hz y datos Apache-2.0. No acredita voz femenina ni acento colombiano. [Ficha](https://huggingface.co/rhasspy/piper-voices/blob/main/es/es_MX/claude/high/MODEL_CARD) | Candidata adicional de español latinoamericano; comprobar licencia del artefacto exacto y gusto del usuario. Motor y modelo tienen condiciones distintas. |
| MeloTTS | Incluye español; biblioteca MIT y declaración de inferencia CPU en tiempo real del autor. [Proyecto](https://github.com/myshell-ai/MeloTTS) | Alternativa local de reserva. La afirmación del autor no es medición en este PC; fijar modelo y dependencias y verificar Windows antes de incorporarlo. |
| Chatterbox | README actual declara investigación retirada y sin mantenimiento desde agosto de 2026. [Aviso del autor](https://github.com/resemble-ai/chatterbox) | Posponer para primera adopción. No usar descripciones antiguas de popularidad como evidencia de soporte actual. |

La ficha oficial de Kokoro advierte debilidad en emisiones muy cortas y aceleración en las largas; recomienda probar segmentación/velocidad. No asigna una nota de calidad española en su tabla. No confundir la identidad femenina de Dora con una garantía de expresividad. [Limitaciones del autor](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md).

## Repositorios y skills pertinentes

- [kokoro.js en el repositorio original](https://github.com/hexgrad/kokoro/tree/main/kokoro.js): documenta WASM/WebGPU, CPU Node y segmentación de texto. Es ruta a evaluar, no garantía de español equivalente al pipeline Python: verificar catálogo efectivo, fonemización española y modelo exportado antes de comparar. [Conversión ONNX de su mantenedor](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). Cuantización requiere comparación propia de calidad.
- [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx): runtime con TTS y soporte de plataformas incluido Android; candidato para un futuro cliente nativo. Compatibilidad con una arquitectura no demuestra soporte de cada voz/configuración. No hace falta introducirlo para reproducir audio generado en PC.
- Skill local aplicada: `.agents/skills/cortana-verificar/SKILL.md`, para fuentes mínimas, evidencia y límites. Las skills de diseño visual/computer-use solo serían útiles para revisión posterior del reproductor; no eligen ni mejoran voces.
- [kokoro-tts-skill de tanim913](https://github.com/tanim913/kokoro-tts-skill): el autor describe ejecución en Colab GPU para Claude Code. No instalar para esta ruta local: añade dependencia remota y no demuestra mejor español. Solo inspección documental de README; SKILL.md no pudo recuperarse, sin auditoría de scripts ni instrucciones adoptadas. Ninguna skill TTS pertinente instalada/verificada en esta entrega.

## Corpus original ficticio

Las frases se leen, no ejecutan órdenes ni crean recuerdos/agenda. Conservar texto literal y variante hablada por separado.

| ID | Texto | Aspecto |
|---|---|---|
| F01 | «Hola. Estoy aquí.» | Emisión corta y final completo |
| F02 | «Buenos días. Vamos paso a paso; primero revisamos el circuito y después comprobamos el resultado.» | Calidez sin cantinela |
| F03 | «¿Seguimos con el tema? Si prefieres, hacemos una pausa.» | Pregunta, coma y cierre sereno |
| F04 | «La resistencia es de 4,7 kΩ y la corriente es de 2,5 mA.» | Decimales y unidades; variante: cuatro coma siete kiloohmios, dos coma cinco miliamperios |
| F05 | «En este ejemplo, V = I × R; veinte voltios divididos entre diez ohmios son dos amperios.» | Fórmula literal frente a verbalización conservando significado |
| F06 | «La sesión ficticia empieza a las 7:05 p. m. del 23 de noviembre.» | Fecha/hora; variante: siete y cinco de la tarde |
| F07 | «Bogotá, mecatrónica, Kirchhoff, ESP32 y USB.» | Nombres, acento y siglas; acordar pronunciación objetivo |
| F08 | «Recuerda: este es un ejemplo ficticio, sin guardar información.» | Dicción de comando, sin memoria |
| F09 | «No son quince: son cincuenta. La diferencia importa.» | Contraste semántico y números |
| F10 | «Primero, abre el ejemplo. Después, revisa la fuente. Por último, termina.» | Pausas y consonante final |
| F11 | «La última palabra es azul.» | Truncamiento final y cola de audio |

Añadir F12: concatenar F02, F04, F05, F09 y F10 en ese orden, tres veces, como estrés largo. Registrar tokens reales del motor; no equiparar palabras con tokens. Comparar entero frente a cortes por oraciones sin partir cifras, unidades o abreviaturas. Añadir texto vacío: debe evitar síntesis, no inventar sonido. No introducir SSML si el adaptador no declara soporte.

## Comparación reproducible propuesta

04 identifica voz/configuración activas y acuerda ventana con Dirección. Fijar versiones/hashes/licencias, hardware observado, CPU/hilos, backend, frecuencia de audio, semilla si existe y parámetros. Sin descargas o cambios globales en esta entrega. Ensayo aislado, un motor a la vez; la carga simultánea con Ollama se mide después, en ventana coordinada.

Por candidato: una ejecución con proceso/modelo frío y tres rondas calientes del corpus; conservar orden, repeticiones y fallos. A/B ciego con etiquetas aleatorias; igualar sonoridad para escucha conservando originales sin procesar para análisis. Mismo altavoz/auricular y volumen por sesión. Registrar evaluadores y preferencias, sin presentar valoración de una persona como estudio poblacional.

| Medida | Definición y registro |
|---|---|
| Calidez/naturalidad | Escala propuesta 1–5 con anclas: 1 rígida/incómoda, 3 aceptable, 5 cercana sin exageración; separar timbre, entonación y fatiga |
| Pronunciación | Conteo manual de palabras mal pronunciadas/omitidas/añadidas; lista de errores críticos de números, negación y unidades. ASR auxiliar no sustituye escucha |
| Finales/pausas | Última palabra completa, caída/ascenso adecuado, uniones entre segmentos y pausas demasiado largas/cortas; medir silencio inicial/final y entre oraciones en ms con método/umbral declarados |
| Latencia | Carga; solicitud→primer audio disponible; solicitud→primer sonido audible en cliente; síntesis total; duración de audio; RTF=segundos de síntesis/segundos de audio. Distinguir servidor de red/decodificación |
| Recursos/fallos | Pico RAM, CPU y tamaño real de modelo si medibles; timeout, cortes, clics, repeticiones y errores. Medianas y rango con n=3 caliente; sin percentil 95 concluyente con esta muestra |
| Reproducción | Tiempo hasta inicio PC/Android, pausa/reanudar/detener, doble pulsación, cola, cambio de pestaña, bloqueo de pantalla y pérdida de red; comprobar final sin solapamientos |

Todas las celdas de resultados quedan **pendientes**: no se generó ni escuchó audio en esta investigación. Umbrales propuestos para decidir con el usuario: cero errores críticos en corpus corto, cero finales truncados, preferencia de calidez documentada y latencia tolerable acordada tras medir. RTF<1 favorece reproducción continua, pero no garantiza inicio rápido. No inventar un SLA.

## PC y Android: decisiones de sonido

Propuesta inicial: respuesta textual final → síntesis voluntaria → archivo/segmentos autenticados → reproductor con detener visible. El audio de respuesta obsoleta no entra en cola; detener reproducción no equivale a cancelar generación. Nunca recortar automáticamente la cola de una frase para reducir espera. Probar silencios añadidos por separado: una pausa artificial no repara una sílaba omitida.

Empezar con WAV PCM como referencia y probar códec alternativo solo si transferencia lo justifica, manteniendo una copia original; verificar tipo MIME y decodificación en los clientes reales. Usar exactamente el mismo audio para aislar diferencias de salida. Android web/PWA depende de políticas del navegador; la reproducción audible automática puede bloquearse. [MDN sobre autoplay](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay). Pedir pulsación explícita y capturar rechazo de play; no prometer segundo plano o pantalla bloqueada sin prueba física. Sin sonidos superpuestos, avisos estridentes o reproducción al cargar la página.

## Coordinación y criterio de cierre

Entrega disponible para 04 en esta ruta; **no se envió mensaje ni consta recepción/aceptación**. Antes de editar `src/voice/`, descargar un candidato o cambiar voz activa: 04 y Dirección deben identificar control actual, seleccionar dos candidatos, acordar fixtures/licencias/ventana y asignar propiedad. Esta investigación no reasigna archivos de 04. Sin código modificado, instalaciones, reinicios, micrófono o datos personales. No se necesitan pruebas de software para un informe documental; revisión realizada de enlaces, separación de hechos/propuestas y corpus.

Cierre del próximo ensayo: audios etiquetados y hashes, comandos/versiones, tabla medida, escucha voluntaria en ambos clientes y decisión explícita con reversión a la voz anterior. Sin evidencia auditiva no se declara «Dora suena más cálida». Históricos propios: `../04-voz-android/VA-02.md` y su ficha; no describen el servicio actual.

Huellas iniciales de registros propios antes de editar: ESTADO.md B1A90894D6EBDD385670F88C6A4948EB70E44294881056D890EEBB21BB4D3014; BACKLOG.md 480C158F43535E39A978726266079D053FF17B84401B6AC529FA66B2719020A7; CONTEXTO-MINIMO.md FF2F38F6E9F5FDA3E85536B3CD988A5222AA71BD9AE308529B305F1E2FCD52BE. Informe nuevo sin hash anterior. Fuentes web consultadas el 20 de noviembre; revisiones `main` son móviles: fijar commit/hash al ejecutar.
