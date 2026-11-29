# Cómo funciona el cerebro

Cortana no es un cerebro humano. Se diseña como la combinación de un modelo de lenguaje, contexto seleccionado, memoria externa y herramientas.

## Modelo

El modelo procesa texto convertido en tokens y genera una respuesta a partir del contexto recibido. Su entrenamiento le aporta patrones y capacidades generales; no contiene automáticamente los datos particulares de este usuario. Puede interpretar, explicar y planificar, pero también equivocarse. Guardar una nota no reentrena el modelo ni modifica sus parámetros.

## Memoria de trabajo

Es la información que se proporciona para la petición actual: instrucciones, parte de la conversación, recuerdos y resultados de herramientas. Tiene un límite. Un historial enorme no garantiza mejor recuerdo. Resumir permite continuar, pero puede perder detalles y nunca sustituye las fuentes de una decisión importante.

## Memoria a largo plazo

Es la base de datos que controlamos. Antes de responder, el coordinador busca lo relevante y se lo presenta al modelo. Así puede recuperar un tema meses después, aunque la conversación original no esté en la ventana actual. El esquema ya existe; la búsqueda y el constructor de contexto son componentes pendientes.

Ejemplo: «¿Qué debo repasar de circuitos?» exige recuperar los temas, ejercicios y errores registrados. No debe deducir que dominas un tema porque recibió una explicación.

## Control y herramientas

El modelo puede proponer «consulta el clima», pero el coordinador debe usar una conexión real y recibir el resultado. Para abrir un archivo o enviar un correo hacen falta herramientas y permisos, no solo lenguaje convincente.

## Personalidad

Se expresa mediante instrucciones estables sobre tono e iniciativa; no implica conciencia ni emociones propias. Propuesta: español claro, trato tranquilo y directo, humor discreto, breve por la mañana y paciente al estudiar. No fingir certeza ni usar culpa para presionar al usuario. No se ha adoptado como preferencia confirmada.

## Olvido

El olvido pertenece principalmente al sistema de memoria: dejar de recuperar un dato, archivarlo o eliminarlo. Son operaciones distintas. Una memoria eliminada tampoco debe permanecer en resúmenes derivados o cachés del sistema. No equivale a borrar datos del entrenamiento de un proveedor ni de los servicios originales.

## Referencia

OpenAI explica los límites del contexto y el manejo del estado de conversación: https://developers.openai.com/api/docs/guides/conversation-state . Consultado el 15 de noviembre de 2026. Es una referencia conceptual, no una selección del proveedor ni una integración activa.
