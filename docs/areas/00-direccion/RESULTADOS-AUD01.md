# AUD-01 · correcciones de la primera revisión independiente

2026-11-16. Usuario autoriza seguir avanzando. Dirección prioriza AI-001 y AI-002 de `docs/auditoria-independiente/REVISION-INICIAL.md`. Informe original conservado sin modificar; esta entrega registra correcciones de Dirección, no una nueva aprobación independiente.

## Problemas y comportamiento resultante

AI-001: limpieza por tamaño/antigüedad podía eliminar una sesión ocupada y permitir otra consulta con el mismo ID. Ahora la limpieza temporal excluye ocupadas. Antes de crear una sesión, con100 registros se expulsa únicamente una inactiva; si todas están ocupadas, responde429 y no consulta motor. Una consulta con mismo ID ocupado sigue409; consultas existentes no expulsan otra sesión para usar su propio registro. No incrementa permisos ni crea un nuevo planificador.

AI-002: texto de respuesta dentro de65536bytes podía producir una línea JSON mayor al límite del lector, después de confirmar historial. Ahora el productor cuenta cada línea serializada con escapes/metadatos, comprueba complete antes del commit y rechaza con OUTPUT_LIMIT sin guardar ese turno. También contabiliza cuerpo serializado completo (máximo1MiB incluidos LF) y reserva espacio para un terminal, evitando exceso por miles de deltas pequeños. No cambia límites del cliente ni trunca silenciosamente. Una respuesta parcial puede mostrarse, pero permanece sin confirmar.

Se conserva la posibilidad general de perder una conexión después de un commit; esta corrección alinea cotas del productor/lector, no garantiza recepción exactamente una vez por red. No es una mejora de razonamiento o entrenamiento del modelo.

## Evidencia de Dirección

`auditor-regresion.test.cjs`, cinco pruebas con servidor y lector reales, motor simulado y base en memoria:

1. Cien sesiones pendientes mantienen exclusión409 y rechazan nueva429 antes de motor. Resuelven en orden inverso, conservan historial y vuelven a permitir nuevas sesiones.
2. Complete cuyo JSON excede límite produce error legible sin confirmar historial.
3. Un delta con caracteres escapados que excede límite se rechaza antes de enviarlo; error terminal válido.
4. Miles de deltas de un carácter respetan límite de cuerpo y terminan con error válido, sin commit.
5. Respuesta UTF-8 dentro de límites llega a complete confirmado y el lector la acepta.

Suite final: misma selección de216 pruebas =211 de GD-01 más estas5. Incluye `tests/*.test.cjs`, auxiliares laboratorio integración/gestor/persistencia/archivo/idempotencia, UI06/UI07/UI08/GD01 y coordinador AG-01. **216/216 aprobadas**, cero fallos/canceladas/omitidas. Los ensayos no consumen modelo ni prueban carga/latencia de Ollama. No nueva prueba de navegador. No reproducción de corte eléctrico ni agotamiento real del equipo.

## Activación y conservación

Reutilizado procedimiento de identidad/cupos de `activar-gd01.ps1`, ahora con nombre de informe permitido como parámetro para no sobrescribir evidencia anterior. Cero análisis activos, propietario de SQLite coincide con puerto4317 y comando de Cortana antes de detener únicamente ese proceso. Reinicio con capacidades habituales, sin instalaciones/cuentas nuevas. `AUD01-activacion.json`: ready=true, conteos de recuerdos y trabajos preservados e integridad SQLite correcta; modelCalls0. No se comparó contenido byte a byte. No se ejecutaron100 consultas sobre la instancia habitual: esa carga solo existe en ensayo aislado. Conversación temporal en RAM se pierde al reiniciar; página necesita recarga por nuevo token.

## Seguimiento

Correcciones verificadas por Dirección y aplicadas. Revalidación del auditor independiente pendiente; no se marca su informe como cerrado por autoridad del implementador. AG-02, comprobación de interfaz GD-01 en navegador y retención continúan pendientes. No extender este resultado a seguridad total del producto o funcionamiento autónomo de especialistas.
