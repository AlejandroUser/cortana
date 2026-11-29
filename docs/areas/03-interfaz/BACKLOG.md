# Backlog · 03 Interfaz y experiencia

Actualizado: 2026-11-16. Área responsable: Interfaz; sin fechas de entrega acordadas. UI-08 ayuda de circuitos entregada para revisión; pruebas/aceptaciones previas conservan sus revisiones y límites.

| ID | Pendiente | Estado | Criterio de cierre |
|---|---|---|---|
| GD-01 | Inicio de laboratorio sin duplicados ante respuesta perdida | Entregado; 38/38 auxiliares actuales | Dirección valida flag compatible, persistencia backend y gesto de confirmación en navegador; ENTREGA-GD-01.md |
| UI-01 | Espera accesible y recuperación ante fallo | Aceptada con límites por Dirección (DIR-04 y encargo vigente); lector/zoom y aplicación habitual pendientes | Conservar evidencia de ENTREGA-UI-01.md; completar comprobaciones accesibles pendientes sin atribuirlas a simulación |
| UI-02 | Diseñar presentación progresiva, parcial y terminal | Diseño entregado en DISENO-UI-02.md; pendiente de revisión de Dirección | Acordar contrato con Modelos/Calidad, límites, historial, corte, error y accesibilidad; autorizar implementación por separado |
| UI-03 | Cliente progresivo opcional conforme contrato v1 | Aceptado e integrado según VERIFICACION-DIR08.md; lector/zoom pendientes | Conservar evidencia de Dirección; no atribuir pruebas históricas al nuevo diseño académico |
| UI-05 | Implementar cliente académico conforme HTTP v1 | Entregado; 23/23 auxiliares actuales; pendiente de Dirección/Calidad | Revisar endpoints, chat JSON/progresivo, navegador e invalidación antes de migración/activación coordinadas; ENTREGA-UI-05.md |
| UI-07 | Laboratorio v3: filtros, paginación, archivo y exportación | Implementado; 30/30 auxiliares actuales; revisión integrada pendiente | Dirección verifica demo de 23 trabajos, persistencia, descarga real y navegador; ENTREGA-UI-07.md |
| UI-09 | Lectura y navegación estrecha (antigua UI-07 inicial) | Pendiente | Verificación visual a 360 px y escritorio, zoom 200 % y teclado; controles visibles, sin pérdida de contenido y foco perceptible |
| UI-04 | Diseñar selector académico y clasificación manual | Documento entregado DISENO-UI-04.md; revisión de Dirección pendiente | Conciliar rutas/capacidad, tarjetas y ámbito estricto en JSON/progresivo con MEM-02/QA-06; implementar solo en tarea posterior |
| UI-06 | Panel laboratorio v2 por trabajos | Implementado; 27/27 auxiliares actuales; revisión integrada pendiente | Backend/navegador revisados por Dirección/Calidad, concurrencia/cancelación confirmadas; ENTREGA-UI-06.md |
| UI-08 | Ayuda acotada de circuitos por capability | Implementada; 33/33 auxiliares actuales | Revisión integrada por Dirección; ENTREGA-UI-08.md |
| UI-10 | Afinar respuestas estructuradas (antigua UI-08 inicial) | Pendiente | Listas mixtas, código, texto largo y fórmulas legibles; no ejecutar HTML del modelo |

## UI-01 · primer entregable propuesto

Nota de trazabilidad: UI-02 era inicialmente revisión de reinicio/continuación. El encargo vigente de Dirección usa ese ID para diseño progresivo; sus criterios incluyen ahora descarte de fragmentos tardíos y continuación confirmada. El reinicio global entre pestañas sigue fuera del área hasta contrato de Dirección.

Actualización del encargo: la semántica de Dirección reemplaza la propuesta inicial de reintentar en la misma sesión. La acción recupera el texto en el editor y crea una sesión nueva; el usuario revisa y envía manualmente. No se duplica la burbuja en la conversación anterior porque esta se sustituye localmente. La petición anterior no se cancela ni revierte. Los criterios iniciales siguientes se conservan como historia; para aceptación vigente usar `ENTREGA-UI-01.md` y `DIRECTRICES-01.md`.

Problema observado en `public/app.js`: el editor se vacía al enviar y un fallo deja solo un aviso, sin recuperación directa. `#activity` actualiza segundos sin semántica de estado accesible en `public/index.html`.

Resultado propuesto: distinguir espera, éxito y fallo; conservar en memoria temporal el texto fallido y ofrecer «Reintentar» sin exigir que el usuario lo copie. No persistir mensajes en disco ni añadir registros personales.

Criterios de aceptación propuestos:

1. Durante la petición hay estado ocupado programático y un anuncio accesible de inicio y fin. Los segundos siguen visibles sin anunciar cada segundo al lector de pantalla; no se muestran porcentajes ni tiempos restantes inventados.
2. Un fallo simulado conserva el texto original para reintentar. El reintento usa la sesión correspondiente y no duplica la burbuja del usuario ni permite peticiones simultáneas; no borra un borrador nuevo.
3. Al terminar o fallar se restablecen controles y estado ocupado, se conserva un foco útil y todas las acciones funcionan por teclado.
4. Una respuesta con `truncated` conserva el aviso y Continuar respuesta; el nuevo flujo no altera el guardado explícito de recuerdos.
5. Calidad documenta casos de éxito, fallo, doble activación y borrador nuevo con servidor/motor simulado y datos sintéticos. Verificación visual y de anuncios accesibles pendiente de ejecución; no usar la instancia ni datos reales del usuario sin coordinación.

Contrato propuesto: reutilizar `/api/chat` y sus campos ya consumidos (`session`, `reply`, `truncated`, `elapsedSeconds`, `sources`, `saved`) y el mensaje de error actual. No requiere inicialmente cambios de servidor. Antes de reintentar automáticamente o modificar reinicio, Dirección debe aclarar el tratamiento de peticiones cuyo resultado se perdió y del contexto ya incorporado; UI-01 propone reintento manual, no automático.

Archivos previstos para una tarea posterior autorizada: `public/index.html`, `public/app.js` y estilos si son necesarios. Pruebas en `tests/` y cambios de `src/app.cjs` pertenecen a Calidad y Dirección, respectivamente; se acuerdan antes de editar. Fuentes: código de `public/`, `docs/EQUIPO.md` y `docs/REVISION-v031.md`. Diagnóstico y límites completos en `ESTADO.md`.
