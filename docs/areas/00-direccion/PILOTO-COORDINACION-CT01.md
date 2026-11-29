# Piloto de coordinación CT-01 · 2026-11-22

| Encargo | Modelo solicitado | Tokens totales reportados | Evidencia local |
| --- | --- | ---: | --- |
| Builder | Orchestrator Neon | 18.803 | encargo-d4njjB |
| Seguridad y contrato | Claude Sonnet | 17.978 | encargo-36BsAR |
| UX | Gemini Argon | 11.061 | encargo-2d5c73 |
| UI | Gemini Flash | 11.106 | encargo-IECVLu |
| Código | Claude Sonnet | 9.706 | encargo-oDUllK |

Total informado por la CLI: 68.654 tokens. Son cinco ejecuciones distintas, no una comparación controlada ni una medida de cuota. La ficha técnica previa de continuidad ocupó 1.898 bytes frente a 163.777 bytes de tres documentos completos. Esa comparación mide tamaños de texto. Los encargos fueron autocontenidos con datos ficticios.

Codex adaptó la propuesta Neon en un repositorio aislado, añadió contrato de entrada, lista fija de estados y tres pruebas que pasaron. El agente de Seguridad identificó ambigüedades de entrada y manejo de claves, UX propuso un estado más claro, UI definió comprobaciones por tamaño de pantalla y Código revisó el contrato candidato. Los agentes no evaluaron ese commit final. El registro dejó dirección sin aprobación. Una prueba independiente verificó reapertura, rechazo de aprobar sin dictámenes y expiración de dictámenes al cambiar la revisión.

CT-02 ya mueve las rutas HTTP y el lector periódico de Gmail de Defender a un módulo específico. Pasaron 13 comprobaciones enfocadas, incluidas peticiones autenticadas desde el proxy móvil. El cambio queda en el árbol de desarrollo, pendiente de revisión y activación habitual.

## Comprobación de perfiles y coste

Se ejecutó el perfil cortana-ux en una carpeta aislada con la CLI instalada. Devolvió un resultado correcto y reportó 3.534 tokens. El ejecutor ahora prefiere la CLI instalada y conserva la copia portátil como alternativa. Con el mismo encargo UI y Flash Low, la CLI portátil informó 11.106 tokens y la instalada 10.776. Ambas propusieron dos verificaciones y declararon que no las ejecutaron. La diferencia observada fue de 330 tokens (3,0 %) en una sola pareja, insuficiente para estimar un ahorro estable.

Pasaron core, extended y Python tras separar las rutas de Defender. El servidor habitual no se reinició para este cambio.
