# Piloto de nube para el boletín público

El Worker prepara dos copias RSS de Noticias ONU para que Cortana pueda consultarlas cuando arranque Amanecer. La preparación está configurada a las 4:45 a. m. de Bogotá, diez minutos antes de la tarea local. Cada copia tiene la fecha de consulta y caduca en 48 horas. El endpoint solo sirve copias consultadas durante el día vigente de Bogotá.

Cortana obtiene las noticias de la nube si el piloto está configurado. Ante un fallo o una copia inválida, consulta el canal de Noticias ONU directamente. FRED, Fed y TRM continúan por el circuito habitual. Agenda, memoria, estado de Defender y audio de Dora permanecen en el PC. La tarea local es la que reproduce a las 5:00 a. m.

## Configuración del piloto

1. En la cuenta autorizada de Cloudflare, crear un namespace de Workers KV para `BRIEFING_FEEDS`. Copiar `wrangler.example.jsonc` a `wrangler.jsonc` en la misma carpeta y sustituir el marcador por el ID del namespace. El archivo de ejemplo usa `45 9 * * *` porque Cron Triggers trabaja en UTC.
2. Configurar `CORTANA_CLOUD_TOKEN` como secreto del Worker. Usar una cadena aleatoria de 32 a 128 caracteres ASCII visibles. En el entorno de la tarea de Windows configurar el mismo secreto y `CORTANA_CLOUD_URL` con el origen HTTPS del Worker, sin ruta. Evitar guardar el secreto en código, parámetros de línea de comandos o registros.
3. Tras verificar la publicación en Cloudflare, comprobar que el Worker devuelve HTTP 403 sin credencial y HTTP 200 con la credencial para una copia del día. Confirmar que dos canales vigentes son accesibles antes de la primera prueba de Amanecer. Una configuración ausente deja el circuito directo disponible.

`GET /v1/feeds/peace-and-security` y `GET /v1/feeds/economic-development` devuelven RSS de origen autorizado, `X-Cortana-Fetched-At` y `Cache-Control: private, no-store`. Reciben el secreto por `Authorization: Bearer`. El Worker usa dos consultas HTTPS fijas, bloquea redirecciones y acepta hasta 96 KiB por canal. Conserva el canal que se pudo preparar si el otro falla y registra la invocación programada como incompleta.

## Verificación

Ejecutar `node --test src/connectors/cloud-briefing/cloud-briefing.test.cjs` desde Cortana. Las cuatro pruebas simulan el planificador y KV, y cubren el cambio de día, autorización, éxito parcial y consulta directa ante fallos. Una segunda prueba preparó las dos copias con los RSS reales y el boletín de Cortana devolvió tres candidatas políticas. Falta medir el consumo de CPU en Cloudflare y confirmar la primera ejecución allí. Según Cloudflare, Workers Free concede 10 ms de CPU por disparo programado, 50 subconsultas por invocación y 128 MB de memoria. KV Free incluye 1.000 escrituras diarias a claves diferentes. KV es eventualmente consistente y la propagación puede tomar 60 segundos o más. Las dos escrituras diarias encajan en las cuotas documentadas. La CPU y la propagación requieren la prueba real. [Límites de Workers](https://developers.cloudflare.com/workers/platform/limits/) · [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [Límites de KV](https://developers.cloudflare.com/kv/platform/limits/) · [Consistencia de KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/)
