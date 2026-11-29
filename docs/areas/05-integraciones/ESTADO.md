# 05 · Integraciones y herramientas

Actualizado: 2026-11-16. Estado: CIR-01 implementado e integrado según Dirección; 10/10 pruebas contractuales repetidas. Revisión visual final por Dirección pendiente. INT-01 permanece como diseño documental.

## CIR-01 · entrega del módulo determinista

Ajuste de legibilidad solicitado por Dirección: párrafos con doble salto y ramas agrupadas como lista; supuesto ahora «precisión numérica finita». Sin cambios de cálculo ni campos numéricos. Hash módulo de partida `584387D4D5589E52F33320346FA3BE4C7120CC515BF05906EFE2DC24E79440C1`; final `AED888757FDEB2AC697CF54D669321B2B7C5180B3D20F0F1D82B2ACD0AC370B6`. Pruebas existentes `tests/circuits.test.cjs` y `tests/circuits-http.test.cjs`: 10/10 sin omisiones tras repetir fuera del sandbox autorizado (primer intento HTTP bloqueado por EACCES). Se inspeccionaron aserciones de explain: unidades y ausencia de NaN/Infinity, sin dependencia de texto completo exacto. Comprobación adicional de párrafos/lista aprobada. No se modificaron tests ni se hizo revisión visual propia; la observación inicial en navegador proviene de Dirección.

Ajuste posterior solicitado por Dirección (2026-11-16): `explain` muestra corriente total en A y mA, balance de tensión en serie/corrientes en paralelo y potencia con estado numérico, y aviso de diferencias por redondeo. No cambia solve, parser ni campos numéricos. Backend integrado según comunicación de Dirección; QA en curso, no repetido aquí. Sintaxis y cuatro casos de explicación serie/paralelo con voltaje cero/no cero aprobados; 0.02 A = 20 mA y ausencia de mutaciones comprobados. Hash módulo antes: `8D1219263B95CDAFCD8A5ED3BB0D2AC19E9C9ADBED1BDF596EA05017A4C61AD0`; después: `584387D4D5589E52F33320346FA3BE4C7120CC515BF05906EFE2DC24E79440C1`. Registros releídos antes del ajuste: ESTADO `E75D3C60C4C05AEE055160C738CFFA28DAB777C6F6A1ADFCF3CC8FFA679AACD9`, BACKLOG `5A612F2403804B8976ECDB4746F9256C41ACCC080B3E5200D28A2079D99B1435`.

Origen: encargo de Dirección bajo autorización del usuario para continuar. Contrato leído: `docs/CONTRATO-CIRCUITOS-v1.md`, SHA256 `00D1C388EC742F905B6839A64A095A4535EBF0579CA079E5CE8B4A9336D65E6D`.

Partida: `src/capabilities/circuits.cjs` no existía (comprobado antes de crear). Hashes de registros leídos antes de editar: ESTADO `1E35F7EA58E83702A098D42563F1EA240115C53D5793D667A86EA5BD89AD5E72`; BACKLOG `0BFFEBD8F1B11C8D3C7ED5B43DAA4A9CAE17D4AB4753C2A767B427010CF4CA6E`. Sin divergencias observadas al releer.

Implementado únicamente `src/capabilities/circuits.cjs`: exports síncronos `solve(input)`, `parseCommand(message)` y `explain(result)`. Cálculo DC ideal serie/paralelo, validación estricta, ramas ordenadas, balances numéricos y salida con unidades hasta seis cifras significativas. Parser devuelve entrada estructurada validada o null fuera del prefijo; comandos inválidos lanzan Error con status 400. `explain` recalcula desde los datos de las ramas para no confiar en totales/textos suministrados. No imports, I/O, modelo, eval, procesos externos ni persistencia dentro del módulo.

Evidencia acotada con Node v24.22.1: `node --check` aprobado; comprobaciones por stdin con assert aprobadas para serie 5 V y 100/150 Ω (250 Ω, 0.02 A), paralelo 12 V y 100/200 Ω, parser insensible a mayúsculas/espacios, entradas inválidas (incluido array disperso), comandos con código/unidades y 16 combinaciones de límites (0/1e6 V, R mínima/máxima, 20 ramas y escala dispar). Sin NaN/Infinity en explicación y balances de potencia correctos en esas combinaciones. No se crearon ni modificaron tests: suite persistente y aceptación independiente corresponden a Calidad.

Límites: solo circuitos íntegramente serie o paralelos, fuente única ideal; sin lámparas, mixtos, montaje físico ni mediciones. No se modificó app/public/lanzador/archivos de otras áreas, ni datos personales, ni se reiniciaron servicios. Siguiente paso: Dirección conecta exports según contrato y Calidad verifica módulo e integración. La existencia del módulo no prueba activación en la instancia habitual.

## INT-01 · registro de partida

Encargo recibido de Dirección técnica: ejecutar exclusivamente INT-01 de `docs/areas/00-direccion/DIRECTRICES-01.md`. Noticias es un caso sintético para validar el contrato, no una necesidad confirmada del usuario. El diagnóstico inicial de abajo se conserva como historia; los registros raíz ahora informan cambios posteriores de Dirección y versión de paquete alineada, no verificados aquí mediante ejecución.

Rutas bajo `C:/Users/user/Desktop/mecatronica/02-proyectos/cortana/`, SHA256 antes de editar (archivos releídos):

| Ruta | SHA256 inicial |
|---|---|
| `docs/areas/05-integraciones/ESTADO.md` | `08881681A79A2BAC5B018B9E80B7855EDCD02AFE67C2E4909C783AD1F1AD6903` |
| `docs/areas/05-integraciones/BACKLOG.md` | `6FA340C2B242E0894818CE05226BBCF743B0C55F41B7690410227C123E5DB852` |

`docs/areas/05-integraciones/INT-01.md`: ruta nueva, ausencia comprobada antes de crearla. Solo se editarán estos tres documentos propios. No se modifica código ni se ejecutan servicios o pruebas de aplicación.

## INT-01 · entrega

Contrato en `INT-01.md`: petición y permiso limitado, procedencia sintética, fechas declaradas/desconocidas, resultado, errores, límites de tiempo/tamaño y nueve casos esperados A–I. Los cinco exigidos por Dirección están incluidos. Las muestras son ficticias y las horas de consulta provienen de un reloj de ejemplo, no de consultas realizadas.

Evidencia: documento releído y verificación local de bloques JSON/XML y presencia de casos al cerrar la entrega. No se ejecutó un parser de Cortana ni pruebas de conector; esa implementación no existe en esta entrega. Los hashes finales se obtienen tras guardar. No se accedió a datos personales, red o cuentas ni se reiniciaron servicios. Solo se crearon/modificaron `INT-01.md`, `ESTADO.md` y `BACKLOG.md` de esta área.

Siguiente paso: revisión de Dirección y Calidad del contrato y sus límites propuestos; convertir los casos en pruebas cuando se autorice implementar. La elección y activación de una fuente real siguen pendientes, sin necesidad de noticias confirmada por el usuario.

## Responsabilidad y diagnóstico inicial (histórico)

Esta área prepara correo, Notion, calendario, clima, noticias y ampliaciones mediante herramientas existentes. Propiedad futura: `src/connectors/` y `src/capabilities/`. En este encargo solo se crean este registro y `BACKLOG.md`.

- Base observada en `src/app.cjs`: servidor local, Ollama `qwen3:4b-instruct`, conversación y memoria explícita; sin rutas de conectores ni ejecución de herramientas. No existen aún los directorios de implementación asignados.
- La documentación vigente describe v0.3.1 y diecisiete pruebas aprobadas en una revisión anterior. No se repitieron pruebas ni se comprobó la instancia en ejecución. `package.json` conserva versión 0.3.0; no se modifica desde esta área.
- No hay conectores activos según código y documentación revisados. Voz, Android remoto y resumen diario siguen pendientes. Los diseños v0.2 no prueban funciones instaladas.
- No se consultaron `data/`, logs personales, cuentas ni servicios externos.

## Fuentes locales consultadas

- Raíz de Mecatrónica: `AGENTS.md`, `README.md`, `ESTADO.md`, `TAREAS.md`, `DECISIONES.md`: autorización y antecedentes.
- `docs/EQUIPO.md`: propiedad, coordinación y límites del encargo.
- `docs/MODELOS-Y-HERRAMIENTAS.md`: diseño de adaptadores, permisos y ciclo de ampliación; contiene notas históricas previas a la instalación local.
- `README.md`, `docs/USO-LOCAL.md`, `docs/VERIFICACION-v03.md`, `docs/REVISION-v031.md`: alcance y evidencia previa.
- `src/app.cjs`, `package.json` e inventario de `src/`: contraste estático de la base actual.

## Contrato propuesto, pendiente de acuerdo

Cada conector declara identificador, versión, operaciones, esquemas de entrada/salida, destinos de red, datos transmitidos, permisos mínimos, límites, costo/licencia comprobados y estado de habilitación. Una herramienta disponible en Codex no queda por ello instalada o autorizada en Cortana.

Petición: `requestId`, `connectorId`, `operation`, `input`, referencia al permiso concedido y plazo máximo. El servidor valida permiso, esquema y destino antes de ejecutar; el modelo no concede permisos ni elige URLs arbitrarias.

Resultado: `status` (`ok`, `partial`, `error`), `items`, `sources` y error tipificado. Cada fuente incluye proveedor, URL/identificador, instante de consulta y fecha original cuando exista; fecha desconocida se declara como tal. Cada elemento apunta a su fuente. Errores distinguen permiso, autenticación, límite, tiempo agotado, red y formato; nunca se reemplazan por datos inventados.

Lectura y escritura son operaciones separadas. Correo/calendario/Notion comenzarían con lectura limitada a recursos elegidos; enviar, editar o borrar requeriría alcance y confirmación propios. Credenciales fuera de prompts, memoria y logs; contenido externo tratado como datos, sin capacidad de autorizar acciones. Sin persistencia automática de resultados ni ampliación de permisos.

## Primera fuente y dependencias

Propuesta: noticias de **un feed RSS/Atom público**, solo lectura, bajo demanda y sin cuenta. Medio y URL pendientes de evaluar con documentación oficial (condiciones, licencia, disponibilidad y límites); no hay proveedor elegido ni conexión realizada. Primera prueba con fixture sintético local, sin red ni modelo.

Dirección técnica debe acordar contrato, registro de capacidades y punto de integración en `src/app.cjs`; Modelos, el consumo de resultados; Interfaz, fuentes y errores visibles; Memoria, cualquier futura conservación explícita; Calidad, casos sintéticos y evidencia. No se editan sus archivos ni se reinician servicios.

Siguiente paso propuesto: especificar y validar el contrato con un fixture RSS sintético antes de autorizar implementación. Sin bloqueo para diseñarlo; proveedor real, permisos de red y activación siguen pendientes. No hay fechas comprometidas.

## Piloto de nube · 2026-11-18

Implementado un Worker de Cloudflare y consumidor opcional para dos canales políticos de Noticias ONU. Pasaron cuatro pruebas locales y una integración en Node con las dos fuentes reales y KV simulado. Falta configurar una cuenta autorizada, desplegar y comprobar la primera ventana programada y el presupuesto real de CPU. [Configuración y contrato](NUBE-BOLETIN-01.md)
