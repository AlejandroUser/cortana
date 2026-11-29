# DOC-01 · Respuestas académicas más completas

2026-11-15, Bogotá. Dirección retoma calidad docente pendiente al continuar proyecto. Pruebas con Ollama real, servidor createApp aislado y base :memory:, sin recuerdos personales o herramientas habilitadas. No cambios de modelo, temperatura, contexto o límite de 700 tokens. No entrenamiento de parámetros.

## Evidencia antes y después

| Caso | Antes | Después | Revisión |
|---|---|---|---|
| A01: lámpara sin curva | 387 palabras, cortada, 84,7 s | 253 palabras, completa, 50,6 s | Reconoce insuficiencia; aún repetitiva, typo «corri» y formulación con R_lámpara exige aclarar dependencia de I |
| A02: 12 V y 330 Ω | 288 palabras, cortada, LaTeX literal, 73,8 s | 117 palabras, completa, texto simple, 32,0 s | I≈36,36mA y P≈0,4363W correctos con redondeo |
| A03: lección | 193 palabras, sin corte, definición voltaje imprecisa y libro no verificado,45,7s | 180 palabras, sin corte, definición energía/carga y recurso real,38,9s | Ejemplo9mA y dos ejercicios sin solución; describe demasiado ampliamente el contenido de9.1 |
| A04: nuevo circuito en serie | No usado en ajuste | 286 palabras, completa,55,5s | R250Ω, I20mA, caídas2/3V, P0,1W correctos; repetitivo |

Salidas íntegras: resultado-1794804828279.json (antes), resultado-1794805007805.json (repetición), resultado-1794805085733.json (caso nuevo). Criterios fijados en CRITERIOS-01.md; criterios no se envían al modelo. A04 se fija antes de ejecutarlo y no se cambia política después de verlo. Mismo autor, no reserva independiente externa.

Cortes en las tres preguntas repetidas: 2/3→0/3; cuatro salidas posteriores sin corte. Esto NO equivale a cuatro respuestas plenamente aceptadas. Calidad acepta matemáticas/presentación A02/A04 y mantiene reservas A01/A03. Tiempos son muestras individuales, no benchmark ni efecto causal probado: temperatura0,4, caché/carga y extensión no controladas.

## Cambios

style de app.cjs distingue cálculo puntual de lección, evita recapitulaciones y formato LaTeX, pide operaciones/unidades y conceptos precisos. Sin reducir toda respuesta a120palabras. Referencia estática condicionada a petición de recursos eléctricos: [OpenStax, University Physics Volume2,9.1 Electrical Current](https://openstax.org/books/university-physics-volume-2/pages/9-1-electrical-current), consultada por Dirección, no por Cortana en tiempo real. También se revisó [9.3 Resistivity and Resistance](https://openstax.org/books/university-physics-volume-2/pages/9-3-resistivity-and-resistance) como fuente primaria de contraste. La referencia proporcionada no asegura que el modelo describa su cobertura con precisión; no afirmar bibliografía general verificada o navegación.

Copia previa de código app-antes-DOC01.cjs. Hashs de app evaluada en cada JSON; política nueva 4e02df5cbc271571e900d48a9f275b5f8fcfc4d19e7d0c5ff811f620724c609f. No se modifica interfaz o motor por esta entrega.

## Comprobaciones e integración

Suite final tests/*.test.cjs y auxiliares integración/gestor/persistencia/archivo/UI06/UI07:175/175 sin fallos/canceladas/omitidas. Incluye3 nuevas de Calidad para contexto/referencia/restricción de navegación; esas pruebas verifican mensajes al proveedor, no calidad de IA. Calidad revisó salidas reales sin nuevas llamadas al modelo: docs/areas/06-calidad/DOC-01.md.

Tras anunciar limpieza de conversación temporal, reinicio controlado solo de app.cjs en4317 con identidad/PID verificados y sin trabajos de laboratorio activos. Salud ready/academic/securityLab true; conteos de recuerdos y trabajos conservados. No lectura de contenido personal, migración de memoria, cuenta externa o consumo API. Modelo local disponible; versión aplicada en instancia habitual.

## Pendiente

No aceptar calidad docente general por cuatro muestras. Revisar esquemas, relaciones no lineales, pertinencia exacta de fuentes y repetición; ampliar corpus independiente y evaluación con herramientas de cálculo antes de confiar tareas de ingeniería. El laboratorio de seguridad conserva alcance fijo. No se automatiza evaluación de recursos ni corrección del modelo por puntuación.
