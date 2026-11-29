# LAB-05 · SARIF producido por analizador real

2026-11-15, Bogotá. Usuario solicita generar SARIF con analizador real sobre proyecto ficticio.

Bandit 1.9.4 con extras SARIF instalado desde PyPI en `.local/lab-tools/bandit-packages`, independiente de paquetes del validador y de la aplicación. Herramienta elegida por su [salida SARIF nativa documentada](https://bandit.readthedocs.io/en/latest/formatters/sarif.html) y [instalación oficial](https://bandit.readthedocs.io/en/latest/start.html). No se instala formatter archivado de terceros. No cuentas, API ni análisis de archivos personales.

## Comparación controlada

| Variante | Hallazgos Bandit | Código de salida | Lector |
|---|---|---|---|
| proyecto-ficticio/antes.py | B307 eval, B324 MD5 | 1 (hallazgos) | Aceptado; dos hallazgos reportados |
| proyecto-ficticio/despues.py | Ninguno | 0 | Aceptado; sin hallazgos reportados |

El runner `sarif/ejecutar-bandit.py` solo invoca Bandit sobre esos dos archivos; nunca los importa ni ejecuta. Las funciones deliberadas muestran evaluación arbitraria de texto y hash débil para propósito de seguridad. La variante cambia el contrato a lectura JSON y huella SHA256 de integridad: no es una sustitución funcional equivalente para todos los usos ni una solución de almacenamiento de contraseñas. Sin entradas en ejecución, se verifican patrones de código, no explotación.

Se revisaron los hallazgos contra las líneas del fixture: coinciden con los dos problemas introducidos. No se estima tasa general de falsos positivos con dos funciones. Ausencia posterior de hallazgos no demuestra que el proyecto sea seguro. No es detección de virus ni entrenamiento del modelo.

## Compatibilidad y comprobaciones

Primera pasada: ambos SARIF válidos contra esquema, pero lector rechazó B307 sin level explícito. Se amplía perfil conforme a [SARIF 3.27.10](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html): warning por defecto solo cuando no hay descriptor externo, extensiones, defaultConfiguration u overrides que requieran resolución. Los casos avanzados siguen rechazados. Resumen añade levelSource para distinguir origen explícito de predeterminado; no se modifica informe bruto.

Suite de lector repetida: 12/12, incluido nivel omitido y configuración alternativa no admitida. Runner comprueba reglas exactas B307/B324, cero posteriores y ambos informes aceptados; ejecución final exitosa. El resultado identifica executionSuccessful=true incluso si el proceso devuelve 1 por hallazgos, sin confundirlo con fallo de análisis.

## Artefactos y reproducción

- sarif/bandit-antes.sarif.json: informe original con hallazgos.
- sarif/bandit-despues.sarif.json: informe original posterior.
- sarif/resultado-bandit.json: comparación, versión y resumen.
- sarif/resultado-validacion.json: doce comprobaciones.

Desde raíz de Cortana:

```
& .\.local\voice-eval\venv\Scripts\python.exe docs/areas/00-direccion/laboratorio/sarif/verificar.py
& .\.local\voice-eval\venv\Scripts\python.exe docs/areas/00-direccion/laboratorio/sarif/ejecutar-bandit.py
```

Laboratorio por consola; aún no integrado en UI o herramientas del agente. Sin modificar instancia habitual, datos personales, parámetros del modelo o permisos. No se repite regresión HTTP porque esta entrega solo cambia laboratorio. Próximo paso: contrato de herramienta acotada y resumen verificable para Cortana; no autorizar ejecución de comandos arbitrarios del modelo.
