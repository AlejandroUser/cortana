# Referentes de Cortana Desktop y Android

2026-11-20. Investigación documental con fuentes oficiales; propuestas para Dirección, no implementación ni instalación.

## Base comprobada y límites

DECISIONES.md raíz confirma Home Assistant y Linear Mobile como referentes elegidos el 18 de noviembre, junto con Cuaderno Táctil y retrato femenino ilustrado. Se conserva esa identidad. Lectura de public/index.html muestra espacios Hoy, Agenda, Conversación, Memoria, Seguridad y Biblioteca, paleta de comandos, contraste y enlaces a Obsidian/NotebookLM/Calendar. workspace.css ya contiene adaptación móvil: no se propone añadir navegación como si faltara. ESTADO/TAREAS raíz del 20 de noviembre mantienen instalación/reapertura Android y lectura ESP32 real pendientes. La ficha de Dirección está fechada el 17: no reemplaza estos registros más recientes.

No se abrió la instancia, teléfono, biblioteca personal ni cuentas; tampoco se ejecutaron demos de referentes. Esta revisión inspecciona documentación y fuente, no acredita usabilidad, servicios activos o accesibilidad actuales. No hay benchmark comparativo ni pruebas ejecutadas porque no cambió código.

## Referencias y adaptación propuesta

| Referente oficial | Qué aporta | Aplicación concreta y límite |
|---|---|---|
| [Home Assistant: Sections](https://www.home-assistant.io/dashboards/sections/) y [frontend](https://github.com/home-assistant/frontend) | Agrupación de tarjetas por sección y vistas | Hoy centrado en siguiente acción y estado de sensores, con detalle a demanda. No importar su framework, editor o automatizaciones; una tarjeta no implica lectura real reciente. |
| [Linear Mobile](https://linear.app/mobile) | Flujos compactos, bandeja y acciones para atender pendientes desde teléfono | Reducir pasos de consultar próxima actividad, capturar y volver a lo pendiente. Linear es referencia comercial, no repositorio abierto para copiar; sus apps nativas no prueban rendimiento de la PWA de Cortana. |
| [Obsidian Bases](https://obsidian.md/help/bases), [móvil](https://obsidian.md/mobile) y [formatos](https://obsidian.md/help/file-formats) | Vistas de notas con propiedades, filtros, tablas y tarjetas sobre archivos locales | Biblioteca por materia/tema, tipo, estado y fuente; vista lista móvil y detalle de lectura. Mantener original y procedencia. No equiparar enlaces a Obsidian con sincronización o soporte automático de archivos .base. |
| [Obsidian Canvas](https://obsidian.md/help/plugins/canvas) | Relaciones visuales entre notas y materiales; interacción táctil específica | Mapa de temas como exploración posterior y opcional; no sustituir lista/búsqueda accesibles ni priorizar un lienzo que exija gestos complejos. |
| [Joplin](https://github.com/laurent22/joplin) | Proyecto abierto de notas, organización y clientes desktop/móvil | Referente técnico para separar catálogo, lista y editor; mantener selección al volver. No adoptar sincronización, editor ni código sin revisar licencia/dependencias de la revisión exacta. |
| [VS Code: interfaz](https://code.visualstudio.com/docs/editing/getting-started/userinterface), [layout](https://code.visualstudio.com/docs/configure/custom-layout) y [accesibilidad](https://code.visualstudio.com/docs/configure/accessibility/accessibility) | Navegación por actividad, panel contextual y comandos por teclado | Mejorar la paleta ya existente para buscar acciones disponibles; mostrar resultado en su espacio y devolver foco. No cargar la pantalla móvil con densidad de IDE. |
| [Android: patrones de navegación](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns) | Navegación adaptada al espacio disponible | Evaluar barra compacta y acceso a Más frente a lateral desktop, preservando los seis destinos y estado. Patrón de diseño aplicable a web; no obliga a convertir Cortana en Kotlin. |

## Tres mejoras priorizadas (propuestas)

### 1. Navegación y Hoy adaptados a tareas

Afinar la navegación existente: desktop con lateral estable; móvil con destinos frecuentes Hoy/Agenda/Conversación/Biblioteca y Más para Memoria/Seguridad. La selección exacta se valida con usuario, no se fija como preferencia confirmada. Mantener siguiente actividad, acción pendiente y estado real de humedad; herramientas secundarias plegadas. Conservar identidad Cuaderno Táctil/retrato y contraste alternativo.

Cierre: en fixtures, abrir cada destino en máximo dos acciones; volver conserva borrador, filtros y scroll. A 1366×768 y 390×844 no quedan acciones tapadas por cabecera o teclado. Todos los destinos accesibles sin gesto oculto. Android físico: abrir desde icono, volver desde segundo plano y verificar sesión; ancho emulado no cierra instalación ni persistencia reales.

### 2. Biblioteca con recuperación y procedencia

Lista filtrable por materia/tema y búsqueda, selección y detalle; escritorio puede presentar lista/detalle y móvil alternarlos con Volver. Mostrar nombre, tipo, fuente, estado y próxima acción. Separar material local, apertura en Obsidian, encargo preparado para otra IA y envío externo confirmado; no inferir subida ni recepción por abrir un enlace.

Cierre: fixture de doce materiales y temas homónimos permite encontrar el material indicado con búsqueda/filtro y abrirlo en máximo tres acciones tras entrar. Sin resultados conserva filtro y no busca otra materia silenciosamente. Volver restaura selección/borrador. Nombres largos, recurso inexistente, permiso denegado y pérdida de red tienen estados útiles. No nuevas subidas o índices de archivos personales para probar.

### 3. Herramientas y resultados con estados verificables

Agrupar por tarea, no por nombre de agente: estudiar/calcular, agenda, laboratorio. Paleta existente más accesos contextuales, solo para capacidades anunciadas. Etiquetar borrador, pendiente local, guardado, envío confirmado, dato antiguo/desconectado y resultado sintético. Resumen primero; evidencia y detalles técnicos desplegables. La misma clave pendiente protege confirmación manual de trabajos; ningún botón de búsqueda o reintento dispara una escritura por sí solo.

Cierre: cubrir vacío, carga, éxito, fallo, resultado incierto, capacidad retirada y actualización tardía. Cada escritura tiene acción explícita y confirmación real; resultado de otro ID/vista no sustituye el actual. Casos laboratorio match/no_match/unknown no afirman equipo seguro. ESP32 muestra unidad/antigüedad y estado sin lectura reciente, sin inventar medición. Probar conversación y acciones del panel independientes.

## Criterios transversales verificables

- Desktop: teclado completo, orden de foco predecible, Escape cierra diálogo y devuelve foco, paleta sin escritura al seleccionar sugerencia. No perder selección/formulario al cambiar vista.
- Móvil: 360 y 390 px CSS, orientación y teclado virtual, controles principales de 44×44 CSS px como objetivo de producto; no exigir hover o arrastre. Reflujo a 320 px CSS sin desplazamiento horizontal de la página; excepción de tablas/diagramas con región propia. [WCAG: reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow).
- Accesibilidad: contraste medido ≥4,5:1 para texto normal y ≥3:1 para texto grande; estados con texto además de color. [Contraste WCAG](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). WCAG 2.5.8 usa 24×24 CSS px o condiciones de espaciado/excepciones; el objetivo táctil de 44 anterior es más exigente y no se presenta como ese mínimo normativo. [Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum).
- Verificar zoom 200 %, foco visible/no oculto, enlace de salto, etiquetas, movimiento reducido, NVDA en PC y TalkBack en Android. Status anuncia transiciones sin leer tokens/segundos; resultados largos navegables manualmente. Solo declarar los criterios efectivamente probados, no conformidad WCAG completa por checklist.

## Skills recomendadas: aporte y situación

| Skill | Aporte y cuándo usarla | Situación/límite |
|---|---|---|
| cortana-diseno-visual | Identidad, jerarquía, estados y pantalla útil con fixtures | Local disponible y leída en esta investigación; primera guía para próximos cambios de public/. |
| cortana-verificar | Evidencia focalizada y entrega; regresión integrada cuando corresponda | Local disponible y leída. Investigación documental no justifica ejecutar suites antiguas ni modelo real. |
| visualize:visualize | Comparar wireframes interactivos y caminos de navegación con datos ficticios | Disponible según catálogo; usar en propuesta futura, no implica código integrado ni acceso a datos. |
| imagegen | Explorar ilustración/identidad o recursos raster cuando aporten personalidad | Disponible según catálogo; no usar para dibujar controles que deben ser HTML/CSS ni reemplazar SVG existentes. No invocada ahora. |
| figma / figma-implement-design | Inspeccionar un archivo Figma y traducir componentes con medidas/estados | Skills listadas; conexión Figma no comprobada. Solo si existe diseño fuente; no añadir cuenta o stack por defecto. |
| playwright y computer-use | Verificar interacción real, capturas, responsive, teclado y navegador según entorno | Disponibles según catálogo; no ejecutadas en esta investigación. Leer skill correspondiente antes de usar y coordinar demo/instancia. |
| skill-creator | Formalizar tokens/estados/checklist cuando varias entregas repitan convenciones | Disponible; mejorar skill local existente antes de crear otra redundante. No crea diseñador autónomo en Cortana. |
| [obsidianmd/obsidian-skills](https://github.com/obsidianmd/obsidian-skills) | Candidata oficial para Markdown, Bases y JSON Canvas; útil al preparar material compatible | Repositorio oficial consultado; no instalada ni auditada completa. Revisar SKILL.md, licencia y permisos de escritura antes de adoptar; no autoriza leer vault personal. |

Las skills del catálogo no se instalan ni conectan por recomendarlas. Son apoyos a Codex, no nuevas herramientas permanentes del modelo local. No se verificó disponibilidad de sus runtimes/cuentas.

## Coordinación y límites de entrega

Dirección debe revisar estas prioridades y acordar una pantalla/contrato antes de editar public/: hay cambios recientes de biblioteca, agenda, móvil y sensores que no pertenecen a este diagnóstico histórico. Primera entrega sugerida: navegación/Hoy con fixture, sin backend nuevo. Coordinar por este informe; no se enviaron mensajes a otros chats ni se tocó instancia activa.

Fuentes consultadas el 20 de noviembre de 2026; ramas web/repositorios pueden cambiar, sin SHA fijado para copiar código. Referentes documentales, sin auditoría de licencias/dependencias ni ensayo comparativo. No se instalaron apps, descargaron modelos o añadieron servicios.

## Logros

Referentes oficiales contrastados con identidad elegida y fuente actual; tres propuestas y criterios de cierre desktop/Android/accesibilidad; skills distinguidas entre disponibles y candidatas.

## Desafíos

Observar pantallas reales con fixtures, comprobar Android físico/lector y validar tiempos de tareas antes de atribuir mejoras. Las propuestas no son implementación ni aprobación de Dirección.
