---
name: zero-trust-local-ui
description: >-
  Arquitectura de seguridad para servidor local, Mobile Gateway Tailscale,
  WebView2 Desktop y Frontend SOC React+TypeScript.
---

# Skill: Frontera Zero-Trust, WebView2 y UI SOC

- Headers obligatorios en toda respuesta HTTP:
  - `X-Content-Type-Options: nosniff`
  - `Cache-Control: no-store`
  - `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`
- Validar `Host` (`127.0.0.1:<port>` o `localhost:<port>`) y `Origin` antes de cualquier ruta.
- Inyectar el token de sesión `x-cortana-token` en el `index.html` servido por loopback y nunca exponerlo en URLs ni `localStorage`.
- En `CortanaDesktop.cs` (WebView2): mantener `AreHostObjectsAllowed = false`, `IsWebMessageEnabled = false`, denegar permisos del navegador y abrir únicamente `https://` externos tras gesto del usuario.
- Verificar la UI SOC en escritorio (`1280×800`) y móvil (`390×844`) sin errores de consola ni desbordamiento horizontal.
