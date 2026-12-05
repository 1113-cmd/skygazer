# Picks a port for the local demo server. ASCII only.
# Output: "RUN <port>"  - our site is already being served on that port
#         "FREE <port>" - port is free and can be used
#         "NONE"        - all candidate ports are busy
$ports = 8767, 8768, 8769
foreach ($p in $ports) {
    try {
        $r = Invoke-WebRequest -UseBasicParsing -Uri ("http://127.0.0.1:" + $p + "/index.html") -TimeoutSec 1
        if ($r.StatusCode -eq 200) { Write-Output ("RUN " + $p); exit 0 }
    } catch {}
}
foreach ($p in $ports) {
    $l = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $p)
    try { $l.Start(); $l.Stop(); Write-Output ("FREE " + $p); exit 0 } catch {}
}
Write-Output "NONE"
