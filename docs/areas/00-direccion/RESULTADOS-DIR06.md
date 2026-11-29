# DIR-06 · línea base piloto real

2026-11-15. Dirección ejecuta medición secuencial aislada. No se modifican código de producto, opciones del modelo, permisos, base personal o instancia habitual.

## Entorno y evidencia

Ollama 0.40.16, qwen3:4b-instruct; digest 0edcdef34593eac1aa2be9c7d06c432dcf81945adca5eca2f27662c18f168ba0. Node 24.22.1, Ryzen 5 5600G, RAM total 16 505 688 064 bytes. No se atribuye cálculo a GPU ni se controló carga de otras aplicaciones. Hashes y opciones en JSON; contexto 8192, máximo de salida 700, temperatura 0,4, stream=false, think=false y keep_alive=5m sin cambios.

Ejecutable: `medir-linea-base.cjs`; protocolo en PROTOCOLO-PILOTO-DIR06.md. Diez consultas iniciales: una primera observación A y tres repeticiones de A/B/C. Después tres consultas de control C con IDs, orden y contenido de recuerdos fijos. JSON independientes `linea-base-piloto.json` y `linea-base-control-C.json`, sin mensajes/respuestas/recuerdos o credenciales. El código fuente contiene fixtures sintéticos explícitos. Cada consulta usa SQLite en memoria y servidor efímero, cerrado al terminar.

## Resultados HTTP

| Caso | Muestras | Tiempo observado | Interpretación |
|---|---:|---|---|
| A · primera observada | 1 | 13,48 s | Carga informada 7,21 s y evaluación de entrada 5,58 s. No se forzó descarga: no llamarla consulta fría. |
| A · saludo repetido | 3 | Mediana 0,85 s; rango 0,83–0,87 s | 6 tokens de salida; contexto repetido. |
| B · plan académico + cálculo | 3 | Mediana 20,55 s; rango 19,35–21,66 s | Salidas de 144–156 tokens. Generación mediana 20,38 s; tasa mediana 7,56 tokens/s. |
| C · historial + seis recuerdos con IDs variables | 3 | Mediana 16,02 s; rango 15,20–16,03 s | Evaluación de entrada mediana 7,31 s y generación 8,52 s. IDs nuevos y orden aleatorio introducen variación de entrada (786–797 tokens); no es fixture byte a byte idéntico. |
| C · control con IDs/orden fijos, primera del patrón | 1 | 15,42 s | 817 tokens de entrada; evaluación 7,56 s. IDs deterministas son de fixture, no optimización de producto. |
| C · control fijo, siguientes | 2 | 8,11 y 7,74 s | Entrada idéntica de 817 tokens; evaluación 0,142 y 0,136 s; salidas de 55 tokens. Solo dos muestras, sin estimación estable. |

13/13 respuestas HTTP exitosas, cero truncamientos. Verificaciones heurísticas de saludo, cinco marcadores numerados, resultado 6 V y clave ficticia aprobadas donde aplican. No se conservaron textos de salida: no hubo revisión semántica manual del conjunto ni se acredita calidad académica general. Correctitud del cálculo esperado deriva de 2 × 3 = 6, no de otra respuesta del modelo.

En el piloto inicial, HTTP menos tiempo total informado por motor fue 5,19–14,83 ms. Por tanto el transporte/coordinador no explica las decenas de segundos en estos casos; esta diferencia incluye componentes distintos y no aísla causalmente cada costo. No medir primer token con stream=false.

## Decisiones de Dirección

1. Mantener modelo y parámetros. No hay comparación de configuración ni mejora de producto demostrada.
2. Antes de optimizar memoria, exigir fixtures estables: el control fijo muestra un efecto compatible con reutilización de contexto/caché, no demuestra que quitar recuerdos mejore la aplicación. Conservar corrección/olvido y evitar historial obsoleto por intentar preservar caché.
3. Priorizar estudio de respuesta progresiva como próxima entrega de diseño: permitir leer mientras se genera, manteniendo aviso de corte, errores, estado de memoria y descarte obsoleto. No prometer reducción del tiempo total; el objetivo sería medir tiempo al primer contenido visible. Necesita nuevo contrato servidor/proveedor/interfaz y pruebas antes de implementar.
4. No bajar longitud de salida o capacidad de contexto arbitrariamente: el plan ya tiene 74–81 palabras y cumple los controles básicos. Cambios futuros requieren comparar utilidad y exactitud, además de tiempo.

## Límites y siguiente paso

Piloto, no benchmark general: tres repeticiones iniciales y dos calientes del control; orden no alternado y entorno sin control de carga externa. Ninguna prueba de costos/energía, segundo dispositivo, concurrencia del usuario o GPU. Sin cuentas/APIs de pago, reinicios o lectura de data/. Los resultados no pronostican una consulta arbitraria.

Próximo paso: revisión de Modelos y Calidad del método/resultados y propuesta de contrato para entrega progresiva; una sola modificación experimental después. Permanecen pendientes lector de pantalla, zoom y aplicación coordinada a la instancia habitual. Las semanas de la ruta siguen siendo orientativas.

Corrección de Dirección tras QA-04 (2026-11-15): rango HTTP menos motor de diez muestras iniciales corregido a 5,19–14,83 ms; primera A determina el máximo. La conclusión limitada sobre esperas largas se conserva. No se altera JSON original.

