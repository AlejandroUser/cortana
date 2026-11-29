# Dirección visual de Cortana

Fecha: 2026-11-16. Usuario pide chat o skill para mejorar calidad visual y buscar proyectos parecidos. Se elige skill de proyecto para conservar criterios reutilizables sin otro chat ni consumo concurrente. Creada en ../../.agents/skills/cortana-diseno-visual, validada con skill-creator/quick_validate usando el Python existente del entorno local. Es una guía para Codex, no un agente que modifica Cortana constantemente. Puede requerir nueva sesión para descubrimiento; archivo disponible para lectura e invocación explícita.

## Referentes consultados

- [Open WebUI](https://github.com/open-webui/open-webui) y [web oficial](https://openwebui.com/): plataforma de asistentes locales y herramientas. Adaptación propuesta: conversación central y herramientas a demanda, con indicadores claros de ejecución local.
- [LibreChat](https://github.com/LibreChat-AI/LibreChat) y [web oficial](https://www.librechat.ai/): agentes, proyectos, artefactos y varios modos de apariencia. Adaptación propuesta: panel contextual de resultados y vistas de agentes, con soporte de teclado y móvil.
- [LobeHub](https://github.com/lobehub/lobehub), evolución del proyecto LobeChat: organización del trabajo mediante agentes. Adaptación propuesta: fichas de agentes con función, permisos y estado real; no adoptar sus promesas de autonomía como capacidades de Cortana.

Consultados repositorios y documentación/presentaciones oficiales; no se instalaron ni probaron las demos. Las páginas enlazan imágenes de interfaz; no se realizó evaluación visual interactiva comparativa. No se copiaron código ni activos; revisar licencias si se decide reutilizarlos.

## Tres direcciones propuestas, no aprobadas todavía

1. Centro de operaciones: grafito y acento cian, navegación compacta, Hoy con próximos compromisos y conversación con detalle contextual. Primera recomendación por utilidad diaria.
2. Estudio personal: superficies claras, tipografía editorial, agenda semanal y proyectos/materias. Menor densidad visual.
3. Núcleo y brazos: Cortana central con agentes desplegables; animación breve solo al abrir vistas o para un proceso que realmente se ejecuta. Modo reducido de movimiento y ninguna telemetría ficticia.

Primera entrega visual sugerida: mostrar Hoy/Agenda como vistas propias y abrir formulario a demanda, en lugar de seguir alargando el lateral. Conservar borradores, controles de memoria, seguridad y estados de error. Comparar guardar actividad, reconocer pendiente y distinguir guardado local/envío Google. La skill no significa que el rediseño esté implementado.
