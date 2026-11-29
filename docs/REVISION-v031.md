# Revisión de Cortana v0.3 → v0.3.1

15 de noviembre de 2026. Revisión de código, interfaz y pruebas. No incluye auditoría exhaustiva ni prueba de Android.

## Hallazgos

1. Una guía solicitada por el usuario sobre Kirchhoff tardó 41,2 segundos y terminó en mitad de una fórmula. El servidor limitaba la salida a 400 tokens y no comunicaba cuándo se agotaba el límite.
2. El navegador presentaba títulos Markdown, negritas y comandos de fórmula como texto literal.
3. Mientras esperaba la respuesta, el usuario solo veía un mensaje estático sin tiempo transcurrido.
4. La memoria confirmada funcionó en la consulta del usuario: recuperó su pendiente y fecha de examen. El recuerdo se conservó después del reinicio de revisión: una entrada antes y una después.
5. El contexto tenía límite de turnos pero podía incluir grandes cantidades de texto. Se añadieron cotas por caracteres para recuerdos e historial, complementarias al contexto del modelo, sin presentarlas como conteo exacto de tokens.

## Cambios aplicados

- Instrucciones para responder primero con un plan breve y completo, desarrollar detalles por partes y escribir fórmulas en texto sencillo.
- Límite máximo de generación ampliado a 700 tokens y detección explícita de salida incompleta por límite; respuesta con estado truncated para la interfaz.
- Botón Continuar respuesta y conservación de la parte final del mensaje para que el modelo pueda continuar.
- Títulos, listas, negritas y bloques de código se representan mediante nodos DOM de texto, sin ejecutar HTML generado por el modelo. No es un motor completo de Markdown o matemáticas.
- Indicador de segundos transcurridos mientras trabaja el modelo.
- Referencia visible al ámbito de los recuerdos seleccionados.
- Corrección de redacción: Lo que recuerdo.
- Decodificación UTF-8 del cuerpo de peticiones tras reunir todos los fragmentos, para no romper caracteres acentuados entre paquetes.

## Verificación

Diecisiete pruebas aprobadas. Se incluyen persistencia tras cerrar/reabrir SQLite, borrado de recuerdos y derivados, invalidación de respuestas en vuelo, rechazo de accesos externos a memoria y continuación de una salida cortada. Los tests HTTP usan un motor simulado; la observación del modelo real se realiza en el navegador aparte.

La copia técnica v0.3.1 se verifica por hashes y el servidor informa modelo qwen3:4b-instruct disponible. Archivos previos conservados en Mecatrónica, docs/antes-v031. No se borra ni reemplaza la base personal al aplicar el cambio.

## Veredicto

Comprobación posterior en navegador con el modelo real: generó un plan de cinco pasos y un ejercicio de malla con 4 Ω, 6 Ω y fuente de 20 V. Respuesta completa observada en 31,6 segundos, sin corte ni delimitadores de fórmula. Títulos y listas se muestran como elementos legibles. El recuerdo del usuario sigue visible. Captura: cortana-v031-revision.jpg. Esto no es un benchmark comparable ni una prueba de mejora general de latencia; las respuestas tienen contenidos diferentes.

Base funcional para conversar por texto y gestionar recuerdos explícitos. Todavía no es una mano derecha autónoma: no ofrece voz, acceso remoto desde Android, correo, Notion, noticias/clima reales ni programación del día. La búsqueda por palabras es básica y las respuestas de un modelo pequeño deben comprobarse, especialmente en ejercicios. La generación no se transmite palabra por palabra todavía. La memoria local carece de cifrado propio y no debe almacenar secretos o datos sensibles.
