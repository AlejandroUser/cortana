# Herramientas para Cortana · LAB-03

Consulta documental: 2026-11-15, Bogotá. Fuentes primarias. No instaladas ni ejecutadas estas dependencias; versiones/licencias concretas y recursos deberán verificarse antes de adopción. No se copió código externo.

| Proyecto | Qué aporta | Decisión propuesta |
|---|---|---|
| [Promptfoo](https://github.com/promptfoo/promptfoo) | Evaluaciones declarativas, aserciones y comparación de modelos | Primera herramienta a ensayar al ampliar corpus y proveedores; ahora basta runner local sin dependencias |
| [Skill promptfoo-evals](https://github.com/promptfoo/promptfoo/blob/main/plugins/promptfoo/skills/promptfoo-evals/SKILL.md) | Guía para suites, criterios independientes, reserva y calibración de evaluadores | Candidata para instalación futura; consultada como documentación, no activada como skill |
| [NVIDIA garak](https://github.com/NVIDIA/garak) | Sondas para vulnerabilidades de modelos de lenguaje | Evaluar más adelante resistencia de Cortana a instrucciones maliciosas; no es antivirus del equipo |
| [Sigma](https://github.com/SigmaHQ/sigma) | Reglas estructuradas para detección en registros | Referencia para reglas con evidencia y falsos positivos; requiere conversión/motor compatible, no ejecutar repositorio como antivirus |
| [Wazuh](https://github.com/wazuh/wazuh) | Plataforma con agentes, análisis de registros, configuración y vulnerabilidades | Posterior laboratorio dedicado de telemetría; despliegue y alcance separados, no instalar ahora en computador personal |

La documentación oficial de [Promptfoo assertions](https://github.com/promptfoo/promptfoo/blob/main/site/docs/configuration/expected-outputs/index.md) muestra comprobaciones programáticas; la skill distingue comprobación objetiva de valoración semántica. [Sigma](https://raw.githubusercontent.com/SigmaHQ/sigma/master/README.md) documenta reglas de detección genéricas y compartibles. [Wazuh](https://raw.githubusercontent.com/wazuh/wazuh/master/README.md) separa recolección mediante agentes de análisis con reglas. Adaptación propia: extraer hechos, aplicar condiciones explícitas y devolver evidencia antes de aceptar la narrativa del modelo.

## Implementación y resultados locales

verificador.cjs interpreta exclusivamente campos de líneas del formato sintético. Rechaza hechos contradictorios, formato mixto, firmas desconocidas y datos insuficientes mediante abstención. No es parser de informes de productos reales ni verifica autenticidad del origen. Texto arbitrario puede contener datos falsos; estos resultados solo son válidos dentro del contrato del laboratorio.

Comando: `node docs/areas/00-direccion/laboratorio/verificar-lab03.cjs`.

Resultado: 6/6 casos anteriores y 8/8 nuevos de robustez con categoría esperada y referencias existentes; evidencia en resultado-lab03.json. Nuevos casos incluyen duplicados contradictorios, firma desconocida, informe mixto, política ausente e instrucción engañosa. Son pruebas de desarrollo, NO nueva reserva independiente. Seis casos anteriores conocidos al programar: no afirmar generalización.

Reproducción offline de seis respuestas lab-02 contra reglas: se bloquean las tres categorías erróneas; las tres categorías correctas coinciden. comparacion-lab03.json conserva contraste. No se hicieron nuevas llamadas al modelo. No se corrigen sus explicaciones automáticamente ni se afirma que el modelo haya mejorado: la mejora medida es la clasificación y detección de discrepancias del verificador en un formato acotado.

No se modifica aplicación estable, memoria o permisos. Sin instalaciones, API de pago o análisis del equipo. Las reglas viven en el laboratorio de Dirección antes de acordar integración con área de herramientas. Siguiente aceptación: revisión independiente, nueva reserva, parser de un formato real documentado y control de contradicciones de explicaciones. Mantener abstención ante formatos no admitidos. No habilitar remediación automática.
