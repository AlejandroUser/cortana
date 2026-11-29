# MEM-02 · Registro de implementación

Corrección solicitada por Dirección, 2026-11-15: validar conjunto completo de versiones antes de retornos idempotentes de enable/rollback. Partida releída antes de editar: src/learning/academic.cjs SHA-256 E61838DA550C2AA470386D1BD141083C7EDEBCF2527A28227A0F29103CC001B8; comprobador SHA-256 C7910D429D2A355FC74680AB27E17DF183D7018C50E925B701F41AABED60D829. La comprobación previa no cubría v2 con versiones ajenas; resultado de Dirección 120/120 es antecedente reportado, no aceptación de esta corrección.

Corrección entregada: ambas operaciones aceptan únicamente conjuntos exactos [1] o [1,2], comprobados dentro de la transacción antes de retornar o mutar. Conjunto desconocido, incompleto o vacío → 409 ACADEMIC_SCHEMA_UNSUPPORTED. Firmas públicas sin cambios. Comprobador actualizado ejecutado con Node v24.22.1: seis grupos aprobados; añade [1,2,3], [1,3], [2], [3], [], [0,1], [0,1,2] para enable y rollback y verifica que versiones/metadatos no cambian al rechazar. Casos admitidos e idempotencia siguen cubiertos por los grupos anteriores. No se repitió suite HTTP/completa; revisión de Dirección/Calidad pendiente.

Hashes vigentes de esta corrección: src/learning/academic.cjs `A1E7541BDB894D3E32BC1932A19D8D658B84DA42FEC34AE88D12FD5F4ED030F2`; docs/areas/02-memoria/comprobar-mem02.cjs `584F653617B4949781AF60E77A939A7AC9ABA1B03D0E8240ED6870D36923113C`. Los hashes de entrega anteriores se conservan como historial. Sin acceso a base real, servicios, descargas o archivos ajenos.

2026-11-15. Encargo normativo: docs/DIRECTRICES-MEMORIA-VOZ-01.md. Solo almacenamiento; sin integración de servidor, UI o instancia habitual.

## Partida antes de editar

Raíz de rutas: C:/Users/user/Desktop/mecatronica/02-proyectos/cortana/.

| Ruta | SHA-256 inicial |
|---|---|
| src/memory.cjs | FBE1E7D88ABC810F7287128551A89228FEF466895A7B5E91BFFF1EFC7D7E14AE |
| storage/schema.sql | 0C4D61EA5BFD2662BE8BFFF5B6086761EDD329BC4866FC2EC2F34CF735209102 |
| docs/areas/02-memoria/ESTADO.md | 87E093FEFA2C225DE5084A467C27377894CD7B27C3EC3507C1F2C4BFA534A59C |
| docs/areas/02-memoria/BACKLOG.md | 904FDBC723FC92BA307192F8B52F4A9728924C7442C3DFC4E8A6D8CBC705CF18 |

Fuentes y registros releídos. src/learning/ no existía. Migraciones y comprobador propios serán archivos nuevos. No se consulta data/ ni logs personales.

## Resultado y contrato publicado

Implementadas todas las firmas MEM-02 en Memory. `enableAcademic()` devuelve `{changed,version}`; aplicar dos veces no duplica esquema ni clasificación. Constructor y esquema v1 no cambiaron. Métodos académicos previos a habilitación: status 409, code `ACADEMIC_NOT_ENABLED`; errores de dominio contienen status/code fijos sin texto del usuario.

`academicRelevant` retorna `{memoryId,subjectId,topicId,content,source}`, con límite ocho y filtro de ámbito antes de relevancia, sin respaldo global. Nombres repetidos admitidos con IDs distintos; período ausente es null. Consentimiento se representa por la invocación explícita del consumidor: no hay extracción ni escritura automática desde conversación/modelo. Dirección debe reservar llamadas de escritura a acciones explícitas y limpiar contexto tras clasificar/desclasificar además de corregir/olvidar.

Reversión adicional independiente: `memory.rollbackAcademic({confirmMetadataLoss:true})` → `{changed,version}`. Sin confirmación falla con 409 `ACADEMIC_ROLLBACK_CONFIRMATION_REQUIRED`. Elimina solo tablas/índices académicos y versión 2; no restaura archivos ni contenido. Destruye nombres y enlaces v2: consumidor debe previsualizar pérdida antes de ofrecerla sobre datos reales. No se invoca automáticamente. Versiones desconocidas bloquean migración y versiones posteriores bloquean reversión.

Corrección conserva enlace de raíz, elimina enlaces de derivados por FK y crea reemplazo en la misma transacción. Olvido conserva materias/temas y padres independientes. Se mantiene recuperación general sin ampliación y sin cambios de firma.

## Comprobación nueva · 2026-11-15

Node v24.22.1. Comando desde raíz Cortana: `node docs/areas/02-memoria/comprobar-mem02.cjs` → cinco grupos sintéticos aprobados. Cubre habilitación explícita, fallo DDL/reintento/idempotencia, preservación de filas v1, homónimos/ámbito vacío y estricto, validación básica, clasificación idempotente, exclusión de archivados, corrección con derivados de varios padres, rollback por trigger sintético, desclasificación, límite ocho, reversión/reaplicación y persistencia de enlace/olvido al reabrir. Archivo temporal creado y eliminado solo bajo esta área. Primer intento del comprobador falló por ruta relativa incorrecta; corregida y repetida satisfactoriamente.

`node --test tests/schema.test.cjs tests/app.test.cjs` → 17/17 aprobadas en revisión actual. Primer intento sandbox: 12 aprobadas y cinco HTTP bloqueadas por EACCES a 127.0.0.1; repetido con escalación autorizada, sin errores ni omisiones. No se basa aceptación en la suite histórica. Estos dos archivos de pruebas no se modificaron. No se ejecutó suite completa de otros frentes ni modelo real; Calidad mantiene QA-06 y la aceptación oficial pendiente.

## Hashes de entrega SHA-256

| Ruta relativa | Hash |
|---|---|
| src/memory.cjs | 9F407C837035C97AA8E9B084EC31839CECCAFDB5A626FD038D674DEEE4C45B82 |
| src/learning/academic.cjs | E61838DA550C2AA470386D1BD141083C7EDEBCF2527A28227A0F29103CC001B8 |
| storage/academic-v2.sql | F29797B3524B87B0BECE1F429221BB776C7AD58A8DAE55B9098ED2908939BA9D |
| storage/schema.sql (sin cambio) | 0C4D61EA5BFD2662BE8BFFF5B6086761EDD329BC4866FC2EC2F34CF735209102 |
| docs/areas/02-memoria/comprobar-mem02.cjs | C7910D429D2A355FC74680AB27E17DF183D7018C50E925B701F41AABED60D829 |

Sin bloqueo actual. Pendientes: QA-06 con casos completos de candidatos/vencidos/errores y fallos adicionales, revisión de Dirección e integración de servidor/contexto. No se abrió ni migró base habitual, reinició servicios, instaló software o consultó datos/logs personales. No se editaron archivos ajenos ni se enviaron mensajes entre chats. Errores académicos, repasos, programación y olvido masivo siguen fuera del alcance.
