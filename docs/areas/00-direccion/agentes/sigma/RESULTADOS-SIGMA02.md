# SIGMA-02 · Blue con evidencia y estado desconocido

2026-11-16. Usuario solicita continuar con información nueva. Se construye integración experimental de campaña fija fuera de la aplicación habitual; no recolector real o agente autónomo.

## Resultado

`blue.py` clasifica entradas de perfil fijo con pySigma real, después de validar campos, tipos, valores y ámbito. Estados match/no_match/unknown; datos incompletos o fuera de alcance ya no se presentan como no_match. Cada reporte lleva SHA256 de regla, motor/versión e IDs coincidentes; no expone datos brutos del evento, no ejecuta cadenas o acciones y mantiene provesSecurity=false.

`campana_blue.py` ejecuta diez fixtures con oráculos separados de BlueEngine. Adaptador Node `herramienta-blue.cjs` invoca exclusivamente el script fijo con Python existente, sin shell y sin aceptar rutas o comandos externos. Límites20s/256KiB; espera close del hijo/pipes antes de resultado o error, aborto previo impide iniciar. No crea descendientes. No fuerza señal determinista dentro del esquema de propuestas del LLM.

Contrato: `docs/CONTRATO-BLUE-v1.md`. Regla propia y dependencia2.1.0 de SIGMA-01 se conservan, sin nuevas instalaciones. Este paso mejora manejo de evidencia/ausencia de datos, no prueba mejora del razonamiento de AG-03.

## Verificación

- Campaña real Node→Python→pySigma:10/10 casos previstos,2 match,2 no_match,6 unknown. Evidencia `resultado-sigma02.json`; modelCalls0, collectedSystemEvents0, appliedChanges0 y automaticPromotion=false.
- Seis unittest Python: campos incompletos, ámbito/tipos/valores, oráculos extras, errores sin detalles privados, límite de lote e inmutabilidad de entrada.
- Tres pruebas Node: resultado real con procedencia y distribución, aborto previo, aborto durante ejecución.
- Selección principal `tests/*.test.cjs` más suites coordinador/AG02/árbitro/campañas/Blue: **192/192**, cero fallos/omisiones; seis unittest Python aparte. No repetición de todos los auxiliares216 de AUD-01 porque servidor no cambió.

Ensayo original con execFile tenía callback de error por aborto anterior a close: no acreditaba la parada exigida. Se sustituyó por spawn y resolución solo en close, límites/aborto manual y salida tardía descartada. Calidad reprodujo el defecto inicial y confirmó la corrección en adenda de cierre de `docs/areas/06-calidad/SIGMA-02-REVISION.md`, leída por Dirección: 3/3 Node y prueba independiente en RAM que retiene close y verifica promesa pendiente hasta emitirlo. Contrato aceptado dentro del alcance sintético; no prueba de procesos descendientes generales o sistema arbitrario.

Datos únicamente ficticios en RAM. Resultado no implica infección ni bloqueo real: coincide un patrón de decisión denegada simulada. Los controles/supuestos fueron escritos para probar contrato, no reserva externa de calidad. Ningún nuevo acceso a datos personales, Windows Event Log, cuentas/API o red de laboratorio. No reinicio habitual ni migración de memoria.

## Pendientes antes de activación

Revisión independiente final cerrada. Pendientes contrato tipado con CAM-01/HTTP/UI y persistencia/identidad durables de campaña. Añadir casos nuevos de Calidad antes de prometer cobertura más allá del perfil. No exponer lector a reglas, entradas o rutas arbitrarias ni convertir no_match en «equipo seguro». La instancia habitual conserva su alcance anterior.

## Logros

Campaña Blue real con10 casos y tres estados, procedencia por regla, seis pruebas Python y192 Node aprobadas. Cancelación corregida para esperar cierre del proceso; sin gasto o permisos nuevos.

## Desafíos

Perfil pequeño fijo y evidencia sintética; falta integración en aplicación. AG-03 sigue insuficiente como diagnóstico libre: esta entrega no resuelve sus falsas alarmas ni activa monitor o Red Team operativo.
