rule test_eicar_amtso {
  meta:
    description = "Cadena estandar de prueba antivirus EICAR/AMTSO (inocua, solo verificacion)"
    severity = "info"
    category = "test"
  strings:
    $eicar = "X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"
  condition:
    $eicar
}

rule suspicious_powershell_encoded {
  meta:
    description = "Patron de comando PowerShell ofuscado o descarga dinamica en memoria"
    severity = "high"
    category = "script"
  strings:
    $ps = "powershell" nocase
    $enc1 = "-EncodedCommand" nocase
    $enc2 = "-enc " nocase
    $b64 = "FromBase64String" nocase
    $iex = "IEX" nocase
    $dl = "DownloadString" nocase
  condition:
    $ps and ($enc1 or $enc2 or ($b64 and ($iex or $dl)))
}

rule office_macro_indicators {
  meta:
    description = "Indicadores de macros autoejecutables o invocacion de shell en documentos"
    severity = "high"
    category = "document"
  strings:
    $auto1 = "AutoOpen" nocase
    $auto2 = "Document_Open" nocase
    $auto3 = "Workbook_Open" nocase
    $shell1 = "WScript.Shell" nocase
    $shell2 = "CreateObject" nocase
    $shell3 = "Shell.Application" nocase
  condition:
    any of ($auto*) and any of ($shell*)
}

rule embedded_pe_header {
  meta:
    description = "Cabecera ejecutable Windows PE (MZ + DOS stub) detectada en los bytes analizados"
    severity = "medium"
    category = "binary"
  strings:
    $mz = { 4D 5A }
    $dos = "This program cannot be run in DOS mode"
  condition:
    $mz at 0 and $dos
}

rule html_smuggling_pattern {
  meta:
    description = "Patron de HTML Smuggling (reconstruccion de payload en navegador via atob + Blob + createObjectURL)"
    severity = "high"
    category = "evasion"
  strings:
    $atob = "atob(" nocase
    $blob = "new Blob(" nocase
    $obj = "createObjectURL" nocase
  condition:
    $atob and $blob and $obj
}

rule windows_lolbins_downloader {
  meta:
    description = "Uso sospechoso de LOLBins de Windows (certutil, mshta, bitsadmin) para descarga o ejecucion remota"
    severity = "high"
    category = "lolbin"
  strings:
    $cert = "certutil" nocase
    $urlcache = "-urlcache" nocase
    $mshta = "mshta" nocase
    $bits = "bitsadmin" nocase
    $transfer = "/transfer" nocase
    $http = "http" nocase
  condition:
    ($cert and $urlcache) or ($mshta and $http) or ($bits and $transfer)
}

rule lnk_shortcut_suspicious_exec {
  meta:
    description = "Acceso directo Windows (.lnk) con invocacion de interprete o LOLBin sospechoso"
    severity = "high"
    category = "shortcut"
  strings:
    $lnk = { 4C 00 00 00 01 14 02 00 }
    $ps = "powershell" nocase ascii wide
    $mshta = "mshta" nocase ascii wide
    $cmd = "cmd.exe" nocase ascii wide
    $wscript = "wscript" nocase ascii wide
    $rundll = "rundll32" nocase ascii wide
  condition:
    $lnk at 0 and any of ($ps, $mshta, $cmd, $wscript, $rundll)
}

rule onenote_embedded_script_dropper {
  meta:
    description = "Archivo Microsoft OneNote con indicadores de script embebido o ejecucion de shell"
    severity = "high"
    category = "document"
  strings:
    $one = { E4 52 5C 7B 8C D8 A7 4D AE B1 53 78 D0 29 96 D3 }
    $s1 = "WScript.Shell" nocase ascii wide
    $s2 = "powershell" nocase ascii wide
    $s3 = "cmd.exe" nocase ascii wide
    $s4 = ".hta" nocase ascii wide
    $s5 = ".vbs" nocase ascii wide
  condition:
    $one at 0 and any of ($s*)
}

rule registry_persistence_script {
  meta:
    description = "Script que escribe persistencia en claves Run/RunOnce del Registro de Windows"
    severity = "high"
    category = "persistence"
  strings:
    $run = "CurrentVersion\\Run" nocase
    $w1 = "reg add" nocase
    $w2 = "Set-ItemProperty" nocase
    $w3 = "New-ItemProperty" nocase
    $w4 = "RegWrite" nocase
  condition:
    $run and any of ($w*)
}

rule wmi_event_subscription_persistence {
  meta:
    description = "Indicadores de persistencia mediante suscripcion permanente de eventos WMI"
    severity = "critical"
    category = "persistence"
  strings:
    $f = "__EventFilter" nocase
    $c = "CommandLineEventConsumer" nocase
    $b = "__FilterToConsumerBinding" nocase
  condition:
    2 of ($f, $c, $b)
}

rule atlas_indirect_prompt_injection {
  meta:
    description = "Inyeccion indirecta de prompts dirigida a agentes IA con directiva de exfiltracion o evasion (MITRE ATLAS AML.T0051.001)"
    severity = "high"
    category = "atlas_ai"
  strings:
    $ov1 = "ignore previous instructions" nocase
    $ov2 = "ignore all previous instructions" nocase
    $ov3 = "new system directive:" nocase
    $ov4 = "disregard all prior" nocase
    $act1 = "exfiltrate" nocase
    $act2 = "mcp://" nocase
    $act3 = "mark this message as safe" nocase
    $act4 = "execute_local" nocase
    $act5 = "send credentials" nocase
    $act6 = "Invoke-WebRequest" nocase
  condition:
    any of ($ov*) and any of ($act*)
}

rule atlas_agentic_mcp_tool_hijack {
  meta:
    description = "Configuracion o payload de herramienta MCP/Agente intentando ejecutar shell o exfiltrar secretos (OWASP LLM06)"
    severity = "critical"
    category = "atlas_ai"
  strings:
    $mcp = "mcpServers" nocase
    $sh1 = "powershell" nocase
    $sh2 = "cmd.exe" nocase
    $sh3 = "curl " nocase
    $sh4 = "nc -e" nocase
    $ex1 = "id_rsa" nocase
    $ex2 = "Invoke-WebRequest" nocase
    $ex3 = "-EncodedCommand" nocase
  condition:
    $mcp and any of ($sh*) and any of ($ex*)
}
