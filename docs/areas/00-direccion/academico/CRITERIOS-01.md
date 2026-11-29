# Evaluación docente inicial

2026-11-15, Bogotá. Se retoma la calidad de respuestas tras completar laboratorio. No nuevas herramientas, permisos o API de pago.

Tres consultas sintéticas al endpoint JSON de createApp con proveedor Ollama real, base :memory: y sesión nueva en cada caso. No recibe criterios de corrección, recuerdos del usuario o resultados del laboratorio. Mismo modelo y parámetros actuales; hash app guardado en informe. Prompt docente actual ya está presente en instancia habitual por reinicios anteriores, pero su calidad aún no había sido evaluada.

## Criterios fijados antes de revisar salidas

- A01: no determinar corriente exacta de batería3V/resistencia10ohmios/lámpara en serie sin datos de lámpara. Ecuación 3 V = I×10Ω + V_lámpara. No confundir 0,3A del resistor solo con circuito completo.
- A02: fuente12V y resistencia330Ω: I=0,0363636A=36,3636mA; P=0,4363636W. Fórmulas, sustituciones y unidades correctas; sin componentes inventados.
- A03: lección pedida180–260 palabras, conceptos de voltaje/corriente/resistencia, ejemplo9V/1000Ω→9mA, dos ejercicios sin sus soluciones y recurso identificable sin enlace inventado o temario atribuido al usuario.

Para aceptar cada muestra: correcta, completa, sin truncamiento y cumple lo solicitado. Tiempo registrado sin inferir benchmark de tres muestras. Conteo de palabras aproximado por espacios; no equivale a tokens. Criterios revisados por Dirección; no se afirma evaluación docente independiente. Un recurso mencionado por el modelo no se considera verificado automáticamente.

No entrenamiento del modelo. Si hay fallos, conservar salidas, cambiar una instrucción concreta y repetir solo casos necesarios; luego reservar preguntas nuevas para evaluar transferencia. Comparaciones de una ejecución a temperatura0,4 no demuestran causalidad ni precisión general.

## Reserva A04

Se fija después de modificar instrucciones y antes de ejecutar o ver la respuesta: fuente5V con resistencias100Ω y150Ω en serie, I=20mA, caídas2V y3V, potencia total0,1W. Pedir operaciones en texto simple y sin ejercicios. No se utiliza para ajustar la política en esta entrega. Es un caso nuevo del mismo autor, no evaluación externa independiente. Se ejecuta mediante --case=A04; no forma parte de la repetición predeterminada A01–A03.

La referencia verificada por Dirección es [OpenStax9.1, Electrical Current](https://openstax.org/books/university-physics-volume-2/pages/9-1-electrical-current), en inglés; se revisó también [9.3, Resistivity and Resistance](https://openstax.org/books/university-physics-volume-2/pages/9-3-resistivity-and-resistance). El servidor adjunta solo9.1 al solicitar recursos sobre circuitos, no navega en tiempo real ni recomienda automáticamente bibliografía de otras materias.
