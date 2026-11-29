# Propuestas de desarrollo para Cortana

22 de noviembre de 2026 · Propuestas para elegir antes de implementar.

## Estado comprobado

- Cortana habitual responde, Ollama figura listo y la transmisión progresiva está habilitada. Groq figura deshabilitado en la instancia consultada. Falta una consulta pública completa, con borrador, aprobación y resultado atribuido, para cerrar su validación.
- El módulo de rutas Defender de CT-02 pasó pruebas locales. El registro de coordinación aún muestra la especificación sin entrega vinculada a una revisión Git aprobada. El árbol local reportó 341 entradas de estado; ese conteo incluye cambios ajenos a CT-02.
- La etapa 3 de Defender tiene evidencia offline del EVTX. Queda pendiente EICAR en una VM aislada tras habilitar SVM. La protección física y una copia externa del PC son trabajos independientes.
- Hay evidencia previa de consulta NotebookLM y guardado en Biblioteca. El registro todavía exige cerrar una prueba reciente de creación, importación de fuentes y recuperación de citas en Android.

## A. Base estable y segura

**Objetivo.** Poder integrar cambios de Codex y Antigravity sin mezclar trabajo ni perder capacidad de volver atrás.

**Prototipo.** Entrega CT-02 con diff de Defender acotado, pruebas de contrato y una ficha que relaciona revisión, evidencias, observaciones y reversión. Después, inventario de dependencias y de puntos de entrada sensibles.

**Aceptación.** Git permite reconstruir de forma aislada la entrega. Se mantienen autorización, manejo de errores y acceso desde Android. Todas las suites correspondientes pasan y el resultado puede vincularse a una revisión específica. Dirección revisa los resultados de Seguridad y Código antes de integrar. [Git worktree](https://git-scm.com/docs/git-worktree) · [OWASP ASVS](https://asvs.owasp.org/)

## B. Estudio de principio a fin

**Objetivo.** Completar una sesión útil desde el móvil y dejar listo el siguiente repaso.

**Prototipo.** Pantalla «Continuar estudio». Ejemplo ficticio de filtros RC: pregunta → fuentes → cuaderno → respuesta citada → nota en Biblioteca → borrador de repaso. Cada paso muestra lo que puede retomar y qué requiere confirmación.

**Aceptación.** En PC y Android completar una sesión desde el inicio y reanudar una interrumpida. Comprobar que el cuaderno contiene las fuentes esperadas, el resultado tiene citas y reintentar una acción no crea dos notas o repasos. Separar borrador de envío real a Calendar. UX y UI revisan la navegación y Calidad comprueba la evidencia.

## C. Velocidad y uso de modelos

**Objetivo.** Reducir la espera y el contexto cuando una tarea lo permita, manteniendo calidad y control del usuario.

**Prototipo.** Banco de consultas ficticias con ruta local o externa, tiempos, estado final y tokens reales si el proveedor los devuelve. Comenzar por un caso de conversación, uno de estudio y uno técnico; comparar con servidor frío y caliente y registrar errores. La interfaz indica cuándo aparece la primera respuesta y el proveedor que la generó.

**Aceptación.** Comparar casos equivalentes con el mismo modelo y configuración en PC y Android. Medir mediana y percentil 95 con tamaño de muestra indicado, tiempo hasta primer texto y respuesta completa, latencia de interacción, tokens y correcciones. Validar clasificación de matemáticas y una consulta Groq autorizada. Acordar metas numéricas después de medir la línea base. [API de Ollama](https://docs.ollama.com/api/chat) · [Web Vitals](https://web.dev/articles/vitals)

## D. Interfaz orientada a tareas

**Objetivo.** Hacer visible lo que Cortana puede hacer, el estado de cada herramienta y el siguiente paso.

**Prototipos de diseño.** En escritorio, explorar una barra lateral con iconos y una vista «Hoy» con acciones concretas y acceso a Defender. En Android, conservar navegación inferior y panel de herramientas, con una tarjeta de tarea reanudable. Comparar una variante centrada en «Continuar estudio» con otra centrada en «Actividad y conexiones». El mapa sirve para inspeccionar integraciones. Probar contraste persistente, teclado, escalado y movimiento reducido en las dos variantes.

**Aceptación.** Completar tres recorridos en PC y Android: abrir un estudio, retomar un borrador y reconocer una conexión con problemas. Comparar pasos, errores y comprensión, y revisar contraste, foco, tamaño de objetivos y movimiento. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Secuencia recomendada para decidir

A con alcance corto, luego B como primera mejora de uso diario. Capturar línea base de C durante B. Aplicar los hallazgos de D al flujo de estudio y ampliar el diseño cuando los recorridos funcionen. El laboratorio EICAR, la activación de controles físicos y el respaldo externo siguen su ruta en Defender. Apoyarse en Neon para contratos y construcción y reservar las cuatro revisiones para el cambio exacto, con comprobaciones automáticas donde haya evidencia repetible. [Subagentes de Antigravity](https://antigravity.google/docs/subagents/)

## Propuesta A · primera entrega

La base reconstruida antes de CT-02 quedó en cortana/base-propuesta-a (d6cac8f). El candidato aislado es cortana/propuesta-a (1d6cf30). Los 2 archivos del diff son src/app.cjs y src/defender-routes.cjs. La revisión verificó origen y token antes del despacho, validación JSON, respuestas HTTP y confirmación de escaneo. El cambio de ciclo de vida inicia las consultas de Gmail cuando el servidor escucha y cancela su intervalo al cerrar. Sonnet revisó el mismo diff y Dirección comprobó el orden de autorización.

Core, extended y Python pasaron en ambos commits con huella estable. Se volvió temporalmente a la base en el worktree aislado, se verificaron las tres suites y se regresó al candidato limpio. También se verificó carga EML en navegador de escritorio y vista de 390 px. Se usaron las dependencias Node del lockfile y los paquetes locales de pruebas de Python, Sigma y Bandit. El historial original no contenía el estado previo exacto de Defender; la base restaura su comportamiento conocido antes de la extracción y mantiene el resto de los archivos seleccionados. La prueba de reversión es de código, sin operar sobre datos reales. Los dictámenes de UX y UI y el despliegue en la instancia habitual quedan pendientes.

### Cierre de CT-02

UX e interfaz se verificaron con revisión EML en Edge a 1280 y 390 px. Dirección aprobó 1d6cf30 con los cuatro dictámenes vigentes. La instancia habitual se reinició con idéntica configuración, incluido Groq desactivado, tras verificar que los dos archivos coincidían con el candidato. Respondieron Gmail, el análisis de EML ficticio y el estado de Windows. Un intento sin token devolvió 403. Se inició la pasarela móvil privada existente y devolvió 401 sin sesión. La comprobación móvil de esta entrega usó navegador y pasarela; no se realizó una sesión nueva desde el teléfono físico.
