# Blue v1 · evidencia sintética con tres estados

2026-11-16. Extiende SIGMA-01 solo en laboratorio de Dirección; no es monitor real ni función activada en Cortana. Motor pySigma2.1.0 ya instalado, regla propia fija `politica-ficticia.yml`.

## Entrada y ámbito

`BlueEngine.analyze(record)` admite exclusivamente objeto `{logsource,data}`. logsource exacto con product/category y data exacto con EventType/Decision/Operation. Cadenas no vacías hasta256 caracteres, sin campos adicionales. Ámbito: producto cortana, categoría application y EventType policy_decision. Decision allowed/denied; Operation shell_exec/install_tool/read_fixture. No se ejecutan esas cadenas. No rutas, consultas, imports, reglas o comandos elegidos por el modelo.

Campos ausentes, tipo inválido, extra, valor desconocido o logsource fuera de alcance producen unknown con razón, no una conclusión segura. Lote entre1y12 registros; forma/tamaño de lote inválido rechaza la solicitud. La API Python solo procesa objetos ya presentes en memoria: no lee eventos de Windows, archivos personales o red. No exponerla todavía a entradas arbitrarias/no confiables sin revisar límites de transporte/entorno.

## Resultado

- `match`: regla coincide con datos completos dentro de ámbito.
- `no_match`: datos completos/admitidos sin coincidencia con esa regla.
- `unknown`: no se puede emitir una conclusión de coincidencia bajo este contrato.

Razones: rule_matched, rule_not_matched, missing_fields, invalid_fields, invalid_record, unsupported_fields, unsupported_value, out_of_scope o engine_error. Error de matching devuelve unknown/engine_error sin propagar excepción privada. Fallo de inicialización/dependencia/regla se propaga como ejecución fallida al llamador, nunca no_match.

Incluye motor/versión, SHA256 de bytes de regla usados y IDs de reglas coincidentes; provesSecurity=false en todos los casos. No copia datos del evento al resultado. La regla detecta un registro ficticio de decisión ya denegada; no demuestra infección, bloqueo real del coordinador o corrección general de permisos. no_match no significa «equipo seguro»; unknown no es una alarma de ataque.

## Campaña y proceso

`campana_blue.py` fija diez casos y oráculos fuera de BlueEngine. Emite resultados y esperado solo después de clasificar, para evaluación. `herramienta-blue.cjs` usa Python existente con script absoluto fijo, sin shell, límite20s y salida256KiB. No acepta rutas o argumentos de eventos. Solo el evento close confirma final del hijo y pipes antes de devolver resultado/error; aborto previo impide iniciar. No implica garantías sobre procesos descendientes arbitrarios, que este script no crea.

Este adaptador no llama al coordinador de agentes ni al motor de chat. No se fuerza una señal determinista dentro del formato de propuesta del LLM. Integración con CAM-01 general/HTTP/UI y persistencia requerirá contrato de evidencia tipada, revisión y datos sintéticos. La campaña fija actual demuestra el enlace Node→Python→matcher→resultado.

No nuevas instalaciones, claves, API, gasto o permisos. No activar logging de mensajes, secretos o recuerdos. Los resultados guardados son exclusivamente de fixtures sintéticos. Conservar origen/hash para reproducir; no aceptar como evidencia un simple «analizado» del modelo.

## Logros

Contrato explícito distingue límite de datos, alcance, coincidencia y fallo; evita tratar campo ausente o avería del motor como evento limpio.

## Desafíos

Perfil pequeño/fijo, sin sensor real, no optimizado para gran volumen. Faltan revisión independiente e integración tipada antes de activación habitual; no mejora acreditada del razonamiento del modelo.
