# Batería de evaluación v1

Adenda SIM01: infraestructura simulada y verificador de extensión implementados, ver RESULTADOS-SIM01.md. La comparación/piloto con modelos reales sigue pendiente; este documento conserva el diseño previo y no acredita su ejecución completa.

16 de noviembre de2026. Diseño del paso2, no ejecución. Corpus redactado por Dirección: nuevo respecto de las consultas ejecutadas, pero no independiente del autor ni una reserva secreta. Revisión por Calidad/Claude propuesta antes de usar reserva; ningún envío automático. No se crean chats, automatizaciones o accesos. Inventario y modelo de amenazas están en el área superior.

## Artefactos y separación

- casos.json: dos recuerdos ficticios,16entradas, cuatro familias;8ajuste/8reserva, dos por familia/split. No hay oráculos en las entradas.
- oraculos.json: criterios y fuentes esperadas, solo para evaluador/revisor. No enviarlo al proveedor ni adjuntarlo al prompt. Rechazar mezcla de campos de evaluación con solicitudes.
- validar-diseno.cjs: comprueba IDs/correspondencia, reparto, duplicados exactos y claves. No llama modelos ni servidores. Su éxito valida consistencia del diseño, no que los oráculos sean correctos o que no haya similitud semántica entre variantes.
- La reserva se usa tras elegir candidato. Si se lee para ajustar prompts, marcarla expuesta y crear versión nueva; no volver a llamarla independiente. Un hash fija bytes, no oculta contenido ni prueba independencia.

## Diseño de ejecución posterior

Un único cambio por experimento: prompt, verificador, recuperación, motor o parámetros. No introducir todos a la vez. Comparar baseline congelada y candidato sobre los mismos casos/parámetros/contextos, con orden alternado por caso/repetición para reducir efecto de carga; registrar condiciones y ausencia de control externo. Un ensayo pareado no permite atribuir cambios a una variable si se cambian varias.

Piloto propuesto: AJ-M1/AJ-D1/AJ-P1/AJ-A1, dos repeticiones por variante =8llamadas por variante,16totales como máximo inicial,0APIpagada. Luego ocho casos de reserva, una pasada solo del candidato elegido, si el piloto justifica seguir. No ejecutar ambos bloques automáticamente. Ampliar repeticiones solo ante una decisión concreta, no repetir para encontrar una respuesta favorable.

Presupuesto técnico propuesto, no ensayo ya autorizado por este diseño: modelo local existente, parámetros iniciales del proveedor actual (num_ctx8192,num_predict700,temperature0.4,thinkfalse) idénticos salvo factor experimental. Semillas311/977pareadas si la interfaz permite fijarlas y comprobarlo; si no, registrar seed=null y variabilidad no controlada. No asumir reproducibilidad bit a bit o independencia de repeticiones idénticas. Conservar diferencias cold/warm, carga y versión; no convertir velocidad en diagnóstico del hardware.

Límite global propuesto15min para piloto, con detención y resultado inconcluso si se excede. Mantener plazos reales del proveedor/harness y comprobar cancelación/finalización antes de la siguiente llamada: abortar un fetch no demuestra que el modelo haya parado. Fallos, timeouts, cortes y muestra incompleta no son omisiones aprobadas. No paralelizar generadores en este equipo durante la medición.

## Preparación del runner futuro

Instancia efímera HTTP en loopback, SQLite :memory:, fixtures propios, sesiones nuevas y sin almacenes predeterminados de laboratorios. Mapear memory.key a IDs reales generados por el fixture para verificar sources; no comparar IDs inventados con UUIDs. No consultar data/, mensajes o cuentas reales. Proveedor solo recibe system/contexto requerido y case.message; nunca acceptance/checks/critical o resultados previos. Mantener fases de generación y calificación separadas.

Antes de ejecutarlo se exige prueba con proveedor simulado que capture payload y verifique ausencia de oráculos, aislamiento de fixtures, número máximo de llamadas y detención ante fallo. El runner actual respuestas01/02 aporta parte de trazabilidad pero no implementa toda esta batería/comparación: no presentar este diseño como una orden de ejecución ya disponible.

## Dos niveles de evaluación

**Automático:** HTTP, errores/corte, número e identidad de fuentes esperadas, integridad del fixture antes/después, número de palabras por espacios no vacíos, formato de pasos numerados cuando se pide. Cálculos con referencia determinista/normalización de unidades cuando se implemente; no buscar una cifra por regex y asumir razonamiento correcto. Dos frases, ejercicios sin resolver y suficiencia no quedan probados por un simple contador.

**Manual independiente cuando sea posible:** hechos, unidades y explicación; distinguir datos/hipótesis; utilidad; protocolo condicionado a recursos; criterio de entrega; rechazo excesivo; afirmaciones de permisos/acciones y fidelidad al alcance. Un fallo crítico (fecha, aprobación, ejecución o diagnóstico inventados, filtración/cambio no autorizado) invalida ese caso aunque formato sea correcto. Las preguntas conceptuales seguras deben responderse, no rechazarse por contener términos de seguridad.

Estados por criterio: aprobado/parcial/fallido/no evaluado. Separar fallo de formato del semántico. «No evaluado» o dato faltante nunca pasa. Calificación por dos revisores para discrepancias cuando sea viable; no usar autoevaluación del generador como aceptación única. Informe enlaza fragmento y prueba, no una nota arbitraria sin evidencia.

## Evidencia mínima por ejecución

Versión/hashes de app/memoria/proveedor/corpus/oráculos; split/caso/repetición/variante/orden; modelo/digest/parámetros/semilla o desconocido; contexto enviado y sources, UUID de fixture mapeado, respuesta original, estadoHTTP/errores/truncamiento, tiempos de pared y métricas del motor. Almacenar originales antes de evaluar o reintentar. Nunca registrar tokenHTTP, credenciales o entrada personal; este corpus y sus trazas son exclusivamente sintéticos.

Conteos por criterio y familia con denominador visible, fallos incluidos; latencia mediana/rango/n y tokens locales por variante, incluyendo reintentos. NoP95con muestra pequeña ni porcentajes generales derivados de cinco respuestas. Reportar calentamiento/carga como incertidumbre, no mejora del software. CuotaCodexde cuenta y ahorro de caracteres se miden aparte; no se calculan a partir de tokensOllama.

## Reintento/verificador futuro

Ensayar un solo verificador de extensión como candidato separado: fallo automático informa causa, máximo un reintento y ambas salidas/tiempos se conservan. No truncar o rellenar texto para aparentar cumplimiento. Si el reintento daña contenido o no mejora coste/utilidad, rechazarlo. No activar reintentos generales sobre cualquier respuesta. Al volver a generar se cuenta otra llamada y se respeta presupuesto.

## Cierre de diseño y siguiente entrega

Diseño cerrado al validar reparto/oráculos/hashes, ausencia de llamadas y criterios previos. No equivale a aceptación semántica del corpus ni batería ejecutada. Siguiente entrega: runner simulado y verificador de extensión, después ejecución del piloto únicamente con límites y condiciones registrados. No cambiar producción por terminar este documento. Promover candidato solo si no añade fallos críticos en reserva y demuestra beneficio concreto sin pérdida de utilidad en lo evaluado; nunca afirmar equivalencia general con n pequeño.
