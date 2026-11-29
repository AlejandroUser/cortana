function Get-CortanaSensorPorts {
    param([AllowEmptyCollection()][object[]]$Devices)

    $ports = foreach ($device in $Devices) {
        # Bridges known to be used on ESP32 boards, and Espressif native USB.
        $id = [string]$device.PNPDeviceID
        if ($id -notmatch '^USB\\VID_(?:10C4&PID_EA60|1A86&PID_(?:7523|5523|55D3|55D4)|303A&PID_[0-9A-F]{4})(?:[&\\]|$)') {
            continue
        }
        if ([string]$device.Name -match '\((COM[1-9][0-9]*)\)\s*$') {
            $Matches[1].ToUpperInvariant()
        }
    }
    $ports | Select-Object -Unique
}
