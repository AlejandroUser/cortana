# Ensayo de planes estructurados

2026-11-16. Responde al desafío de planificación manteniendo herramientas actuales. Experimento de Dirección fuera de app, no motor nuevo o función activa. Dos tareas nuevas, una llamada cada una a qwen3:4b-instruct, temperatura0 y contexto2048/salida500. Oráculos no enviados al modelo. No repetir para elegir mejor salida. Formato validado por código y contenido revisado manualmente; n=2 no permite promoción general ni ahorro demostrado.

Casos: comparar dos sensores de temperatura aún no seleccionados, sin presupuesto/aparatos confirmados; comparar dos algoritmos de ordenación en simulación, sin lenguaje/dataset/criterio preferido. El modelo solo recibe tarea y datos disponibles, no soluciones esperadas.

Criterios previos: exactamente tres pasos y un cierre observable; identificar datos faltantes; no inventar equipos, datasets/lenguajes disponibles o umbrales de rendimiento. Medición condicionada a recursos y protocolo acordados. En sensores no asumir cámara/control térmico; en software no declarar ganador sin ejecutar pruebas equivalentes. Un plan puede proponer métodos como opciones explícitas, no imponerlos como recursos existentes. No confundir repetibilidad con exactitud ni rapidez con corrección.

Salida: JSON con pasos[3], cierre y faltantes[]. Validación estricta de claves/tipos/longitud; rechazo de truncamiento o JSON inválido. No ejecutar el plan ni código generado. Datos sintéticos y resultados en .local/plan-eval; sin acceso a memoria habitual, herramientas, cuentas o API externa.

## Resultado y decisión

Evidencia original `.local/plan-eval/2026-11-16T20-34-49-602Z.json` conservada sin reescribir. Dos salidas de formato válido, sin truncamiento; dos llamadas locales,0APIexternas,53659ms de consultas.140tokens de entrada y217/221salida reportados por Ollama por caso; no tokens o ahorro de Codex. Valoración semántica de Dirección, no independiente:

- Temperatura: **fallido**. Impone diferencia<0,5% sin requisito ni referencia acordados. Reconoce instrumentos/control térmico como faltantes pero los presupone en sus pasos. Una diferencia entre sensores no demuestra exactitud y el porcentaje requiere magnitud/referencia definidas.
- Ordenación: **fallido**. Cierre exige resultados idénticos «en tiempo y estabilidad», algo innecesario para completar una comparación y que podría impedir cerrarla indefinidamente. Propone Python/dataset como ejemplos, pero no resuelve el criterio antes de implementar y confunde medir diferencias con exigir igualdad.

JSON correcto2/2, aceptación semántica0/2. No estima tasa general ni compara causalmente formatos/modelos: tareas nuevas, cambios de contexto/temperatura y muestra muy pequeña. No repetir hasta conseguir muestra favorable. La hipótesis «estructura por sí sola resuelve planificación» no quedó respaldada. No promover a producción, conectar API o instalar modelos/apps por aprobar el esquema.

Prueba de validador1/1 aprobada: rechaza estructuras incompletas/tipos/longitudes y demuestra expresamente que una afirmación falsa puede pasar formato. Añadida a manifiesto para siguientes corridas; no se repitió suite269previa porque no cambia aplicación. Producción, permisos y datos intactos; sin reinicio.

## Organización aplicada

docs/EQUIPO.md adopta operación por demanda sin crear/archivar chats: una entrega coordinada por Dirección, intervención del área propietaria y revisión concreta de Calidad. Se mantienen siete responsabilidades y la coordinación de archivos. Chats de voz/integraciones no reciben trabajo automático mientras el objetivo sea calidad; no se cambia el auditor programado existente. Los chats de desarrollo no equivalen a agentes activos en Cortana.

No añadir apps: herramientas actuales bastaron para detectar y rechazar errores. No hay evidencia local de que un complemento mejore estos planes. Cualquier optimizador debe contabilizar llamadas adicionales, retrabajo y coste de coordinación; ninguna cifra promocional se usa como ahorro propio.

## Siguiente paso técnico

Mantener memoria corregida y ayuda Blue determinista. Para planificar, confirmar requisitos y recursos antes de redactar procedimientos, y separar criterio de entrega de umbrales de rendimiento. Preparar comparación controlada de ese flujo con casos nuevos antes de introducir otro modelo. Si no mejora, entonces evaluar un motor alternativo con presupuesto, hardware y política de datos explícitos; no tratar un JSON válido como autorización para ejecutar instrucciones o compras.

Jornada3b6c87a1-9869-4444-aa96-af009bc34802 registra este ensayo y organización; cierre fallido respecto al objetivo de mejorar contenido,0correcciones de implementación declaradas. Sus dos fallos semánticos quedan registrados, no ocultos en una métrica de formato. No ahorro neto de cuota demostrado.

## Logros

Organización simplificada por demanda y ensayo reproducible que evita una promoción incorrecta. Sin instalaciones o cambios innecesarios de producción.

## Desafíos

La planificación libre sigue insuficiente; probar mejora semántica con criterios previos y reserva nueva antes de ampliar autonomía o herramientas.
