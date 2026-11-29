# AG-01 · Resultado de la primera base de especialistas

2026-11-16. Solicitud: continuar Cortana con una cabeza coordinadora y especialistas de código y ciberseguridad.

Implementado prototipo separado del servidor, con dos perfiles secuenciales, motor intercambiable, validación estricta de informes, evidencia literal y estados de fallo. Ningún perfil ejecuta herramientas, modifica archivos o consulta memoria. No se crearon chats de desarrollo nuevos, subagentes de Codex, cuentas o dependencias. No hubo reinicio habitual.

## Comprobaciones realizadas

- `node --test docs/areas/00-direccion/agentes/coordinador.test.cjs`: 6/6 aprobadas.
- `node --test tests/*.test.cjs docs/areas/00-direccion/agentes/coordinador.test.cjs`: 169/169 aprobadas, cero fallos/omisiones. Esta selección no incluye todos los ensayos adicionales de laboratorio/UI usados en CIR-01; no equivale a repetir sus 190 pruebas.
- `node --check` sobre coordinador y ensayo: correcto.
- Ensayo real mediante `node docs/areas/00-direccion/agentes/probar.cjs`, con adaptador Ollama habitual y programa ficticio fijo: ambos perfiles devolvieron estado `sin_informe_valido`, sin resultados aceptados, cero cambios aplicados y cero pruebas del código analizado ejecutadas. No se demuestra mejora de revisión o seguridad.
- Primer intento restringido por sockets del entorno; se repitió con acceso local autorizado. El segundo intento también terminó sin informes válidos. La salida agregada no registra la causa específica de rechazo; no permite distinguir concluyentemente timeout, fallo del proveedor o formato. No se guardaron respuestas brutas, conversaciones ni datos personales.
- Verificación de archivos creados y registros actualizados por lectura. No se hizo prueba de interfaz: esta capacidad todavía no tiene interfaz ni ruta HTTP.

## Decisión técnica y límites

No integrar/activar este prototipo en la aplicación habitual mientras no produzca informes válidos con rendimiento y calidad medidos. La coordinación sintética está comprobada; la calidad real de los especialistas no está aceptada. Una cita literal no valida la interpretación ni elimina las alucinaciones. Dos perfiles del mismo modelo no equivalen a dos expertos independientes ni entrenan el modelo.

Siguiente incremento propuesto: códigos de error no sensibles y medición por etapa para diagnosticar el rechazo; probar un solo especialista y una entrada más corta, ajustar salida estructurada y evaluar corpus con casos correctos y defectuosos. Después, coordinar integración y protección contra encargos duplicados GD-01. No ampliar permisos ni instalar modelos por este resultado.
