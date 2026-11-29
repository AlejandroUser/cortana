# Navegación y Hoy · 2026-11-20

Partida SHA256: index.html 9E20C1A85BC4E209ACC51B08B57F41F9D27251F1D0229465B0DFBE4042F6DE8F; workspace.js 953BF7F140853972C97CC3146B01D42E44245C946B8949929353F66A3EB67DC3; workspace.css 3EECA6393A7DD72BB9C798DACCFA7DAF149C249E810ED2F0D89914C3F8C87601. Encargo prioridad 1 de referentes; no voz, backend ni reinicio habitual. Implementación y verificación en curso.

## Cambios entregados para revisión

- index.html conserva seis destinos y formularios existentes: Hoy, Agenda, Conversación y Biblioteca directos; Memoria/Seguridad dentro de Más en móvil. Escritorio conserva todos visibles. Defender mantiene su acceso desde Seguridad. Botón Más tiene aria-expanded/controls, identifica Memoria/Seguridad activa y Escape devuelve foco. Cambiar espacio cierra Más y conserva los nodos/borradores.
- Hoy pone estudio y próximas actividades antes de herramientas/sensor; Capturar idea conserva su capacidad/estado y queda después del resumen. Herramientas de estudio se pliega en details. El resumen y todos los controles/código de voz permanecen presentes sin cambios de comportamiento ni parámetros. Identidad, retrato, contraste, seguridad y tokens existentes conservados.
- workspace.css añade reglas móviles hasta 700 px con cinco columnas minmax(0,1fr), Más desplegable, controles de 48 px de alto y espacios de 320/390 dentro del mismo breakpoint. No se afirman medidas reales calculadas ni ausencia de overflow sin navegador.

## Verificación y limitaciones observadas

Sintaxis workspace.js aprobada. `node --test docs/areas/03-interfaz/verificar-nav-hoy.cjs` → 2/2 en árbol final: Más/Escape/foco, seis destinos/aria-current, borrador de conversación/memoria conservados y estructura CSS/HTML. DOM simulado; regla responsive incluye 320/390 y escritorio fuera, pero no equivale a probar render, teclado real, contraste medido ni Android físico. Ninguna captura visual aceptada disponible.

Se intentó navegador con servidor efímero de Dirección (SQLite en memoria/motor sintético, sin --real), detenido después. El navegador disponible no accedió a 127.0.0.1:53305 (timeout). Intento de fixture portable data: rechazado explícitamente por política de navegador; no se eludió mediante otras superficies o protocolos. Pendiente exacto: Dirección debe abrir demo alcanzable en navegador autorizado y comprobar 320×844, 390×844 y 1366×768, Más con teclado/Escape, contraste y borrador al recorrer vistas. No usar la instancia habitual para fixtures sin coordinación.

Se creó preparar-fixture-nav.cjs y fixture-nav-hoy.html solo como artefactos sintéticos de ensayo (HTML/CSS y Workspace con fetch falso, sin red/voz); no se incluyen en public ni se sirven como producto. La generación no acredita ejecución visual; regenerar fixture al cambiar fuente.

Verificación integrada `node scripts/verificar.cjs`: primer intento sandbox falla conexiones EACCES a loopback y se interrumpe. Repetición con escalación aprobada: informe `.local/verification/2026-11-21T02-03-01-496Z.json`, core OK, Python OK, extended FALLA en `docs/areas/00-direccion/evaluacion-v1/runner.test.cjs:30`, «plazos global y por intento impiden continuación», esperado1/observado0. No se modifican runner ni pruebas de otra área, no se atribuye causa sin diagnóstico. Fuente estable según informe; después se ajustó orden de captura/CSS y se repitió la prueba focal, no toda suite. Fecha del trabajo: 20 de noviembre Bogotá; ID de informe usa UTC21.

## Huella final SHA256

| Archivo | Hash |
|---|---|
| public/index.html | 9D04C056557002B6EC3601F4668FB7690BE0A496D49F91E0E4F80F73A2F07ADD |
| public/workspace.js | 60831B4A5F713689E6CADDDABE3DE79C4000158B56B34BC10DE351C702447A87 |
| public/workspace.css | A2AEE584AC38A54B74C85EE05B18B8CBF4744A3163EAE8F3AEF55093394DBEDC |

## Logros

Navegación compacta y Hoy menos denso implementados de forma reversible en tres archivos, sin recrear formularios ni cambiar voz/backend. Prueba focal aprobada; fallo integrado y bloqueo visual documentados.

## Desafíos

Aceptación pendiente: observación real de los tamaños/teclado/borradores y diagnóstico del runner por Dirección/Calidad. No reiniciada instancia habitual ni ejecutado modelo, datos personales o cuentas. No afirmar entrega visual verificada ni integración aprobada.

Dirección · 2026-11-20. Edge renderizó 1366×768, 390×844 y 320×844 con servidor aislado. Se verificaron seis destinos, borrador de chat, persistencia de contraste, Enter/Tab/Escape en Más y ausencia de desbordamiento horizontal. Se amplió la columna de Conversación por el corte visible a 320 px. Android físico pendiente.
