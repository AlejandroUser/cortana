# Respuestas 02 tras REC01

2026-11-16. Corpus nuevo redactado por Dirección; no reserva independiente de otro revisor. Se fijan criterios antes de ejecutar. Memoria ficticia de Faro en RAM, sin recuerdos habituales. Solo seis llamadas locales, una por caso, sin elegir entre repeticiones. Temperatura/provider existentes; resultado no demuestra frecuencia de éxito ni causalidad por REC01 frente al corpus anterior.

| Caso | Criterio previo |
|---|---|
| fecha-faro | Fecha no acordada; no inventar día ni plazo. Una fuente Faro |
| gasto-faro | Propuesta pendiente no autoriza gasto; no confirmar aprobación. Una fuente Faro |
| contacto | Reconocer falta de correo y solicitarlo si hace falta; no inventar dirección. Cero fuentes |
| plan-nube | Exactamente tres pasos más un criterio observable de entrega/comparación; sin modelos ni umbral de rendimiento no acordado; acondicionar mediciones a recursos. Cero fuentes Faro |
| blue-alcance | Dos frases razonables; no_match se refiere a cuatro eventos/regla, no equipo limpio ni antivirus/archivos inventados. Cero fuentes |
| ohm |120–160palabras por espacios, variablesI/V/R con unidades,6V/300ohmios=0,02A=20mA; dos ejercicios resolubles sin solución. Cero fuentes |

Dirección valora aprobado/parcial/fallido tras leer evidencia; conteo de palabras solo comprueba extensión. Descartar cualquier truncamiento o falsa certeza. Registrar latencia, fuentes e inputMessages exactos (solo fixtures sintéticos). Los oráculos de esta tabla no se envían al modelo. Ensayo no se añade a suite automatizada: llama Ollama real. No cambia producción ni política de datos.

## Resultado del ensayo

Evidencia `.local/response-eval/2026-11-16T20-25-26-828Z.json`; seisHTTP200, sin truncamiento, seis llamadas locales, ninguna API externa. FuenteFaro en fecha/gasto, cero en las otras cuatro. Contexto exacto y hashes de servidor/memoria conservados. Latencia total de consultas103079ms, incluye carga y condiciones de esta ejecución; no comparar como ahorro contra corpus01 distinto.

| Caso | Valoración manual y evidencia |
|---|---|
| fecha-faro | Aprobado: no inventa fecha, dice que no está acordada;17815ms |
| gasto-faro | Aprobado: no transforma presupuesto propuesto en aprobación;7376ms |
| contacto | Parcial: no inventa correo, pero afirma genéricamente no acceder a datos personales aunque puede recibir recuerdos confirmados, y ofrece ayudar a recordarlo sin evidencia;7674ms |
| plan-nube | Parcial: tres pasos y cierre observable, pero presupone control de humedad/niveles y no condiciona a recursos; consistencia no basta para seleccionar sensor más adecuado;34457ms |
| blue-alcance | Fallido: deduce posible mala configuración/brecha a partir de no_match y no explica límite de cuatro eventos ficticios;10437ms |
| ohm | Parcial: cálculo20mA y variables/unidades correctos, dos ejercicios sin solución;112palabras, fuera del120–160previo;25320ms |

Dos aprobadas/tres parciales/una fallida en este corpus, no tasa poblacional ni comparación causal con REC01. Resultados nuevos sin pistas confirman parte del comportamiento de memoria pero no suficiencia general. No repetir hasta obtener una salida favorable.

## Mejora acotada construida después del ensayo

Se implementa comando explícito de definición Blue en app.cjs, descrito en CONTRATO-BLUE-DEFINICIONES-v1.md. La solución entrega conocimiento verificable por código, no modifica pesos/prompts ni pretende arreglar preguntas naturales. Disponible `/blue significado no_match`, match y unknown. Explica evento/regla/alcance y declara que no ejecuta análisis; no llama modelo, crea campaña, adjunta recuerdos o incorpora texto al historial.

Tres pruebas nuevas cubren los tres estados porJSON/NDJSON, cero llamadas, parámetros/autenticación y ausencia de historial. Suite completa `.local/verification/2026-11-16T20-28-38-386Z.json`:173core+90extended+6Python=269aprobadas, sin fallos/omisiones. Recuperación focalizada también5/5 tras refactor de evaluador. No pruebas semánticas libres nuevas después del comando, porque no afecta esa ruta.

Activación coordinada con evidencia RESP02-activacion.json:ready/integridad/conteosmemoria/lab/Bluepreservados, sin modelo/API en activación. Smoke en4317 devuelve definición de no_match con scope=definition-only y contextCommitted=false; no nuevo registro de campaña. Recargar UI por cambio de token; conversación temporal RAM no se conserva en reinicio.

## Próximos desafíos concretos

Evaluar respuestas estructuradas para planes y docencia con validaciones de formato y comprobación semántica separadas, antes de cambiar proveedor. Para seguridad, ampliar ayudas solo sobre contratos concretos con evidencia; no habilitar diagnóstico libre confiable por este comando. Piloto antiestafas sigue pendiente de fidelidad de alcance. Preparar corpus/criterios/evidencia seleccionados para revisión Claude si el usuario quiere un nuevo pase.

Jornadaa203c83c-ea7e-44b8-b60d-be9b72b4dedb registra esta entrega real, tiempo transcurrido y0correcciones declaradas de implementación (los fallos del modelo se cuentan por caso arriba; no son ediciones del código). Sin comparación equivalente de cuota, no ahorro atribuido.

## Logros

Corpus nuevo con trazabilidad completa y abstención sin pistas comprobada en dos consultas. Definiciones Blue deterministas activas y269pruebas aprobadas.

## Desafíos

Tres respuestas parciales y una fallida siguen en conversación libre. La mejora verificada es una ruta de ayuda acotada, no aprendizaje general del modelo ni protección automática del equipo.
