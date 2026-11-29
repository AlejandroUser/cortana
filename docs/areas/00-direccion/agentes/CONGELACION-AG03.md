# Variante congelada para AG-03

2026-11-16. Antes de recibir corpus nuevo de Calidad se congela AG-02 compacto, sin ajustar tras observar respuestas.

- coordinador.cjs SHA256 E92AF45141A60BCA16540EEE94F78EAF61EE8E293BC758CCFB277B53256F98A4
- motor-estructurado.cjs SHA256 98095CED590CD7E3934B9E45FB9A2907170AA5CFA0D72911CA621474FF2623B7

Seis casos sintéticos nuevos, preparados por chat de Calidad separado, cuatro positivos/dos controles y un positivo con dos defectos. El ejecutor solo envía source y rol; oráculos nunca entran al prompt. Una pasada por caso, timeout60s. Es separación de autores dentro del mismo entorno, no auditoría externa ni prueba estadística representativa. Revisar estructura, correspondencia semántica, omisiones, falsas alarmas y utilidad de pruebas por separado. Un hallazgo máximo reduce cobertura deliberadamente. No cambiar prompts para aprobar esta reserva ni repetir automáticamente errores. Guardar evidencia parcial ante fallo.

## Logros

Variante y criterio fijados antes de recibir corpus nuevo; ejecutor separa oráculo del material del modelo y evita sobrescribir resultado.

## Desafíos

Muestra pequeña, mismo ecosistema de desarrollo, una sola pasada y límite de un hallazgo; no acredita autonomía o competencia general.
