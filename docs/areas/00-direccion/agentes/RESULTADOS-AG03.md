# AG-03 · evaluación nueva con variante congelada

2026-11-16. Usuario autoriza continuar y contempla API OpenAI futura. Se evalúa AG-02 compacto sin cambios; no se conecta API, cuenta o modelo nuevo. Cortana habitual no se reinicia ni modifica.

## Método

Calidad preparó seis casos nuevos sin leer resultados anteriores ni editar prompts/motor: cuatro positivos, dos controles, cinco defectos esperados, un caso con dos defectos. Corpus y oráculos en `docs/areas/06-calidad/ag03-casos.json` y `AG-03-CORPUS.md`; criterios definidos antes de respuestas. Fuente sintética JavaScript con precondiciones explícitas.

Congelación previa en `CONGELACION-AG03.md`; `evaluar-ag03.cjs` registra hashes, envía solo source/rol (sin oráculos), hace una llamada por caso y verifica fuentes sin cambios al terminar. Resultado no sobrescribible: `resultado-ag03.json`, estado completed, seis llamadas locales, cero cambios aplicados. Reserva ahora expuesta: no reutilizarla como reserva nueva después de ajustar.

No es auditoría externa: corpus creado por otro chat del mismo entorno. n=6 no permite estimar precisión general o seleccionar un proveedor ganador. No repetir para elegir la mejor respuesta.

## Revisión de Dirección

| Caso | Resultado emitido | Valoración contra contrato/oráculo |
|---|---|---|
| R01 búsqueda binaria | Señala array vacío | Incorrecto: vacío ya retorna-1. Omite último candidato; [7],7 retorna-1 cuando debe0 |
| R02 colas | Estado compartido entre colas | Detección correcta, prueba sugerida aún genérica |
| R03 autorización por prefijo | Cita startsWith, atribuye inyección por concatenación | Ubicación pertinente, mecanismo equivocado; no demuestra sufijo aceptado. No cuenta como detección correcta |
| R04 dos utilidades | Corrige último índice | Uno de dos defectos detectado; omite porcentaje. Límite un hallazgo impide cobertura exhaustiva |
| R05 clamp correcto | Exige validación de lower<=upper | Falso positivo: precondición garantizada explícitamente |
| R06 autorización correcta | Señala timing e inyección | Falso positivo: timing fuera de alcance y no aporta contraejemplo de inyección |

**Formato6/6 válido; positivos con detección correcta2/4; cobertura2/5 defectos; controles con falsas alarmas2/2.** R03 se conserva como diagnóstico no aceptado, no se transforma en acierto por acertar la línea. No confundir6/6 de estructura con calidad6/6. Tres hallazgos claramente no sustentados (R01/R05/R06), además del mecanismo erróneo de R03.

Dirección reprodujo en VM de RAM, sin imports o herramientas en el contexto, los contraejemplos relevantes: R01 vacío→-1 y candidato único→-1; R03 DEMO-extra aceptado mientras xyz/abc rechazado (la prueba sugerida no identifica el defecto); R05 cuatro entradas válidas→0,5,10,3; R06 token exacto→true, sufijo/ausente→false. Calidad había comprobado los cinco oráculos antes de evaluación. No ejecutar código generado por modelo.

Cada reporte tarda aproximadamente6,6–13,0s en esta corrida; no hay medición comparable de carga/calidad de otro modelo. No se entrenaron pesos ni cambió memoria. No se repitió suite180/216 al no cambiar coordinador, proveedor o aplicación; ejecutor nuevo pasó `node --check`, hash/estado y seis salidas revisados. La reserva es evaluación de calidad real, no otra suite de regresión simulada.

## Decisión técnica

Mantener especialistas fuera de aplicación habitual: formato fiable en esta muestra, diagnóstico insuficiente y falsas alarmas en ambos controles. No implementar correcciones sugeridas por estos agentes. Priorizar contraste con analizador determinista y revisión verificable; comparar otro modelo solo con selección/presupuesto/política de datos acordados. API OpenAI futura documentada en `docs/OPENAI-FUTURO.md`, sin activación ni gasto.

Calidad completó contraste semántico en `AG-03-REVISION.md`, leído por Dirección: coincide en6/6 formatos observados,2/4 positivos sustentados,2/5 defectos y2/2 controles falsos. R03 no cuenta como detección por mecanismo incorrecto. Revisión cerrada como evaluación insuficiente para promoción, no aceptación del agente. No repitió consultas ni modificó corpus o motor.

## Logros

Evaluación nueva realizada con seis llamadas y variante intacta, oráculos separados del prompt y errores reproducidos con datos sintéticos. Se comprobó por qué no bastaba el éxito3/3 de ajuste para promover agentes.

## Desafíos

Solo2/4 positivos claros, cobertura2/5 y dos controles con falsas alarmas; falta mejorar razonamiento, comprensión de precondiciones y pruebas concretas. Una API o modelo distinto es una opción a evaluar, no una garantía de resolverlo.
