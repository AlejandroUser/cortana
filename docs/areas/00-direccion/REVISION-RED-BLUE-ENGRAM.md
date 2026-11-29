# Red, Blue y memoria técnica compartida

Revisión del 18 de noviembre de 2026.

Antigravity comparó SigmaHQ, pySigma y Chainsaw. Cortana ya utiliza pySigma. La siguiente mejora es agregar casos normales parecidos a los que generan alertas, junto con casos incompletos. Registrar por versión la cobertura, las omisiones y las falsas alertas. Chainsaw queda como candidato para contrastar reglas sobre archivos de eventos ficticios. Las reglas candidatas se revisan antes de usarse en el panel. [Sigma](https://github.com/SigmaHQ/sigma) · [pySigma](https://github.com/SigmaHQ/pySigma) · [Chainsaw](https://github.com/WithSecureOpenSource/chainsaw)

La regresión local pasó 12 de 12 casos con dos alertas esperadas, cuatro controles benignos y seis entradas indeterminadas. También pasaron la suite Python y las tres pruebas de integración Blue.

En la descripción del video, el autor ubica el diseño de defensa en profundidad en 8:27 y la autenticación en 16:01. Se cotejó esa descripción con la guía del repositorio. Engram conserva SQLite como origen local y admite sincronización explícita por proyecto hacia un servidor propio con PostgreSQL. La documentación advierte que los campos compartidos pueden contener información sensible. [Video](https://www.youtube.com/watch?v=JPZkbGgJNUQ&t=507s) · [Arquitectura de sincronización](https://github.com/Gentleman-Programming/engram/blob/main/docs/codebase/sync-and-cloud.md)

Propuesta de piloto. Crear un proyecto técnico de prueba con decisiones revisadas, referencias públicas y resultados sintéticos. Verificar alta y revocación de un cliente, acceso limitado al proyecto autorizado, continuidad local si cae el servidor y comportamiento de eliminación en cada réplica antes de incorporar material técnico real. La memoria personal de Cortana y la telemetría de Defender se gestionan localmente. Piloto sin instalación ni sincronización activada.
