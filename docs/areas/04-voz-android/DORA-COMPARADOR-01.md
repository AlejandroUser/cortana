# Comparador Dora · 2026-11-20

Encargo autorizado por Dirección: referencia Dora actual en código, dos variantes de pausas/verbalización y medición reproducible. Insumo: `../02-memoria/VOZ-SONIDO-01.md`. Síntesis sintética aislada, sin public/, voz activa, micrófono, cuentas o servicios modificados. No se consulta contenido personal. Sin descargas ni instalaciones nuevas.

## Configuración y huellas iniciales

Referencia leída en `src/voice/kokoro-briefing.py`: `ef_dora`, `es`, velocidad 0,95, segmentación existente, pausas externas 0,42 s oración / 1,20 s bloque / 0,65 s cola. Se compara esa ruta en código, sin afirmar inspección del proceso activo o escucha del servicio.

SHA-256 antes del ensayo:

- kokoro-briefing.py: B0D59DFD9D8F771FB019A0F6212DF6C121E152DEDB81A72F99A4468FFB69E929
- briefing.cjs: 687434D5D046BC12645B46831DA04121422950C6908DD8477BFBAC01C64BA6E5
- ESTADO.md: 191AC3050C2F9CBA7F458E53252E98C3189C225CE45E43E3198D8A46ADC9939D
- BACKLOG.md: F12C38C2D4E57D50AAE717C2A954EEFD77F8BF15691A1F2AD7B6018F0E791687
- CONTEXTO-MINIMO.md: 0115136377286996BE15176B4C27622BF8859E669D98D221318E1244656B4276

Runtime local `kokoro-onnx 0.6.1`, ONNX Runtime 1.32.0; modelos existentes `.local/voz-saludo/`. Fuentes/modelos y backend se registran con hashes antes/después en `comparaciones/dora-20261120-01/evidence.json`. No se afirma correspondencia de esta instalación modificable con una release oficial sin inspección adicional. El ensayo no adopta otra voz ni revalida licencias de distribución.

## Diseño

Tres perfiles, idéntica voz/velocidad/backend:

| Perfil | Texto | Pausa oración / bloque / cola |
|---|---|---|
| control | Literal ficticio | 420 / 1200 / 650 ms |
| breve | Verbalización explícita acotada al corpus | 250 / 650 / 650 ms |
| serena | Misma verbalización que breve | 600 / 1400 / 900 ms |

Cambiar pausas y texto frente al control confunde sus efectos; breve frente a serena aísla pausas externas. No es normalizador universal: cifras/unidades desconocidas se conservan, sin inferir significado. «Recuerda» solo es texto sintético, nunca se llama a memoria. Fórmulas se verbalizan según significado explícito del corpus eléctrico. Sin SSML ni recorte adicional del audio; se conserva el trim predeterminado del runtime como la referencia actual. Añadir cola no demuestra recuperar una sílaba perdida.

F01–F11 del insumo, F12 largo y F00 vacío. Primera llamada separada tras cargar modelo; tres rondas calientes con orden rotado control/breve/serena. F12 repite tres veces el bloque de cinco frases; en este fixture las copias se concatenan sin espacio en dos fronteras («termina.Buenos»), por lo que no reproduce exactamente la propuesta de separación por oraciones del insumo. Texto literal/hablado quedan registrados; no usarlo como evidencia de prosodia correcta. El límite heredado de seis cortes por bloque también se conserva y puede producir segmentos largos; contar IDs del tokenizador no equivale a contar todas las ventanas internas de inferencia.

## Medidas y límites

Se mide carga, primera llamada, solicitud→primer segmento disponible, archivo completo, duración, RTF, tokens de fonemizador y silencio RMS en ventanas de 10 ms con umbral absoluto −45 dBFS. Tiempo total incluye fonemización auxiliar para contar tokens y escritura excluida; no es benchmark puro del motor. Proceso nuevo no equivale a disco frío: no se vaciaron cachés ni se midió carga ajena. Hilos ONNX predeterminados, sin cambio de configuración activa. Ninguna llamada a Ollama.

**Cola** tiene dos significados separados: silencio al final del WAV y búfer virtual de reproducción. El consumidor simulado empieza cuando llega el primer segmento, reproduce secuencialmente sin solapar y acumula pausas/duración; se registran máximo búfer y hueco por falta de audio. No mide cola HTTP, red, sonido audible, decodificación ni reproducción PC/Android. El servicio actual devuelve archivo completo: primer segmento disponible no promete streaming activo. RAM/CPU no se instrumentan en este comparador.

Originales WAV PCM sin normalizar para análisis; copias A/B/C con orden determinista aleatorio y ganancia RMS objetivo 0,08, limitada por pico 0,98. No equivale a igual sonoridad perceptual/LUFS. Clave en evidence.json, separada de carpeta de escucha; no es estudio ciego si el evaluador la consulta. `escucha.csv` queda sin respuestas; no se puntúan calidez, acento, pronunciación o finales completos mediante mera existencia de archivos.

## Reproducir

Desde Cortana, con runtime/modelos locales ya presentes:

```powershell
$env:PYTHONDONTWRITEBYTECODE='1'
& ./.local/voice-eval/venv/Scripts/python.exe src/voice/compare-dora-check.py
& ./.local/voice-eval/venv/Scripts/python.exe src/voice/compare-dora.py --run-id otra-revision
& ./.local/voice-eval/venv/Scripts/python.exe src/voice/summarize-dora.py docs/areas/04-voz-android/comparaciones/otra-revision
```

ID existente se rechaza para conservar resultados. El comparador no se importa desde producción. Pruebas focalizadas con voz simulada: cuatro aprobadas (límites de cifras/horas, conservación de negación/desconocidos, vacío sin síntesis, muestras completas y pausas/cola). No se ejecuta suite transversal porque no hay integración ni cambios a código activo. No se abre otro tramo de jornada compartido: el alcance de escritura está restringido a src/voice/ y esta área.

## Cierre

Serie terminada: 117 casos, 108 WAV originales y nueve vacíos sin síntesis; 36 copias de escucha A/B/C. Cero errores de síntesis registrados. WAV, muestras, frecuencia y hashes comprobados; fuentes de control, runtime y modelos coinciden antes/después. Evidencia: `comparaciones/dora-20261120-01/evidence.json`, resumen `summary.json`, escucha `ESCUCHAR.html` y formulario `escucha.csv`. Carga 1,388 s; primera llamada F01 0,810 s, primer segmento 0,500 s. No es arranque de disco frío.

| Medida, 11 textos cortos × tres rondas | control | breve | serena |
|---|---:|---:|---:|
| Mediana solicitud→archivo completo | 1,285 s | 1,452 s | 1,258 s |
| Rango observado | 0,500–2,114 s | 0,521–3,319 s | 0,477–2,197 s |
| Mediana primer segmento disponible | 0,699 s | 0,930 s | 0,610 s |
| Mediana RTF | 0,240 | 0,254 | 0,220 |
| Mediana silencio final | 910 ms | 920 ms | 1170 ms |
| Mayor búfer virtual | 5,951 s | 7,614 s | 7,614 s |
| Mayor falta de audio simulada tras inicio | 0,632 s | 1,568 s | 0,464 s |

Medianas de 33 observaciones de textos distintos; no son tres repeticiones de un único texto ni evidencian que serena acelere el motor. Datos por texto/ronda en evidencia. RTF incluye silencios añadidos: más pausa puede mejorar esa razón sin acelerar síntesis.

F12: control 20,586–23,485 s de síntesis para ~80,7 s de audio y 1422 IDs; breve 23,912–28,851 s para ~84,6 s y 1518 IDs; serena 22,145–25,984 s para ~87,0 s y 1518 IDs. Los segmentos largos pueden agotar búfer aun con RTF total <1. No se promete reproducción progresiva. Pausas de bloque se comprobaron con voz simulada; el corpus real no contiene dobles saltos y no las valida auditivamente.

Comprobación adicional contra script actual, F01: **igualdad binaria falló** (`reference-check.json`, conservado). Diagnóstico `reference-check-02.json`: mismo PCM mono/16 bits/24 kHz, 71864 muestras y 2,9943 s; hashes distintos entre referencia/comparador y entre las tres repeticiones del control. Semilla NumPy no garantiza determinismo interno del modelo/ONNX. No se afirma equivalencia exacta de señal ni se oculta el fallo original. El control reproduce parámetros/segmentación leídos, no aprobación auditiva. WAV directo en `reference-current-script.wav`.

Escucha humana y Android pendientes; ningún ganador ni cambio de voz activa. Cierre siguiente: valorar audios etiquetados en PC/Android con mismo equipo/volumen por sesión, registrar errores críticos y preferencia explícita; Dirección decide integración/reversión después. No se abrió HTML ni reprodujo sonido.
