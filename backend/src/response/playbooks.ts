import type { AlertRecord, PlaybookDefinition } from '../contracts/types.js';
import { isNonSuppressibleAlert } from '../storage/db.js';

export function resolvePlaybookForAlert(alert: AlertRecord): PlaybookDefinition {
  const prov = alert.provenance ?? {};
  const ruleId = typeof prov.ruleId === 'string' ? prov.ruleId : null;
  const kind = typeof prov.kind === 'string' ? prov.kind : null;
  const section = typeof prov.section === 'string' ? prov.section : null;
  const allowlistAllowed = !isNonSuppressibleAlert({
    source: alert.source,
    ruleId,
    kind,
    title: alert.title,
  });

  if (alert.source === 'killchain') {
    const stages = Array.isArray(prov.stages) ? (prov.stages as string[]).join(' -> ') : 'multi-etapa';
    return {
      id: 'pb-killchain-correlation',
      title: 'Playbook: Correlación Kill-Chain Multi-Etapa (Capa 2.5)',
      severityGuidance: 'CRÍTICO — Múltiples etapas de ataque observadas en ventana de 15 min; alerta inviolable.',
      mitreTags: Array.isArray(prov.mitreTags) ? (prov.mitreTags as string[]) : ['attack.execution', 'attack.persistence'],
      whyItMatters:
        `Cortana correlacionó señales independientes (${stages}) en menos de 15 minutos. Esta combinación tiene muy baja probabilidad de ser ruido accidental y suele indicar una cadena de intrusión activa o malware polimórfico.`,
      verificationSteps: [
        'Revisa cada una de las alertas correlacionadas en la pestaña Evidencia & Provenance y verifica si alguna fue una acción administrativa tuya.',
        'Exporta inmediatamente el Paquete Forense (.md y .json) para conservar la línea de tiempo completa.',
        'Inspecciona Postura PC -> Drift para ver puertos expuestos o entradas de persistencia recién creadas.',
      ],
      containmentSteps: [
        'Si NO reconoces la actividad: desconecta Wi-Fi/Ethernet para cortar posible comunicación C2.',
        'Reactiva Microsoft Defender si fue alterado y lanza un Escaneo Rápido (o Defender Offline Scan).',
        'Revoca sesiones y cambia contraseñas críticas desde otro dispositivo limpio si se confirma compromiso.',
      ],
      closureCriteria: 'Todas las alertas componentes investigadas, persistencia/archivos contenidos y Defender limpio.',
      allowlistAllowed: false,
    };
  }

  if (alert.source === 'defender_health' || ruleId === '7a4c1e10-9a11-4f4e-9b11-156200100002') {
    return {
      id: 'pb-defender-disabled',
      title: 'Playbook: Protección Microsoft Defender Desactivada',
      severityGuidance: 'CRÍTICO — Verificar inmediatamente; nunca silenciar sin causa administrativa confirmada.',
      mitreTags: ['attack.defense_evasion', 'attack.t1562.001'],
      whyItMatters:
        'Desactivar la protección en tiempo real (Event ID 5001) es una de las primeras acciones de ransomware e infostealers para evitar la cuarentena.',
      verificationSteps: [
        'Ejecuta en PowerShell (solo lectura): Get-MpComputerStatus | Select-Object RealTimeProtectionEnabled, AntivirusEnabled, TamperProtectionSource',
        'Comprueba si instalaste otro antivirus o desactivaste Defender manualmente en los últimos minutos.',
        'Revisa en Postura PC si aparecieron nuevas entradas de persistencia o puertos expuestos.',
      ],
      containmentSteps: [
        'Si NO fue intencional: reactiva la Protección en Tiempo Real en Seguridad de Windows y activa Protección contra alteraciones (Tamper Protection).',
        'Lanza un Escaneo Rápido desde la pestaña Salud Defender (con confirmación explícita).',
        'Si Defender no permite reactivarse, desconecta la red y ejecuta Windows Defender Offline Scan.',
      ],
      closureCriteria: 'Confirmar RealTimeProtectionEnabled = True y cero detecciones pendientes antes de marcar Ack.',
      allowlistAllowed: false,
    };
  }

  if (kind === 'anti_forensics_log_reset' || ruleId === '7a4c1e10-9a11-4f4e-9b11-107000100004') {
    return {
      id: 'pb-eventlog-cleared',
      title: 'Playbook: Borrado de Event Log (Anti-Forense)',
      severityGuidance: 'CRÍTICO — Señal fuerte de ocultamiento de huellas; no suprimible.',
      mitreTags: ['attack.defense_evasion', 'attack.t1070.001'],
      whyItMatters:
        'Un atacante limpia los registros System (104) o Security (1102) para borrar evidencia de ejecución, escalada o persistencia.',
      verificationSteps: [
        'Verifica si ejecutaste herramientas de limpieza de sistema o reinstalación de Windows.',
        'Ejecuta en PowerShell (solo lectura): Get-WinEvent -FilterHashtable @{LogName="System"; Id=104} -MaxEvents 5 | Format-List TimeCreated, Message',
        'Revisa la pestaña Postura PC -> Drift para detectar tareas programadas o entradas HKCU_Run recién creadas.',
      ],
      containmentSteps: [
        'Exporta este Paquete Forense antes de reiniciar el equipo.',
        'Lanza un Escaneo Rápido de Defender y revisa los procesos activos en Administrador de Tareas.',
        'Si sospechas intrusión real, cambia contraseñas críticas desde otro dispositivo limpio.',
      ],
      closureCriteria: 'Confirmar causa administrativa legítima o completar contención y auditoría de persistencia.',
      allowlistAllowed: false,
    };
  }

  if (ruleId === '7a4c1e10-9a11-4f4e-9b11-156200100005') {
    return {
      id: 'pb-defender-exclusion',
      title: 'Playbook: Exclusión o Configuración Sensible de Defender Alterada (5007)',
      severityGuidance: 'ALTO — Revisar qué ruta o proceso fue excluido de Defender.',
      mitreTags: ['attack.defense_evasion', 'attack.t1562.001'],
      whyItMatters:
        'Agregar carpetas como C:\\Users\\Public o \\Temp\\ a las exclusiones de Defender permite a un atacante ejecutar binarios maliciosos sin ser bloqueado.',
      verificationSteps: [
        'Ejecuta en PowerShell (solo lectura): Get-MpPreference | Select-Object ExclusionPath, ExclusionProcess, ExclusionExtension',
        'Valida que cada exclusión corresponda a una herramienta tuya conocida (por ejemplo, carpetas de compilación).',
      ],
      containmentSteps: [
        'Elimina cualquier exclusión desconocida desde Seguridad de Windows -> Exclusiones.',
        'Analiza los archivos dentro de la ruta excluida con YARA-X o Microsoft Defender.',
      ],
      closureCriteria: 'Todas las exclusiones validadas o eliminadas.',
      allowlistAllowed,
    };
  }

  if (ruleId === '7a4c1e10-9a11-4f4e-9b11-105900100001') {
    return {
      id: 'pb-powershell-scriptblock',
      title: 'Playbook: PowerShell Ofuscado o Descarga en Memoria (4104)',
      severityGuidance: 'ALTO — Inspeccionar el bloque de script y su proceso padre.',
      mitreTags: ['attack.execution', 'attack.t1059.001'],
      whyItMatters:
        'Patrones como -EncodedCommand, FromBase64String o DownloadString son típicos de malware fileless, aunque también pueden aparecer en integraciones de terminales/IDEs (ej. Warp, VS Code, Scoop).',
      verificationSteps: [
        'Revisa el extracto en el resumen de la alerta: ¿corresponde a un terminal, IDE o script tuyo (ej. Warp, npm, winget)?',
        'Si tienes dudas, pulsa "Explicar IA Local" para traducir el patrón técnico a lenguaje claro.',
        'Verifica procesos PowerShell activos: Get-CimInstance Win32_Process -Filter "Name=\'powershell.exe\' OR Name=\'pwsh.exe\'" | Select-Object ProcessId, CommandLine',
      ],
      containmentSteps: [
        'Si es un script desconocido que descarga código externo: cierra la sesión PowerShell, revisa Postura PC (persistencia) y ejecuta un Escaneo Rápido de Defender.',
        'Si confirmas que es una herramienta legítima instalada por ti: crea una regla de Allowlist específica por patrón literal con motivo documentado.',
      ],
      closureCriteria: 'Script identificado como legítimo (Ack / Allowlist específica) o proceso malicioso contenido y escaneado.',
      allowlistAllowed,
    };
  }

  if (ruleId === '7a4c1e10-9a11-4f4e-9b11-105300500003') {
    return {
      id: 'pb-scheduled-task',
      title: 'Playbook: Tarea Programada Sospechosa (Event ID 106)',
      severityGuidance: 'ALTO — Confirmar origen y binario ejecutado por la tarea.',
      mitreTags: ['attack.persistence', 'attack.t1053.005'],
      whyItMatters:
        'Las tareas programadas apuntando a \\AppData\\, \\Temp\\ o PowerShell son un mecanismo clásico de persistencia tras reinicio.',
      verificationSteps: [
        'Lista detalles de la tarea (solo lectura): Get-ScheduledTask | Where-Object { $_.State -ne "Disabled" } | Select-Object TaskName, TaskPath',
        'Inspecciona el binario destino y comprueba su firma digital: Get-AuthenticodeSignature "<ruta>"',
      ],
      containmentSteps: [
        'Si no reconoces el software, deshabilita la tarea en el Programador de Tareas de Windows.',
        'Analiza el ejecutable o script con YARA-X y Defender antes de eliminarlo.',
      ],
      closureCriteria: 'Tarea verificada como legítima o deshabilitada y artefacto analizado.',
      allowlistAllowed,
    };
  }

  if (ruleId === '7a4c1e10-9a11-4f4e-9b11-154700100006') {
    return {
      id: 'pb-registry-run-persistence',
      title: 'Playbook: Persistencia en Registro Run/RunOnce (T1547.001)',
      severityGuidance: 'ALTO — Validar inmediatamente la entrada de arranque agregada.',
      mitreTags: ['attack.persistence', 'attack.t1547.001'],
      whyItMatters:
        'Escribir en HKCU/HKLM\\...\\CurrentVersion\\Run garantiza que un binario o script se ejecute automáticamente cada vez que inicias sesión.',
      verificationSteps: [
        'Inspecciona las entradas Run (solo lectura): Get-ItemProperty HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run',
        'Compara en Postura PC -> Drift si la nueva clave coincide con software que instalaste hoy.',
      ],
      containmentSteps: [
        'Si no reconoces el binario destino, elimina el valor desde regedit y escanea el ejecutable con YARA-X y Defender.',
      ],
      closureCriteria: 'Entrada Run validada como legítima o eliminada y binario analizado.',
      allowlistAllowed,
    };
  }

  if (ruleId === '7a4c1e10-9a11-4f4e-9b11-154600300007') {
    return {
      id: 'pb-wmi-persistence',
      title: 'Playbook: Persistencia WMI Event Subscription (T1546.003)',
      severityGuidance: 'CRÍTICO — Técnica sigilosa de persistencia sin archivos visibles en Startup.',
      mitreTags: ['attack.persistence', 'attack.t1546.003'],
      whyItMatters:
        'Las suscripciones permanentes de WMI (CommandLineEventConsumer) permiten ejecutar comandos ocultos ante eventos del sistema.',
      verificationSteps: [
        'Lista suscripciones WMI activas (solo lectura): Get-CimInstance -Namespace root\\subscription -ClassName CommandLineEventConsumer',
        'Revisa también __EventFilter y __FilterToConsumerBinding en root\\subscription.',
      ],
      containmentSteps: [
        'Exporta este Paquete Forense y elimina cualquier consumidor WMI no reconocido.',
        'Ejecuta un Escaneo Rápido de Microsoft Defender (con confirmación explícita).',
      ],
      closureCriteria: 'Suscripciones WMI auditadas y limpias.',
      allowlistAllowed,
    };
  }

  if (ruleId === '7a4c1e10-9a11-4f4e-9b11-005100100008') {
    return {
      id: 'pb-atlas-agentic-exfil',
      title: 'Playbook: Posible Exfiltración de Secretos Locales (T1552.001 / MITRE ATLAS)',
      severityGuidance: 'CRÍTICO — Acceso a llaves SSH/AWS/.env combinado con envío saliente; rotar credenciales inmediatamente.',
      mitreTags: ['attack.credential_access', 'attack.t1552.001', 'attack.aml_t0051'],
      whyItMatters:
        'Ataques asistidos por IA e inyecciones indirectas en herramientas/agentes buscan leer llaves privadas (.ssh/id_rsa, .aws/credentials, .env) y enviarlas a un servidor externo.',
      verificationSteps: [
        'Inspecciona el extracto PowerShell 4104 en Evidencia & Provenance para confirmar qué archivo fue leído y hacia qué dominio.',
        'Revisa qué agente, extensión o script reciente pudo disparar esa ejecución.',
      ],
      containmentSteps: [
        'Rota inmediatamente cualquier llave SSH, token API o contraseña almacenada en el archivo afectado.',
        'Desconecta la red si sospechas exfiltración activa y exporta el Paquete Forense (.md / .json).',
      ],
      closureCriteria: 'Credenciales rotadas, origen del script/herramienta eliminado y equipo limpio.',
      allowlistAllowed: false,
    };
  }

  if (alert.source === 'drift') {
    if (kind === 'baseline_tampered') {
      return {
        id: 'pb-baseline-tampered',
        title: 'Playbook: Integridad de Línea Base Comprometida',
        severityGuidance: 'CRÍTICO — Posible alteración local de la base de datos SQLite; no suprimible.',
        mitreTags: ['attack.defense_evasion'],
        whyItMatters:
          'El hash SHA-256 almacenado de tu línea base no coincide con su snapshot JSON, lo que indica corrupción o manipulación directa del archivo SQLite.',
        verificationSteps: [
          'Revisa la fecha de modificación de data/cortana-defender.sqlite y las últimas entradas de Auditoría.',
          'Inspecciona Postura PC manualmente (puertos expuestos, tareas y entradas Run).',
        ],
        containmentSteps: [
          'Una vez verificada la postura limpia del equipo, captura una nueva Línea Base firmada desde Postura PC.',
        ],
        closureCriteria: 'Postura verificada y nueva línea base íntegra generada.',
        allowlistAllowed: false,
      };
    }

    return {
      id: 'pb-posture-drift',
      title: `Playbook: Desviación de Postura (${section ?? 'host'})`,
      severityGuidance: 'ALTO/CRÍTICO — Validar el cambio frente a tu línea base firmada.',
      mitreTags: section === 'persistence' ? ['attack.persistence', 'attack.t1547.001'] : ['attack.discovery'],
      whyItMatters:
        section === 'ports'
          ? 'Un servicio pasó de loopback (127.0.0.1) a quedar expuesto en 0.0.0.0 o red local, ampliando tu superficie de ataque.'
          : 'Apareció una entrada nueva en persistencia o cambió un control de seguridad respecto a tu línea base.',
      verificationSteps: [
        'Revisa la clave exacta del cambio en el resumen y compárala con software que hayas instalado hoy.',
        'Si es un puerto expuesto, verifica qué proceso escucha con: Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess',
      ],
      containmentSteps: [
        'Si es un servicio de desarrollo que no necesita red externa, configúralo para escuchar solo en 127.0.0.1.',
        'Si el cambio es legítimo y permanente, actualiza tu Línea Base en Postura PC o crea una regla Allowlist por clave exacta.',
      ],
      closureCriteria: 'Cambio revertido, línea base actualizada o Allowlist justificada.',
      allowlistAllowed,
    };
  }

  if (alert.source === 'process_lolbins') {
    const exeName = typeof prov.name === 'string' ? prov.name : 'proceso sospechoso';
    const origName = typeof prov.originalFilename === 'string' ? prov.originalFilename : null;
    return {
      id: 'pb-process-lolbins',
      title: 'Playbook: Proceso LOLBin Anómalo o Binario Renombrado',
      severityGuidance:
        ruleId === 'lolbin-masquerade-original-filename'
          ? 'CRÍTICO — Un binario del sistema (LOLBin) fue copiado y renombrado para evadir detección; no suprimible.'
          : 'ALTO — Cadena padre-hijo o línea de comandos típica de ejecución indirecta (T1218 / T1059).',
      mitreTags: Array.isArray(prov.mitreTags) ? (prov.mitreTags as string[]) : ['attack.defense_evasion', 'attack.t1036.003'],
      whyItMatters: origName
        ? `El proceso "${exeName}" tiene metadatos PE OriginalFilename="${origName}". Renombrar utilidades como certutil, powershell o mshta es una técnica clásica para esquivar defensas.`
        : `Un navegador o documento lanzó "${exeName}" o se detectó un LOLBin ejecutando descarga/proxy en memoria.`,
      verificationSteps: [
        'Inspecciona el proceso y su padre en solo lectura: Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -eq <PID> } | Select-Object Name, ExecutablePath, CommandLine',
        'Verifica la firma digital del ejecutable destino: Get-AuthenticodeSignature "<ruta>"',
        'Comprueba en Postura PC -> Drift si aparecieron conexiones o entradas de persistencia nuevas.',
      ],
      containmentSteps: [
        'Si NO reconoces el proceso: finalízalo desde el Administrador de Tareas y analiza el archivo en disco con YARA-X y Microsoft Defender.',
        'Exporta este Paquete Forense (.md / .json) antes de limpiar evidencia.',
      ],
      closureCriteria: 'Proceso verificado como herramienta legítima o terminado y artefacto escaneado.',
      allowlistAllowed,
    };
  }

  if (alert.source === 'downloads_yara') {
    const filename = typeof prov.filename === 'string' ? prov.filename : 'archivo descargado';
    const sha256 = typeof prov.sha256 === 'string' ? prov.sha256 : 'n/a';
    return {
      id: 'pb-downloads-yara',
      title: 'Playbook: Archivo Sospechoso en Descargas (YARA-X)',
      severityGuidance: 'ALTO — NO ejecutar ni abrir el archivo hasta verificar su origen.',
      mitreTags: ['attack.initial_access', 'attack.execution'],
      whyItMatters:
        'El vigilante pasivo de Descargas detectó firmas estáticas YARA-X (ofuscación, macros, HTML smuggling o LOLBins) en un archivo recién descargado en solo lectura.',
      verificationSteps: [
        `NO hagas doble clic sobre "${filename}". Verifica primero si iniciaste tú esa descarga desde una fuente confiable.`,
        `Consulta el hash SHA-256 (${sha256.slice(0, 16)}…) en Forense Correo -> Threat Intel (opt-in) si tienes VirusTotal configurado.`,
        'Revisa en Salud Defender si Microsoft Defender registró algún evento de cuarentena relacionado.',
      ],
      containmentSteps: [
        'Si NO reconoces el archivo o su origen es dudoso: elimínalo directamente (Shift+Supr) y vacía la Papelera.',
        'Lanza un Escaneo Rápido desde Salud Defender (con confirmación explícita) si sospechas que pudo ejecutarse.',
        'Si es una herramienta legítima que descargaste conscientemente, puedes marcar Ack o crear una Allowlist específica.',
      ],
      closureCriteria: 'Archivo eliminado/cuarentenado o verificado como legítimo.',
      allowlistAllowed,
    };
  }

  return {
    id: 'pb-generic-alert',
    title: 'Playbook: Investigación General de Alerta SOC',
    severityGuidance: 'Revisar evidencia, contexto y provenance antes de cerrar.',
    mitreTags: [],
    whyItMatters: 'Toda alerta registrada en el Alert Inbox proviene de un motor determinista (pySigma, Drift o Defender).',
    verificationSteps: [
      'Inspecciona el resumen, número de ocurrencias y metadatos de origen.',
      'Opcionalmente solicita "Explicar IA Local" para resumir el hallazgo.',
    ],
    containmentSteps: [
      'Exporta el Paquete Forense si necesitas conservar evidencia.',
      'Marca Ack una vez verificada o crea una Allowlist específica si es ruido legítimo repetitivo.',
    ],
    closureCriteria: 'Hallazgo verificado y documentado.',
    allowlistAllowed,
  };
}
