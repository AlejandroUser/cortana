# Guía del resumen matinal de Cortana

Propuesta del 18 de noviembre de 2026. Probar primero desde Hoy. Duración inicial sugerida: 60 a 90 segundos.

1. **Buenos días.** Saludo breve y cálido. Di el día y una prioridad confirmada en Agenda, si existe.
2. **Una reflexión.** Una frase corta de una biblioteca revisada, con autor y obra en pantalla. Ejemplo: «Al levantarte, recuerda que vas a hacer el trabajo propio de un ser humano» (paráfrasis de Marco Aurelio, *Meditaciones*, V.1). Una reflexión puede cerrar con una acción concreta: «Cuando te sientes a estudiar, abre primero el material». Los planes que vinculan una situación con una acción tienen respaldo experimental. La duración y la elección de la frase se proponen para el piloto. [Texto de referencia](https://www.gutenberg.org/ebooks/2680) · [Estudio de Gollwitzer y Brandstätter](https://socmot.uni-konstanz.de/publications/implementation-intentions-and-effective-goal-pursuit)
3. **Noticias relevantes.** Hasta una novedad de economía y una de tecnología. Lee qué pasó y por qué importa. Deja fecha, fuente y enlace para consultar en Hoy. Si la novedad es material didáctico o un proyecto descubierto, identifícala como recurso. Si una fuente no responde, muestra el estado. Si no hay una publicación que cumpla los criterios, omite ese bloque.

## Selección de fuentes

- **Economía.** Empezar por Colombia: tasas y comunicados del Banco de la República, IPC o empleo del DANE. Distinguir una publicación anunciada de un dato que ya se publicó. La Fed entra si la novedad tiene relevancia para los temas elegidos. [BanRep](https://banrep.gov.co/es/comunicados-junta) · [DANE](https://www.dane.gov.co/index.php/calendario-de-publicacion) · [Fed](https://www.federalreserve.gov/feeds/feeds.htm)
- **Tecnología.** Seguir una lista revisable de proyectos de IA aplicada, robótica y mecatrónica. Priorizar notas de versiones y publicaciones de los autores. Distinguir un repositorio nuevo de una versión nueva de uno existente. Añadir un motivo concreto para guardarlo, por ejemplo una práctica, una mejora de Cortana o una herramienta para el flujo de estudio. [GitHub Releases](https://docs.github.com/en/rest/releases/releases#list-releases)

## Guion de ejemplo con agenda ficticia

> Buenos días. Hoy, a las cinco de la tarde, tienes tu práctica de filtros RC. Marco Aurelio se recordaba al despertar que tenía un trabajo por hacer. Cuando te sientes a estudiar, abre el material y empieza por el primer circuito. En economía, te diré si salió una decisión o un dato colombiano que merezca tu atención. En tecnología, te mostraré una actualización o herramienta si tiene un uso claro en tus proyectos. Los enlaces quedan en Hoy.

## Piloto

En el primer piloto, consultar fuentes públicas por separado de la Agenda. Ollama puede organizar lo personal localmente. Si se utiliza Groq, limitar la entrada a titulares y extractos públicos. Verificar en PC y Android que cada noticia conserve fuente y fecha, que el audio omita bloques vacíos, y que el enlace abra la publicación correcta.

## Primer piloto implementado

Antigravity propuso saludo, reflexión y estados en la sesión db086469-d0bd-4adf-be62-6ece68af8172. Se adaptaron los textos a resultados comprobables. Hoy muestra hasta una novedad monetaria de la Fed y una versión estable de Ollama, con fecha, enlace y motivo. Actualizar noticias consulta sólo las fuentes públicas fijas y usa una caché local de cinco minutos. Ollama y Groq no reciben datos de este flujo de noticias. BanRep devolvió una verificación de navegador desde el PC; fuente colombiana pendiente. Pruebas sintéticas a 320/390/1280 px y suite .local/verification/2026-11-18T22-13-20-750Z.json aprobadas. El nuevo endpoint requiere reiniciar el proceso de la aplicación; el gateway móvil puede seguir activo.

## Indicador colombiano

El piloto incorpora la TRM de Superfinanciera mediante Datos Abiertos. Solo muestra registros vigentes en Bogotá. Distingue vigencia de fecha de publicación, descarta registros futuros y caducados y consulta la fuente al cambiar el día. Datos del 18 de noviembre verificados. Activación pendiente del reinicio que conserva Groq.

## Contexto y posibles usos

Hoy separa el dato, el contexto y el posible uso. La TRM se compara con la vigencia anterior verificada. La Fed aporta el extracto del canal o una explicación del tipo de publicación; GitHub aporta hasta dos puntos de las notas de versión cuando están disponibles. El posible uso se expresa como escenario o comprobación. Las reflexiones rotan por día de Bogotá y terminan con un primer paso. Dora conserva pausas de 1,2 segundos y añade contexto a la lectura si cabe en su límite. Verificación .local/verification/2026-11-19T01-28-13-767Z.json.

## Mercado y reflexiones

Se consultan S&P 500, Nasdaq Composite, Nikkei 225 y WTI en FRED. Se ordenan por magnitud del cambio frente a la observación anterior y se indica la fecha de cada serie; algunos datos se actualizan en horarios distintos. Las reflexiones recorren siete entradas por día de Bogotá, con Marco Aurelio, Epicteto, Aristóteles y Séneca. Seguimiento de acciones individuales y noticias asociadas pendiente.

## Audio y política internacional · 2026-11-18

Dora genera cada oración por separado y deja 420 ms de silencio entre oraciones, 1,2 s entre bloques y 650 ms al final. La voz del dispositivo también pausa entre oraciones. El resumen añade un titular de política internacional de Noticias ONU sobre paz y seguridad, publicado en los últimos tres días, con contexto, fecha y enlace. Las pruebas automatizadas y la consulta real a la fuente pasaron. Queda pendiente reiniciar el servidor conservando Groq y escuchar una lectura en Android.

El bloque político combina los canales de paz y seguridad y desarrollo económico de Noticias ONU. Prioriza decisiones internacionales y posibles efectos sobre comercio, energía o transporte, con desempate por fecha. Muestra un contexto de hasta 650 caracteres y un escenario económico cuando corresponde. El bloque de mercado conserva sus datos observados por separado.
