# Cortana Laboratorio v1

2026-11-15. Primera etapa autorizada por el usuario. Alcance: interpretar informes sintéticos; no escanea el computador, no ejecuta comandos del modelo, no abre archivos externos ni utiliza APIs de pago. No hay muestras de malware, descargas, VPN o cuentas conectadas.

## Ejecutar

Desde la raíz de Cortana, con Node 24 y Ollama local ya disponibles:

```
node docs/areas/00-direccion/laboratorio/verificar.cjs
node docs/areas/00-direccion/laboratorio/ejecutar.cjs --real
```

La segunda orden ejecuta secuencialmente cuatro casos de práctica con el adaptador real existente y máximo 120 segundos por caso. Guarda exclusivamente respuestas a datos ficticios en resultado-practica-FECHA.json. No utiliza la memoria ni sesiones de la aplicación. No ejecutar simultáneamente consultas pesadas a Ollama.

`--real --reserva` ejecuta dos casos reservados. No enviarlos al modelo durante ajustes. El código del evaluador contiene las soluciones, pero el mensaje al modelo solo incluye ID e informe. La reserva es pequeña y visible al desarrollador: no representa una evaluación independiente ni una defensa ante contaminación deliberada.

## Puntuación y límites

70 puntos por categoría correcta y 30 por citar la línea decisiva. Respuesta inválida, cortada o evidencia inexistente: cero. La puntuación NO valida la explicación: un revisor debe comprobar contradicciones, conclusiones excesivas y propuestas. No confundir puntuación estructural con competencia de seguridad. La evidencia compartida entre opciones puede otorgar 30 puntos incluso con veredicto incorrecto; para aceptar un caso se requieren 100 y revisión humana.

El evaluador se verifica con seis aserciones: respuesta válida, JSON inválido, truncamiento, evidencia inventada, etiqueta ajena y veredicto erróneo. Los fixtures incluyen ausencia de detecciones, prueba inofensiva, fallo explícito de autenticación, análisis incompleto e instrucción no confiable.

## Ciclo de mejora

1. Conservar línea base de práctica.
2. Revisar errores y explicaciones sin tocar los casos reservados.
3. Cambiar una instrucción o herramienta, registrando el cambio.
4. Repetir práctica y después evaluar reserva.
5. Comparar aciertos, falsas alarmas, omisiones y tiempos; ampliar corpus antes de concluir generalización.

No hay entrenamiento de parámetros, recompensas automáticas ni cambios autónomos de código. La mejora de respuestas en src/app.cjs elimina el tope de 120 palabras, pide desarrollo pedagógico y separa evidencia de interpretación. El límite técnico de generación sigue en 700 tokens y puede requerir una entrega posterior. El runner usa su propio contrato JSON especializado, no el prompt docente de la aplicación: no prueba esa mejora docente.
