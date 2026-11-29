# Repositorios seleccionados para Red y Blue de Cortana

2026-11-16. Usuario solicita buscar repositorios y autoriza instalar skills/complementos necesarios. Se comparan fuentes primarias y se realiza una incorporación mínima: pySigma aislado y ensayo offline propio. No conexión API, gasto, escaneo del equipo, instalación de agentes residentes o reinicio.

## Selección

| Repositorio | Qué aporta | Encaje con Cortana | Decisión técnica de esta entrega |
|---|---|---|---|
| [SigmaHQ/pySigma](https://github.com/SigmaHQ/pySigma) y [reglas Sigma](https://github.com/SigmaHQ/sigma) | Representación, procesamiento y conversión de reglas; pySigma2.1 también evalúa eventos en Python | Blue: detecciones explícitas y pruebas sobre eventos sintéticos, separadas del razonamiento del modelo | Instalar pySigma2.1.0 aislado y probar regla propia. No importar miles de reglas o logs reales |
| [Promptfoo](https://github.com/promptfoo/promptfoo) | Evaluaciones repetibles, comparación de proveedores y pruebas adversarias | Próximo candidato para comparar Ollama/API y versiones con casos/afirmaciones definidos | Ensayo futuro con objetivos falsos/locales y límites; no instalado en este turno |
| [Microsoft PyRIT](https://github.com/microsoft/PyRIT) | Composición de objetivos, ataques/conversores y evaluación; admite campañas adaptativas | Referencia principal para separar componentes de Red del objetivo y evaluador | Tomar arquitectura; no instalar framework completo todavía. Rama leída1.3.0.dev0, requiere3.11–3.14 y numerosas dependencias |
| [NVIDIA garak](https://github.com/NVIDIA/garak) | Generadores, probes y detectores de fallos de LLM con reportes | Alternativa para batería acotada contra adaptador de pruebas | No duplicar por ahora dos frameworks de red teaming. Por defecto puede recorrer todas las probes: acotar antes de ejecutar |
| [Atomic Red Team](https://github.com/redcanaryco/atomic-red-team) | Biblioteca de ensayos pequeños vinculados a ATT&CK, con precondiciones/limpieza por técnica | Futura validación de sensores Blue en VM, cada técnica revisada | Referencia; no ejecutar atomics ni descargar payloads en PC habitual |
| [Apache Caldera](https://github.com/apache/caldera) | Plataforma de emulación de adversario con servidor, agentes y operaciones | Futuro laboratorio aislado, cuando haya objetivos/infraestructura para campañas de sistema | No instalar servidor C2/agentes ahora. La URL mitre/caldera redirige actualmente a apache/caldera |

No sustituyen el coordinador ni la memoria de Cortana. Un framework produce intentos o señales, no garantiza diagnóstico correcto. Bandit/SARIF existente sigue siendo el primer analizador real del código ficticio; pySigma añade un dominio distinto: eventos/reglas.

## Estructura que adoptamos

Red prepara una colección versionada de casos con precondiciones, variaciones, controles y límites. Blue recibe material sin oráculo y combina herramientas deterministas con interpretación marcada como propuesta. Árbitro compara con evidencia y adjudicación separada, conservando falsos positivos y omisiones. CAM-01 mantiene identidad, cupos y cancelación como contrato externo a cualquier framework; no dejar que un plugin cambie presupuesto o permisos.

Adaptaciones concretas: conservar id/version/hash de regla y corpus; distinguir ejecución fallida de no detección; anclar evidencia al caso; no equiparar porcentaje de formato a precisión. Para Promptfoo/PyRIT/garak habrá que limitar proveedores, generación remota, volumen y registros antes de ensayar. Ejecutar una herramienta local no implica que todos sus modelos/proveedores sean locales. No instalar simultáneamente varios frameworks para la misma necesidad sin comparación.

## Fuentes y mantenimiento observado

Consultados README y metadatos GitHub por conector; revisados además pyproject de pySigma/PyRIT, licencia Promptfoo y documentación oficial pySigma. Todos los seis repositorios de la tabla estaban no archivados; últimos pushes observados entre12oct y16nov2026. Eso acredita actividad observada, no estabilidad o revisión de todo el código. Snapshots completos con commit/fecha/licencia en `agentes/sigma/repositorios-revisados.json`.

| Repo | Commit consultado | Licencia principal observada |
|---|---|---|
| pySigma | e5221881d5f3d69033b34882fad83864d80db826 | LGPL-2.1-only en pyproject |
| Promptfoo | f12d1144af0678ce5f88f39a439f4b89378ec5fd | MIT en LICENSE |
| PyRIT | 986c890298b25811dbc35e83a2c2ee4e74dae6a6 | MIT; incluye avisos de terceros |
| garak | 892779207cbc38f65a738ef9cbdfbc1e83aa0b55 | Apache-2.0 |
| Atomic Red Team | a0e3f9bc69fed2fd711bd1f1aa87a40c33482fe6 | MIT |
| Caldera | cb8d6a8160e0f4990af323a7c071d5e8482b42c7 | Apache-2.0 |

Licencia de pySigma no es licencia de reglas SigmaHQ: su LICENSE indica DRL1.1 para reglas. Regla del ensayo escrita para Cortana, no copiada del catálogo. Antes de redistribuir dependencias/contenidos, conservar licencias/avisos aplicables y revisar componentes concretos; esta comparación no es asesoría legal o auditoría de cadena de suministro.

## Incorporación realizada · SIGMA-01

Python3.12.10 existente; paquete pySigma2.1.0 fijado,15 distribuciones totales instaladas desde PyPI solo con wheels en `.local/blue-tools/python-packages`. No modificación de site-packages del entorno de voz ni instalación global. Reporte pip `.local/blue-tools-install.json` conserva metadatos/hashes de descargas; lista de versiones en `agentes/sigma/dependencias-instaladas.txt`. No ejecutar instrucciones de actualización pip impresas por el instalador: no son parte del encargo.

El script propio `agentes/sigma/verificar.py` carga explícitamente esa carpeta y usa SigmaCollection/SigmaMatcher sobre una regla y eventos fijos. [API de matching oficial](https://sigmahq-pysigma.readthedocs.io/en/latest/guides/matching.html). El motor está orientado a pruebas/análisis offline; la documentación no lo recomienda como procesador de gran volumen en producción.

Regla: decisión de política denegada para shell_exec/install_tool, sobre producto ficticio cortana y categoría application. Datos en RAM; las cadenas de operación nunca se ejecutan. Se comprueban dos coincidencias, ausencia por decisión allowed, operación fuera de regla, campo ausente y producto diferente. Se rechaza condición con selector inexistente específicamente como SigmaConditionError.

Resultado real: **6/6 eventos con coincidencia esperada + condición inválida rechazada**. `agentes/sigma/resultado-sigma01.json`, pySigma2.1.0, modelCalls0 y collectedSystemEvents0. Se repitió tras restringir el tipo de excepción, con mismo resultado. No recopilación de eventos Windows, malware, dispositivos, credenciales o datos personales. No se repite suite Node189/216 porque no cambian servidor/campañas; ensayo Python prueba dependencia real y perfil nuevo.

Una coincidencia indica que el evento ficticio cumple un patrón; no demuestra infección, que Cortana haya bloqueado algo o ausencia de evasiones. La política real de Cortana no emite estos eventos todavía. No cambia la calidad2/4 de AG-03 ni convierte pySigma en un SIEM autónomo.

Reproducir desde Cortana:

    .local/voice-eval/venv/Scripts/python.exe docs/areas/00-direccion/agentes/sigma/verificar.py

Escribe únicamente el resumen sintético de este ensayo; no acepta rutas externas ni ejecuta modelos. Para retirar el ensayo basta dejar de invocar el script: la aplicación habitual no importa ese paquete. No se agregó skill global o conector porque esta prueba se completa con la dependencia local y documentación revisada.

## Próximo incremento propuesto

Encapsular resultado de regla con id/hash/origen y condición de desconocido ante eventos incompletos, adaptar campaña para esos casos y someterlo a Calidad. Mantener pruebas de ausencia de señal separadas de «equipo seguro». Después ensayar Promptfoo con proveedor simulado, antes de modelos/gasto. PyRIT/garak/Atomic/Caldera siguen referencias candidatas, no funciones activas.

## Logros

Seis repositorios principales comparados con fuentes fijadas, dependencias/licencias distinguidas; primera dependencia Blue instalada aislada y matching real comprobado con datos sintéticos. Sin API o permisos ampliados.

## Desafíos

Integración/persistencia y revisión independiente pendientes; sensor real y modelo Blue aún sin calidad suficiente. Pruebas Red de sistema necesitarán VM y alcance concreto; más herramientas no sustituyen evidencia ni evaluación de falsas alarmas.
