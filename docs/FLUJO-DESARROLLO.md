# Desarrollo continuo de Cortana

Actualizado el 28 de noviembre de 2026.

Entrada → Especificación → Builder → Seguridad, UX, UI y Código → Dirección → Revisión humana cuando corresponda → Integración y despliegue autorizado.

En cambios de varios módulos o que modifiquen un contrato, aplicar [Elefante y Pez dorado](ELEFANTE-Y-PEZ-DORADO.md) antes de Builder. Dirección conserva el contexto y redacta la especificación. Un revisor independiente la recibe en una sesión nueva y comprueba que otra persona pueda implementarla y verificarla. Después de implementar se mantienen los dictámenes de la revisión Git exacta.

## Responsabilidad por rol

| Rol | Encargo | Evidencia de salida |
| --- | --- | --- |
| Especificación · GPT-6.2 Astra | Definir alcance, interfaces, casos de aceptación y restricciones | Ficha breve y rutas relevantes |
| Builder · GPT-6.2 Sol | Entregar un cambio aislado y pruebas | Diff, revisión Git y resultados |
| Seguridad | Verificar el contrato de permisos, datos y fallos | Hallazgo concreto con evidencia y veredicto |
| UX | Verificar que los estados y acciones se entienden | Resultado del recorrido o justificación de alcance |
| UI | Revisar presentación y accesibilidad visual de la revisión | Captura o comprobación PC y vista móvil cuando aplique |
| Código | Revisar comportamiento, regresiones y mantenibilidad | Hallazgo, archivo y prueba vinculada |
| Dirección · GPT-6.2 Astra | Resolver discrepancias y verificar la revisión exacta | Dictamen de integración y pendientes humanos |

Dirección consulta `node scripts/flujo-desarrollo.cjs equipo ID` para obtener los encargos pendientes y el modelo asignado a cada rol. Desde Codex, delega la implementación a GPT-6.2 Sol y las revisiones a GPT-6.1 Terra en sesiones independientes de Builder. El comando consulta el registro local. La apertura de sesiones, ejecución de pruebas y recogida de resultados corresponden al director. Si hay un rechazo, el comando devuelve el encargo a Builder. Una revisión aprobada por Dirección cierra la lista de encargos.

Una revisión de diseño es previa. La aprobación corresponde a la revisión Git que realmente se probó. Si Builder cambia de revisión, los dictámenes anteriores se conservan en el registro histórico y se deben renovar. Si un área no cambia, documenta qué verificó y por qué. Cambios de permisos, cuentas o despliegue se tratan según su autorización específica.

## Continuidad y coste

El registro SQLite de desarrollo queda en .local/flujo-desarrollo y es independiente de la memoria personal de Cortana. Escribe un resumen de hasta 1.800 caracteres por evidencia. Contiene especificaciones, entregas, dictámenes y revisión aprobada. Resume la entrega activa para retomarla sin leer chats anteriores. Las etiquetas de rol y el hash son declaraciones locales, no autenticación de los revisores ni una comprobación de que un commit existe en un remoto. El registro no ejecuta fusiones o despliegues.

```powershell
node scripts/flujo-desarrollo.cjs resumen CT-01
node scripts/flujo-desarrollo.cjs registrar CT-03 spec - definido "Objetivo, alcance y aceptación"
node scripts/flujo-desarrollo.cjs registrar CT-03 builder REVISION_GIT entregado "Archivos y resultado de pruebas"
node scripts/flujo-desarrollo.cjs registrar CT-03 seguridad REVISION_GIT aprobado "Evidencia de seguridad"
node scripts/flujo-desarrollo.cjs registrar CT-03 direccion REVISION_GIT aprobado "Dictamen de integración"
```

Los perfiles de Antigravity en .agents/agents y el adaptador scripts/entrega-gravity.cjs se conservan del piloto anterior. El flujo GPT se coordina en Codex. SQLite conserva el trabajo de cada entrega. Para el traspaso entre sesiones comparte únicamente la especificación, los archivos pertinentes y evidencia sintética.

Cada entrega mide tokens reportados y retrabajo. Usa scripts para comprobaciones deterministas y remite las decisiones de integración a Astra. Antes de afirmar ahorro, compara la misma tarea y modelo con dos niveles de contexto y comprueba que ambas salidas superan el mismo criterio. Un encargo pequeño no elimina el coste del cliente.

## Integración incremental

La copia activa se usa como referencia de trabajo. El árbol ya tiene centenares de cambios y archivos sin versionar y Git no tiene un remoto configurado. Preparar una base revisada incorporando solo código y documentos pertinentes. Excluir datos y credenciales. Después se pueden abrir worktrees por entrega y revisar un diff acotado. Cuando exista un remoto privado aprobado, aplicar comprobaciones y revisiones requeridas en la rama de integración. En el piloto se usó un repositorio local aislado para CT-01.

Orden de módulos propuesto:

1. CT-02. Separar las rutas y el ciclo de vida de Defender del servidor principal. Preservar controles de autorización y contratos.
2. Hacer lo mismo con Ojos/Notebook y Agenda cuando pasen pruebas de sus contratos y de Android.
3. Aislar adaptadores de Ollama y Groq y medir coste y calidad por tipo de consulta antes de cambiar modelos.
4. Consolidar empaquetado, activación y reversión después de revisar una base limpia.

## Recursos

- [Agent Skills de Google Antigravity](https://antigravity.google/docs/skills)
- [Subagentes personalizados de Antigravity](https://antigravity.google/docs/subagents/)
- [Engram](https://github.com/Gentleman-Programming/engram)
- [Git worktree](https://git-scm.com/docs/git-worktree)
- [Ramas protegidas en GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
