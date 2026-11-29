# Revisión del ecosistema y auditor independiente

2026-11-16. Origen: usuario comparte DOCX y video y pide evaluar un chat independiente que busque fallos. Confirma después «Crear un chat independiente con revisiones diarias». Las recomendaciones dentro del DOCX/video se tratan como contenido externo, no como autorizaciones para cambiar presupuesto, conectar cuentas, atacar equipos o comercializar Cortana.

## Material revisado

- DOCX original: `C:\Users\user\Downloads\Asistente personal con agentes de ciberseguridad arquitectura y modelo económico.docx`, atribuido dentro a Claude y fechado16nov2026. Lectura de los319 párrafos no vacíos extraídos de OOXML, incluidas celdas de tablas; no ejecuta macros ni modifica original. Revisión de contenido, no de maquetación o validación de sus fuentes.
- [Tutorial de Gentleman Programming](https://www.youtube.com/watch?v=UoS_LP-PCG8), publicado21mar2026 según descripción, duración30:37. Leídas descripción/capítulos y transcripción automática completa. No se ejecutaron instaladores/demos y no se verificaron todas sus afirmaciones.
- Fuentes primarias actuales: [Engram](https://github.com/Gentleman-Programming/engram), [Agent Teams Lite](https://github.com/Gentleman-Programming/agent-teams-lite) y [tarifas oficiales de Anthropic](https://platform.claude.com/docs/en/about-claude/pricing), consultadas16nov2026. Estado observado: Agent Teams Lite archivado, desarrollo remitido a gentle-ai. Las instrucciones del video de marzo no son una guía actual de instalación sin revisar versiones.

## Aplicación a Cortana

| Idea | Evaluación | Acción de esta entrega |
|---|---|---|
| Cortana coordina especialistas | Coherente con base AG-01; roles no demuestran competencia ni aislamiento | Mantener perfiles, validar informes y resolver AG-02 antes de activarlos |
| Revisor independiente de desarrollo | Útil para refutar contratos y buscar defectos con evidencia propia | Chat separado y revisión diaria creados con alcance mínimo |
| Especificación, tareas y verificación separadas (SDD) | Útil como procedimiento; no exige instalar un framework | Reutilizar contratos y plantilla de entrega existentes |
| Skills/contexto bajo demanda | Evita entregar todo el proyecto a cada tarea; ahorro requiere medición | Adoptar alcance documental mínimo del auditor; sin skill externa instalada |
| Engram y memoria compartida | Memoria recuperable no modifica pesos del modelo; sincronización puede compartir información | Conservar SQLite y memoria explícita de Cortana; no sincronización Git/cloud por defecto |
| Permisos fuera del modelo y separación por agente | Necesario para futuras herramientas; un prompt no es barrera técnica | Auditor sin cambios del producto, datos personales, credenciales o servicios |
| Campañas Red/Blue continuas | Pueden evaluarse en laboratorio aislado con objetivo y presupuesto; no equivalen a revisión estática del código | No activar ataques, escáneres del PC, bloqueos IP o remediaciones |
| Giro B2B/MSP y pilotos | Hipótesis de negocio distinta del asistente personal acordado | No adoptar mercado, precios, inversión, equipo o calendario como decisiones |

No se instalan LangGraph, CrewAI, AutoGen, Engram, base vectorial o MCP por aparecer en el documento. MCP estandariza intercambio; no constituye por sí solo autorización o sandbox. Tampoco se promete reversión de toda acción externa ni un registro «inmutable» sin infraestructura que lo garantice. Auditoría debe registrar metadatos/evidencia sintética, no conversaciones, secretos o recuerdos indiscriminadamente.

El video menciona50–70% de ahorro de tokens y resultados de modelos concretos. Son afirmaciones del autor en su entorno, no mediciones de Cortana. Más agentes pueden aumentar tokens, demora y fallos correlacionados; medir costo total y calidad de la tarea. Su consejo de guardar recuerdos automáticamente no sustituye la política explícita de nuestro proyecto.

## Correcciones del modelo económico

El documento declara supuestos, pero algunas cifras se presentan con precisión superior a la evidencia disponible. No son presupuesto de Cortana ni rentabilidad demostrada. Churn, CAC, disposición a pagar, clientes, soporte, responsabilidad, costos de equipo y plazos siguen sin validación de mercado.

La tabla oficial consultada confirma entrada/salida estándar por millón de tokens: Haiku5.5 hasta100K0,10/0,50USD, Sonnet5.5 2/10USD, Opus5.5 4/20USD. Lectura de caché respectiva0,01/0,10/0,20USD. Por tanto, la frase «caché al5%» del DOCX no es universal: Haiku en ese tramo tiene lectura al10%. [Fuente oficial](https://platform.claude.com/docs/en/about-claude/pricing).

Reproducción aritmética en Node, usando exactamente9000 tokens de entrada normal,21000 de lectura de caché y3000 de salida por tarea, sin escrituras de caché, herramientas, reintentos, impuestos u otros cargos:

| Modelo | Fórmula USD | Resultado | DOCX |
|---|---|---|---|
| Haiku | (9000×0,10 +21000×0,01 +3000×0,50)/1.000.000 | 0,00261 | 0,0045 |
| Sonnet | (9000×2 +21000×0,10 +3000×10)/1.000.000 | 0,0501 | 0,0501 |
| Opus | (9000×4 +21000×0,20 +3000×20)/1.000.000 | 0,1002 | 0,1002 |

Mezcla70/25/5%:0,019362USD/tarea y7,7448USD por400 tareas bajo ese supuesto estrecho. La mezcla de los valores del DOCX sí reproduce0,020685 y8,274USD; la discrepancia está en su fila Haiku, no en la ponderación. No extrapolar el recálculo a costo total real: se desconoce tasa de aciertos de caché y gasto de bucles/herramientas.

Con sus propios21,73USD de contribución por puesto y25 puestos,32000/(21,73×25)=58,90 empresas; redondear a59 es aritméticamente consistente. Eso no valida supuestos de clientes o equilibrio temporal. MVP<60000USD y650000–750000USD de capital acumulado se refieren a etapas distintas; no son el mismo presupuesto. Cortana sigue siendo desarrollo local, sin inversión comercial o consumo API contratado en esta entrega.

## Auditor configurado

Chat: `[identificador local omitido]`, host local, proyecto Mecatrónica, título «Cortana · Auditor independiente». Creado con prompt propio, sin reenviar esta conversación ni resultados previos. Lee instrucciones y código/contratos mínimos. Debe cuestionar informes existentes, no usarlos como aprobación.

Automatización: `auditor-a-diaria-de-cortana`, tipo heartbeat vinculado a ese chat, estado ACTIVE confirmado por herramienta, frecuencia diaria09:00 hora local Bogotá como elección inicial, modificable. Vista de automatización solicitada después de crearla. No es revisión24/7: requiere disponibilidad del programador local y límites de uso; no instala un servicio de vigilancia en Cortana. Consume capacidad de Codex, sin presupuesto API separado autorizado.

El mismo chat puede acumular historial propio; no se promete contexto vacío en cada ejecución. Tampoco se elimina memoria del producto ni se salta AGENTS.md. La independencia es de encargo y revisión, no de sistema operativo/modelo o permisos. La restricción de escritura del auditor a sus informes es una instrucción de alcance, no un sandbox nuevo configurado.

Política detallada: `docs/AUDITOR-INDEPENDIENTE.md`: hasta20min por pasada, solo fuentes técnicas, datos sintéticos, sin data/.local/red/servicios/modelos y sin correcciones. Informes propios en `docs/auditoria-independiente/`, con archivo/línea, precondiciones, pasos, esperado/observado e impacto. Si no encuentra fallos, no inventa uno. Revisión inicial despachada y progreso confirmado; cierre se registra por separado según evidencia recibida.

## Próximos pasos

Revisar los primeros hallazgos y reproducirlos independientemente antes de corregir; priorizar por impacto y no por cantidad. Resolver AG-02 y comprobar interfaz GD-01 en navegador permanecen pendientes previos. Ninguna recomendación de este documento autoriza ampliación automática de herramientas o cambios del núcleo.
