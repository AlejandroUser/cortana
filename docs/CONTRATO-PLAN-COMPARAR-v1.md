# Borrador controlado de comparación v1

2026-11-16. Dirección responsable de src/planning/comparison.cjs y ruta de chat. Comando explícito `/plan comparar`, con campos por línea Objetivo, Opciones (dos distintas separadas por punto y coma), Recursos, Protocolo, Cierre y Pendientes. Campo vacío/placeholder o pendientes no confirmados: needs_information, sin pasos. Todos completos y Pendientes:ninguno: draft de tres pasos y criterio de cierre copiado de declaración, sin ganador o umbral añadido.

No comprueba verdad, viabilidad, seguridad del protocolo ni calidad del criterio aportado por usuario. Siempre verified=false/executable=false; «borrador» no es aprobación ni permiso de ejecución/compra. No usa LLM, recuerdos o archivos. No modifica memoria, historial o campañas. Sin nuevas cuentas, APIs, modelos o acciones. Etiquetar criterio como propuesto por usuario y pedir revisión antes de ejecutar. No acepta campos repetidos/desconocidos, contenido fuera de líneas tipadas o campos>700caracteres; límite de mensaje común6000.

API /api/chat y /api/chat/stream con token/origen/capacidadstream habituales; General requerido. toolResult.tool=comparison-draft, scope=user-declared-only, status=needs_information|draft, steps/missing, contextCommitted=false,sources=[]. Sesión ocupada sigue409. Comando no crea sesiones guardadas, ejecuciones o memoria. Datos pegados se procesan como texto, no código; no guardar contraseñas ni secretos en formulario.

El fallo de planificación libre/estructurada del modelo permanece: no se publicita como resuelto por esta ruta. Promoción limitada a formulario explícito después de pruebas y lectura de borradores sintéticos.
