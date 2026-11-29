# Agenda y encargo de estudio · primera versión

Fecha: 2026-11-16. Decisiones del usuario: guardar actividades/momentos con fecha y avisar; preparar un encargo para otra IA y abrirla.

## Uso

Abre Cortana en http://127.0.0.1:4317 y recarga la página si estaba abierta. En Agenda indica título, fecha y hora de Bogotá, tipo y si quieres aviso. Para un momento pasado desactiva el aviso. También puedes escribir «recuerda: llamar mañana» o «guarda temario para examen 2030-01-02 10:00: resistencias». Esto prepara un borrador: revisa y pulsa Guardar. Las fechas relativas quedan vacías para que confirmes la fecha exacta. Las notas «recuerda: ...» sin señales de actividad mantienen la memoria habitual; «guarda ...» prepara una actividad.

Puedes editar pendientes, completarlos y eliminarlos. El límite inicial es 100 registros. Eliminar retira también el temario y la clave de deduplicación de ese registro. La memoria anterior no se migra automáticamente a actividades.

A medianoche, hora de Bogotá, las actividades ordinarias del día anterior salen de la lista activa y dejan de generar avisos locales. Se conserva su registro para reconocer reintentos. Los exámenes, momentos y sesiones de estudio permanecen disponibles para revisión. Esta limpieza se aplica a la Agenda de Cortana; el calendario de Google conserva sus eventos.

Para un examen añade temario y disponibilidad. «Preparar encargo de estudio» genera un texto con esos datos y la fecha; revísalo, cópialo y abre ChatGPT o Claude desde el enlace. Pegar y enviar quedan a cargo del usuario. No se transmite el temario mediante enlaces ni se conecta una API o cuenta. El resultado de la otra IA todavía no se importa al calendario.

## Avisos y límites

La página revisa los pendientes cada 15 segundos mientras está abierta. Puede haber retrasos por suspensión, pestañas inactivas o restricciones del navegador. Al volver muestra las actividades vencidas pendientes. El botón de permiso solicita notificaciones solo por acción del usuario; si se deniega, queda el aviso dentro de Agenda. No hay alarma con el PC apagado, servicio de Windows, correo ni calendario conectado.

La marca de aviso significa que se solicitó mostrar una notificación, no que el usuario la recibió o leyó. Una operación interrumpida entre la marca y la notificación puede impedir el aviso del navegador; la actividad permanece pendiente en pantalla. No sustituye una alarma crítica.

## Datos y comprobación

Datos locales sin cifrado propio: `.local/agenda-state/events.sqlite`, fuera de Git; incluirlos en un respaldo privado junto con los demás datos. No hay registro de contenido en logs ni llamada al modelo para guardar o preparar el encargo. La API exige el token local y conserva las restricciones de host/origen. Los guardados nuevos usan una clave de petición para evitar duplicación tras respuesta perdida. No reutilizar una clave tras eliminar expresamente el registro.

Pruebas sintéticas: conversión Bogotá, fechas inexistentes, persistencia, reintento tras vencimiento, conflicto de clave, edición, aviso único, momento pasado, encargo, autenticación/origen, borrador sin modelo y compatibilidad con notas. La prueba de interfaz simulada comprueba que el borrador no guarda y que puede corregirse una fecha rechazada. No demuestra apariencia visual ni entrega de notificaciones del sistema. No había pestaña disponible para inspección visual en esta entrega.

Referencia: [documentación de notificaciones del navegador](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API).

Verificación final: 173 pruebas core, 113 extended y 6 Python aprobadas (292 en total); cero llamadas al modelo en el ejecutor. Informe privado: .local/verification/2026-11-17T00-46-48-376Z.json. Activación: docs/areas/00-direccion/AGENDA01-activacion.json confirma agenda disponible, motor listo y conservación de filas e integridad de los almacenes revisados.
