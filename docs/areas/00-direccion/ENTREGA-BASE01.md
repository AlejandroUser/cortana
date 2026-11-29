# Entrega paso 1 y diseño del paso 2

16 de noviembre de2026. Alcance pedido: modelo de amenazas/inventario mínimo y diseño de batería, sin ejecutar fases siguientes. No nuevos modelos, apps, permisos, compras, cuentas, telemetría personal, generaciónIA, escaneo de vulnerabilidades o reinicio de Cortana.

## Entregado

- INVENTARIO-TECNICO-01.json: software principal observado, dos listeners de loopback y16huellas de fuentes/configuración. Windows11Pro,Node24.22.1,Python3.12.10,Ollama0.40.16,pySigma2.1.0,Bandit1.9.4. No inventario de archivos personales ni SBOM transitiva completa.
- MODELO-AMENAZAS-01.md: flujo actual, activos/propietarios, fronteras, diez escenarios y controles/pruebas existentes frente a huecos. No vulnerabilidades nuevas confirmadas. Token/CSPno son aislamientoOSni cifradoSQLite.
- evaluacion-v1/casos.json y oraculos.json:16casos,8ajuste/8reserva, cuatro familias, fixtures ficticios y criterios separados. No pasan al modelo los oráculos.
- evaluacion-v1/DISEÑO.md: comparación pareada, presupuesto local propuesto, controles automáticos/manuales, errores/reintento y promoción. Runner futuro no implementado por este diseño.
- evaluacion-v1/MANIFIESTO.json y validar-diseno.cjs: reparto/correspondencia/duplicados y hashes, constancia de no ejecución.

## Comprobaciones realizadas

Diseño16casos coherente; control negativo de consulta duplicada rechazado sin cambiar archivos;16/16fuentes esperadas coinciden con MemoryenRAM;16/16huellas del inventario coinciden al cierre. Metadatos de versión/tags consultados en Ollama por loopback, sin generación. Cero llamadasIA/APIexterna. No se ejecutó batería ni se repitió la suite278histórica al no cambiar producción. Estas comprobaciones no son278tests nuevos ni evaluación semántica independiente.

Fuente y oráculos congelados por hashes en manifiesto. Corpus creado por Dirección; revisión independiente pendiente. La reserva no es secreta ni independiente por estar en otro archivo.

## Siguiente entrega

Implementar runner con proveedor simulado: aislamiento, payload sin oráculos, presupuestos y detención. Añadir verificador acotado de extensión y prueba de fallo explícito, sin activación de reintentos en producción. Después decidir ejecución del piloto local según diseño; no desplegar colector, Blue real o RedVMpor haber terminado documentación.

## Logros

Paso1mínimo documentado y diseño paso2validado, con trazabilidad y límites explícitos. Producción/datos intactos.

## Desafíos

Privilegios/ACL/cifrado del disco/backups no verificados; aislamiento y huecos requieren pruebas futuras. Corpus sin calificación independiente y modelo aún no evaluado con estos casos.
