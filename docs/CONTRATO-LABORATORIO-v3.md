# Laboratorio v3 · archivo reversible y exportación

2026-11-15. Amplía v2, mismo alcance ficticio, token/origen y sin borrado de datos.

GET /api/lab/jobs admite exclusivamente page (entero positivo, predeterminado 1), pageSize (1..50, predeterminado20), archived (active|archived|all, predeterminado active). Devuelve {items,total,page,pageSize,totalPages}; totalPages mínimo1. Orden más recientes primero. Valores/clave ajena400. Una página fuera de rango devuelve items vacío con totales vigentes.

job añade archived:boolean, falso para anteriores. POST /api/lab/jobs/:id/archive {} y /restore {}: 200 {job}, idempotentes. Solo terminales; running/cancelling409. Restaurar con cien registros no archivados409. Campos extra400. Archivo persiste y no borra informes ni libera datos: solo retira de vista principal. Límite cien se refiere ahora a trabajos no archivados; máximo dos activos sigue igual.

GET /api/lab/jobs/:id/export: JSON attachment (filename cortana-lab-ID.json), formato {formatVersion:1,exportedAt,scope:'fixed-synthetic-project',job}. Solo terminales, activos409. Incluye estado/resultados resumidos y evidencia JSON-pointer; no conversaciones, memoria, PID, ruta de informes o SARIF bruto con rutas absolutas. No transmisión externa, la descarga ocurre en navegador del usuario. No importa ni ejecuta exportaciones.

UI: filtro Principal/Archivados/Todos, paginación Anterior/Siguiente. Polling conserva filtro/página. Cada tarjeta terminal ofrece Archivar o Restaurar y Exportar resumen JSON; las activas no. Acciones manuales sin reenvío automático, preservar trabajos y errores de otro ID. Cambios de filtro no permiten respuesta tardía de página previa sobreescribir lista; renderiza solo items de consulta actual. Revertir archivo permitido. Mostrar vacío y límites. Descarga con token por fetch, Blob, enlace download temporal; no URL/token en query. Sin descargar archivos al cargar.

Dirección: gestor/API. Interfaz: public/. Calidad: tests y evidencia. Mantener contratos chat/académico. Pruebas sintéticas, no tocar base habitual ni reiniciar desde áreas.
