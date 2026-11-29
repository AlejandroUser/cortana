# REC01: recuperación pertinente de memoria

2026-11-16. Usuario autoriza continuar tras Claude. Dirección coordina intervención limitada con chat Memoria antes de editar; no entrega paralela ni nueva delegación. Contrato docs/CONTRATO-RECUPERACION-v1.md. No migración o lectura de recuerdos personales para diseñar pruebas.

## Cambio comprobado

Memory.relevant usa palabras completas normalizadas, excluye términos comunes/de solicitud y requiere nombre de scope explícito para recuerdos project identificados. Números conservados para distinguir Brisa1/Brisa2. Consultas generales completas conservan selección acotada8; contener «estudi»/«pendiente» no habilita recuperación global. No cambia recuperación académica explícita, vistas SQL o guardar/corregir/olvidar. El listado de palabras es heurístico y no resolución semántica: plurales/sinónimos, nombres cortos y pronombres pueden necesitar referencia más clara. Restricción de proyecto se aplica a categoría project/scope específico; no reclasifica automáticamente notas generales.

Cinco pruebas nuevas en recuperacion.test.cjs: fixture original seis consultas, variantes sin pistas, palabra completa/acentos, generales/cupo, números de proyecto y contexto real HTTP con motor simulado. Reproducción sin LLM `.local/response-eval/context-check-2026-11-16T20-19-27-298Z.json`: Brisa deja de entrar en plan/seguridad/lección y se conserva en memoria/conflicto; ausencia siguevacía. Son tres selecciones ajenas eliminadas en esta muestra, no métrica de precisión general o prueba causal sobre respuestas.

Suite completa `.local/verification/2026-11-16T20-19-18-252Z.json`:173core+87extended+6Python=266aprobadas, cero fallidas/omitidas. Incluye contratos de memoria, académico y HTTP. Pruebas preparadas/ejecutadas por Dirección, sin atribuir revisión independiente a Calidad. No llamadas de modelos ni API en esta entrega.

## Activación

Se extendió lista de nombres de evidencia del activador para REC01-activacion.json, sin sobrescribir entregas anteriores. Reinicio coordinado de4317 tras comprobación de identidad, propietario y ausencia de trabajos de laboratorio/Blue activos. Resultado ready=true, integridad y conteos de memoria/historiales conservados, Blue habilitado. Evidencia REC01-activacion.json. Solo conteos/integridad, sin mensajes o contenido personal. Recargar página por nuevo token; conversación temporal RAM no persiste tras reinicio. La evidencia no afirma identidad byte a byte de las bases.

## Prioridades después de esta entrega

1. **Recuperación pertinente:** corrección activa y pruebas completadas en este alcance; mantener límites documentados.
2. **Calidad de respuestas:** casos nuevos sin pistas y rúbrica docente/seguridad previa; guardar sources y comparar utilidad, exactitud, latencia y retrabajo. No aumentar contexto o cambiar modelo sin evidencia. El fallo del ajuste anterior sigue válido: no se ha demostrado mejora semántica por corregir selección.
3. **Piloto antiestafas manual:** solo después de fidelidad de alcance; corpus fraude/legítimo/ambiguo y resistencia a instrucciones embebidas, sin cuentas o navegación automática.
4. **Segundo revisor Claude:** compartir contrato y resultados seleccionados para revisión posterior cuando usuario lo decida; no conectar API, comprar o crear automatización. Hallazgos sujetos a prueba.

Optimización sigue transversal: resumen/evidencia acotados y verificaciones justificadas. Jornada240eda99-053c-4434-9169-dd31577ef6d8 incluye implementación y activación; una corrección declarada por comando inicial de jornada con ruta errónea, luego corregido. No convertir tiempo transcurrido o tres recuerdos excluidos en ahorro de cuota.

## Logros

Defecto nuevo señalado por auditor corregido y activado sin migración,266pruebas y contexto HTTP comprobado. Sin modelo/API o instalaciones.

## Desafíos

Evaluar calidad con preguntas nuevas, no solo selección; mejorar futuras consultas ambiguas sin recuperar datos ajenos. Ahorro neto de cuota y revisión independiente del parche pendientes.
