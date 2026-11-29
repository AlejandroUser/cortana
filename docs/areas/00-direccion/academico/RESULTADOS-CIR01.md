# CIR-01 · Brazo de cálculo ideal

2026-11-16, Bogotá. Usuario autoriza continuar. Dirección prioriza cálculo determinista como segundo brazo, coordinando Integraciones (módulo), Calidad (QA-12) e Interfaz (UI-08) en chats existentes. Sin agentes o chats nuevos, instalaciones, API de pago o nuevos permisos de sistema.

## Función y límites

src/capabilities/circuits.cjs calcula una red de1–20 resistencias ideales positivas, enteramente serie o paralelo, con una fuente DC ideal. Entrega equivalente, corriente total A/mA, tensiones/corrientes/potencias por rama, potencia total y comprobaciones numéricas de conservación. No eval/código, procesos, red o llamadas al modelo. No admite lámparas, circuitos mixtos, transitorios, tolerancias, recomendaciones de montaje o selección de potencia nominal. Redondeo de presentación6 cifras, precisión numérica finita, no mediciones físicas.

Comandos:

```
/circuito serie V=5 R=100,150
/circuito paralelo V=12 R=100,200
```

V en voltios, R en ohmios, punto decimal y coma entre resistencias. Límites y API exactos en docs/CONTRATO-CIRCUITOS-v1.md. JSON estructurado POST /api/tools/circuit protegido por token/origen local. Flag enableCircuitTools, CORTANA_CIRCUITS y -SinCircuitos para desactivar en procesos nuevos. Chat respeta ámbito académico y contexto temporal, sin guardar recuerdos automáticamente. El modelo solo recibe descripción de disponibilidad; no elige ni ejecuta herramientas automáticamente.

## Verificación

Suite final Dirección: tests/*.test.cjs y auxiliares integración/gestor/persistencia/archivo/UI06/UI07/UI08: **190/190**, sin fallos/canceladas/omitidas. QA-12 aportó7 pruebas de cálculo/validación y3 de API/chat, repetidas con módulo final. Oráculos conocidos: serie5V100+150Ω→250Ω,20mA,caídas2/3V,0,1W; paralelo12V100/200Ω→66,6667Ω,180mA,2,16W. Incluye0V, límites, tipos, comandos inválidos, protección, mismo contexto por ámbito, sin modelo y memoria automática. No prueba física independiente del circuito real.

Navegador aislado, memoria efímera, modelo deliberadamente deshabilitado:
1. Ayuda visible solo por capacidad; copiar ejemplo llena editor sin envío y preserva borrador previo.
2. Serie y paralelo correctos con balance numérico; aún funciona con motor pendiente.
3. Primer ensayo descubrió bloque de texto denso y footer «Recuerdo guardado» por elapsedSeconds0. Se separaron párrafos/ramas y corrigió reconocimiento de cero, sin guardado real.
4. /circuito usa JSON en cliente aunque streaming esté disponible: un400 muestra error útil y mantiene comando editable, sin aviso de posible guardado. API progresiva sigue soportada/probada.
5. Ensayo final: lámpara rechazada, serie correcta, footer «Respuesta local ·0s», panel de recuerdos0. Captura CIR01-calculo.jpg muestra prueba aislada, no datos personales.

UI08 añadió regresiones para error y cero; Calidad/Integraciones revisadas y pruebas finales repetidas tras correcciones.

## Activación

La instancia habitual4317 estaba apagada al intentar desplegar: el guard de identidad impidió detener procesos no confirmados. Se inició con INICIAR-CORTANA.ps1 y nueva capacidad. estado-datos.cjs comprobó contadores e integrity_check en bases existentes solo lectura antes/después, sin mostrar contenido. CIR01-smoke.json: startedFromStopped=true, ready=true, circuitToolsAvailable=true, memoryRowsPreserved=true, jobRowsPreserved=true, integrity=true y modelCalls0. API real entregó ambos ejemplos numéricos esperados. No migración de memoria o historial. Demo efímera detenida.

No se atribuye mejora de parámetros o inteligencia al modelo. Es una herramienta explícita y acotada, no validación universal de problemas eléctricos. Siguiente propuesta: evaluación de uso con ejercicios variados y pertinencia de explicación, antes de selección automática de herramientas o nuevos modelos.
