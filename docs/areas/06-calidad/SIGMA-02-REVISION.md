# SIGMA-02 · revisión independiente Blue v1

## Adenda de cierre · revisión corregida

Dirección cambió adaptador durante esta revisión: herramienta-blue.cjs final SHA256 `AF6403F1DEB12AD72F4899BB3170CAEE8946798D9B9302472FBD7FE716518C3A`; contrato actualizado `6CC8177FE50B7E13ECB022AB2EF171AE0F788498F8F3CD4DCB46863C14E63814`. Se releyeron completos adaptador y test final, sin editarlos. BlueEngine y campaña permanecen sin cambios comunicados. El hallazgo execFile inferior corresponde exclusivamente al hash inicial C573…, **resuelto en la revisión final inspeccionada**, no defecto vigente atribuido a spawn.

Nueva ejecución propia: `node --test docs/areas/00-direccion/agentes/sigma/blue-integration.test.cjs`, PYTHONDONTWRITEBYTECODE=1, **3/3**, cero fallidas/omitidas, 608,3164 ms. Incluye campaña real fija y aborto previo/en vuelo. La prueba en vuelo existente comprueba CANCELLED, pero por sí sola no observa cuándo se emitió close.

Por ello Calidad añadió comprobación independiente en RAM, sin guardar scripts: cargar archivo final en VM con spawn simulado devolviendo EventEmitter con stdout/stderr, retener close, abortar y contar kill. Tras dos microtareas, kill solicitado una vez y promesa aún pendiente; emitir close después produce CANCELLED. Aserciones aprobadas, código0. No se simula muerte real en este fixture: prueba la dependencia de la promesa respecto al cierre del hijo. La campaña Node real además verifica ejecución del script fijo; no equivale a supervisor de descendientes.

Conclusión vigente: contrato de tres estados/procedencia y cancelación al close aceptables en este alcance sintético sobre hash final. Ya no queda bloqueante por liquidación anticipada observado en el inicial. Persisten límites de perfil/campaña y validación del informe descritos abajo; no integración app, mejora AG-03 o seguridad del equipo acreditadas. Historial inferior conserva evidencia del fallo inicial y su reparación, sin sobrescribir resultados.

2026-11-16. Único archivo de entrega. Lectura contra docs/CONTRATO-BLUE-v1.md; blue.py, campana_blue.py, herramienta-blue.cjs, blue_test.py, blue-integration.test.cjs y politica-ficticia.yml. No implementación/prompts/corpus anteriores modificados, eventos personales, red, API/modelo o reinicio. Ensayos fijos autorizados, sin nuevas instalaciones. Python ejecutado con -B/PYTHONDONTWRITEBYTECODE para evitar cachés de bytecode de esta revisión.

## Revisiones identificadas

SHA256, rutas relativas a Cortana:

| Fuente | Hash |
|---|---|
| docs/CONTRATO-BLUE-v1.md | 60F5860EC3E0E7B6D7FB83762ADF8B1A60936CCDEC416DC0C3CAB765F2A2A8CC |
| docs/areas/00-direccion/agentes/sigma/blue.py | E671F188D134C3061410B6A35405C4ECB1F0982F20DE0440D644E52B13734230 |
| docs/areas/00-direccion/agentes/sigma/campana_blue.py | D9C792F9F88884DE63DB94D09B22D770CC16312CD514BB79F374B5AEB2297FC6 |
| docs/areas/00-direccion/agentes/sigma/herramienta-blue.cjs | C573DCC8E28152101E74807F2E0830FDC4AC22AAEA264CD55C53B9D4E4EC10D3 |
| docs/areas/00-direccion/agentes/sigma/politica-ficticia.yml | 554A530E284700D6581B61028F12064AF1E0F6117094CF994B61083858FF529E |

El archivo de revisión no existía antes. Se usan fuentes locales actuales; no se leen salidas previas de AG-02 para esta evaluación.

## Evidencia ejecutada

Desde raíz de Cortana:

1. `.local/voice-eval/venv/Scripts/python.exe -B docs/areas/00-direccion/agentes/sigma/blue_test.py`: **6/6 unittest, OK**, 0,018 s informados por unittest.
2. Mismo Python con `-B docs/areas/00-direccion/agentes/sigma/campana_blue.py`: salida JSON, **10/10**, exactamente **2 match / 2 no_match / 6 unknown**, engineVersion2.1.0. Todas las filas incluyen mismo hash real de regla, ruleIds solo en match y provesSecurity:false; modelCalls0, collectedSystemEvents0, appliedChanges0 y automaticPromotion:false.
3. Node v24.22.1, `node --test docs/areas/00-direccion/agentes/sigma/blue-integration.test.cjs` con PYTHONDONTWRITEBYTECODE=1: **2/2**, cero fallidas/omitidas, 605,5581 ms. Ejecuta Node→Python→pySigma real y aborto previo.
4. Reproducción independiente de aborto tras iniciar: se cargó el adaptador original en VM, sustituyendo require('node:child_process') por wrapper que llama **execFile real**, conserva callback original y observa child.once('close'). runBlueFixture({signal}) se inició, luego controller.abort(); al resolver el catch se registró `{code:'CANCELLED',closedAtRejection:false}`. Después se esperó el mismo evento close y se registró `{closedAfterWait:true}`. Solo campaña fija sintética; no procesos ajenos, datos personales o artefactos adicionales. No se modificó adaptador, ni se llamó a su main que escribe resultado-sigma02.json.

## Hallazgo contractual: cancelación sin cierre confirmado al devolver

**Pendiente concreto en herramienta-blue.cjs, runBlueFixture:** la promesa se liquida desde callback de execFile. Con aborto durante ejecución, ese callback puede recibir AbortError antes de close; la reproducción anterior lo observó con proceso real. El contrato dice que se confirma final del hijo antes de devolver resultado/error: esa garantía **no se cumple en esta revisión**. La prueba de aborto previo sí pasa, pero no cubre esta carrera posterior al arranque.

No se afirma que el hijo permaneciera vivo durante mucho tiempo o que se filtraran datos: lo comprobado es ausencia de cierre confirmado al rechazo, y el cierre posterior se esperó. No inferir proceso terminado a partir de CANCELLED. Corrección propuesta para Dirección, no implementada por Calidad: conservar ChildProcess, capturar error/callback y esperar close para liquidar una sola vez, con tratamiento explícito del fallo de spawn y aborto previo; añadir regresión que retenga cierre y pruebe aborto después de arrancar. No usar una espera temporal arbitraria como sustituto del evento. Revisión de timeout/salida excesiva debe mantener esa misma política.

## Revisión de tres estados y procedencia

- BlueEngine restringe forma exacta exterior e interior, cadenas no vacías≤256 y vocabulario/ámbito cerrado. No evalúa ni ejecuta Operation; no lee eventos del sistema. Datos ausentes, tipos/extra/valores/ámbito inválidos retornan unknown con razón, nunca no_match.
- Los seis unittest incluyen faltantes por campo, ámbito, tipos/tamaño, extras/oráculos en entrada, lote acotado y no mutación. Matcher que lanza RuntimeError('SECRETO') retorna unknown/engine_error sin detalle privado. Inicialización/dependencias/regla quedan fuera de ese catch y propagan fallo al llamador por lectura de código; no se provocó fallo real de instalación/regla en disco.
- match solo significa coincidencia con regla que ya describe decisión ficticia denied/shell_exec o install_tool. allowed/shell_exec y denied/read_fixture son no_match dentro de este perfil; no prueba de equipo seguro o decisión correcta del coordinador. unknown tampoco prueba ataque.
- Hash se calcula de bytes leídos y esos mismos bytes se parsean; engineVersion procede de metadata('pysigma'). IDs de regla en matches coinciden con regla propia. Todos los resultados tienen motor/versión/hash/IDs/provesSecurity; no copian eventos. Oráculos residen en campaña y solo se agregan a resultados después de analyze_batch, no son entregados a analyze.
- Node fija ejecutable/script absolutos, cwd local, shell:false, timeout20s y maxBuffer256KiB. Solo parámetro signal, no rutas/eventos o comandos de modelo. Valida forma básica del informe, estados/hash y flags de no acción antes de devolver; no se integra con coordinador/chat/HTTP/UI ni persistencia de app.

## Límites adicionales

Diez casos de una regla y ámbito estrecho, no eficacia general, benchmark o control de infecciones. No se acredita mejor razonamiento AG-03, precisión de un LLM o monitoreo real. El validador Node no verifica todas las relaciones semánticas entre cada razón/estado/IDs ni fija engineVersion/hash esperado contra una allowlist; el script fijo es parte de su frontera de confianza. No se ensayaron cuerpo arbitrario no confiable, stdout manipulado, gran volumen, todas las secuencias de caracteres/campos o descendientes de proceso. La regla es propia, experimental, no telemetría ni permisos reales.

El helper de test `event(**changes)` construye dict con claves explícitas y **changes; sobrescribir una clave existente mediante esa vía causaría TypeError de fixture. Los tests actuales cambian campos después y pasan. No es fallo de BlueEngine, pero futuros fixtures de override deben corregir ese constructor o usar actualización explícita; no confundir fallo de fixture con unknown del motor.

## Logros

Confirmados tres estados, procedencia real pySigma2.1.0/regla fija y separación de oráculos; 6 unittest, campaña10casos y2testsNode aprobados en sus alcances. Revisión independiente detectó carrera de cancelación que las pruebas existentes no cubrían; reproducción observada y cierre posterior esperado sin modificar implementación.

## Desafíos

Dirección debe resolver confirmación de close tras aborto y agregar regresión antes de aceptar plenamente el contrato del adaptador. Después revisar integración tipada con nuevos criterios, sin presentar no_match como seguridad ni estos resultados como mejora AG-03 o capacidad activa en Cortana. No cierre completo SIGMA-02 por aprobar únicamente la campaña fija.
