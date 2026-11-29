# SIGMA-03 · revisión independiente Blue persistente

## Adenda · observación 5 resuelta por lectura

2026-11-16. Dirección corrigió el envoltorio exportJob antes de consumo. Releídos gestor-blue.cjs final SHA256 `8B5320D9D218B5BB34E6720EB8D5AFF00FB1E3B860134A28A2F666FAB5C38430` y CONTRATO-BLUE-v2.md `E4618752C76EFEFAC14ECCD167A3EFCCE31ECC7E2A395B8F81E8EAD85AC38F0C`. El wrapper delega primero a manager.exportJob(id), conservando control terminal/snapshot, y después fija tool='blue-sigma' y scope='fixed-synthetic-events'. La etiqueta LAB de proyecto ya no se devuelve en ese envoltorio Blue. **Observación 5 inferior cerrada para esta revisión corregida**; se conserva como antecedente del hash inicial.

Leído test actualizado de persistencia: comprueba ambos campos y ausencia del requestKey UUID en JSON exportado. El UUID público del job sí se conserva por diseño; no confundirlo con la clave interna que se excluye. Dirección comunica repetición4/4 aprobada; Calidad no ejecutó nuevas campañas/tests/modelos en esta adenda, limitada a contraste código/contrato/prueba. Los demás riesgos y límites de la revisión permanecen.

2026-11-16. Único archivo de entrega. Lectura contra docs/CONTRATO-BLUE-v2.md de gestor-blue.cjs, gestor-blue.test.cjs y herramienta-blue.cjs en docs/areas/00-direccion/agentes/sigma/. Sin cambios de implementación, registros raíz, servidor, modelo/API o reinicios. No se invocó createBlueManager sin persistenceFile explícito; no se abrió base habitual/default/demo.

## Fuentes y hashes

SHA256 de revisión:
- CONTRATO-BLUE-v2.md: `ABFBB35E86216B8757A7D4C221575DBAFC03AD142E0A3E4416A32E58B5D4089A`.
- gestor-blue.cjs: `30611C28E38BCFDB147F574EBB5FEA960D0E938D22BBE35527D9D126A37F3C6E`.
- herramienta-blue.cjs: `89E89BF3548F5F5BCF12FB0E83CCA5581DAD94623AFE4733F752894BC0043D6B`.
- gestor-blue.test.cjs: `A54576B266F3FE024AF9B190685CDF25D342828A21C49959949F1D6B4FC5DD71`.

El informe no existía; no se sobrescribe entrega anterior. Se mantiene separado de SIGMA-02 y AG-03.

## Evidencia ejecutada por Calidad

Node v24.22.1, PYTHONDONTWRITEBYTECODE=1. `node --test docs/areas/00-direccion/agentes/sigma/gestor-blue.test.cjs`: **4/4 aprobadas, cero fallidas/omitidas**, 1063,7168 ms.

Se revisó antes el helper file(t): crea cada SQLite en subdirectorio único bajo `.local/blue-tests`, pasa persistenceFile explícito y comprueba directorio padre antes de retirar fixtures. Las cuatro pruebas ejecutadas verifican:

1. Campaña real fija pySigma, resultado completed/tool blue-sigma/passed10; misma clave recupera UUID, estado archivado y resultado idéntico tras close/reopen, sin crear segundo job.
2. PID de Python registrado en SQLite; cancelar da cancelling; wait termina cancelled/result null y process.kill(pid,0) lanza ESRCH. Evidencia de cierre real, no inferencia de estado únicamente.
3. SQLite ajena con tabla unrelated rechazada, sin tablas nuevas.
4. Proceso Node ficticio crea job y sale antes de microtarea execute: nuevo propietario recupera failed/mismo UUID/clave, resultado null y un único registro, sin reanudar.

Comprobación independiente adicional en RAM con SQLite temporales bajo `.local/blue-tests/qa-review-*`: tres casos existentes (archivo vacío, blue_meta con kind ajeno, estructura LAB v1 sin blue_meta). createBlueManager rechaza los tres y SHA256 de bytes de cada archivo permanece idéntico antes/después. Código0. No campaña/proceso externo adicional para estos tres casos. Los temporales se retiraron tras validar su padre; no datos personales consultados.

La suite global196Node+6Python es evidencia comunicada por Dirección, no repetida por Calidad aquí. No sumar conteos como prueba de cobertura universal.

## Contraste con contrato

- createBlueManager fija maxActive1 y maxJobs100, y ejecutor cerrado runBlueFixture; no acepta eventos/reglas/comandos del modelo. Reutiliza gestor LAB y persiste jobId/tipo/scope y resumen de campaña. Los objetos devueltos mantienen snapshots sin requestKey/child_pid por proyección del gestor heredado.
- Archivo existente se abre primero readOnly y debe tener blue_meta.id1/kind exacto cortana-blue-fixed-v1 antes de createLabManager; fallo cierra conexión y no adopta/migra base ajena. Archivos nuevos se crean y luego marcan: la ventana intermedia queda fail-closed según contrato, no reparación automática.
- onPid informa child.pid después de spawn y null desde close, antes de resolver/rechazar runBlueFixture. El ejecutor recibe callback del gestor, que guarda child_pid. Aborto no publica resultado tardío. Cancelled no se acepta antes de cierre; prueba real confirma proceso inexistente para el fixture ejecutado.
- Propietario/child anterior vivo bloquean por mecanismo heredado; no se envía kill a un PID restaurado. Sin hijo activo, recuperación running/cancelling→failed mantiene asociación de clave y no reanuda. Reinicio controlado de la prueba cubre interrupción antes de execute, no todas las ventanas posibles tras spawn.
- Archivo/export/páginas se heredan; no borrado automático ni pérdida voluntaria de asociaciones. No se integran app/HTTP/UI con este módulo. Resultado de diez eventos fijos no incorpora sensor real o autoridad para modificar permisos.

## Riesgos concretos y límites

No defecto bloqueante observado en los casos ejecutados, con estas fronteras explícitas:

1. **PID no es identidad estable.** Reutilización o error de permisos puede bloquear recuperación conservadoramente. Nunca desbloquear matando PID antiguo por su número; requiere revisión. No hay validación de proceso por identidad/fecha más allá del protocolo actual.
2. **Ventanas de interrupción.** Archivo nuevo creado pero sin blue_meta se rechaza después, intencionalmente. Un crash entre spawn y persistir child_pid no lo cubre este ensayo; la garantía de seguimiento no es atómica con el SO. No se ensayó corte eléctrico/corrupción/fallo de cada write.
3. **Marca no autentica archivos.** Quien pueda editar SQLite puede falsificar kind. Existe intervalo entre check readOnly y apertura writable; persistenceFile y el directorio deben seguir bajo código/entorno confiables. No exponer rutas a modelo/navegador ni considerar esto sandbox de filesystem.
4. **Límite es por gestor/base propietaria.** maxActive1 no limita campañas en dos archivos diferentes/procesos independientes. La prueba no permite afirmar cupo global ni exclusión en todo el equipo.
5. **Tipado/export heredados.** Result tool=blue-sigma y scope=fixed-synthetic-events están presentes. El export wrapper heredado de LAB declara scope=fixed-synthetic-project; debe revisarse esa etiqueta antes de presentar exportación como protocolo Blue público. No invalida cálculo/persistencia del fixture, pero no atribuir semántica Blue completa al envoltorio genérico sin contrato de consumo.
6. **Confianza en campaña fija.** Validación Node conserva límites/flags de Blue v1, no valida exhaustivamente todo contenido adversario ni autenticidad del ejecutable. Mantener scripts/reglas fijos. Callback onPid de este uso es interno; no se acredita robustez frente a callbacks arbitrarios que lancen excepciones.

Los puntos anteriores son riesgos/pendientes de alcance, no incidentes observados ni prueba de datos perdidos. No se afirma seguridad del equipo por match/no_match o job completed; unknown mantiene incertidumbre. No mejora acreditada del revisor AG-03, razonamiento del modelo o integración en Cortana.

## Logros

Revisión independiente y4pruebas reales de fixture aprobadas; tres rechazos adicionales sin mutar archivos. Confirmados persistencia separada marcada, recuperación por clave sin reejecución y cancelación con evidencia ESRCH, usando siempre rutas temporales explícitas.

## Desafíos

Dirección debe mantener recuperación fail-closed y documentar intervención para bases no marcadas/PID inciertos, revisar envoltorio de exportación antes de integración tipada y conservar límites de pruebas de crash. Entrega aceptable como laboratorio Blue acotado sobre hashes revisados; no activación habitual/HTTP/UI ni supervisor general de procesos por esta revisión.
