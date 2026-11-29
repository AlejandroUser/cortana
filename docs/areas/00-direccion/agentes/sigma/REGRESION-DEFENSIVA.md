# Regresión defensiva de Red y Blue

Red aporta casos ficticios con resultados esperados. Blue ejecuta la regla Sigma actual sobre esos datos y el evaluador compara ambas salidas. El informe identifica cada caso, registra los motivos y conserva la huella SHA-256 de la regla. Un resultado indeterminado en un caso completo queda pendiente de resolver. Un resultado concluyente con datos insuficientes cuenta como error.

Desde la carpeta de Cortana:

```powershell
& .local/voice-eval/venv/Scripts/python.exe -B docs/areas/00-direccion/agentes/sigma/regresion_defensiva.py
```

La ejecución devuelve JSON y termina con código 1 si hay regresiones. El 18 de noviembre de 2026 coincidieron 12 de 12 resultados esperados: dos alertas, cuatro controles benignos sin alerta y seis casos indeterminados. La suite Python comprueba además que el evaluador registre omisiones, falsas alertas y errores de clasificación cuando se le entrega una salida ficticia incorrecta. Esta evidencia cubre el simulador y su regla actual. El panel conserva su campaña fija de diez casos.
