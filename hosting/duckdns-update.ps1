# Points noorpersonalspace.duckdns.org at this PC's current public IP.
# api.* and game.noorpersonalspace.africa are CNAMEs to it, so they follow.
# The token is read from duckdns.token next to this script (never commit that file).
$ErrorActionPreference = 'Stop'
$Domain = 'noorpersonalspace'
$Root   = $PSScriptRoot
$Token  = (Get-Content (Join-Path $Root 'duckdns.token') -Raw).Trim()
$LogDir = Join-Path $Root 'logs'
New-Item -ItemType Directory -Force $LogDir | Out-Null
$Log = Join-Path $LogDir 'duckdns.log'

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
try {
    # Invoke-RestMethod returns text; Invoke-WebRequest gives raw bytes for these replies.
    $ip = "$(Invoke-RestMethod -UseBasicParsing -TimeoutSec 20 'https://api.ipify.org')".Trim()
    $r  = "$(Invoke-RestMethod -UseBasicParsing -TimeoutSec 20 "https://www.duckdns.org/update?domains=$Domain&token=$Token&ip=")".Trim()
} catch {
    $ip = '?'; $r = 'ERROR ' + $_.Exception.Message
}

# Log only when something changes or fails, so the file stays small.
$last = if (Test-Path $Log) { Get-Content $Log -Tail 1 } else { '' }
if ($r -ne 'OK' -or $last -notmatch [regex]::Escape(" $ip ")) {
    "$(Get-Date -Format s) $ip $r" | Add-Content $Log
}
if ($r -ne 'OK') { exit 1 }
