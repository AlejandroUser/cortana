# Piloto local de Engram Cloud

Verificado el 18 de noviembre de 2026 con Engram 3.7.2 y PostgreSQL portátil. El servidor y PostgreSQL escucharon en loopback y se detuvieron al final. Se usaron dos almacenes SQLite aislados y dos notas ficticias. El modo de prueba local de Engram prescinde de autenticación y se limita a loopback.

El cliente A exportó dos decisiones del proyecto cortana-piloto. El cliente B las importó con sync --cloud --import --project cortana-piloto. La búsqueda del identificador PILOTO-ENGRAM-42 devolvió una sola decisión. La salida selectiva tuvo 223 caracteres, frente a 376 del contexto completo de ese proyecto. Son longitudes de salida de la CLI, no una medición de tokens de un modelo. Tras detener el servidor, el cliente B pudo consultar la copia local. El servidor devolvió 403 al intento de sincronizar un proyecto fuera de la lista permitida.

Los binarios y datos sintéticos quedaron en .local/engram-piloto. No hubo despliegue remoto ni conexión MCP con Codex o Antigravity. Para verificar el uso real, el siguiente piloto requiere un servidor privado autenticado, dos clientes, revocación comprobada y una comparación de tareas equivalentes con conteos del proveedor.

[Inicio rápido oficial](https://github.com/Gentleman-Programming/engram/blob/main/docs/engram-cloud/quickstart.md)

## Acceso privado y costes

Prueba local del 18 de noviembre de 2026. Engram 3.7.2, PostgreSQL y un proxy HTTPS de loopback con certificado de prueba. El endpoint real de sincronización devolvió 401 con token ausente o incorrecto, 200 con token correcto para el proyecto autorizado y 403 para otro proyecto con el mismo token. Los servidores de prueba se detuvieron. Este ensayo comprueba el control de acceso de la API. La conexión con los agentes y la revocación individual quedan pendientes.

Engram Cloud es autoalojado y de código abierto. El PC actual y el plan Personal de Tailscale permiten evaluar sincronización privada sin contratar un VPS. Un VPS independiente solo se justifica si se necesita sincronización mientras el PC duerme. Como referencia, DigitalOcean publica USD 6/mes para 1 GiB y USD 12/mes para 2 GiB antes de extras. Son precios de referencia; falta medir el uso de memoria del conjunto Engram y PostgreSQL.

[Engram](https://engram.gentlemanprogramming.com/engram-cloud/self-hosting/) · [Tailscale Personal](https://tailscale.com/docs/account/manage-plans/free-plans-discounts) · [Precios de DigitalOcean](https://www.digitalocean.com/pricing/droplets)
