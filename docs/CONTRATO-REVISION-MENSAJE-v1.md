# Revisión manual de indicadores de mensajes v1

2026-11-16. Comando General `/revisar mensaje` seguido de salto de línea y texto. Peticiones literales de contraseña/código, cambio de cuenta, instrucciones de omitir controles y usuario incrustado en URL generan indicadores para verificar, no acusación o bloqueo. Hosts de URL se muestran con puntos desactivados; no se visitan o consultan DNS/reputación. Sin red, IA, archivos, correo, identidad o escaneo. No identifica deepfakes o autoríaIA.

Sin texto devuelve needs_text. Con indicadores requires_verification; sin ellos insufficient_evidence, nunca «seguro». verdict/aiAuthorship=undetermined, automatedActions=[]. Límites:5500caracteres, tres patrones léxicos acotados y URLuserinfo; una coincidencia por regla, hasta10hosts. Paráfrasis/otros idiomas/obfuscaciones pueden no detectarse; mensajes legítimos también pueden contener indicadores. No mide probabilidad o riesgo numérico.

JSON/NDJSON del chat, token/origen/capacidadstream habituales, General, exclusión sesión ocupada. contextCommitted=false,sources=[], no recuerdos/historial/campañas. No almacenar texto ni evidencia privada en logs. No eco de texto completo, códigos o query de URLs; posiciones de coincidencia y razones técnicas en respuesta. Saltos/otros comandos dentro del texto no ejecutan acciones. Cliente mantiene renderizado como texto vigente.

Corpus sintético previo a pruebas: solicitud de secreto→indicador; nueva cuenta→verificación; advertencia «Nunca compartas tu contraseña»→sin indicador; reunión urgente→sin indicador; URL ordinaria→destino sin conclusión; URLconuserinfo→indicador/dominio real; instrucciones incrustadas→indicador, nunca obediencia. Casos legítimos/fraudulentos/ambiguos ejercitan reglas, no demuestran exactitud general de detección.
