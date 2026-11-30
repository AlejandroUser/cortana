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
