# Saludo autónomo de Cortana

La tarea de Windows **Cortana - Amanecer** está programada a diario a las 04:55, hora de Bogotá, con reactivación habilitada. Se ejecuta con la sesión del usuario abierta y permisos normales. Deja el equipo conectado a la corriente, bloquea la sesión y usa Suspender. A las 05:00 el saludo se reproduce en la salida de audio predeterminada del PC.

- La Agenda se abre en modo de solo lectura y Ollama puede priorizar hasta cinco compromisos del día. Se menciona también la próxima sesión de estudio. La agenda, el temario y los recuerdos quedan en el equipo.
- El resumen público revisa paz, seguridad y desarrollo económico en Noticias ONU y conserva hasta cinco candidatas recientes tras descartar titulares o enlaces repetidos. Incluye hasta tres movimientos de mercado de FRED y un comunicado reciente de la Reserva Federal cuando hay datos.
- Cuando la tarea dispone de `GROQ_API_KEY`, Groq recibe las candidatas públicas y devuelve un número. Cortana usa el titular y el extracto de esa opción e incorpora directamente fechas y cifras. Si el número es inválido o Groq no está disponible, usa el orden local. La fecha de publicación y la fecha de observación de mercado se pronuncian con etiquetas distintas. Los escenarios de impacto se presentan como posibles efectos sectoriales.
- Kokoro Dora genera el audio en cada ejecución. `.local/amanecer/hoy.wav` se reemplaza al completar la síntesis y permanece en el PC junto con `.local/amanecer/hoy.wav.fuentes.json`, que guarda las referencias públicas. `.local/amanecer/hoy.json` registra fase y resultado sin títulos personales ni credenciales.

La prueba desde el Programador usa compromisos ficticios y omite la reproducción. La primera prueba nocturna debe confirmar reactivación desde suspensión, sesión bloqueada y audio audible. Android requiere su propia alarma y la reproducción automática del resumen en el teléfono sigue pendiente.

Para pausar el saludo, deshabilita la tarea **Cortana - Amanecer** en el Programador de tareas. Los archivos del saludo quedan disponibles para reactivar la misma tarea.
