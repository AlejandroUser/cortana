# Ruta de objetivos de Cortana

Fecha: 2026-11-15. Plan de Dirección bajo delegación técnica. Rangos orientativos de planificación, no fechas de entrega acordadas ni predicción basada en velocidad medida del equipo.

## Punto de partida

Texto local y memoria explícita implementados; adaptador Ollama separado e integrado. Dirección verificó 42 pruebas tras integración. Ahora Calidad entrega QA-02 con 50/50 pruebas sintéticas e Interfaz informa corrección de respuestas tardías: son evidencias del área, pendientes de revisión final de Dirección. No sustituyen navegador, lector de pantalla ni prueba real aislada. Memoria académica, voz/móvil e integraciones tienen diseños, no funciones activas.

## Supuesto de calendario

Escenario orientativo: cuatro sesiones activas de desarrollo/revisión por semana, de aproximadamente 60–90 minutos, con PC disponible y respuesta oportuna a pruebas y autorizaciones necesarias. No representa disponibilidad confirmada del usuario ni trabajo continuo automático. Las semanas cuentan desde que se sostenga ese ritmo; con menos sesiones o bloqueos se desplazan. Una sesión puede requerir continuación; no garantiza terminar una tarea en 90 minutos. Revisar estimaciones al cerrar cada hito, especialmente tras medir motor y validar migraciones/audio.

| Ventana acumulada | Objetivo | Resultado visible esperado | Condición de cierre |
|---|---|---|---|
| Semana 1 | Cerrar base estable por texto | Conversar, recuperar texto tras fallo, continuar cortes y gestionar recuerdos sin insertar respuestas obsoletas | Revisar QA-02; regresión integrada; navegador/teclado; prueba real con SQLite temporal; separar limitaciones de lector real. Preparar aplicación reversible a instancia del usuario. |
| Semana 2 | Medir y ajustar rendimiento | Conocer tiempos reales y cuello de botella; adoptar solo optimización útil comprobada | Línea base sintética comparable, primera consulta y repeticiones calientes; errores/cortes contados; comparar un cambio sin degradar exactitud/completitud. Si no mejora, mantener configuración y documentar límite. |
| Semanas 3–4 | Organización académica mínima | Crear materia/tema, clasificar notas explícitas y consultar por ámbito | Esquema aditivo, migración/reversión en datos sintéticos, filtro estricto, corrección/olvido con integridad, interfaz y pruebas. Aplicación a datos reales solo tras revisar procedimiento y alcance. |
| Semanas 5–6 | Voz voluntaria en computador | Pulsar para hablar, revisar texto, enviar y reproducir/detener respuesta | Elegir motores compatibles, verificar privacidad/recursos; silencio, permiso denegado, errores y audio detenido. Sin escucha permanente. Si el hardware no cumple, reducir alcance o replantear motor antes de continuar. |
| Semanas 7–8 | Uso privado desde Android | Acceso autenticado por texto y, si el navegador lo permite, voz voluntaria en primer plano | Teléfono/red conocidos; transporte cifrado, alta/revocación, aislamiento de sesión y fallos de conexión probados. Ollama privado. Puede funcionar solo por texto si voz móvil no supera pruebas. |
| Semanas 9–10 | Primera integración útil | Una consulta manual a una fuente elegida, mostrando origen, fecha y errores | Caso elegido por utilidad real; permisos mínimos, proveedor evaluado, pruebas sintéticas y reales, posibilidad de desactivar. RSS es candidato de diseño, no servicio ya elegido; correo/Notion requieren su autorización. |

Las ventanas son acumuladas, no duraciones que se suman otra vez. No convertirlas en fechas contractuales. Confianza de planificación: mayor en texto, menor desde voz y Android porque no se han probado motores/dispositivo. Un bloqueo técnico puede extender cualquier ventana fuera de estos rangos.

## Resultado que buscamos

Al cerrar semanas 3–4: asistente local de estudio por texto con notas organizadas, memoria verificable y rendimiento conocido. Al cerrar la ruta completa: primera versión personal usable desde PC y teléfono, voz voluntaria donde esté validada y una integración manual. Resultado condicionado al cumplimiento de aceptación, hardware, acceso y permisos; no afirmación de funciones disponibles hoy.

No prometer exactitud total en ejercicios, respuesta en un número fijo de segundos, funcionamiento con PC apagado, voz con pantalla bloqueada, recordatorios a las 5:00, compras/envíos autónomos ni autoaprendizaje que cambie código/permisos. Repasos, agenda/resumen diario y automatización supervisada forman una fase posterior que se estima después de validar uso real. El modelo sigue siendo falible; una explicación no demuestra dominio del usuario.

## Participación y control

Dirección coordina encargos, integración y aceptación. Se necesitarán pruebas breves del usuario al cerrar hitos; disponibilidad aún por acordar. Antes de Android: versión/navegador, redes previstas y disponibilidad del PC. Antes de integraciones: elegir necesidad/fuente y completar flujo de cuentas si corresponde. Antes de cambiar recursos o consumir servicios: verificar autorización y costo. No hace falta instalar o comprar nada para terminar revisión de texto y medición inicial.

Registrar cada cierre con resultado esperado/observado, evidencia y pendientes. Ningún porcentaje global: aceptar por capacidades verificadas. Próxima acción: revisar corrección UI-01/QA-02 y cerrar aceptación por texto; después encargar métricas. Si una entrega no pasa, corregir antes de ampliar.
