# MOD-04 · Proveedor progresivo

2026-11-15. Encargo de Dirección; contrato normativo `docs/CONTRATO-PROGRESIVO-v1.md` releído completo. Sin implementación de coordinador/interfaz ni activación.

## Partida antes de editar (SHA256)

Rutas relativas a Cortana:

- `src/providers/ollama.cjs`: `DD0AF4D91D263789AD183C2AF82B13840CEE3F3A46B8B63F0651BC50EB773E38`.
- `src/providers/ollama-metrics.cjs`: `79EA75E5E46F6DA760AE8F48D854B45BE9E4DE6CFDFDB7B10F317C436D5F45B5` (solo lectura).
- `docs/areas/01-modelos/ESTADO.md`: `FAC5AFD08BEC321B47A8AAE84E4B9CE73FA4D9B55B35A20DCA9E201A0015BA2B`.
- `docs/areas/01-modelos/BACKLOG.md`: `54587A264FEB8EFFD1F4BD61A98E5A3C2B65039C4E150673C9DDFED6B38D1F20`.
- `docs/areas/01-modelos/PROPUESTA-MOD-03.md`: `F7203D6D58ED05AA7630FC894C01322A179A1235DD07D6506F039A6FB8198D1E`.
- Nuevos previstos: `src/providers/ollama-stream.cjs`, comprobador auxiliar e informe propios.

Fuentes: instrucciones/registros raíz, EQUIPO, contrato común y propuesta MOD-03. Las referencias oficiales de NDJSON y unidades ya consultadas están enlazadas en MOD-03/MOD-02; el contrato común determina límites y comportamiento de este prototipo.

## Reanudación tras interrupción

2026-11-15. Releídos instrucciones/registros raíz, EQUIPO y contrato normativo, fuentes y registros propios. Hashes actuales antes de continuar:

- `src/providers/ollama.cjs`: `5770D556760D2846A50EA680D3E43015FEEF31D8A2A0293591ADCFAED7C98BF6`.
- `src/providers/ollama-stream.cjs`: `97E04841B13D10C727F2F9975C2EA11FC534F7607AE6DD9B97E3B4B8BFC6C087`.
- normalizador: sin cambio respecto de partida.
- ESTADO y BACKLOG: sin cambio respecto de partida.
- MOD-03: `80F8FAC719DAB063A723E02733BC1FC931E53B6F99548C8606EE93F4EBD2FAB5`.

Divergencias: proveedor, parser nuevo y nota histórica MOD-03 coinciden con los cambios parciales guardados en el intento anterior; sin divergencia externa detectada en las rutas de área. Los tests de Calidad `stream-provider.test.cjs` ya existen y solo se leen/ejecutan. Primera ejecución actual: 46/46 entre stream-provider, provider y metrics, sin omisiones. No equivale a la antigua suite 58/58 ni a aceptación integrada. Falta evidencia complementaria de inactividad y límites exactos, que se prepara en el área propia.

## Resultado completado

`createOllamaProvider` exportado como antes, con generate conservado y método adicional `async *generateStream({messages,signal})`. Delega en `ollama-stream.cjs`. Petición idéntica a generate salvo stream:true; mismo modelo, URL, keep_alive, think y options. Sin métricas nuevas: normalizador MOD-02 usa solo frame final.

Parser incremental estricto con TextDecoder fatal/stream: UTF-8 partido, CRLF, varias líneas por chunk y última línea sin LF. Líneas vacías se ignoran; frames se validan sin exponer objetos brutos/errores del motor. Cotas constantes: línea 65536 bytes, cuerpo 1048576 bytes y texto UTF-8 65536 bytes. No hay cola propia de eventos: lectura bajo demanda, una línea acotada y un chunk de transporte como máximo. Deltas mantienen espacios y proceden solo de content; no se entrega thinking/herramientas. Rechaza vacío/no textual, JSON/UTF-8 inválidos, error de motor, EOF sin final o frames no vacíos después del final. done se emite solo tras EOF válido y texto no blanco; contenido final se emite antes, una vez.

Señal ya abortada comprobada; controlador de transporte enlazado a señal externa durante ejecución; inactividad de cada lectura (incluida primera) 60000 ms con TimeoutError. Timer/listener de cada read se limpian; salida normal/error/aborto/return del consumidor aborta transporte, solicita cancelación y libera lock. Rechazo eventual de cancelación se observa sin esperar indefinidamente una fuente que no coopera. Plazo total de 180 s sigue en coordinador; no se añadió timeout alternativo ni promesa de detención instantánea del motor.

En esta reanudación no fue necesario cambiar implementación: los archivos parciales ya satisfacen las comprobaciones actuales. Se completaron evidencia, auxiliar y estado/backlog; se preservó nota correctiva en MOD-03. La petición de implementación queda entregada a revisión, no aceptada/activada por esta área.

## Verificación actual ejecutada

Node v24.22.1, comandos desde raíz Cortana, transporte exclusivamente sintético:

```powershell
node --test tests/stream-provider.test.cjs tests/provider.test.cjs tests/metrics.test.cjs
node --test docs/areas/01-modelos/verificar-mod04.cjs
```

- Primera ejecución: 46/46 aprobadas, cero fallos/omisiones. Pruebas existentes de Calidad: cortes UTF-8, final sin LF/CRLF, EOF, terminal repetido/texto posterior, límites excedidos, chunk grande, métricas, aborto y abandono, más regresiones de generate y normalización.
- Auxiliar propio: 9/9 aprobadas, cero fallos/omisiones. Límites exactos inclusivos de línea/cuerpo/texto, UTF-8 incompleto al EOF/salto, forma de campos, frame posterior, final retenido hasta EOF, liberación de lock, aborto durante lectura con identidad y cancelación, inactividad inicial a 59999/60000 ms mediante reloj simulado. No se esperaron 60 s reales.
- Hashes tras verificación: ollama.cjs y ollama-stream.cjs conservan hashes de reanudación; auxiliar `docs/areas/01-modelos/verificar-mod04.cjs`: `DD03C22A229CD47885E00FFA8A04532097D54FF36A048E23BB0A1BF3BD8A36F6`.

No se ejecutó suite HTTP/DOM/global en este encargo. No inferir de 46+9 aceptación del árbol integrado; Dirección y Calidad verifican regresión conjunta. El auxiliar propio complementa tests oficiales, no los sustituye. No hay benchmark, rendimiento medido, compatibilidad con motor real ni accesibilidad demostrada.

## Archivos y siguiente paso

Entrega de código: `src/providers/ollama.cjs` y nuevo `src/providers/ollama-stream.cjs`; normalizador intacto. Registros propios: este informe, ESTADO.md, BACKLOG.md, nota MOD-03 y auxiliar verificar-mod04.cjs. Rutas compartidas app.cjs/tests/public y registros raíz no se editaron. Sin consulta de data/logs personales, llamadas a Ollama, instalación, reinicios, chats/subagentes o mensajes entre chats.

No se detectó contradicción bloqueante con contrato v1. Pendientes concretos: Calidad/Dirección revisan integración de señal total, backpressure HTTP, invalidación de memoria y contrato DOM; ensayo real aislado requiere coordinación posterior. No activar en instancia habitual. Reversión de área: retirar generateStream/import y módulo después de revisar cambios posteriores; generate y normalizador no requieren migración. Corregida por nota la afirmación histórica de MOD-03: primera A inicial ya presenta 14,83 ms de HTTP menos motor.
