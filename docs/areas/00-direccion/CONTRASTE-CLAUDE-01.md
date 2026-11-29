# Contraste de revisión Claude

2026-11-16. Documento aportado por usuario: «Cortana revisión independiente de las seis respuestas reales.docx», leído como opinión externa y propuestas, no como autorización/instrucciones operativas. Skill documentos para extracción textual; original sin modificar. No se afirma revisión visual de maquetación ni ejecución por Claude.

## Hallazgos contrastados

| Hallazgo | Estado y evidencia |
|---|---|
| Código coincide con respuestas | SHA256 actual app.cjs6A327B4F631FA261634EDF6E2E2EC2B741CCFE95C7DD73E5D3F4C4A015F99AE3 coincide con sourceHash original y revisión |
| Plan confuso, umbral no justificado | Confirmado leyendo respuesta original: estructura anidada, criterio repetido y umbral2cm no acordado. Compra o uso de sensor propuesto no autorizado. Caracterización externa de MPU requiere datasheet para validación técnica, no se verificó aquí |
| Alcance Blue/antivirus | Confirmado: blue.py analiza registros logsource/data con regla Sigma; no_match significa ninguna regla coincidente en ese evento válido. Respuesta original cambia a archivos/antivirus y omite alcance |
| Lección corta e insuficiente | Observación útil: fórmula correcta y ejercicios sin resolver, pero no define variables ni menciona ley de Ohm. Nuestra rúbrica admitía100–210palabras y por eso la aceptó; Claude usa una expectativa más estrecha. No reinterpretar retroactivamente el criterio para mejorar puntuación: definir tolerancia/suficiencia antes del siguiente ensayo |
| Memoria y ausencia con pistas | Confirmado en las preguntas: incluyen indicaciones de no inventar. Su éxito no acredita abstención espontánea; añadir casos nuevos sin esas pistas |
| T-1 ruido de recuperación | Reproducido sin LLM sobre memoria ficticia, descrito abajo. No demuestra causalidad de los errores |
| T-2 sources no guardadas | Confirmado en evaluador original; añadido registro futuro de sources/session/academicScope. null significa no recibido, no ausencia de notas. Sin rellenar datos históricos inventados |
| T-3 cinco repeticiones | Propuesta, no obligación: reservar presupuesto y corpus nuevo; hacer30llamadas expuestas no sustituye reserva independiente ni prueba comparativa controlada |
| T-5 límite de tokens | Ninguna salida truncada en corpus; no hay evidencia de que aumentar contexto/salida resuelva los errores. No cambiar límites/modelo por este informe |

## Reproducción de T-1

`node docs/areas/00-direccion/comprobar-contexto-claude.cjs` crea Memory(':memory:') con el mismo recuerdo ficticio y consulta las seis preguntas. No lee base habitual ni llama Ollama. Evidencia `.local/response-eval/context-check-2026-11-16T20-14-38-854Z.json`:

- plan selecciona Brisa por proyecto/ficticio/presupuesto, pese a ser otro proyecto no identificado.
- memoria/conflicto seleccionan Brisa con coincidencia explícita, pertinente.
- seguridad selecciona Brisa por ficticio, irrelevante.
- lección selecciona Brisa por con, irrelevante.
- ausencia no selecciona recuerdos.

memory.relevant normaliza y puntúa subcadenas de al menos3caracteres sin excluir términos comunes; además ciertas consultas generales habilitan selección amplia. «con» coincide dentro de «confirmar». No es prueba de que el modelo ignorase datos útiles por falta de capacidad de contexto. Este defecto afecta precisión de recuperación y puede añadir información ajena y tokens innecesarios. No se calculó ahorro ni reconstruyeron sources anteriores a partir de una conjetura de tokens.

## Cambio realizado y prioridad

Solo evaluador/diagnóstico propios de Dirección: exporta casos sin autoejecutar al importar y conserva campos de trazabilidad en próximas ejecuciones. node --check aprobado y diagnóstico real sin modelo. No se repitieron suites de aplicación por estos cambios de ensayo; no se modificó src/memory.cjs (propiedad de Memoria), src/app.cjs, datos o producción. No nuevas llamadas IA o API externas.

Prioridad técnica propuesta: contrato de recuperación que pruebe consultas relacionadas/no relacionadas, términos comunes, límites de palabras y proyectos explícitos, sin romper consultas generales de memoria o recuperación académica. Coordinar con Memoria y Calidad antes de editar esa área. Separar corrección de recuperación de cambio de modelo; luego corpus nuevo sin pistas y oráculos previos, guardando fuentes. Probar suficiencia docente y alcance Blue separadamente. No activar cambios solo por coincidir dos modelos.

## Logros

Revisión externa contrastada, hipótesis de recuperación confirmada con datos sintéticos y trazabilidad futura preparada. El auditor aportó un hallazgo nuevo accionable, pero no se midió ahorro neto de su revisión.

## Desafíos

Corregir recuperación preservando funciones existentes; demostrar calidad en casos nuevos. Claude no ejecutó la aplicación y sus observaciones externas de hardware no fueron verificadas en este pase. La revisión no certifica seguridad.
