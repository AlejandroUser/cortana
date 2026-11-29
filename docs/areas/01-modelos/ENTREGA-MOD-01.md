# MOD-01 · Extracción de Ollama

Fecha: 2026-11-15. Encargo de Dirección técnica según `DIRECTRICES-01.md`.

## Partida registrada antes de editar

Rutas relativas a `C:/Users/user/Desktop/mecatronica/02-proyectos/cortana/`. SHA256:

- `src/app.cjs`: `AF412C093E0985F29E76B2BF2702BE658652B5B5FEC34EEB89EB2BBE558B1097`.
- `docs/areas/01-modelos/ESTADO.md`: `6EEE75003F8F0FCEFD038320F0F24CDF47E3DFD05C68CC4FB5DB656B67FC0978`.
- `docs/areas/01-modelos/BACKLOG.md`: `1EF497A93E41324D9642CD5DD5CBD9E4E0A1D68A3E9A0191F6036083388D98DD`.
- `src/providers/ollama.cjs`: no existe al iniciar. Este informe también es nuevo.

Fuentes releídas: instrucciones y registros raíz, `docs/EQUIPO.md`, `docs/areas/00-direccion/DIRECTRICES-01.md`, `docs/CONTRATO-MOTOR.md` y `src/app.cjs`. Se extraerá literalmente la fábrica provisional. Sin métricas ni cambios de comportamiento; integración reservada a Dirección y pruebas persistentes a Calidad.

## Resultado y archivos

- Creado `src/providers/ollama.cjs`; exporta `{createOllamaProvider}`. Fábrica `{fetcher,ollama,model}` y método `generate({messages,signal}) → {reply,truncated}` idénticos al provisional.
- Creados este informe y `docs/areas/01-modelos/verificar-mod01.cjs`; actualizados ESTADO y BACKLOG del área. No se editaron archivos compartidos ni de otras áreas.
- Sin acceso a memoria, disco o cuentas desde el proveedor; sin logs, métricas, reintentos, selección automática o cambios de parámetros. Importar no ejecuta consultas. La señal se entrega al transporte; el plazo de 180 s sigue siendo responsabilidad del coordinador.

## Integración requerida a Dirección (no aplicada)

1. Releer y comparar `src/app.cjs` con su hash de partida; adaptar ante cambios posteriores.
2. Sustituir comentario y definición provisional `createOllamaProvider` por:

```js
const { createOllamaProvider } = require('./providers/ollama.cjs');
```

3. Conservar `const engine=provider || createOllamaProvider({fetcher,ollama,model});`, el export `{createApp,createOllamaProvider}` y la ruta de salud sin cambios. Conservar validación, errores HTTP, sesiones, memoria e invalidación en vuelo en app.cjs.
4. Calidad prueba módulo externo e integración; Dirección coordina regresiones y eventual aplicación. No se requiere cambio de interfaz ni dependencia nueva. Reversión: conservar/restaurar la fábrica provisional solo tras comparar cambios posteriores; no hay migración de datos.

## Evidencia de esta entrega

Ejecutado `node docs/areas/01-modelos/verificar-mod01.cjs` con Node v24.22.1: aprobado. Compara literalmente la fábrica con app.cjs; comprueba importación sin llamadas, defaults y configuración, cuerpo/opciones, texto recortado, ambos motivos de corte, texto ausente/vacío/no textual, error HTTP y propagación por identidad de señal y TimeoutError sintético. Transporte inyectado; fetch global bloqueado; cero llamadas reales. Mensajes congelados para detectar mutaciones. Esta comprobación local no sustituye las pruebas persistentes de QA-01.

SHA256 posteriores comprobados:

- `src/providers/ollama.cjs`: `DE29158AC5AB7FE43E824C36967605974FF8F3F1B04C89FCE72AF9E539C8EF89`.
- `docs/areas/01-modelos/verificar-mod01.cjs`: `7C7D66C1BD1D387F9E4C4A57794B4CCFF1F0A1178A80073C3B58C6C46E9269B5`.
- `src/app.cjs`: conserva `AF412C093E0985F29E76B2BF2702BE658652B5B5FEC34EEB89EB2BBE558B1097`.

La comparación literal del comprobador es evidencia de extracción y dejará de aplicar cuando Dirección retire la fábrica interna. No usar ese fallo posterior como regresión del proveedor; las pruebas oficiales deben importar el módulo externo y comprobar comportamiento.

## Límites y siguiente paso

Módulo preparado, todavía sin integrar ni activar en la instancia. Sin suite global ejecutada en este encargo, benchmark, IA real, servicio iniciado, reinicio, instalación o consulta a data/logs. Se conserva comportamiento incluso para JSON malformado: errores de parseo y formas como null se propagan como antes, sin añadir validación nueva. Calidad debe revisar esos casos y Dirección decidir cualquier mejora posterior por separado. Próximo paso: QA-01 e integración por Dirección; métricas siguen pospuestas.
