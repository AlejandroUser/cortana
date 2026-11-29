# Recuperación general de memoria v1

2026-11-16. Dirección coordina con chat Memoria una intervención limitada en Memory.relevant, sin trabajo paralelo ni migraciones. Usuario autoriza continuar tras revisión Claude. No modifica recuperación académica explícita, persistencia, guardar/corregir/olvidar o permisos.

Consultas normalizadas por acentos/minúsculas y palabras completas, no subcadenas. Términos comunes/de solicitud no puntúan. Recuerdos project con scope distinto de general requieren todos los términos distintivos del scope en consulta, salvo una petición general explícita y acotada de recuerdos/pendientes. No inferir proyecto desde presupuesto/proyecto/ficticio ni resolver pronombres. Sin coincidencia pertinente devolver[], no rellenar contexto por defecto. Tope8 conserva orden reciente en empate y solo registros recuperables existentes.

Consultas generales reconocidas por formas completas (p.ej. «qué recuerdas de mí», «revisa mis pendientes»), no por contener estudi/pendiente en cualquier frase. Consulta con proyecto concreto no recupera todos. Recuperación léxica sin sinónimos, lematización o resolución de referencias; se acepta pedir nombre explícito. Nombre/categoría general no constituyen autorización para acciones. Una lista vacía no demuestra inexistencia de recuerdos.

Aceptar solo con pruebas sintéticas de Brisa, consultas ajenas, palabras completas, acentos, consultas generales/cupo y HTTP contexto real con motor simulado; regresiones incluyendo académico/olvido/corrección. Nueva evaluación semántica con Ollama es distinta del éxito de estas pruebas. No se declara ahorro de cuota por reducir recuerdos.
