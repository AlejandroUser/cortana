# CAM-01 · base de campañas locales

2026-11-16. Usuario solicita prioridades y continuación. Implementación en área de Dirección, sin cambios a src/public de la aplicación habitual ni nuevas dependencias.

## Comportamiento construido

`campanas.cjs` coordina una función de revisión suministrada por código confiable. Admite exclusivamente casos `{id,agent,source}`, con ID único, roles conocidos y fuente de hasta12000 caracteres. Rechaza campos de solución/control para evitar envío accidental. Máximo6 revisiones por campaña por defecto; configuración técnica entre1y10, no cambiable por un mensaje del modelo. Una campaña activa por gestor, cupo50 registros en RAM, sin eliminación automática.

`start` requiere UUID de solicitud; mismo UUID normalizado y contenido devuelve la misma campaña antes de cupo, sin nuevas revisiones. Contenido diferente409; orden de propiedades no cambia identidad, orden de casos sí. Snapshot no expone clave ni fuentes completas por separado. No es autenticación o idempotencia durable: el gestor no tiene HTTP ni persistencia; al cerrar proceso pierde identidad. No usar aún para efectos externos o API con gasto.

Cada revisión recibe solo source, perfil y señal; ni oráculo ni clasificación del caso. Valida informe y evidencia literal mediante contrato existente. Un informe inválido detiene campaña, preserva resultados previos y no inventa resultados restantes. Completed significa recorrido terminado, no diagnóstico correcto. Árbitro semántico sigue separado, promoción automática=false.

Cancelación/timeout solicitan aborto y dejan estado cancelling hasta que la función review se resuelve/rechaza. Se mantiene bloqueo en ese intervalo; salida tardía descartada. Esto observa el límite de esa función, no prueba parada física del modelo o un proceso externo. Un adaptador que resuelve antes de terminar su trabajo subyacente no cumple la condición necesaria para integración; AG-02 usa una carrera de timeout y aún necesita revisar esa frontera. Si review ignora señal y nunca termina, gestor queda ocupado: requiere intervención/recreación, no afirmar cancelación final.

## Evidencia

Siete pruebas nuevas: identidad/contenido y orden de propiedades, cupo de revisiones, rechazo de oráculos extras, copia de entradas, parada por error, cancelación previa, bloqueo con proveedor que ignora aborto, timeout pendiente, evidencia inventada y snapshots independientes. Algunos casos cubren varias propiedades.

Selección `tests/*.test.cjs` y pruebas de agentes coordinador/AG02/árbitro/campañas: **189/189 aprobadas**, cero fallos/omisiones. Tras normalización final de orden de propiedades se repiten7/7 de campañas y replay, aprobados. No se repiten todos los auxiliares216 de AUD-01: este incremento no cambia el servidor.

`demostrar-campana.cjs` reproduce informes sintéticos archivados de AG-03 con función simulada, sin código de corpus ejecutado, motor o red. Dos starts con misma clave y repetición terminal conservan una campaña con6 solicitudes de revisión. `resultado-campana-01.json`: offline_replay, completed, modelCalls0, apiCostUSD0, persistent=false. Árbitro reproduce2/4 positivos,2/5 defectos,2/2 controles falsos,4 informes no sustentados. No prueba nueva de calidad o de un analizador real; el resultado deriva de evidencia anterior y adjudicación manual revisada.

Reproducir desde carpeta Cortana:

    node docs/areas/00-direccion/agentes/demostrar-campana.cjs

Sobrescribe únicamente el resumen de este replay; no reejecuta reserva ni altera sus resultados. No hubo reinicio habitual, llamada modelo/API, instalación, recuerdos o datos personales consultados. Presupuesto20–50USD sigue propuesta sin aprobación de gasto.

## Antes de integrar

Revisión de otro área, persistencia separada/recuperación y vínculo con GD-01, semántica de cierre del proveedor real y contrato de HTTP/UI pendientes. Fuente sintética permitida por alcance del ensayo, no detector de secretos o sandbox para código arbitrario. No ejecutar fuentes recibidas del modelo. No almacenamiento de mensajes/secretos en logs.

## Logros

Campaña acotada, protección contra duplicados en RAM, cancelación sin confirmar antes de resolver revisión y métricas separadas del estado completed. Replay de extremo a extremo y siete pruebas nuevas aprobados.

## Desafíos

Sin persistencia o integración habitual, calidad Blue aún insuficiente y cierre físico del proveedor sin acreditar. La base permite evaluar con orden; no demuestra mejora diagnóstica ni autoriza más autonomía.
