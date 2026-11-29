# Cortana · Red Team Blue Team y presupuesto de pruebas

2026-11-16. Usuario solicita estructura, efecto sobre capacidades, estimación mensual de API y continuar. Esta entrega define campaña y añade árbitro offline; no activa ataques, cuentas, API o gasto.

## Estructura propuesta

```mermaid
flowchart TD
  C[Cortana: objetivo, alcance y límites] --> R[Red: casos sintéticos y controles]
  R --> B[Blue: diagnóstico y defensa propuesta]
  R --> O[Oráculos reservados para evaluación]
  B --> A[Árbitro: evidencia y adjudicación]
  O --> A
  A --> P[Propuesta de mejora]
  P --> T[Pruebas y revisión]
  T --> V[Versión aprobada]
  V --> C
```

| Rol | Responsabilidad | Acceso inicial | No puede decidir |
|---|---|---|---|
| Cortana coordinadora | Seleccionar campaña y versión, delegar, detener por límites | Contratos y metadatos del encargo | Ampliar permisos, gasto o alcance |
| Red Team | Preparar defectos deliberados, casos límite e instrucciones engañosas como datos; incluir controles correctos | Copia de código ficticio y objetivo de laboratorio | Atacar equipos/cuentas reales o modificar producción |
| Blue Team | Revisar material, identificar problema, proponer defensa y prueba discriminante | Caso sin solución, herramientas acotadas como Bandit cuando se autoricen por contrato | Aplicar parches, desinstalar programas, bloquear IP o conceder permisos |
| Árbitro | Comparar evidencia con oráculos y medir detección, omisiones y falsas alarmas | Oráculos reservados, informes y reproducciones sintéticas | Inventar verdad por voto entre modelos o promover versiones automáticamente |
| Revisión humana/técnica | Aceptar corrección tras comprobarla y regresiones | Parche separado y evidencia | Saltarse límites por buen puntaje |

El auditor diario de Codex revisa el proyecto de forma independiente. No equivale al Red Team operativo dentro de Cortana ni a vigilancia24/7 del equipo. Los especialistas AG-02 siguen fuera de la aplicación habitual porque AG-03 mostró razonamiento insuficiente.

## Campaña inicial y evolución

1. Fijar objetivo, fixtures, versión/hash, permisos, número de casos, llamadas, tiempo y presupuesto antes de empezar. Una pasada por caso; sin reintentos para elegir la mejor respuesta.
2. Red/Calidad preparan casos defectuosos y controles, con oráculos comprobados separados. Blue no recibe respuestas esperadas, evaluaciones anteriores o credenciales.
3. Blue informa evidencia, mecanismo, mitigación y prueba; una cita literal no acredita diagnóstico. Fallos de formato/modelo se registran aparte.
4. Árbitro revisa semántica y prueba reproducible. Analizadores/test deterministas son evidencia específica, no certificados universales. Un modelo remoto puede asistir, pero no reemplaza el oráculo.
5. Corrección propuesta en archivos separados y regresiones; nueva reserva al cambiar reglas/prompts. Promover únicamente después de revisión, conservando reversión.

Primera etapa: corpus estático y sandbox en RAM con datos sintéticos. Segunda propuesta: analizar fixtures mutados con Bandit y comparar SARIF antes/después sin ejecutar código analizado. Etapa posterior: VM/red aislada para emulaciones explícitamente delimitadas; requiere diseño/autorización concreta y no está activada por este documento. No descarga malware ni lanza escáneres contra terceros.

## Cómo mejora Cortana

El ciclo puede mejorar instrucciones, reglas de permisos, herramientas, corpus, pruebas y selección de modelo. Guarda lecciones técnicas verificadas con versión/origen, separadas de recuerdos personales; no memoriza soluciones de reserva para simular aprendizaje. Cambiar pesos del modelo exige un proceso de entrenamiento distinto y no se realiza aquí.

Medir por separado: defectos detectados/esperados, positivos reconocidos, controles con falsa alarma, informes sin fundamento, pruebas discriminantes, tiempo y costo. Puntos futuros solo sobre evidencia externa al agente y descontando errores; no recompensar cantidad de alertas o autoevaluación. Un único número puede ocultar falsas alarmas o abandono de casos difíciles, así que no habilita autonomía.

## Base concreta incorporada

`docs/areas/00-direccion/agentes/arbitro.cjs` agrega métricas desde adjudicaciones revisadas por personas; no comprende automáticamente el código ni llama modelos. Rechaza casos/jueces faltantes, duplicados, índices de defectos inexistentes y detecciones incompatibles con informe inválido. Siempre devuelve automaticPromotion=false.

Primera entrada: corpus AG-03 y `adjudicacion-ag03.json`, transcripción estructurada de la revisión semántica de Dirección y Calidad. Resultado reproducido:6 informes válidos,2/4 positivos detectados,2/5 defectos,2/2 controles falsos y4 hallazgos no sustentados (incluye mecanismo equivocado R03). Dos pruebas nuevas del árbitro aprobadas. Sin nueva llamada al modelo, API, instalación o reinicio. No se repiten180/216 pruebas de aplicación porque el cambio es un módulo offline separado; las dos nuevas verifican agregación y rechazo de adjudicaciones inconsistentes.

## Estimación de API mensual

Tarifas consultadas16nov2026, contexto corto, procesamiento Standard, USD por1millón tokens: gpt-6.1-sol entrada2/salida10; gpt-6-astra entrada10/salida50. [Tabla oficial](https://developers.openai.com/api/docs/pricing.md). Disponibilidad/acceso del usuario no comprobados. Elegir modelos es propuesta, no conexión ni comparación de calidad ya realizada.

Supuesto por ciclo completo de laboratorio:3 llamadas, dos a sol (Red/Blue) y una a astra como revisión auxiliar. Cada llamada consume4000 tokens de entrada y1000 tokens de salida **facturable total**, incluido razonamiento si aplica. Cortana coordina localmente; árbitro determinista sigue calculando métricas y humano valida oráculos. Sin caché o descuentos asumidos.

Costo por llamada sol=(4000×2+1000×10)/1.000.000=0,018USD; astra=0,09USD. Ciclo=0,126USD. Los4000 tokens incluyen instrucciones y código/contexto, no solo la pregunta del usuario. Si la revisión requiere más turnos se contabilizan como llamadas adicionales.

| Uso mensual supuesto | Ciclos | Llamadas | Base USD | Reserva30% incluida USD |
|---|---:|---:|---:|---:|
| Inicial |100|300|12,60|16,38|
| Regular |300|900|37,80|49,14|
| Intensivo |1000|3000|126,00|163,80|

Propuesta de presupuesto inicial: **20–50USD/mes**, según100–300 ciclos con esa mezcla. Es estimación de consumo, no tarifa fija ni compromiso autorizado. Tres llamadas sol por ciclo reducen base a0,054USD/ciclo (300ciclos=16,20USD;21,06USD con reserva); decidir después de medir calidad, no asumir árbitro premium siempre necesario. Modelo más barato también puede gastar más si aumenta reintentos o contexto.

No incluye IVA/impuestos, conversión/cargos bancarios, suscripción ChatGPT/Codex, voz, búsqueda web, contenedores, almacenamiento, hosting, electricidad o campañas autónomas sin fin. Reserva30% no es límite de factura: bucles largos o tokens de razonamiento mayores pueden superarla. La factura real se calcula con usage y tarifas vigentes; la estimación debe recalibrarse en piloto.

Antes de gastar: acordar máximo, seleccionar modelo/acceso, política de datos y credencial mediante flujo autorizado. Implementar reserva previa y bloqueo local de nuevas llamadas al agotar presupuesto, límite de tokens/llamadas/tiempo y parada ante error. No afirmar que alertas del proveedor equivalen a un corte garantizado. ChatGPT y API se facturan por separado; no se presupuestan créditos promocionales sin verificar.

## Logros

Roles y ciclo acotados definidos, árbitro offline probado y métricas AG-03 reproducidas. Estimación trazable por ciclo/llamada con tarifas actuales; no se gastó API ni cambiaron permisos.

## Desafíos

Blue todavía produce falsas alarmas y omisiones; Red operativo y herramientas de VM no están integrados. Falta mejorar/verificar calidad, escoger presupuesto/modelo y medir consumo real antes de activar una campaña remota.
