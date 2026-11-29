# Blue v2 · campañas persistentes de alcance fijo

2026-11-16. Amplía Blue v1 en laboratorio, sin cambiar API/interfaz habitual. Se elige proceso Python fijo para invocar pySigma desde Node, conservando Python directo para pruebas de regla. No habilita otras operaciones, reglas, eventos o modelos.

`createBlueManager` reutiliza el gestor local de trabajos ya probado con ejecutor fijo Blue. Default `.local/blue-state/jobs.sqlite`, separado de `.local/lab-state/jobs.sqlite` y memoria personal. Máximo una campaña activa y100 no archivadas. PersistenciaFile configurable solo por código confiable para pruebas; no aceptar rutas del modelo o navegador.

Antes de abrir un archivo existente comprueba tabla `blue_meta` e identificador `cortana-blue-fixed-v1` en conexión de solo lectura. Archivo ajeno/no marcado falla antes de asumirlo como historial Blue. Los archivos nuevos se marcan después de crear el almacén; interrupción entre creación y marca puede dejarlos rechazados: revisión manual, nunca adoptar automáticamente. No es mecanismo de autenticidad frente a alguien que pueda modificar SQLite.

`start({requestKey})` conserva UUID y trabajo: misma clave recupera ID/estado/resultado incluso después de cierre/reapertura y archivo, sin repetir ejecutor. Sin clave, comportamiento heredado de creación nueva; el cliente futuro debe generarla y conservarla. Solo fixture fijo sin parámetros externos. Resultados añaden tool=blue-sigma, scope=fixed-synthetic-events, jobId y tres estados por evento. No exposición de clave/PID en snapshots.

Se persiste child_pid al iniciar Python y se borra al observar close. Si el propietario anterior está vivo se bloquea segundo gestor. Si hubo interrupción y el PID del hijo todavía parece activo se bloquea recuperación sin matarlo; si no, running/cancelling pasa a failed sin reanudar. La clave se conserva. PID por sí solo no prueba identidad: ante incertidumbre, fallar cerrado. No supervisa descendientes arbitrarios; el script fijo no los crea.

Cancelación solicita aborto pero no publica cancelled antes de close de Python. Resultado tardío tras aborto descartado. error/fallo de storage no acredita éxito. El trabajo completado solo indica ejecución y resumen del fixture, no seguridad del equipo. No generar una propuesta LLM a partir de evidencia con autoridad automática.

Se conservan archivo/restauración/paginación del gestor. Exportación conserva controles/snapshot terminales pero su envoltorio declara tool=blue-sigma y scope=fixed-synthetic-events; no la etiqueta de proyecto del laboratorio anterior. Archivo no borra disco o asociaciones; sin caducidad automática. No importar bases de laboratorio anteriores ni migrar memoria. La evidencia queda local en JSON de resultados sintéticos dentro de SQLite; no mensajes, recuerdos o credenciales.

## Logros

Contrato tipado y persistencia separados, límite de concurrencia y recuperación sin reejecución; reutiliza gestor existente en vez de otro planificador.

## Desafíos

Sin integración HTTP/UI de Blue, identidad basada en PID conservadora y sin recuperación automática de archivo no marcado. Falta revisión independiente antes de activación habitual; no cobertura de apagón físico o corrupción de disco.
