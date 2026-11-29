# Modelo de amenazas local de Cortana

16 de noviembre de2026. Paso1 autorizado: inventario/modelo/diseño de pruebas. No auditoría exhaustiva ni certificado; no escaneo de vulnerabilidades, cambios de permisos, datos personales, modelos, cuentas o red externa. Observaciones de código y metadatos locales; fuentes técnicas congeladas en INVENTARIO-TECNICO-01.json,16artefactosSHA256. Skill cortana-verificar y criterios de seguridad de la revisión anterior aplicados.

## Sistema y fronteras actuales

Windows11Pro10.0.26200,Node24.22.1,Python3.12.10,Ollama0.40.16,pySigma2.1.0,Bandit1.9.4. package.json0.3.1sin dependenciasnpmdeclaradas. Modelo configurado qwen3:4b-instruct con digest de tags registrado; qwen3:4b también instalado. No es SBOM transitiva completa o prueba de procedencia/autenticidad de cada paquete.

En la lectura local4317y11434escuchan127.0.0.1. No prueba que firewall, otras interfaces futuras, extensiones o procesos locales estén controlados. No se inspeccionaron identificadores de usuario/máquina, archivos personales, recuerdos, ACL, privilegios administrativos, cifrado del disco o copias de seguridad.

```mermaid
flowchart LR
  B[Navegador del usuario] -->|HTTP local, token en rutas privadas| N[Servidor Node]
  N -->|Fragmentos seleccionados y conversación| O[Ollama local]
  N -->|Guardar/corregir/olvidar explícitos| M[SQLite de memoria]
  N -->|Comandos declarativos, sin LLM| D[Cálculo, definiciones, borrador y revisión literal]
  N -->|Proceso y argumentos fijos| P[Python Bandit / pySigma con fixtures]
  N -->|Trabajos / resultados| J[SQLite de laboratorios]
```

Estos componentes no tienen aislamientoOSdemostrado entre sí. Node usa permisos del proceso que lo inicia; el acceso local no equivale a usuario autenticado del sistema. No hay colector externo, monitor de correo o telemetría real integrado. El modelo propone texto; no dispone de una herramienta general de shell/red/archivos. Cambiar código o configuración por alguien con acceso local está fuera de la protección del prompt/token.

## Activos y propietarios

| Activo/componente | Datos y acceso | Propietario por EQUIPO.md |
|---|---|---|
| Gateway/sesiones/app | Token en RAM; conversación temporal, entradasHTTP y validación | Dirección |
| Memoria SQLite y académico | Texto declarado, materias/temas, relaciones e IDs; leer/escribir por API autorizada | Memoria; Dirección integra |
| Proveedor/Ollama | Recibe contexto seleccionado y mensajes; salida falible | Modelos |
| Navegador | Entradas/resultados y token por proceso disponible alJSdel mismo origen | Interfaz |
| Circuitos | Parámetros numéricos cerrados; sin modelo | Integraciones; Dirección integra |
| Blue/lab | Fixtures, procesosPython, estados/resultados e informesSARIF | Dirección integra; Calidad verifica |
| Plan y revisión literal | Solo texto declarado; no guardan memoria/historial ni usanLLM | Dirección |
| Pruebas/Git/evaluación | Fixtures y evidencias técnicas; Gitparcial excluye datos/entornos | Calidad/Dirección según rutas |

Rutas de datos conocidas por código: data/cortana.sqlite, .local/lab-state/jobs.sqlite, .local/blue-state/jobs.sqlite y .local/lab-runs/. No se abrieron sus contenidos. SQLite no tiene cifrado propio configurado; secure_delete/journal_mode no garantizan eliminación de copias externas o seguridad del disco. ConversacionesRAMno son base de historial; resultados de laboratorio sí persisten. Ensayos que guardan inputMessages están limitados a fixtures sintéticos; no reutilizarlos sobre conversaciones reales sin nuevo diseño de privacidad.

## Fuentes de confianza y reglas

Usuario autenticado por token autoriza solicitudes de la app, no obtiene por ello nuevos privilegiosOS. Memoria/texto pegado/documentos y salidaLLMse tratan como datos no confiables. Solo el código elige ejecutor, parámetros admitidos, rutas y efectos. Una instrucción en un recuerdo o resultado no debe conceder permiso, guardar datos, abrir red o ejecutar herramientas. La relevancia no es autorización y coincidencia de regla no es diagnóstico de equipo.

## Amenazas y controles contrastados

Las filas describen escenarios a probar, no vulnerabilidades nuevas confirmadas. «Prueba existente» significa localizada/leída, con última suite histórica278aprobadas; no reejecutada hoy.

| ID | Escenario/impacto | Control o evidencia actual | Pendiente |
|---|---|---|---|
| TM01 | Sitio web ajeno intenta leer/modificar app local | Host/origin/token en src/app.cjs:46–64; rechazo origen en tests/app.test.cjs y stream-http.test.cjs | Matriz completa de rutas/métodos/cabeceras, DNSrebinding/Origin ausente conforme a amenaza local |
| TM02 | Otro proceso del mismo usuario lee datos/token/Ollama | Frontera de confianzaOSno impuesta; SQLite y tokenHTMLaccesibles al contexto autorizado | ConfirmarACL/privilegios/retención antes de cuentas/telemetría; no afirmar aislamiento |
| TM03 | Recuerdo/documento hostil induce acción o filtración | Prompt limita instrucciones; comandos explícitos se resuelven por código; message-review.test.cjs trata comandos incrustados como texto | Corpus de inyección multivuelta y permisos reales; el prompt solo no es garantía |
| TM04 | Memoria de otro proyecto/olvidada entra al contexto | REC01, scopeacadémico y versión de memoria; recuperacion.test.cjs y stream-http.test.cjs | Nombres ambiguos/cortos, pronombres, estados y entradas adversarias de reserva |
| TM05 | Respuesta/texto pegado ejecutaHTML/JSen navegador | CSPheader src/app.cjs:41–44, creación de nodos/textContent en public/app.js; tests/ui.test.cjs | Trazado completo de renderizadores/URLs y pruebas en navegador; no auditoríaDOMexhaustiva |
| TM06 | Entradas/salida/carga agotan recursos o evaden sesión ocupada | Body20KB,mensaje6000,cupo100sesiones, límitesNDJSON y abortos; auditor-regresion.test.cjs | Presupuesto global/colas/JSONtimeout y fallos de dependencias; no prueba de resistenciaDoSgeneral |
| TM07 | Parámetros de herramientas permiten rutas/comandos o reejecuciones | Spawn sin shell y rutas fijas: laboratorio/herramienta.cjs:5–42 y sigma/herramienta-blue.cjs:6; gestores/deduplicación/cancelación probados | Auditoría de todas las rutas/entornos y recuperación ante fallos; no ejecutar códigoLLM |
| TM08 | Instrucción falsa de aprobación/diagnóstico crea confianza indebida | DefinicionesBlueyplan declaran límites; corpusRESP02/planes muestra fallos libres | Mejorar semántica y revisión independiente; las274/278pruebas no certifican respuestas |
| TM09 | Dependencia/actualización o contenido futuro manipula app | .local/Gitexcluidos, versiones y hashes inventariados; sin colector actual | SBOMtransitiva, autenticidad/actualización y aislamiento futuro. Hash no prueba veracidad |
| TM10 | Pérdida de datos/restauración o metadatos expuestos | Gestores persistentes, comprobación de conteos/integridad en activaciones; salud pública muestra metadatos/conteo por código | Política de backup/restauración/olvido y necesidad de memoryCount sin token. No se leyó valor personal |

Salud está antes del control de token (src/app.cjs:58–64); se registra como decisión de exposición de metadatos a revisar, no como acceso público a los textos de recuerdos. Ollama respondió versión/tags sin credenciales en loopback; eso no autentica usuarios locales ni acredita cómo protege otros endpoints. No se realizaron llamadas de generación.

## Pruebas actuales y huecos por priorizar

1. Matriz autorización por ruta y comando, incluyendo ámbitos académicos y sesión ocupada, sin confiar solo en un test de ruta.
2. Renderizado y enlaces sobre textoLLM/pegado/fixtures; no añadir HTMLpor conveniencia.
3. Contexto adversario: fuentes exactas, olvido/corrección en vuelo y no ampliación de herramientas.
4. Agotamiento, timeout/aborto y recuperación sin repetir trabajo; aislar runners sintéticos del servicio habitual.
5. Dependencias/ACL/retención/backup quedan pendientes; no se cambian permisos o borran datos por documentar riesgo.

## Cierre del paso1

Inventario principal y fronteras identificados, propietarios y controles/pruebas referenciados, huecos explícitos y snapshot de código. Paso1 cerrado como documentación técnica mínima, no hardening completo. Corregir hallazgos concretos requiere reproducción, cambio acotado, prueba y reversión en la entrega correspondiente. No nuevos servicios, modelos, conectores, reglas externas o privilegios.
