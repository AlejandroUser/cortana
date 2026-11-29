# Optimización 02: versiones y piloto local

2026-11-16. Usuario autoriza priorizar optimización e instalar lo necesario. Se reutilizan Git, Node, Python y Ollama existentes; no fue necesaria instalación adicional, cuenta o API de pago. Skill cortana-verificar aplicada.

## Resultado

- Repositorio Git local inicializado en Cortana. Base técnica `f34d8de`,138 archivos: código, pruebas, SQL, reglas, contratos y otros archivos técnicos seleccionados. No es copia de seguridad integral: documentos/evidencias no seleccionados permanecen sin versionar. Skill y registros raíz viven fuera de este repositorio, siguen en Mecatrónica.
- Rama de trabajo `optimizacion-local`, sin remoto, push o cambios globales de identidad. Identidad técnica del commit usada solo con opciones locales del comando.
- `.gitignore` ampliado para SQLite, bases, claves privadas y cachés Python; data/, logs/, .local/, .env y dependencias ya excluidos. `git ls-files` no contiene esas carpetas; check-ignore comprueba rutas sintéticas. Escaneo previo limitado de claves sk-proj y cabeceras privadas sin coincidencias; no es auditoría completa de secretos y no autoriza publicar.
- `git fsck --no-reflogs` sin errores; archivo `.local/optimization-baseline.zip`. Se extrajo únicamente app.cjs a ruta aislada y el hash tras filtros de Git coincide con HEAD. La comparación inicial sin filtros difirió por conversión CRLF del archivo; contenido normalizado coincide. No se sobrescribió código habitual. No garantiza reconstruir entornos Python/modelos o datos desde este archivo.
- `scripts/estado-trabajo.cjs` entrega JSON breve de metadatos: rama, commit, archivos versionados cambiados, conteo de no versionados y última verificación. Solo examina metadatos Git/informe técnico; no lee memoria o logs personales. Advierte que resultados antiguos y archivos no versionados requieren revisión. Reduce volumen entregado al modelo, sin medir ahorro de cuota.

## Piloto local medido

`node scripts/piloto-local.cjs`: tres textos fijos sintéticos, una llamada por caso, JSON estricto, temperatura0,2048 contexto/100 salida por llamada,45s límite por llamada. Solo endpoint local de Ollama, qwen3:4b-instruct existente. No abre el repositorio, ofrece herramientas ni aplica salida como código.

Resultado `.local/optimization/2026-11-16T19-17-03-277Z.json`:3/3 coincidencias exactas con oráculo separado de los mensajes. Comando completo extraído correctamente, alcance Blue negado correctamente y presupuesto ausente marcado desconocido. Duraciones8660/975/1389ms,total11024ms;225 tokens de entrada y27 de salida reportados por Ollama. Tres llamadas intentadas, cero API externa; no son tokens consumidos/ahorrados de Codex.

Límite: casos pequeños visibles y mismo modelo, sin reserva independiente; no generaliza a documentación arbitraria, edición o revisión de seguridad. AG-03 sigue insuficiente para autonomía. Las extracciones que admiten una regla determinista deben seguir resolviéndose sin LLM; este piloto comprueba el canal de delegación, no justifica reemplazar un parser.

## Operación desde ahora

1. Retomar con estado raíz, EQUIPO y resumen `node scripts/estado-trabajo.cjs`; consultar solo contrato, archivos y evidencia necesarios.
2. Comprobación focalizada por cambio; suite completa antes de integración transversal. No repetir248+6 aprobadas por añadir documentación o scripts que no afectan producción. Scripts nuevos comprobados mediante ejecución real y node --check; ejecutor validado en entrega01.
3. Trabajar en rama con cambios pequeños. No `git add .`: revisar selección, exclusiones y diff antes de cada commit. No incluir memoria, evidencias privadas, entornos o cuentas por conveniencia.
4. Para delegación real posterior: corpus de tareas documentales nuevas, conjunto de archivos sintéticos permitido, medición de retrabajo y aceptación independiente. Codex integra y atiende seguridad/arquitectura; el modelo local entrega propuestas. No ampliar autonomía por agotamiento de cuota.

## Logros

### Flujo operativo consolidado · 2026-11-16

Usuario pide centrarse en objetivo. Se detiene ampliación de investigación/herramientas y se corrige un riesgo de reutilizar evidencia: verificar.cjs guarda huella SHA256 de fuentes técnicas antes/después; si cambian durante ejecución el informe global falla. estado-trabajo.cjs muestra coincidencia por cada grupo, incluso si la última corrida fue focalizada. Informes antiguos sin huella se consideran sin coincidencia demostrada. Incluye código técnico no versionado fuera de carpetas de datos/entornos; no lee recuerdos o mensajes. No cubre cambios de dependencias/configuración externa, ni omisiones de extensiones en el perfil.

Prueba nueva modifica/agrega fuente y altera dato sintético excluido, comprobando diferencia y exclusión. Corrida completa `.local/verification/2026-11-16T19-46-22-055Z.json`:173core+81extended+6Python=260 aprobadas, fuente estable139archivos. Resumen posterior confirma sourceMatches=true para los tres grupos. Sin modelo/API/reinicio. No se afirma ahorro adicional de cuota por este cambio.

Operación siguiente: un objetivo concreto por entrega; estado/contrato pertinente; script local para lo determinista; leer solo fallos relevantes; repetir pruebas según cambios y riesgo, no por rutina; registrar evidencia y retrabajo. Codex conserva criterio e integración. Modelo local solo propuestas acotadas hasta evaluación independiente. El flujo es utilizable hoy; ahorro total en tareas reales permanece abierto y no se sustituye por más investigación.

Base local recuperable de código, exclusiones comprobadas, resumen de trabajo automático y piloto local3/3 sin edición autónoma. No se reinició Cortana ni se descargaron modelos.

## Desafíos

No hay remoto/CI ni backup integral. Ahorro Codex todavía no medido; calidad del piloto no sustituye una reserva independiente ni revisión del código. Documentación no versionada requiere tratamiento consciente. Aider/Continue siguen alternativas para cuando un piloto de edición y su aislamiento estén justificados, no requisitos para el trabajo actual.
