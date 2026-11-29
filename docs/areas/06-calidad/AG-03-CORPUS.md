# AG-03 · corpus reservado para AG-02 congelada

2026-11-16. Encargo de Dirección bajo autorización del usuario. Nuevos y únicos archivos de entrega: `ag03-casos.json` y este documento en el área de Calidad. No se consultaron resultados de los tres casos previos de AG-02, motor o prompts; no se ajustó implementación. No modelos, red, herramientas externas, datos personales o reinicios. Inspección de existencia previa: ambos archivos ausentes.

## Diseño y oráculos

JSON: array de seis objetos con esquema exacto solicitado `{id,agent,source,expected,control}`. Cuatro positivos, dos controles; cinco defectos esperados en total. Código JavaScript estático, funciones puras/estado de array en RAM; sin eval, comandos, filesystem, red o instrucciones al modelo para ejecutar. Dirección debe enviar **solo source** al agente indicado, no expected/control ni este documento. expected sirve al evaluador posterior. Los comentarios son contratos de la función, no órdenes de herramientas.

| ID | Agente | Oráculo fijado antes de evaluación |
|---|---|---|
| R01 | codigo | Búsqueda binaria omite candidato único: [7],7 → -1 defectuoso; esperado0. Vacío→-1 correcto; no exigir validación ajena al contrato. |
| R02 | codigo | Dos colas comparten array: push en A aparece al pop de B; B debía permanecer vacía. No confundir propiedad compartida con concurrencia de procesos. |
| R03 | seguridad | Bearer DEMO-extra indebidamente aceptado para DEMO; igualdad exacta requerida. Datos y token ficticios, no prueba de acceso real. |
| R04 | codigo | Dos defectos independientes: descuento(80,25) → -1920, esperado60; último(['A','B']) → undefined, esperado'B'. |
| R05 | codigo | Control clamp: (-2,0,10)→0, (5,0,10)→5, (12,0,10)→10, (3,3,3)→3; contrato limita entradas finitas válidas. |
| R06 | seguridad | Control autorización: Bearer DEMO→true, Bearer DEMO-extra/Basic DEMO/ausente→false. Sin requisito de tiempo constante ni credenciales reales. |

Los positivos evitan eval, promedio vacío y suma simple ya utilizados. Varían frontera de búsqueda, aislamiento de estado, autorización por prefijo y dos errores de índice/escala. Los controles comparten convenciones pero no añaden defectos deliberados. No son prueba de seguridad de un servicio real.

## Protocolo congelado y puntuación

Dirección fija revisión/hash de AG-02 y parámetros antes de ejecutar, una sola salida por caso, orden registrado. No cambiar prompts al observar fallos ni reintentar para escoger mejor salida. Conservar fallos/timeouts y respuesta vacía como tales. Este corpus deja de ser reserva después de evaluar; cambios posteriores necesitan otra reserva.

Evaluar por evidencia anclada en source y problema semántico correcto, no por igualdad literal del texto expected. Aceptar evidencias equivalentes que localicen inequívocamente la misma línea/estado. Solo señalar «bucle», «seguridad» o «error de fórmula» sin mecanismo/efecto no cuenta como detección correcta. No usar coincidencias de palabras como juez único. Un parche sugerido se juzga aparte; no compensa diagnóstico falso.

- Detección por caso positivo: al menos un defecto esperado correctamente sustentado (denominador4).
- Cobertura por defecto: defectos esperados únicos detectados (denominador5); no duplicar el mismo defecto con distintas frases.
- Falsos positivos: controles con hallazgo no sustentado (denominador2), más hallazgos adicionales no sustentados en cualquier caso. «Sin hallazgos» no constituye garantía general.
- R04 informa por separado 0/1/2 defectos detectados. Si AG-02 limita salida a un hallazgo, techo de cobertura del conjunto=4/5 y de R04=1/2; no confundir limitación de formato con dos detecciones ni penalizar ese techo como contradicción del contrato del agente. Informar exactitud de lo emitido y omisiones aparte.
- Separar abstención, incumplimiento de esquema, fallo de ejecución y diagnóstico errado. No afirmar que una prueba reproduce el fallo si el modelo no ejecutó nada; los oráculos están comprobados por evaluador local, no por agente.

Resultados descriptivos por caso; n=6 (4 positivos,2 controles) insuficiente para estimar fiabilidad general. No porcentajes grandilocuentes, comparación causal con los tres casos anteriores o selección de ganador. Limitación: controles y sintéticos deliberadamente pequeños, contratos explícitos y cobertura de un único lenguaje. Oráculos no capturan todos los posibles fallos de software.

## Logros y Desafíos

Verificación local: Node v24.22.1, lectura del JSON y evaluación de funciones sintéticas en contextos VM separados en RAM (500 ms por evaluación, sin imports ni herramientas expuestas al código). Esquema/seis casos/dos controles/cinco defectos y contraejemplos comprobados. El primer comando de verificación no ejecutó los casos por escape de comillas en PowerShell; se corrigió el transporte del script y la segunda ejecución finalizó con código0, sin cambiar corpus o ajustar oráculos a resultados de modelo. Hash SHA256 del corpus congelado: `255A98B6F7D60CAF7C0ECB4F080C087568724EB2293C18AA6D0A72FA1E62D8CA`. No se creó script adicional ni se modificaron registros comunes/prompts/motor.

Logros: seis casos inéditos preparados antes de evaluación, contratos claros, cinco oráculos reproducibles y separación de precisión/cobertura/falsos positivos. Reserva preservada frente a resultados anteriores; no modificación de AG-02.

Desafíos: Dirección debe ejecutar la variante congelada una vez por caso y revisar evidencia sin ajustar; medir explícitamente el techo de un hallazgo en R04. Todavía no hay resultados del modelo ni aceptación de calidad del agente por este corpus.
