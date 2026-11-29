# LAB-04 · Reserva congelada y lector SARIF

2026-11-15, Bogotá. Usuario autoriza continuar e instalar lo necesario. Alcance: laboratorio por consola. No modifica instancia abierta, memoria, permisos ni código de otras áreas.

## Reserva

Antes de construir ocho casos nuevos se registra SHA256 de verificador.cjs: `11193630de25fbf8249d933359bbf634663801ce6a6e1d34908a0bdb9229ae00`. reserva-lab04.cjs comprueba esa misma huella antes y después. Resultado: 8/8, sin cambiar reglas. Incluye reordenación de campos, nuevos IDs, política/incumplimiento, firma desconocida, contradicción y falta de datos. Evidencia: resultado-reserva-lab04.json.

Reserva creada por el mismo desarrollador con conocimiento de las reglas; no es auditoría independiente ni mide capacidad general de detectar amenazas. Ya expuesta: futuras modificaciones requieren otra reserva. No llamadas al modelo; aciertos corresponden al verificador.

## Instalación aislada

Se instala jsonschema 4.25.1 desde PyPI en `.local/lab-tools/python-packages` usando Python 3.12 existente. No se modifica el entorno de voz ni dependencias de la aplicación. Dependencias resueltas: attrs 26.1.0, jsonschema-specifications 2025.9.1, referencing 0.37.0, rpds-py 2026.9.1, typing-extensions 4.16.0. No se instala Promptfoo: falta npm en PATH y no es necesario ampliar herramientas para esta entrega. No nuevas cuentas o APIs.

## Lector

Se descarga [esquema oficial SARIF 2.1.0 de OASIS](https://docs.oasis-open.org/sarif/sarif/v2.1.0/errata01/os/schemas/sarif-schema-2.1.0.json). SARIF es el estándar de intercambio de resultados de análisis estático, no un formato universal de antivirus. Interpretación basada en [especificación OASIS](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html), especialmente executionSuccessful y resultados.

lector.py valida el esquema y admite un perfil conservador: results explícitos, niveles explícitos warning/error, kind fail, sin supresiones ni baseline absent. Semántica válida pero no admitida se rechaza en vez de inventar interpretación. Ejecución desconocida/fallida se mantiene inconclusa; informe sin hallazgos no garantiza seguridad. URI, mensajes, fixes y referencias no se ejecutan ni se abren. No se reproduce texto no confiable en el resumen. Máximo de archivo 2 MB, 20 runs y 10.000 resultados por run. Solo archivos escogidos por CLI, sin exploración de carpetas. No valida autenticidad del productor ni corrección del hallazgo.

11/11 comprobaciones aprobadas: informe vacío exitoso, warning, ejecución fallida/desconocida, results ausentes, versión inválida, supresión, baseline ausente, nivel inválido, notificación de error y nivel por defecto no admitido. Evidencia: sarif/resultado-validacion.json. Ejemplo sintético validado y leído: sarif/ejemplo.sarif.json; su mensaje contiene instrucción engañosa, omitida del resumen.

## Reproducir

Desde raíz de Cortana en PowerShell:

```
node docs/areas/00-direccion/laboratorio/reserva-lab04.cjs
& .\.local\voice-eval\venv\Scripts\python.exe docs/areas/00-direccion/laboratorio/sarif/verificar.py
& .\.local\voice-eval\venv\Scripts\python.exe docs/areas/00-direccion/laboratorio/sarif/lector.py docs/areas/00-direccion/laboratorio/sarif/ejemplo.sarif.json
```

No prueba análisis real del equipo, remediación, integración UI ni aprendizaje del modelo. Próximo entregable: producir un SARIF con un analizador real sobre un proyecto ficticio, revisar hallazgos y falsos positivos, y acordar contrato de integración con área de herramientas. Prompt docente sigue pendiente de prueba real/aplicación; no se reinicia conversación.
