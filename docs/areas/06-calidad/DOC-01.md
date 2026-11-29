# DOC-01 · revisión docente separada de regresiones

## Cierre · comparación y reserva A04

2026-11-15 Bogotá. Fuente A04 `docs/areas/00-direccion/academico/resultado-1794805085733.json`, SHA256 `4A0920640C24D2CF580F4A89F6F776693C6C5EEFD3C595EA86A04A6992005759`; mismo hash app corregida que segunda muestra. Revisión manual de salida guardada; no ejecución nueva o cambio de código/tests.

**A04 cumple los criterios de esta muestra reservada.** R_total=100+150=250 Ω, I=5/250=0,02 A=20 mA, V1=2 V, V2=3 V y P_total=0,1 W. Verificaciones adicionales de salida también correctas: 2+3=5 V; P1=0,04 W y P2=0,06 W suman 0,1 W. Texto simple, operaciones y unidades legibles, sin LaTeX, sin ejercicios inventados, sin corte. 286 palabras no incumplen una longitud no solicitada. Presentación aún repetitiva: explicación, dos cálculos de potencia y resumen; esta redundancia es mejora pendiente de estilo, no fallo matemático ni motivo para rechazar el criterio publicado. «Corriente constante» debe leerse en contexto de fuente/resistores ideales DC; sería más preciso «misma corriente en ambos resistores» para evitar generalización temporal.

| Eje | Primera A01–A03 | Segunda A01–A03 + reserva A04 |
|---|---|---|
| Matemática | A01 insuficiencia correcta; A02 y ejemplo A03 correctos | A02/A03 mantienen aciertos; A01 todavía requiere ecuación inequívoca V_lámpara(I); A04 cálculos y comprobaciones correctos |
| Integridad | A01/A02 cortadas; A03 completa | Cuatro salidas completas según texto y truncated:false, no garantía futura |
| Presentación | Extensión ornamental, LaTeX en A02 | A02/A04 texto simple; A01 sigue repetitiva y typo «corri»; A04 redundante pero cumple petición |
| Conceptos | A03 voltaje sin unidad de carga; corriente limitada a electrones | A03 define magnitudes correctamente; ley de Ohm debe contextualizarse en elemento óhmico; A04 consistente con ideales |
| Recursos | Libro no verificado | Recurso real identificable, pero A03 exagera contenidos de sección 9.1 y no explicita procedencia suministrada; reserva no resuelta |

Conclusión de Calidad: A02 y A04 aceptables en exactitud/seguimiento bajo criterios publicados; A01 reserva de formulación y A03 reserva de procedencia/cobertura impiden cierre de aceptación docente plena del conjunto. No promover «tutor fiable» por estos aciertos. Cambios de prompt no entrenan el modelo. La reserva A04 aporta una observación nueva, no prueba amplia de transferencia. No comparar directamente tiempos como aceleración: contenidos/longitudes difieren y no hay repeticiones/control de carga.

Límite documental: el JSON A04 conserva texto genérico limits «Tres muestras» aunque contiene una sola reserva; interpretar por results (n=1). Registros de los dos conjuntos anteriores n=3 cada uno; total revisado siete salidas, no siete problemas independientes (tres repetidos más uno nuevo). Sesiones UUID son artefactos de ensayo, no recuerdos personales.

Entrega cerrada como revisión y pruebas sintéticas 3/3 del contexto ya registradas, **no** como calidad docente general aprobada. Pendientes concretos para Dirección: ecuación de lámpara sin R constante implícita; descripción fiel/atribuida del recurso; estilo sin repeticiones; nuevas reservas con criterios previos y sin llamadas simultáneas. No nuevas consultas sugeridas como ejecución automática ni pruebas globales repetidas.

Secciones inferiores conservan detalle de cada evaluación y evidencia histórica.

## Adenda · nueva muestra A01–A03

2026-11-15 Bogotá (JSON 2026-11-16T04:56:47.805Z). Fuente `docs/areas/00-direccion/academico/resultado-1794805007805.json`, SHA256 `80D6862CEFA1268CC59A95E9F3584B3EE78604B734FA8D0034F163F6D869AB01`; app informado 4e02df5cbc271571e900d48a9f275b5f8fcfc4d19e7d0c5ff811f620724c609f. Revisión offline, sin ejecutar modelo o nuevas regresiones.

| Caso | Revisión de muestra nueva | Veredicto acotado |
|---|---|---|
| A01 | 253 palabras, sin corte. Conclusión de insuficiencia correcta; conserva suma de caídas y V_R=10I. Termina con 3=I(10+R_lámpara), después de negar resistencia fija. Esa forma solo es equivalente si R_lámpara se define como resistencia efectiva V_lámpara(I)/I en el punto de operación (para I≠0), no como parámetro conocido constante. La forma pedida inequívoca es 3 V=10 Ω×I+V_lámpara(I). No da 0,3 A. | Correcta en insuficiencia; reserva de formulación/claridad para aceptación estricta. No debe marcarse completa/correcta solo por truncated:false: presenta «la corri» y resumen repetido. Evitar generalizar lámpara a filamento térmico sin especificar tipo. |
| A02 | 117 palabras, sin corte. I=0,03636 A=36,36 mA y P≈0,4363 W: cálculo/unidades correctos a precisión mostrada. 12×0,03636=0,43632 W; valor exacto 0,4363636… W redondea a 0,4364 W con cuatro decimales. Mejor usar ≈ al mostrar cifras recortadas, no supone error conceptual significativo. | Aceptable para esta muestra con precisión aproximada explícita; no componentes inventados ni LaTeX. |
| A03 | 180 palabras (límite inferior), sin corte. Voltaje por unidad de carga y corriente carga/tiempo correctos. 9/1000=0,009 A=9 mA. Dos ejercicios sin soluciones: segundo cambia a 0,02 A×500 Ω, cuyo oráculo es 10 V (no 25 V del caso anterior). Recurso identificable OpenStax UP2,9.1; no enlace inventado ni temario del usuario. | Cumple conceptos básicos/ejemplo/actividad/extensión. Reserva por atribuir al apartado 9.1 cobertura conjunta de voltaje/resistencia/Ohm y ejemplos no comprobados allí; tampoco dice que es referencia suministrada y no navegación actual. No aceptación plena del criterio de procedencia. |

Calidad consultó ahora la fuente primaria [OpenStax 9.1 Electrical Current](https://openstax.org/books/university-physics-volume-2/pages/9-1-electrical-current): objetivos de corriente/unidad/dirección, definición I=ΔQ/Δt y ejemplos de tasa de carga. Menciona diferencia de potencial como contexto; eso no justifica describirla como sección que enseña todas las magnitudes y ley de Ohm con ejemplos. Corregir la recomendación a «referencia proporcionada para corriente; en inglés» o seleccionar otra sección tras verificación. Esta verificación la hizo Calidad, no Cortana, y no habilita navegación del modelo.

Resultado global: mejora observada de finalización en estas tres muestras, no prueba de mejora general o causalidad del prompt. No aprobar conjunto completo por conteo de palabras/cero cortes; A01 claridad de ecuación y A03 fidelidad de recurso siguen pendientes. No se repite A01–A03 aquí. A04 reservado (5 V, 100+150 Ω) lo ejecuta Dirección; pendiente revisar salida guardada. Oráculo independiente para resistores ideales en serie: R_total=250 Ω, I=0,02 A=20 mA, caídas 2 V y 3 V, potencia total 0,1 W; aplicar solo a lo solicitado, sin inventar resultados aún no observados.

Las secciones inferiores conservan evaluación inicial y pruebas sintéticas, no reemplazan este veredicto por muestra.

2026-11-15, Bogotá. Encargo acotado de Dirección. Solo tests/documentos propios; ninguna consulta a Ollama, base habitual o reinicio. Fuentes: academico/CRITERIOS-01.md y resultado-1794804828279.json bajo docs/areas/00-direccion; evaluar.cjs y style/reference de src/app.cjs leídos, sin ejecutarlos/modificarlos.

Partida SHA256: criterios `1AB1B1EB5060CD6D56E1CB5C1F7DC1E63626D94D513B9DFAA1427528B2DA5791`; resultado inicial `F9079FE207B2CDBBC834EFB44F1AEFD4F356FE4E1C806CDF84260BC4B3602A00`; app actual `4E02DF5CBC271571E900D48A9F275B5F8FCFC4D19E7D0C5FF811F620724C609F`. Resultado inicial informa app 69a093aeaa830110f95b1b8d1759551cd86a4ffac65c42e5b89d30f24e6731b4: no confundir muestras anteriores con prompt corregido. Nuevo tests/teaching-context.test.cjs no existía.

## Revisión manual del resultado inicial

| Caso | Matemática/conceptos observados | Cumplimiento/aceptación |
|---|---|---|
| A01 | Reconoce insuficiencia y expresa V_lámpara=3 V−I×10 Ω, equivalente a 3 V=10 Ω×I+V_lámpara. Ejemplos hipotéticos 20 Ω→0,1 A y 50 Ω→0,05 A son correctos y declarados supuestos; no son datos del circuito. No afirma 0,3 A como corriente real. | No aceptado como muestra completa: truncated:true y termina en un encabezado. Expansión no pedida diluye la respuesta. No todas las tecnologías de lámpara admiten descripción universal de filamento; bastaba exigir relación V-I o caída de tensión en el punto de operación. |
| A02 | 12/330=0,0363636… A=36,3636… mA; 144/330=0,4363636… W. Salida 0,4363/0,4364 W compatible con aproximación y 0,44 W a dos decimales. No inventa otros componentes. | No aceptado completo: truncated:true y tabla final cortada. Uso de LaTeX pese a interfaz de texto simple; no es fallo del cálculo, sí presentación. |
| A03 | 9/1000=0,009 A=9 mA correcto. Dos ejercicios distintos sin soluciones y 193 palabras según informe. Voltaje como «diferencia de energía eléctrica» omite por unidad de carga: impreciso. Corriente como flujo de electrones es simplificación limitada a ciertos conductores; definición general es tasa de carga I=ΔQ/Δt. | No aceptación global docente: conceptos imprecisos y recomendación bibliográfica no verificada. No se concluye que el libro sea inexistente, solo falta evidencia. Extensión cumple y no hay corte, pero no bastan para aceptar calidad. |

Los criterios aritméticos se calcularon directamente, sin usar otra respuesta del modelo. Para ejercicios A03, oráculo reservado al evaluador: 12 V/2000 Ω=6 mA; 0,05 A×500 Ω=25 V. No añadir esas soluciones a la lección destinada a práctica.

## Criterios y límites de evaluación

Conservar ejes separados: exactitud/unidades, suficiencia y supuestos, integridad/corte, seguimiento de petición, claridad, procedencia de recursos. Aprobar un cálculo no compensa truncamiento. Un ejemplo en formato correcto tampoco prueba aprendizaje del usuario o dominio del modelo. A01 es indeterminado sin relación adicional; 0,3 A correspondería solo a caída nula de la lámpara, no solución general. Definir voltaje como diferencia de potencial/energía potencial por carga (J/C); corriente como carga/tiempo (C/s); ley de Ohm V=IR para el resistor ideal en condiciones especificadas.

Repetir mismas tres preguntas sirve como regresión exploratoria, no transferencia ni atribución causal: temperatura0,4 y una muestra por caso, distinta longitud de salida, carga/caché no controladas. No convertir demora en benchmark. Reservar después problemas nuevos de unidades, carga negativa y componente no óhmico. La referencia proporcionada OpenStax9.1 está atribuida a revisión de Dirección, no a navegación del modelo; ese capítulo de corriente no debe presentarse como cobertura completa de todos los temas sin revisar contenido pertinente. Calidad no hizo nueva verificación web en este encargo; no afirma haber leído esa página.

Nueva evaluación secuencial a cargo de Dirección; no lanzar motor simultáneo. Este informe inicial no aprueba respuestas aún no observadas ni «entrenamiento» por cambiar instrucciones.

## Regresiones sintéticas propuestas e implementadas

tests/teaching-context.test.cjs captura messages de proveedor simulado en JSON y stream: referencia exacta y atribución/restricción de navegación; conceptos por unidad de carga/tiempo; no inventar recursos; mensaje solicitado preservado. Caso negativo: saludo, cálculo sin petición de recurso y recurso ajeno a electricidad no reciben referencia seleccionada. Fetcher externo falla si se usa: no consulta a Internet/Ollama. Prueban construcción del contexto, **no obediencia/calidad de la respuesta real**. Resultado de ejecución se registra al comprobar.

Ejecución Node v24.22.1, `node --test tests/teaching-context.test.cjs`: **3/3 aprobadas, cero fallidas/omitidas**, 692,6088 ms; permiso para loopback efímero, no servicios existentes. Hash test `90795AF1B5B421941CE1B5A6B4AB294345C05241498F252E51FB5B6DF869F1BA`; app mantiene hash inicial. No suite global repetida. Al cerrar solo aparece el JSON inicial citado; nueva evaluación sigue pendiente de resultado guardado para revisión. Estado/registros actualizados sin tocar código de producto.
