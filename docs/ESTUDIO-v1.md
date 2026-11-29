# Biblioteca de estudio · STUDY01

Entrega de Dirección, 2026-11-17. Usuario autoriza implementar la propuesta Obsidian → NotebookLM → Gemini → Cortana. Primera versión asistida, sin llamadas externas de IA.

## Uso

1. Abre Biblioteca en Cortana o mediante Ctrl+K. Crea una materia con temario, disponibilidad y fecha de examen opcional (hora de Bogotá).
2. Importa PDF, DOCX, TXT o Markdown: hasta 8 MiB por archivo, 200 documentos o 100 MiB totales. Se conservan copias originales; el mismo contenido en una materia no se duplica.
3. En Obsidian elige abrir una carpeta como bóveda existente y selecciona `02-proyectos/cortana/.local/study-vault` dentro de Mecatrónica. Este registro inicial sigue pendiente de verificación; Obsidian está instalado. Después funciona el enlace a Inicio.md.
4. Prepara el encargo para NotebookLM. Copia el texto, abre su web y carga allí únicamente los archivos elegidos. El encargo contiene un manifiesto, no los documentos.
5. Pega la respuesta en Cortana y guárdala con origen NotebookLM. Queda marcada sin verificar.
6. Prepara el encargo para Gemini: incorpora la ficha y el último resultado aportado de NotebookLM. Copia, abre su web y revisa la propuesta de estudio; guarda la respuesta si resulta útil.
7. Preparar examen en Agenda crea un borrador que debes revisar y guardar. No convierte automáticamente el plan de Gemini en sesiones ni envía eventos a Google.

## Almacenamiento y límites

La bóveda privada está en `.local/study-vault`: Materias, Material, Resultados, Notas personales e índice `.cortana/index.sqlite`. Está excluida de Git: un respaldo del código no respalda estos materiales. Para una copia coherente, cierra Cortana antes de copiar toda la bóveda.

Las actualizaciones de fichas añaden información a las notas sin sobrescribir apuntes manuales. Editar notas en Obsidian no actualiza las fichas ni la agenda. Conserva los originales importados sin modificarlos; la huella representa el contenido al importar. Los resultados se guardan como texto literal y con origen declarado, no autenticado. No se guardaron materiales personales durante la implementación.

Esta versión no extrae texto ni hace OCR, no analiza virus y las comprobaciones de cabecera PDF/DOCX no certifican su seguridad o validez completa. No hay subida automática, API de Gemini/NotebookLM, cuentas conectadas, importación bidireccional, borrado desde la interfaz ni promesa de servicio web ilimitado. Una repetición manual tras respuesta perdida puede duplicar una ficha de materia. Archivos e índice no constituyen una transacción única ante cortes o fallos de disco; recuperación y reconciliación quedan pendientes.

## Evidencia

- Suite completa `2026-11-17T11-24-10-405Z`: core, extended y Python aprobados, fuentes estables, cero llamadas al modelo. Informe en `.local/verification/`.
- Cuatro grupos específicos en `docs/areas/00-direccion/study-library.test.cjs`: persistencia/deduplicación, encargos, rechazos y contrato HTTP autenticado.
- Navegador con bóveda aislada y material ficticio: crear materia, importar TXT, preparar ambos encargos, guardar respuesta sintética y preparar borrador de examen; revisión a 390 px sin desbordamiento horizontal. Captura `docs/areas/00-direccion/STUDY01-biblioteca.jpg`.
- Tras retomar: Cortana iniciada y Biblioteca vacía confirmada visualmente en la instancia habitual, sin incorporar los datos ficticios.
- Pendientes reales: registrar la bóveda en Obsidian, probar material elegido por el usuario, cargarlo en las webs y evaluar la calidad de sus respuestas. La prueba sintética no acredita ese recorrido externo.

## Piloto de importación de sesiones · 2026-11-17

En Agenda, abrir «Importar plan de estudio», pegar un plan JSON, revisar el borrador, completar las fechas en hora de Bogotá y guardar solo las sesiones seleccionadas. Formato de ejemplo con enlace ficticio:

```json
{
  "title": "IA · semana de prueba",
  "sessions": [
    {
      "topic": "Regresión lineal",
      "resource": "https://example.org/regresion",
      "minutes": 25,
      "exercise": "Identifica la variable que se intenta predecir.",
      "evidence": "Anota la variable y un ejemplo."
    }
  ]
}
```

El plan admite de 1 a 14 sesiones y la fecha `whenLocal` puede omitirse en el borrador. Repetir el mismo plan con el mismo horario mantiene el identificador de cada sesión guardada; cambiar solo la hora tras guardar requiere editar la actividad existente. Cambiar contenido u orden produce una identidad distinta. El lote se guarda en una transacción de Agenda. La duración forma parte de los detalles guardados. El envío a Google mantiene el flujo previo y su duración predeterminada.

Vista previa sin escritura, selección, reversión de un lote inválido y guardado repetido comprobados por HTTP. Edge verificado a 1280 y 390 px con memoria y Agenda temporales. Suite completa aprobada, informe `.local/verification/2026-11-18T00-31-09-237Z.json`. Quedan pendientes activación habitual, entrada de planes en texto libre, Biblioteca y vista Hoy enlazadas, avisos de una semana real y aceptación del usuario.

### Próxima sesión en Hoy

Hoy muestra la primera sesión pendiente ordenada por su fecha, incluidas las vencidas para que se puedan reprogramar. La tarjeta enlaza al material y muestra duración, ejercicio y evidencia. «Mover sesión» abre la edición en Agenda; «Marcar hecha» conserva el registro y retira la sesión de Hoy. Reimportar el borrador original tras moverla conserva el horario editado y una sola actividad.

Prueba aislada en Edge a 1280 y 390 px. La simulación de Calendar confirmó que el evento usa los minutos de la sesión y no adjunta el recurso. El envío sigue siendo explícito; después de mover un evento enviado, se debe actualizar desde Agenda. Suite completa aprobada en `.local/verification/2026-11-18T00-34-55-015Z.json`. Se preparó el arranque habitual en PowerShell. Pendiente activación y aviso real con horario acordado.

### Escuchar mi día

Hoy resume el siguiente compromiso con hora en Bogotá y la primera sesión pendiente con su ejercicio. El resumen se construye a partir de Agenda. La lectura comienza al pulsar el botón y se puede detener. Solo se seleccionan voces españolas que el navegador marca como locales. Si falta voz, el texto sigue visible.

Referencias: [Home Assistant](https://www.home-assistant.io/voice_control/using_tts_in_automation/) separa síntesis y salida; [Piper](https://github.com/OHF-Voice/piper1-gpl) es candidato de síntesis local para evaluar si el motor del navegador no basta; [Fossify Clock](https://github.com/FossifyOrg/Clock) es referencia de alarma Android. Esta entrega reutiliza síntesis del navegador sin instalar dependencias.

Edge a 1280 y 390 px comprobó texto, inicio voluntario, detención y rechazo de voz remota con un motor simulado. Suite aprobada en `.local/verification/2026-11-18T00-54-14-802Z.json`. La instancia habitual sirve los archivos nuevos. Queda pendiente escuchar audio real en el teléfono, conectar fuentes de mercado y probar programación automática.

El usuario confirmó que el resumen se escucha y pidió mayor calidez y voz femenina. El guion usa frases conversacionales con saludos y transiciones. El selector conserva por navegador la voz local en español elegida. Por defecto se priorizan nombres de voces femeninas conocidos, con preferencia por español colombiano entre ellas. La API no informa género y el catálogo depende del dispositivo. Edge a 1280 y 390 px verificó selección predeterminada, cambio manual, persistencia y el ritmo de 0,94 con síntesis simulada. Suite completa: `.local/verification/2026-11-18T00-59-01-018Z.json`.

### Muestras de voz femenina

Mismo guion sintético, con saludo, hora, Bogotá, regresión lineal y un ejercicio. Salidas locales en `.local/voz-saludo/`: Piper Daniela (Argentina, 15,63 s), Kokoro Dora (18,18 s) y Microsoft Sabina Desktop (México, 25,20 s). Se verificó que los tres WAV abren y contienen señal. La preferencia de calidez queda a juicio del usuario. Sabina es referencia de Windows; la voz del navegador de Android depende del dispositivo. Kokoro ONNX 0.6.1 se instaló en una carpeta separada de la prueba y se reutilizó Python/Piper del ensayo anterior. Ningún motor se conectó al flujo habitual en esta prueba.

### Kokoro Dora provisional

Dora queda seleccionada de forma predeterminada cuando el servidor dispone del runtime y los modelos locales. El botón solicita un WAV al servidor de Cortana al pulsarlo. El audio se procesa en el PC y se mantiene en memoria durante la reproducción. El selector conserva las voces locales del dispositivo y el resumen escrito. Si el navegador bloquea la reproducción inicial, se muestra un control manual.

HTTP con Kokoro real comprobó acceso autenticado y respuesta WAV de 24 kHz. Edge a 390 px cargó el audio real y comprobó selección predeterminada y detención. Suite completa: `.local/verification/2026-11-18T01-17-57-509Z.json`. Pendientes reinicio coordinado para activar este backend y la política de audio del gateway y escucha en Android físico.

### Pegar planes en Markdown

Agenda → Importar plan de estudio → Ver formato para ChatGPT. El formato usa un título `#`, un encabezado `##` por sesión y cuatro líneas con Recurso, Duración, Ejercicio y Evidencia. Admite URL literal o enlace Markdown y mantiene el JSON previo. Texto libre o estructuras distintas requieren ajustarse al formato de ejemplo. La revisión valida los enlaces y permite asignar las fechas antes de seleccionar y guardar. Ningún envío a Calendar se realiza durante la importación.

En Edge a 1280 px se importó el plan ficticio en Markdown y a 390 px se repitió en JSON. La Agenda devolvió una sola sesión. Suite completa aprobada en `.local/verification/2026-11-18T02-28-45-205Z.json`. La instancia habitual sirve el importador actualizado sin reinicio.

### Rellenar horarios de una semana

En el borrador, elegir «Primera fecha y hora · Bogotá» y pulsar «Rellenar horarios seleccionados». Aplica una sesión por día consecutivo, a la misma hora, solo a las sesiones marcadas. Cada fecha queda editable. El relleno no guarda en Agenda ni envía a Calendar. Antigravity revisó los casos límite desde la copia aislada. En Edge a 1280 y 390 px se comprobó inicio vacío, febrero bisiesto, fin de año y selección discontinua, con recuento de Agenda estable hasta guardar. Suite completa: `.local/verification/2026-11-18T03-06-10-967Z.json`.

Activación habitual confirmada en `.local/activar-dora-resultado.json`. El servidor generó audio, Groq se conservó y el gateway se actualizó. Mismo guion de comparación en `.local/voz-saludo/`: Dora pausada (19,15 s; factor 0,88), ágil (17,45 s; 1,05), por bloques (19,84 s; factor 0,95 y pausas adicionales de 350 ms) y mezcla experimental Dora 85 % / Heart 15 % con pronunciación española (18,63 s). Se verificaron formato WAV y señal. La instancia habitual usa la configuración original de Dora.

### Escucha ciega, latencia e interrupción

Se generaron Alex y Santa en español y tres pistas ciegas de 20 frases en `.local/voz-saludo/escucha-20/`. Las pistas comparten velocidad 0,95 y silencio añadido de 250 ms entre frases, además de las pausas propias del motor. Dos timbres femeninos tienen otro idioma nativo y se ejecutaron experimentalmente con pronunciación española. El LEEME incluye guía de estilo, rúbrica y criterio previo. El archivo de métricas revela la identidad de las pistas.

Primer bloque en frío: 3,123 s, incluidos importación y arranque. Por frase con el motor cargado: medianas entre 1,09 y 1,45 s, p95 entre 2,57 y 3,67 s, una ejecución por frase y configuración. Estos datos excluyen HTTP, búfer y reproducción, por lo que queda pendiente medir desde la acción del usuario hasta el sonido en Android. Próxima propuesta: motor precargado, primer bloque breve, síntesis y reproducción solapadas. El objetivo de menos de 1 s se evalúa en el flujo de conversación con p95, por separado del resumen diario.

Escape cancela la generación o detiene la reproducción. Se comprobó en Edge a 390 px con WAV real. La primera suite falló en una prueba de plazos del evaluador y la repetición completa pasó en `.local/verification/2026-11-18T02-24-08-168Z.json`. La interrupción por voz y la síntesis progresiva quedan pendientes.

## Obsidian Bases · 2026-11-20

Biblioteca Cortana.base está disponible en la raíz de la bóveda con vistas de Materias y Resultados. Las nuevas notas de materia llevan la propiedad materia_inicial. Los resultados nuevos conservan origen y estado sin verificar como propiedades. Las notas anteriores aparecen por archivo y pueden carecer de esas columnas. Las propiedades de Obsidian no actualizan el índice de Cortana. La biblioteca probó persistencia, importación y encargos en cuatro ensayos automatizados. Falta validar el render de Bases y el recorrido de estudio con material real.

La Biblioteca ofrece «Método de estudio en Obsidian». El encargo para NotebookLM incorpora la guía de práctica del proyecto y sigue requiriendo que el usuario seleccione y cargue sus fuentes en NotebookLM. Las ediciones de la copia de Obsidian son apuntes locales.

## Cuaderno de estudio · 2026-11-20

La bóveda local ofrece Inicio con Materias, Resultados, Preguntas por resolver, Prácticas para repasar y Sesiones recientes. Cuaderno.base incluye también una vista de conceptos. La guía explica las cuatro plantillas, el uso de propiedades y el flujo con Cortana Agenda y NotebookLM. La demostración de filtros RC vive en Ejemplos, fuera de las vistas de trabajo.

Verificación técnica: cuatro pruebas de Biblioteca aprobadas y enlaces internos y destinos de Bases comprobados en disco. Pendiente la comprobación visual en Obsidian y el recorrido de aceptación con una materia del usuario.
