# Optimización del trabajo de desarrollo

2026-11-16. Usuario pide investigar e implementar recursos para reservar Codex a lo complicado y reducir consumo sin perder calidad. No se compran servicios, conectan cuentas ni cambian permisos o configuración global.

## Aplicado

- `scripts/verificar.cjs`: ejecutor determinista core/extended/python, grupos explícitos, sin shell, límite de tiempo/salida, salida completa e informe JSON en `.local/verification`. No interpreta un fallo como aprobado. Manifiesto ampliado preserva suites actuales; no ejecuta copias históricas ni scripts de evaluación con modelos. No reemplaza revisiones semánticas o navegador.
- Comando desde Cortana: `node scripts/verificar.cjs`; focalizados: añadir core, extended o python. Scripts npm equivalentes preparados, pero npm no está en PATH de esta terminal: intento falló antes de ejecutar pruebas. Node directo pasó.
- Skill de proyecto `.agents/skills/cortana-verificar/SKILL.md` en la raíz Mecatrónica: lectura selectiva, evidencia guardada, verificaciones focalizadas y escalamiento. Validada con quick_validate.py; no se afirma que un chat ya abierto la haya descubierto automáticamente. Puede consultarse por ruta; comprobar selector al abrir trabajo posterior.
- Verificación real: core173/173 + extended75/75 =248 Node; Python6/6. Tres pruebas del ejecutor comprueban salida7, timeout y límite de salida. Informe `.local/verification/2026-11-16T19-11-43-188Z.json`; sin API/Ollama ni reinicio de Cortana. El tiempo de esa ejecución completa fue aproximadamente8,5s, no una estimación de ahorro de cuota.

## Investigación y elección

| Recurso | Uso y decisión | Estado / límite |
|---|---|---|
| Node test + unittest | Primera línea determinista; resumen fuera del modelo | Aplicado reutilizando suites; Python depende del entorno existente y pySigma local |
| Skill propia | Procedimiento corto con referencias bajo demanda | Creada y validada; instrucciones no ejecutan trabajo por sí mismas |
| Ollama existente | Futuro borrador pequeño con entrada acotada y revisión | qwen3:4b-instruct disponible; AG-03 insuficiente para revisión autónoma, sin llamadas nuevas en esta entrega |
| Aider + Ollama | Piloto posterior de edición en copia aislada, con pruebas | Compatibilidad documentada; no instalado, no autorizado para autoaplicar por su evaluación |
| Continue + Ollama | Alternativa si el usuario prefiere trabajar en VS Code | VS Code detectado; no instalar simultáneamente ambos frentes antes de medir utilidad |
| Biome | Candidato para lint/formato de JS/CSS; introducir en modo diagnóstico primero | No instalado ni autoformateado masivo; reglas y versión deben fijarse antes del piloto |
| Antigravity | Proveedor alternativo para módulo independiente | Cuotas según plan; acceso del usuario y beneficio no comprobados, no conectado |
| GitHub / CI | Pruebas por PR tras establecer repositorio y remoto | Plugin GitHub ya instalado según catálogo; eso no prueba autorización de un repositorio. Copia local sin Git; ninguna publicación |
| Más plugins/agentes Codex | Solo si resuelven una capacidad concreta | No se añaden por cantidad; trasladar tarea a otro chat Codex no debe tratarse como ahorro probado |

Hardware observado sin consultar datos personales: Win32_ComputerSystem reporta16.505.688.064 bytes (~15,4GiB) y Win32_VideoController AMD Radeon(TM) Graphics; AdapterRAM512MiB no demuestra VRAM dedicada disponible. No elegir un modelo grande ni prometer velocidad por ese dato. No se descargaron modelos.

## Enrutamiento de trabajo desde ahora

1. Determinista: búsquedas por ruta con rg, suites y analizadores existentes, informes locales. Codex recibe resultado y fallos relevantes; evitar volcar todos los logs al chat.
2. Bajo riesgo: una propuesta local de documentación o transformación mecánica con máximo un conjunto de archivos. Hasta demostrar calidad, revisión humana/Codex antes de aplicar. No usar un modelo local para declararse aprobado ni resolver seguridad por votación de agentes.
3. Alto riesgo: arquitectura, autenticación, privacidad/memoria, recuperación, Blue/Red y cambios transversales quedan en Codex con pruebas. Si no hay cuota, se encolan.
4. Elegir un chat responsable por entrega; consultar otros solo ante dependencia concreta. No repetir suite completa tras éxito salvo cambio o incertidumbre nueva. No cambiar modelo, razonamiento, automatizaciones o permisos de la cuenta en esta entrega.

Formato mínimo de encargo: objetivo observable; archivos permitidos; contrato relevante; prueba de aceptación; límite de llamadas/tiempo acordado; resultado y retrabajo. No enviar historial completo ni bases personales. Empezar a medir duración y retrabajo por tarea; cuota solo desde medición real del producto, no inferida por número de mensajes.

## Fuentes primarias consultadas

- [OpenAI: uso y formas de extender límites](https://learn.chatgpt.com/docs/pricing#what-can-i-do-to-make-my-usage-limits-last-longer): influyen contexto/modelo/razonamiento/herramientas; recomienda fuentes relevantes y limitar MCP. Precios API separados de cuota de suscripción. No prometer ahorro porcentual ni tratar más chats como cuota nueva.
- [Skills](https://learn.chatgpt.com/docs/build-skills): carga progresiva; la skill completa se consulta cuando es relevante. Manual oficial actualizado guardado en05-recursos/codex-manual-cache; no es necesario leerlo entero por tarea.
- [Aider/Ollama](https://aider.chat/docs/llms/ollama.html): conexión local compatible; no acredita que nuestro modelo edite correctamente.
- [Continue/Ollama](https://docs.continue.dev/customize/model-providers/top-level/ollama): configuración de proveedor local; integración no equivale a evaluación de calidad.
- [Biome](https://biomejs.dev/introduction/language-support/): soporte de lenguajes del frontend; validar reglas antes de incorporarlas.
- [Antigravity](https://antigravity.google/docs/plans): límites y modelos dependen del plan; no se comprobaron cuotas personales.

## Costes y siguiente entrega

Esta entrega no añade suscripciones ni llamadas facturadas. Tiempo de equipo y electricidad existen, sin medición monetaria. No se promete calidad invariable: se preservan regresiones y revisión crítica, y cada herramienta nueva debe demostrar beneficio con casos independientes.

Siguiente: preparar control de versiones local con revisión de exclusiones y, después, un piloto acotado de agente local. Evitar comprar o instalar varios proveedores antes de disponer de esa base. Aider y Continue son alternativas, no requisitos acumulativos. El ejecutor no instala dependencias ni sustituye CI alojada; su timeout termina el proceso directo, no garantiza terminar todo un árbol arbitrario de procesos.

## Logros

Verificación completa reutilizable sin LLM, resultados compactos y skill local validada. Investigación contrastada con hardware y fallos AG-03; sin duplicar router o conectores.

## Desafíos

Medir ahorro real y retrabajo; incorporar Git sin datos locales; demostrar la calidad del piloto local y comprobar descubrimiento de la skill. No se modificó el calendario del auditor existente.
