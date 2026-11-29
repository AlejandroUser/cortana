# AG-01 · Cortana y especialistas

Seguimiento2026-11-16: AG-02 añade códigos de error/duración y un adaptador experimental estructurado opcional. Ensayo compacto3/3 informes válidos en casos de ajuste, con límites narrativos y sin reserva independiente. Sigue fuera de la interfaz habitual. Ver `RESULTADOS-AG02.md`; el resultado anterior AG-01 se conserva como historia, no como estado del nuevo ensayo.

2026-11-16. Usuario autoriza continuar con Cortana como cabeza y agentes dedicados a revisión de código y capacidades defensivas de ciberseguridad. Primer incremento: prototipo ejecutable aislado; no integrado ni activado en la interfaz habitual.

```mermaid
flowchart TD
  U[Usuario: encargo explícito] --> C[Cortana: coordinador]
  C --> R[Especialista de código]
  C --> S[Especialista de seguridad defensiva]
  R --> V[Validación de formato y evidencia literal]
  S --> V
  V --> P[Propuestas pendientes de comprobar]
  P --> T[Futuro: pruebas independientes y revisión]
```

## Qué se ha construido

`coordinador.cjs` usa el adaptador intercambiable existente y llama secuencialmente dos perfiles del mismo modelo local. Cada perfil recibe instrucciones diferentes y únicamente el material del encargo; no recibe recuerdos, conversaciones ni el informe del otro. Cortana ensambla los estados mediante código; no se añade una tercera llamada al modelo ni un bucle autónomo.

Código: propone defectos de corrección/mantenibilidad y pruebas. Seguridad: propone riesgos, mitigaciones y pruebas sobre código ficticio. No detecta virus del PC ni mejora por sí solo sus capacidades. Ninguno tiene herramientas, acceso a archivos, shell, red, escritura o instalación. El motor accede a Ollama local mediante su adaptador habitual; una futura sustitución por proveedor remoto exigiría revisar destino de datos y autorización.

Entrada máxima: 12.000 caracteres, uno o dos perfiles conocidos sin duplicados. Una revisión lógica activa por coordinador. Cada llamada tiene límite de 90 segundos; solicita cancelación al proveedor. Un proveedor que ignore la señal puede seguir trabajando internamente: esto no es aislamiento de proceso ni garantía de límite de cómputo. En ese caso se descarta su resultado; no atribuir una parada física confirmada.

Salida: JSON de máximo cinco hallazgos por especialista, con evidencia literal, problema, propuesta y prueba sugerida. Un fragmento debe existir en la entrada. Rechaza formato libre, campos extras, evidencia inexistente y respuesta truncada. Eso valida estructura y correspondencia textual, no demuestra que el defecto sea real. Un fragmento citado puede estar mal interpretado. Los textos siguen siendo datos no confiables; no deben renderizarse como HTML ni convertirse en comandos. Las instrucciones de rol reducen confusión, pero no prueban resistencia a inyección de instrucciones.

Un fallo produce `sin_informe_valido`, sin inventar un sustituto ni exponer detalles del error. Un informe admitido queda `propuesta_no_verificada`. Siempre indica cero cambios aplicados y cero pruebas ejecutadas. No guarda informes ni material automáticamente.

## Ejecutar el ensayo fijo

Desde la carpeta Cortana, con Node y Ollama ya disponibles:

    node docs/areas/00-direccion/agentes/probar.cjs

Usa únicamente un programa Python ficticio incluido como texto: división por tamaño de lista y `eval(texto)`. No ejecuta ese programa ni lee archivos del usuario. Imprime el informe en consola; no crea memoria ni bitácora. Para las pruebas del coordinador:

    node --test docs/areas/00-direccion/agentes/coordinador.test.cjs

No requiere paquetes nuevos. El ensayo es separado del servidor habitual; no requiere reiniciar Cortana.

## Aceptación y siguiente incremento

- Base de coordinación: seis pruebas sintéticas aprobadas, incluyendo fallos parciales, evidencia inventada, cancelación, timeout y concurrencia. Regresión ejecutada: `tests/*.test.cjs` más esas seis, 169/169; no es la misma selección de 190 de CIR-01.
- Resultado del ensayo real: consultar `RESULTADOS-AG01.md`; no deducir calidad del modelo de pruebas con motor simulado.
- Pendiente: corpus reservado de código con defectos conocidos y casos correctos; medir hallazgos correctos, omisiones, falsos positivos, citas y tiempo. No declarar mejora por tener dos perfiles del mismo modelo.
- Antes de activar chat/API: contrato entre áreas, identidad durable de encargo/reintentos (GD-01), interfaz que diferencie propuestas de resultados y cancelación verificable. Propuesta de comandos, todavía inexistentes: `/agente codigo` y `/agente seguridad`.
- Futuro especialista de seguridad con herramienta: reutilizar Bandit y el laboratorio acotado detrás del coordinador, conservando permisos. No dejar que el modelo elija comandos arbitrarios o amplíe el objetivo.
- Cambios de Cortana: propuesta → parche separado → pruebas → revisión → incorporación coordinada. No modificar ni entrenar el núcleo automáticamente por acumular puntos. Puntuación futura basada en resultados comprobados de casos reservados, no autoevaluación del agente.

Reversión: retirar esta carpeta elimina el prototipo; no hay migraciones, activación en producción ni datos de usuario afectados. Los chats de desarrollo existentes y estos especialistas de la aplicación son cosas diferentes; no se crearon chats ni subagentes de Codex.
