# API OpenAI como motor opcional futuro

2026-11-16. Usuario pregunta por incorporarla en el futuro. Viable por la interfaz de proveedor actual; esta nota no conecta cuentas, crea claves ni autoriza gasto. Cortana conserva Ollama y memoria SQLite.

Propuesta: selección explícita de motor local/remoto para un encargo. Evaluar primero un modelo remoto sobre el mismo corpus sintético congelado; comparar calidad, formato, latencia y costo real por tarea. No prometer mejora sin medición ni entrenamiento de Cortana por usar otro modelo. El modelo remoto no recibe permisos adicionales de herramientas.

Antes de conectar: elegir modelo disponible y presupuesto máximo acordado, flujo autorizado de clave en servidor (nunca chat/navegador/logs), datos que pueden salir del PC, límites de llamadas/tokens/tiempo y criterio de parada. No enviar recuerdos ni código privado por fallo del local; sin escalamiento remoto automático. No reenviar acciones inciertas a otro motor. Probar errores, cancelación y gasto en simulación antes de primera llamada autorizada.

ChatGPT y plataforma API tienen facturación separada; pueden existir beneficios promocionales según suscripción, que no deben suponerse disponibles ni equivalentes a uso ilimitado. Ver [facturación oficial](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform). Implementación futura contrastará [quickstart oficial](https://developers.openai.com/api/docs/quickstart) y tarifas/modelos vigentes al conectarla. No se elige precio o modelo ahora.

## Logros

Ruta de incorporación definida preservando proveedor intercambiable, datos locales y validación del coordinador. Sin consumir API o solicitar secretos para una posibilidad futura.

## Desafíos

Modelo, presupuesto y política de datos pendientes de acuerdo; evaluación comparativa y credenciales aún no configuradas.
