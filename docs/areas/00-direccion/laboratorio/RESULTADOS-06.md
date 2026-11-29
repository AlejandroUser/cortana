# LAB-06 · Herramienta integrada experimental

2026-11-15, Bogotá. Usuario autoriza continuar. Se integra comando literal `/laboratorio seguridad` con Bandit real y lector SARIF; contrato común docs/CONTRATO-LABORATORIO-v1.md. Implementación provisional acotada de Dirección antes de integración de área de herramientas.

Suite ejecutada: `node --test tests/*.test.cjs docs/areas/00-direccion/laboratorio/integracion.test.cjs`. 132/132 aprobadas inicialmente; primera revisión visual detectó incompatibilidad del contrato progresivo no cubierta por aserciones iniciales. Servidor corregido para emitir delta idéntico a reply y confirmar realmente el historial temporal. Tests actualizados, no se modificó parser de UI. Segunda revisión visual exitosa: dos hallazgos iniciales, cero posteriores y evidencia SARIF visibles en respuesta; ejecución observada 1,581 s, no benchmark.

Instancia demo aislada iniciada mediante demo.cjs, base :memory:, sin acceso a memoria personal. URL de esta ejecución http://127.0.0.1:50074, puede cambiar al relanzar. Se deja abierta para uso del usuario. Comando reproducible desde raíz: `node docs/areas/00-direccion/laboratorio/demo.cjs`; imprime URL. Instancia habitual no reiniciada. Función opt-in: no está activa automáticamente en otras instancias.

Pruebas cubren opt-in, token, origen, rechazo de rutas aportadas por petición, rechazo en académico, ejecución real API, chat JSON y stream sin usar modelo. No evalúan aún árbol de procesos, cancelación, todos los fallos de dependencias ni concurrencia entre servidores. Salidas en carpeta de laboratorio; no utilizar runner manual mientras herramienta trabaja. Ver límites del contrato.

Se mantiene alcance ficticio fijo. No entrenamiento del modelo ni diagnóstico autónomo del equipo. Prompt docente modificado anteriormente presente en demo; su calidad no se ha medido con lección real. Próximos pasos: revisión del área de herramientas, manejo de concurrencia/cancelación y más casos antes de activar en instancia habitual.
