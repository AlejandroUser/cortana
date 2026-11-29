# Backlog · Voz y Android

Actualizado: 2026-11-20. Sin fecha de entrega comprometida. Fuentes y diagnóstico: ESTADO.md de esta área.

## Comparador Dora · encargo vigente

- Implementación aislada: preparada en `src/voice/compare-dora.py`, control actual y dos variantes; no integrar ni activar por este encargo.
- Verificación: cuatro comprobaciones focalizadas aprobadas; serie cerrada con 108 WAV originales, 36 copias etiquetadas y nueve vacíos sin síntesis; fuentes antes/después coincidentes y latencia/cola medidas. Igualdad binaria de referencia falló: conservar discrepancia, no declarar equivalencia exacta. Informe en `DORA-COMPARADOR-01.md`.
- Escucha: pendiente. Cierre: CSV con dispositivo/evaluador, errores críticos, finales y calidez, comparación PC/Android; no convertir métricas acústicas en juicio de pronunciación.
- Integración: pendiente de elección explícita de Dirección, contrato de reproducción/cancelación y reversión. No cambiar configuración activa ni public/ desde este ensayo.

Los pendientes VA-02 siguientes son históricos; Dora actual se identifica por código en este encargo, no por aquella comparación Piper/STT.

## Encargo vigente VA-02 · ensayo ejecutado

| Pendiente | Estado | Criterio de cierre |
|---|---|---|
| Inventario, procedencia e instalación aislada | Completado para ensayo | Runtime/venv y modelos locales, lock con hashes, 497.420.615 bytes conservados; evidencia en VA-02.md y EVIDENCIA-VA02.json. |
| Comparar STT en señal idéntica | Ejecutado, aceptación de Dirección pendiente | Tres rondas finales por motor, errores y recursos medidos; incidencias PyAV/medición corregidas, intentos conservados. No elegir ganador con precisión crítica insuficiente. |
| Piper: síntesis y archivo | Completado técnicamente | Seis frases, fórmula y silencio con PCM/hash verificados; repeticiones con mismo texto. No equivale a voz escuchada/aprobada. |
| Escuchar sintéticos y revisar corpus/criterios | Pendiente | Escucha voluntaria documentada y revisión de errores de números/unidades; Dirección decide si ampliar voz o corpus antes de adoptar. Sin voz personal necesaria para este paso. |
| Integración local y contención Ollama | Diferido | Contratos de adaptadores/errores y ventana coordinada autorizados; pruebas con evidencia antes de integrar servidor/UI. |
| Micrófono, reproducción/interrupción y Android | Pendiente de encargo posterior | Permisos/dispositivo y matriz VA-01 realmente probados; ninguna conformidad actual. |

No hay bloqueo técnico activo tras resolver PyAV. Sí quedan límites de calidad y aceptación. VA-01 está aceptado como diseño según registros actuales de Dirección; los rótulos de revisión pendiente conservados abajo son antecedentes de su entrega inicial.

## Encargo vigente de Dirección: VA-01

**Estado: documento entregado, revisión de Dirección pendiente.** Evidencia: [VA-01.md](VA-01.md), con hashes iniciales, alcance, flujo, requisitos, restricciones y criterios futuros. Cierre de producción documental verificado por lectura; no acredita aprobación entre áreas ni funciones activas. Sin implementación, instalaciones, servicios o pruebas con dispositivos.

Pendientes concretos: Dirección revisa la especificación y acuerda autenticación/transporte; Interfaz y Modelos acuerdan captura, reproducción y límites de cancelación; Calidad prepara evidencia futura cuando se autorice implementación. Datos de Android/navegador/red pendientes sin bloquear el diseño. No se fija motor, proveedor ni fecha.

Los IDs VA01–VA05 siguientes pertenecen al backlog inicial (sin guion), no al encargo documental VA-01 de Dirección. Conservan pendientes de acuerdos/validación; la especificación ya redactada no los cierra automáticamente. En caso de ambigüedad sobre descartar respuestas y su efecto en contexto, prevalece la separación explícita de VA-01.md.

## Primer entregable propuesto

Especificación breve del flujo pulsar para hablar → revisar transcripción → enviar → leer/reproducir → interrumpir, con contrato de acceso autenticado y matriz de validación. Se propone mantener el primer uso en primer plano y con teléfono desbloqueado. No implica elegir ni instalar herramientas.

| ID | Pendiente / estado | Dependencia | Criterio de aceptación |
|---|---|---|---|
| VA01 | Precisar escenario y dispositivo · pendiente | Datos del usuario | Registrar Android, navegador, redes previstas, disponibilidad del PC y necesidad real de pantalla bloqueada; incógnitas explícitas. |
| VA02 | Diseñar acceso móvil · pendiente | Dirección técnica | Documentar alternativa de transporte cifrado y acceso privado, alta/revocación del dispositivo y expiración de sesión; rechazo previo a servir página, salud y datos sin autenticar. Mantener Ollama privado; no reutilizar el token incrustado como identidad remota. |
| VA03 | Definir voz y privacidad · pendiente | Modelos + Memoria | Adaptadores de transcripción/síntesis intercambiables, permisos y destino del audio explícitos; sin audio persistente ni contenido en logs por defecto. Borrador editable y envío deliberado, incluidos textos «recuerda:». Coste y procesamiento externo pendientes de autorización si se proponen. |
| VA04 | Definir estados y cancelación · pendiente | Dirección técnica + Interfaz | Contrato con identificador de petición y estados inactivo, capturando, transcribiendo, revisando, esperando, reproduciendo, cancelado y error. Separar parada de audio, descarte de respuesta y cancelación del motor; evitar respuesta tardía y turnos cancelados en contexto. |
| VA05 | Acordar matriz y evidencias · pendiente | Calidad | Casos siguientes con resultado esperado, dispositivo/red, observado y aprobado/fallido/no probado; textos sintéticos, sin recuerdos reales. Especificación revisada por áreas afectadas antes de implementar. |

VA01–VA05 cierran la especificación solo cuando sus acuerdos y criterios estén registrados; este diagnóstico no los marca completados. Una prueba posterior requiere encargo de implementación y coordinación técnica.

## Matriz mínima para pruebas futuras

| Frente | Casos | Resultado exigido para el primer alcance |
|---|---|---|
| Red y acceso | Sin autenticar, sesión vencida/revocada, origen no permitido; Wi-Fi previsto y, si se acuerda, datos móviles | Denegar página privada y APIs sin identidad válida, incluida salud; no filtrar recuerdos ni tokens. Validar transporte cifrado en Android y que Ollama siga inaccesible desde el teléfono. |
| Disponibilidad | PC apagado/suspendido, motor caído, pérdida de red y cambio Wi-Fi/datos durante envío | Error visible, sin reenvío automático ni duplicación de turnos/órdenes de memoria; reconexión deliberada. Medir tiempos sin prometer objetivos antes de medir. |
| Micrófono | Permiso concedido, denegado, revocado y micrófono ocupado | Captura solo tras gesto, indicador visible, liberación al terminar/cancelar; explicación y alternativa de texto cuando falla. Comprobar requisitos de permiso y contexto seguro en el navegador elegido. |
| Voz | Silencio, ruido, español con acentos, transcripción errónea y respuesta truncada | Borrador corregible sin envío automático; conservar texto como alternativa. Reproducción voluntaria y sin presentar una respuesta truncada como completa. |
| Interrupción | Cancelar en captura/transcripción/espera; detener voz y comenzar nueva entrada | Audio detenido; no se envía borrador cancelado ni se muestra/guarda un turno tardío. Comprobar aparte si el motor realmente deja de generar y si queda disponible para otra petición. |
| Ciclo Android | Bloquear pantalla durante captura, espera y reproducción; cambiar de app/pestaña, ahorro de batería y regreso | Verificar parada y liberación del micrófono cuando aplique; sin escucha/reproducción inesperada al volver. Si el navegador impide garantizarlo, registrar limitación y restringir el alcance antes de declarar aceptación. |
| Salida y privacidad | Altavoz/auriculares, cambio de salida, llamada entrante y cierre de sesión | Detener reproducción mediante control visible, evitar realimentación al micrófono y no reanudar audio privado automáticamente. Sin audio, mensajes, recuerdos o credenciales en logs de pruebas. |

No ejecutado en este encargo: pruebas de red, permisos, audio, teléfono bloqueado o cancelación. La autenticación futura no se considera resuelta por estar en la misma Wi-Fi.
