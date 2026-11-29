# Mejoras del brief NEXUS aplicadas a Cortana

Fecha: 2026-11-16. Usuario autoriza incorporar lo necesario después de revisar el brief. Cortana conserva su nombre y backend; se aplican mejoras compatibles con el producto actual. Skills utilizadas: cortana-diseno-visual y cortana-verificar. Las capacidades nativas del navegador y dependencias ya existentes cubrieron esta entrega.

## Cambios activos

Paleta de comandos Ctrl+K con búsqueda independiente de acentos, seis acciones de navegación, flechas/Tab/Enter y cierre Escape. Modal nativo con foco y retorno al disparador. Abre vistas o formulario existente conservando borrador; no ejecuta terminal, no guarda datos y no envía a Google por abrir una opción.

Detalle de actividad desde Hoy: consulta el registro local actualizado y muestra fecha/hora Bogotá, estado local y alcance del aviso, distinguiendo Google configurado de evento enviado o recibido. Consulta tardía se descarta si se cierra el detalle. Conserva formularios de otras vistas. Incluye carga/error y enlace para abrir Agenda.

Sistema de tokens en workspace.css: fondo, superficies, texto, colores semánticos, espaciado y radios; acento cian inspirado en brief. Modo de contraste seleccionable y preferencia visual local, sin almacenar contenido personal. Controles de foco y reducción de movimiento conservados. Tres pruebas de interacción de la paleta añadidas al manifiesto. Recurso commands.js servido por la lista permitida del backend.

## Evidencia

Core: 173 aprobadas; Python: 6 aprobadas, informe .local/verification/2026-11-17T02-43-13-783Z.json. En ese intento extended aprobó 126/127: fallo de temporización en evaluacion-v1/runner.test.cjs (esperaba una invocación, observó cero bajo deadline de 30 ms). Runner aislado aprobó 8/8 y extended completo aprobó 127/127 al repetir, informe .local/verification/2026-11-17T02-43-51-155Z.json. No se modificó el runner ni se descartó su fallo. Total por grupos aprobados 306; existe fragilidad temporal pendiente, no una garantía de determinismo del ejecutor.

scripts/contraste-ui.cjs mide seis pares seleccionados de tokens raíz vigentes: texto principal 15.64:1; texto secundario 7.26:1; acento 10.34:1; borde sobre fondo 4.27:1; aviso 10.23:1; error 6.95:1. Todos superan los mínimos declarados de 4.5 para texto y 3 para borde. El comprobador considera la última declaración raíz, no toma los valores del modo de contraste. No cubre todos los colores calculados, overlays, botones ni toda WCAG AA.

Navegador real: Ctrl+K abre paleta; «conversacion» + Enter abre Conversación; Escape cierra y devuelve foco al botón; borrador sintético conservado y retirado sin enviar. Detalle de actividad leído, sin editar datos. Contraste alterna aria-pressed y se devolvió al modo normal. Revisados 1280x900 y 390x844; modal y documento sin desbordamiento horizontal. Estado sin resultados visible. Viewport restaurado. Captura UI-NEXUS-02-comandos.jpg, sin secretos. No se enviaron eventos a Google ni se inició modelo/laboratorio.

La activación sí reinició el servidor y publicó los recursos, pero su comprobación de conservación de filas de agenda falló por conteo variable. Comprobación posterior: todos los almacenes revisados con integrity=true; motor listo y agenda disponible. Usuario confirmó explícitamente que estaba probando/cambiando la agenda durante la actualización. No afirmar conservación transaccional de un conjunto de datos que el usuario estaba modificando ni repetir el reinicio solo para mejorar la evidencia.

## Pendientes y límites

Evaluar apariencia con el usuario; revisar lector de pantalla, contraste calculado completo y escalado de Windows en hardware real. Estabilizar pruebas temporales del simulador en encargo acotado. Vista semanal de agenda y sincronización de bajas/completado siguen pendientes; aviso Android real sin certificar. Historial persistente, adjuntos, selector de modelo, telemetría, editor y terminal requieren contratos e implementación propios: no se presentan como disponibles. React/Tauri u otras librerías se evalúan si hay necesidad demostrada de distribución de escritorio; no son requisito para estas mejoras.
