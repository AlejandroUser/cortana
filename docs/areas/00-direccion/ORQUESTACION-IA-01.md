# Cortana como coordinadora de IA

Investigación: 2026-11-16. Solicitud del usuario: investigar interacción con otras IA para depender menos de la calidad del modelo local. Propuesta, no integración aprobada ni activa. No se crearon claves, llamadas de inferencia remota o instalaciones.

## Base y conclusión

src/providers/ollama.cjs ya ofrece generate y generateStream, con messages/signal y respuesta normalizada. Esto permite ampliar proveedores conservando aplicación y memoria; todavía no demuestra compatibilidad de herramientas, streaming, cancelación o costos de otro proveedor. Actualmente el motor local es qwen3:4b-instruct. Agenda y Google Calendar ejecutan operaciones deterministas fuera del modelo.

Se recomienda Cortana como gestora y ejecutora de acciones autorizadas, usando modelos como especialistas acotados. Reducir dependencia de un modelo no elimina errores: fallan también clasificación, instrucciones, contexto, evaluación y combinación de respuestas. Cambiar por error HTTP no detecta una respuesta semánticamente incorrecta. Un segundo modelo puede repetir el mismo error; consenso no sustituye evidencia.

## Formas de conectar

| Vía | Utilidad | Límite |
|---|---|---|
| Encargo revisable y chat web | Aprovechar interacción humana con otra IA; ya existe preparación de temarios | Copiar/pegar y devolver resultado sigue siendo manual; automatizar navegador añade fragilidad, sesión y posibles restricciones del proveedor |
| API directa de un proveedor | Integración programática, respuestas y uso medibles, streaming según contrato | Credenciales, política de datos y presupuesto. Se recomienda primer piloto con un proveedor, sin elección universal del mejor modelo |
| OpenRouter | Acceso a varios modelos y fallback mediante interfaz común | Dependencia del agregador y políticas de sus proveedores; facturación y privacidad deben revisarse antes de activar |
| LiteLLM local | Gateway y router con selección, reintentos, fallbacks y controles de presupuesto | Otro servicio que mantener; no necesario para un solo proveedor, evaluar cuando haya varios |

El patrón inicial recomendado es gestor con especialistas como herramientas, manteniendo Cortana a cargo de la respuesta y las acciones. Agents SDK TypeScript ofrece ese patrón, aunque la primera versión puede usar el adaptador actual y reglas explícitas. MCP conecta herramientas/datos; A2A conecta aplicaciones de agentes. Ninguno da por sí solo acceso gratuito a modelos o cuentas.

## Contrato de tarea propuesto

Objetivo, tipo de tarea, datos permitidos, referencias seleccionadas, formato esperado, criterios de cierre, plazo, llamadas máximas y límite monetario. Resultado normalizado: estado, respuesta, referencias, proveedor/modelo, uso reportado, motivo de parada y nivel de verificación. No inventar costo si faltan tarifas/uso; no guardar contenido privado en logs de métricas.

El coordinador selecciona con reglas por tipo y privacidad. Modelo local para borradores/tareas simples verificadas; proveedor externo seleccionado para tareas complejas si está permitido. Cálculos, fechas, acceso a agenda y ejecución de herramientas se validan en código. Auditor externo solo en tareas justificadas, no todas las respuestas. Evidencia puede ser tests, fuentes verificables, documentos o revisión humana. Presupuesto y permisos se aplican fuera del modelo.

## Primer experimento recomendado

1. Registro de proveedores y contrato uniforme, sin credenciales ni tráfico remoto por defecto. Separar capacidad de texto, herramientas, streaming, contexto y cancelación.
2. Enrutamiento explícito Local/Externo/Pedir permiso según política acordada. No enviar memoria, correo o código privado como consecuencia automática de un fallo local.
3. Un proveedor remoto y un modelo elegido mediante prueba; presupuesto acordado antes de consumir API. ChatGPT y API tienen facturación separada; no asumir que Plus habilita API ilimitada.
4. Comparación pareada con 12–20 tareas sintéticas representativas y criterios de evaluación externos al prompt. Medir éxito verificable, correcciones humanas, latencia y costo por tarea aprobada. Misma entrada/presupuesto comparable; registrar fallos y rechazos.
5. Fallback técnico limitado y un solo segundo intento por calidad únicamente si el presupuesto y evidencia lo justifican. No sortear políticas/rechazos del proveedor buscando otro más permisivo.
6. No repetir acciones con efectos externos por un timeout o respuesta perdida. Google Calendar/correo/archivos conservan IDs, permisos y comprobación de resultado bajo control de Cortana, independientemente de qué modelo proponga el texto.
7. Activar gestión automática solo después de superar el modo de prueba. Con pocos proveedores, añadir adaptadores es menor complejidad que desplegar un gateway completo.

Caso de estudio: temario + fecha + disponibilidad → IA prepara propuesta → Cortana verifica fechas, horas y cobertura contra los datos → usuario revisa → Cortana guarda sesiones autorizadas y envía a Google. El resultado educativo requiere evaluación; no se obtiene dominio por generar un plan.

## Fuentes primarias consultadas

- [Anthropic: Building effective agents](https://www.anthropic.com/research/building-effective-agents): patrones de routing, gestor/trabajadores y evaluador; artículo histórico con advertencia de cambios en herramientas. Usado como patrón conceptual, no guía vigente de SDK.
- [OpenAI: orquestación y handoffs](https://developers.openai.com/api/docs/guides/agents/orchestration) y [Agents SDK TypeScript](https://openai.github.io/openai-agents-js/guides/multi-agent/): especialistas como herramientas frente a transferencia de control.
- [LiteLLM: router](https://docs.litellm.ai/docs/router/learn/concepts) y [reliability](https://docs.litellm.ai/docs/router/learn/reliability): selección, errores, reintentos y alternativas; no garantía semántica.
- [OpenRouter: fallbacks](https://openrouter.ai/docs/guides/routing/model-fallbacks): alternativas ante errores; se factura el modelo utilizado, una alternativa pagada no es gratuita porque el inicial lo sea.
- [MCP](https://modelcontextprotocol.io/introduction) y [A2A](https://a2a-protocol.org/latest/): herramientas frente a interoperabilidad entre agentes.
- [Facturación ChatGPT/API](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform): sistemas y créditos separados.

Pendientes: proveedor, presupuesto, política de datos, definición de tareas y umbral de aceptación acordados. La investigación no demuestra ahorro o aumento de calidad en Cortana ni autoriza implementación/gasto por sí sola.

## Requisito confirmado y diseño del piloto · 2026-11-17

El usuario confirma tres funciones: decidir local o externo, elegir motor según la tarea y organizar el resultado. Las reglas siguientes son una propuesta de implementación.

1. **Clasificar.** Cortana identifica si la solicitud requiere una acción propia, una respuesta local o un encargo especializado. Consultar memoria y guardar en Agenda usan las funciones propias. Una explicación pública compleja puede ir a un especialista externo habilitado. Cuando la privacidad sea incierta, usar el motor local o pedir revisión del texto.
2. **Aplicar la política antes de ensamblar la solicitud.** La ruta de chat actual añade recuerdos e historial antes de llamar al proveedor. Construir el encargo externo por separado a partir del objetivo y el extracto permitido. Seleccionar entre modelos habilitados por capacidad, disponibilidad, cuota y desempeño observado en tareas comparables. Groq Free es el candidato inicial para texto; la elección queda pendiente de la prueba.
3. **Recoger y organizar.** Cada especialista devuelve contenido, referencias aportadas, proveedor/modelo y estado. Cortana valida el formato y las referencias cuando sean verificables, agrupa por objetivo, señala discrepancias y distingue resultados verificados de afirmaciones pendientes. Si solo hay una respuesta, mantiene su procedencia; si una segunda aporta valor, presenta los puntos de acuerdo y desacuerdo con su evidencia.
4. **Resolver fallos.** Para cuota agotada o pérdida de red, usar la ruta local si puede cubrir la tarea e indicar la limitación. La cancelación detiene el encargo. Las propuestas de acciones vuelven a los flujos de confirmación existentes.

Caso de aceptación: explicar un ejercicio público de Kirchhoff y proponer sesiones de repaso con disponibilidad privada. El especialista recibe únicamente el ejercicio, Cortana combina su explicación con la disponibilidad en el PC y presenta el plan para revisión. Con un ejercicio sintético, el piloto debe comprobar también una respuesta parcial, dos respuestas contradictorias y la ausencia de historial o recuerdos en el encargo externo.

## Primer tramo implementado · 2026-11-17

`src/planning/orchestration.cjs` recibe una categoría y un extracto revisado desde el llamador. Selecciona por capacidad en el orden configurado y limita el contraste a dos especialistas. Los proveedores externos reciben solo el extracto. El resultado agrupa respuesta principal, aportes alternativos, parciales y fallos, con modelo y procedencia. El contraste se basa en diferencias de texto; queda pendiente detectar desacuerdos semánticos, reconciliar aportes y comprobar fuentes.

Cuatro pruebas con proveedores simulados cubren selección, separación del contexto, alternativas, cupo agotado, fallo y cancelación cooperativa. Suite completa aprobada en `.local/verification/2026-11-17T22-10-13-261Z.json`. Quedan pendientes la clasificación de mensajes reales, la aprobación del extracto en el chat, streaming y el proveedor remoto real. Esta entrega no se activó en la instancia en uso.

## Integración con el chat piloto · 2026-11-17

Con especialistas inyectados en `createApp`, el comando `/especialista <texto>` clasifica por reglas y muestra el modelo y el texto literal para revisión. El botón «Enviar el texto revisado» emite la confirmación vinculada a esa conversación, válida por cinco minutos y de un solo uso. El chat habitual usa su ruta local. La confirmación se consume antes de consultar el proveedor. El encargo solo contiene el extracto revisado y la respuesta se muestra con procedencia fuera del historial enviado a modelos.

La prueba HTTP comprueba el flujo de aprobación, rechazo desde otra sesión, protección contra repetición y aislamiento de recuerdos e historial. El encargo usa respuesta final compatible con el transporte NDJSON del chat; la generación del especialista llega completa, sin deltas. Cinco pruebas focalizadas y suite completa aprobadas en `.local/verification/2026-11-17T22-14-22-803Z.json`. Pendientes la revisión visual, la clasificación de solicitudes ordinarias para sugerir el borrador, la síntesis semántica y la prueba con un proveedor real. Ningún proveedor remoto está configurado en el arranque habitual.

## Sugerencia desde el chat normal · 2026-11-17

Se aplicaron dos patrones documentados: clasificación por categorías de [Anthropic](https://www.anthropic.com/engineering/building-effective-agents) y pausa para aprobar el contenido en [LangGraph](https://langchain-ai.github.io/langgraph/how-tos/human_in_the_loop/breakpoints/). Se reutiliza el coordinador existente.

Con especialistas configurados, la primera respuesta local puede incluir una sugerencia si la consulta coincide con una intención y categoría admitidas. Se omite si hay historial, recuerdos seleccionados, ámbito académico o señales léxicas de datos privados. El filtro es heurístico. El borrador contiene únicamente la consulta literal y requiere una confirmación de un solo uso. La verificación HTTP comprueba elegibilidad, exclusiones y ausencia de envío previo a la aprobación. Suite completa aprobada en `.local/verification/2026-11-17T22-24-11-288Z.json`. Queda pendiente observar la interfaz en navegador y evaluar la clasificación con consultas reales anonimizadas.

### Comprobación en navegador · 2026-11-17

Edge comprobado a 1280 y 390 px con instancia aislada, memoria efímera y especialista simulado. En ambos anchos aparecieron la respuesta local, el modelo sugerido y el extracto literal. Se comprobó que el botón admite foco, que el documento no desborda horizontalmente y que solo después de pulsar el botón llega exactamente un encargo con la consulta literal y se muestra el aporte. Activación con Enter y Android físico pendientes. En la instancia habitual del puerto 4317 se completó una consulta sintética local sin sugerencia de especialista.

## Síntesis local de dos aportes · 2026-11-17

El comando `/especialista comparar <texto>` muestra ambos destinatarios y un único extracto para aprobación. Dos resultados completos pasan por una comparación local con coincidencias, complementos, discrepancias y puntos por verificar. El servidor valida estructura y referencias a los aportes numerados, conserva extractos atribuidos y muestra los fallos, incluso ante una síntesis inválida. El comparador usa hasta 1.800 caracteres por aporte y del encargo para contener el contexto. Su resultado se identifica como interpretación sin verificación externa.

Se comprobó por HTTP la revisión de ambos destinatarios, el envío del mismo extracto aprobado a cada uno y la respuesta con procedencia mediante NDJSON. Se verificaron atribución inválida y aportes incompletos. Suite completa aprobada en `.local/verification/2026-11-17T22-37-45-596Z.json`. Pendientes una evaluación semántica con Ollama real, revisión visual específica de comparación y proveedor externo real.

## Evaluación real, navegador y adaptador Groq · 2026-11-17

- ORQ03. Ollama qwen3:4b-instruct procesó cuatro pares sintéticos. La primera ronda produjo una síntesis utilizable de cuatro y omitió el desacuerdo de ese caso. Con esquema JSON y ajustes de instrucciones y temperatura se obtuvieron cuatro salidas utilizables en 11,1–19,7 s. Reconoció el acuerdo de 6 V y la oposición entre 5 y 20 Ω. En el caso mixto detectó 12 frente a 24 V, duplicó la discrepancia como complemento y ubicó el acuerdo sobre aluminio en «Por verificar». También atribuyó a ambos modelos complementos que provenían de uno. La muestra es exploratoria y se reutilizaron los mismos casos. Evidencia en `.local/orq03-ollama.jsonl` y `.local/orq03-ollama-schema.jsonl`.
- Edge. La comparación con dos especialistas simulados se ejecutó a 1280 y 390 px. Se comprobaron la aprobación, la sección de discrepancias, ambos aportes atribuidos y la ausencia de desbordamiento horizontal. Android físico queda pendiente.
- ORQ02. Adaptador `src/providers/groq.cjs` y ensayo aislado `verificar-groq-real.cjs` con tres prompts sintéticos preparados. Prueba simulada verifica endpoint, modelo fijo, cancelación delegada, truncamiento y HTTP 429 sin reintento. El ensayo real se detuvo antes de la red por ausencia de GROQ_API_KEY. La habilitación de un proyecto Free requiere verificación en la cuenta de Groq.
- Suite completa aprobada secuencialmente en `.local/verification/2026-11-17T22-43-07-747Z.json`. La ejecución previa en paralelo con la inferencia falló en una prueba de plazos del evaluador y pasó al repetir sin inferencia concurrente.

## Propuestas para atribución y configuración del ensayo Groq

### Atribuir por fragmentos

Propuesta: segmentar los aportes en el servidor y dar un identificador a cada fragmento, como A1 o B2. Pedir al comparador una afirmación breve, su relación con las demás y los identificadores que la respaldan. Resolver los identificadores en el servidor para mostrar extractos literales. Una discrepancia debe incluir ambas versiones con su propio fragmento; un complemento de A no se atribuye a B. Si falta respaldo, omitir la afirmación de la síntesis o mostrarla como pendiente junto a los aportes originales.

La validación determinista comprueba existencia, procedencia y que la cita corresponde literalmente al aporte. La evaluación semántica comprueba si ese fragmento realmente respalda la afirmación. Medir por separado respaldo, cobertura de afirmaciones y clasificación de acuerdos, complementos y discrepancias. Usar casos nuevos y reservar ejemplos de negación, cambio de unidades y respuestas con varias afirmaciones. Para cantidades, solo comparar valores cuando variable, unidad y condiciones sean compatibles. Dos modelos que coinciden no constituyen verificación independiente.

Referencias primarias: [ALCE](https://aclanthology.org/2023.emnlp-main.398/), [AIS](https://research.google/pubs/measuring-attribution-in-natural-language-generation-models/) y [LongCite](https://aclanthology.org/2025.findings-acl.264/).

### Ensayo Groq Free

En la consola de Groq, comprobar que la organización seleccionada esté en Free y que `openai/gpt-oss-20b` esté habilitado. Crear una clave identificada para el piloto en API Keys. El ensayo usa tres consultas ficticias y compara ambos motores. Introducir la clave mediante un prompt enmascarado de PowerShell 7 y mantenerla solo en el entorno del proceso. Ejecutar desde la carpeta Cortana:

```powershell
$env:GROQ_API_KEY = Read-Host 'Clave del proyecto Groq Free' -MaskInput
try {
    node docs/areas/00-direccion/verificar-groq-real.cjs
} finally {
    Remove-Item Env:GROQ_API_KEY -ErrorAction SilentlyContinue
}
```

Usar una sesión de PowerShell dedicada al ensayo. Comprobar la cuota efectiva en Limits. La clave no acredita por sí sola el plan contratado. Si falla, distinguir credencial inválida (401), modelo o permiso no disponible (403/404) y cuota agotada (429). Registrar latencia y resultado por consulta; consultar Usage para cotejar consumo antes de habilitar el proveedor en el chat.

Documentación oficial: [API Keys](https://console.groq.com/keys), [Facturación](https://console.groq.com/docs/billing-faqs) y [Límites](https://console.groq.com/docs/rate-limits).

## Atribución por fragmentos y comparación con la versión anterior · 2026-11-17

El servidor divide cada aporte en frases numeradas y resuelve las citas a partir de los fragmentos originales. El modelo devuelve categorías e identificadores. El servidor exige dos aportes distintos en acuerdos y discrepancias, rechaza IDs inexistentes y pares repetidos entre categorías, y limita la cita visible a 240 caracteres con elipsis. Las referencias muestran quién escribió cada fragmento; la categoría sigue siendo juicio del modelo.

Comparación pareada con Ollama qwen3:4b-instruct en cuatro casos sintéticos nuevos. Se consideró limpio un caso con las relaciones esperadas, procedencia correcta y sin categorías adicionales erróneas:

| Caso | Versión anterior | Fragmentos |
| --- | --- | --- |
| Contacto abierto frente a negación | Detectó conflicto, mezcló procedencias y añadió una verificación redundante | Conflicto y procedencias correctos |
| 0,5 A y 500 mA | Marcó acuerdo y discrepancia para valores equivalentes | Coincidencia correcta |
| Acero en ambos aportes y 3 frente a 6 bar | Puso ambos aportes completos en discrepancias | Separó acuerdo y conflicto; repitió presiones en categorías incorrectas |
| Repetibilidad y espacio de trabajo | Captó el complemento y añadió una objeción infundada | Conservó la procedencia, pero clasificó ambas acciones en «Por verificar» |

Resultado estricto 0/4 frente a 2/4. Mediana observada 14,1 s frente a 5,0 s, una corrida por caso y versión, con la versión anterior siempre primero. No permite generalizar rendimiento. Evidencia en `.local/orq03-atribucion-ab.jsonl`. Pruebas focalizadas 7/7 y suite completa aprobadas en `.local/verification/2026-11-17T22-51-05-979Z.json`. Edge comprobado a 1280 y 390 px con respuestas simuladas. Esta evaluación cubre síntesis, no la calidad de conversación general ni Groq. Próximo paso: ampliar corpus y corregir solapamientos y clasificación de complementos.

### Ajuste de categorías y segunda comparación pareada

El modelo clasifica primero los pares y distingue acciones propuestas de dudas explícitas. El servidor elimina de las listas individuales los fragmentos que ya integran un par. La validación conserva una duda o un complemento independiente.

Cuatro casos sintéticos nuevos, una ejecución por versión y caso, con orden alternado. Criterio estricto igual al de la comparación anterior:

| Caso | Fragmentos inicial | Categorías ajustadas |
| --- | --- | --- |
| Motor paso a paso y par de 2 frente a 4 N·m | Confundió el par distinto con una coincidencia y repitió fragmentos | Separó el acuerdo y la discrepancia |
| Medir consumo y registrar temperatura | Dos complementos correctos | Dos complementos correctos |
| Acuerdo de 8 V y margen de error ausente | Acuerdo y duda correctos | Acuerdo y duda correctos |
| 2,5 m y 250 cm | Marcó complementos | Sin síntesis utilizable |

Resultado estricto 2/4 frente a 3/4 sobre estos mismos cuatro casos. Evidencia en `.local/orq03-clasificacion-ab.jsonl`. Ocho pruebas focalizadas y suite completa aprobadas en `.local/verification/2026-11-17T22-54-01-946Z.json`. Siguiente prioridad: equivalencias numéricas con unidad, magnitud y condiciones compatibles, y evaluación con más casos inéditos. Sin credencial Groq en el proceso.

### Comprobación exacta de equivalencias

El servidor reconoce equivalencias en un conjunto acotado de unidades de longitud, corriente y tensión. Solo aplica a dos aportes completos con una frase breve cada uno, el mismo texto que precede a la cantidad final y la misma magnitud física. La comparación decimal se hace con enteros y conserva ambos fragmentos literales. Números ambiguos, contexto distinto, dimensiones distintas, valores diferentes y aportes con frases adicionales pasan por el comparador habitual. Pruebas incluyen 2,5 m y 250 cm, microamperios y tensiones negativas. Suite completa aprobada en `.local/verification/2026-11-17T22-56-35-433Z.json`.

El ensayo real de Groq Free se ejecutó y finalizó antes de enviar una solicitud por ausencia de GROQ_API_KEY en el proceso. Tampoco se encontró la variable de usuario de Windows. Queda pendiente la clave de un proyecto Free. No se registró consumo ni una respuesta de Groq en este ensayo.

### Activación en el arranque local

Con una clave nueva de un proyecto Free, ejecutar el ensayo aislado anterior. Para habilitar Groq en el chat de escritorio, iniciar `INICIAR-CORTANA.ps1 -GroqFree` tras cerrar la instancia local anterior. El lanzador usa GROQ_API_KEY del proceso o pide la clave mediante entrada enmascarada y restaura el entorno de la terminal después de iniciar el servidor. `/api/health` informa si hay especialistas configurados, lo cual no comprueba autenticación ni el plan Free. Las consultas conservan la aprobación del extracto antes del envío. La configuración Free se comprueba en la cuenta del proveedor. Con un solo especialista configurado está disponible la consulta individual. La comparación necesita dos.

Sintaxis de PowerShell y suite completa aprobadas en `.local/verification/2026-11-17T23-04-28-092Z.json`. La clave anterior quedó expuesta en la conversación. Queda pendiente reemplazarla, validar autenticación y activar el proveedor en la instancia habitual. No hay acceso interactivo a la consola de Groq desde las herramientas de esta sesión.

### Ensayo remoto completado · 2026-11-17

Groq autenticó la clave introducida localmente y devolvió texto en los tres casos sintéticos. Tiempos de extremo a extremo en ms (Ollama/Groq): Ohm 66029/331, robótica 8157/525, repaso 60143/978. Ambos calcularon 6 V. Ollama marcó truncamiento en Ohm y ambos motores marcaron truncamiento en repaso. La captura de PowerShell presenta problemas de codificación de caracteres en español; los estados y tiempos se pudieron leer. Una corrida por consulta, sin verificación independiente de plan o gasto, ni activación en el chat habitual. Evidencia: `.local/groq-ensayo-salida.txt`.

### Repetición con un plan de repaso compacto

El ensayo admite `--repaso-compacto` para pedir tres líneas numeradas con tema, ejercicio y comprobación, y `--solo-local` para medir Ollama sin credencial. Qwen real devolvió los tres bloques completos sin truncamiento en 17,013 s y con 178 tokens de salida. El límite de 25 palabras por línea no se respetó de forma estricta. La consulta original llegó a 700 tokens, se truncó y tardó 60,143 s. Una sola ejecución por variante. Evidencia: `.local/groq-repaso-compacto-local.jsonl`. Sintaxis del ensayo verificada con `node --check`.

Se abrió una ventana para verificar el plan Free y cargar la credencial por entrada enmascarada. Ejecutará el mismo caso compacto con los dos motores y guardará `.local/groq-repaso-compacto-salida.txt`. Quedan pendientes resultado remoto, cotejo del consumo y activación en el chat habitual.

Resultado de PowerShell verificado: Groq completó los tres bloques en 908 ms y Ollama en 14541 ms, ambos con `truncated:false`. Groq devolvió tres líneas numeradas con tema, ejercicio y comprobación. En paralelo su comprobación mide las corrientes de rama y deja implícita la suma para contrastar la corriente total. Ollama conservó los tres bloques, pero excedió el límite de palabras en algunas líneas. El ensayo se ejecutó tras la entrada `FREE` requerida por el prompt. El consumo y la facturación no se verificaron directamente en la consola. Evidencia: `.local/groq-repaso-compacto-salida.txt`.

## Correcciones tras dictamen independiente · 2026-11-17

- `chat-orchestration.cjs` valida destinatarios guardados en el borrador, consume la confirmación antes de enviar y muestra el resultado de cada intento. `orchestration.cjs` aplica un plazo de 20 s por especialista, diferencia credencial, cuota, HTTP y recepción sin confirmar y permite respaldar localmente dentro del plazo global. El cliente advierte que el extracto saldrá del equipo. Una recepción incierta no provoca reintento automático.
- `mobile-gateway.cjs` conserva Idempotency-Key solo en las dos rutas de creación que la usan. El arnés con gestor simulado confirmó una creación por ruta con dos intentos iguales. Despliegue Android y prueba física pendientes.
- `orchestration-synthesis.cjs` declara cuántos fragmentos clasifica, deja sin clasificar u omite. El chat exige dos identificadores de proveedor/modelo distintos. Cuatro casos inéditos cubrieron negación, cifras distintas, equivalencia de unidades y entrada parcial. Los dos casos semánticos se ejecutaron con Qwen real y aportes ficticios. La muestra es exploratoria. Evidencia: `.local/orq03-cobertura-validacion.jsonl`.
- Diecisiete pruebas focalizadas y suite completa aprobadas, informe `.local/verification/2026-11-17T23-38-36-165Z.json`. Ensayo Groq desde chat aislado preparado en PowerShell; requiere clave de entrada local. Esta entrega no reinició la instancia habitual.

## Reserva ampliada ORQ03 · 2026-11-18

La variante de síntesis quedó congelada durante el ensayo. El arnés scripts/evaluar-orq03.cjs --reserva compara pares de fuentes y fragmentos esperados por categoría. Resultado 7/12 exactos: cuatro paráfrasis no produjeron síntesis y un caso mixto clasificó dos magnitudes explícitamente incompatibles como dudas. Pasaron las discrepancias aisladas, condiciones distintas, equivalencia de corriente, dudas separadas, acción frente a duda y aporte parcial. Se usó Qwen local para diez casos y dos se resolvieron sin llamada. Una repetición diagnóstica de entrega devolvió cuatro listas vacías válidas. Evidencia: .local/orq03-reserva-12-2026-11-18.jsonl y .local/orq03-diagnostico-2026-11-18.jsonl. No hubo proveedores externos. Doce pruebas focalizadas aprobadas. Los casos de esta tanda ya están expuestos y no constituyen una reserva nueva para el siguiente ajuste.

## Segunda lectura de coincidencias · 2026-11-18

Si dos aportes completos contienen una frase breve cada uno y la primera lectura queda vacía, Qwen evalúa solo ese par. Una equivalencia conserva las citas originales; una diferencia o duda deja la síntesis sin coincidencia. Repetición 11/12 frente a 7/12, con las cuatro paráfrasis recuperadas. Casos inéditos 5/6: tres paráfrasis nuevas recuperadas y un error de alcance en primera lectura. Tres controles de segunda lectura con primera salida vacía simulada preservaron la abstención. Las diferencias de cifra en el caso mixto y de alcance siguen pendientes. Evidencia .local/orq03-deteccion-*.jsonl; suite .local/verification/2026-11-18T10-24-19-580Z.json.

## Discrepancias de cifra y alcance · 2026-11-18

Se comparan magnitudes exactas para enunciados afirmativos con el mismo texto y dimensión; se excluyen condiciones explícitas y grupos ambiguos. La revisión de alcance añade una llamada local cuando dos fragmentos breves combinan exclusividad y extensión. Los dos fallos conocidos pasan al repetir. Tanda de ajuste 4/4, con un control compatible por fechas distintas. Catorce pruebas enfocadas y suite completa aprobadas. Evidencia .local/orq03-discrepancias-ajuste-2026-11-18.jsonl y .local/verification/2026-11-18T10-28-00-360Z.json. La variante aún no está activa.
