#Requires -RunAsAdministrator
# One-time setup. Run in an ADMIN PowerShell from this folder:
#   powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1
# To remove everything again:
#   powershell -ExecutionPolicy Bypass -File .\setup-windows.ps1 -Remove
#
# Creates 4 scheduled tasks (folder "\Hosting\" in Task Scheduler) that start at boot,
# even before you log in:
#   Backend   node backend\server.js          (port 4000)
#   NeonRift  node hosting\neon-rift\server.js (port 8080)
#   Caddy     HTTPS for api.* and game.*      (ports 80 and 443)
#   DuckDNS   updates your IP every 5 minutes
#   LLM       local LLM dashboard (analysis-of-local-llm, port 3100), if that folder exists
param(
    [switch] $Remove,
    # The local LLM dashboard ("Node Interface" folder of analysis-of-local-llm).
    [string] $LlmDir = (Join-Path $env:USERPROFILE 'Desktop\git\git\analysis-of-local-llm\Node Interface')
)
$ErrorActionPreference = 'Stop'

$Root    = $PSScriptRoot
$Repo    = Split-Path $Root -Parent
$Backend = Join-Path $Repo 'backend'
$Game    = Join-Path $Root 'neon-rift'
$Caddy   = Join-Path $Root 'caddy\caddy.exe'
$Logs    = Join-Path $Root 'logs'
$Runner  = Join-Path $Root 'run-forever.ps1'
$TaskDir = '\Hosting\'
$Names   = 'Backend', 'NeonRift', 'Caddy', 'DuckDNS', 'LLM'
$LlmEnv  = Join-Path $Root 'llm.env'

# Stops only this project's servers (node ... server.js, caddy, and their keep-alive loops).
function Stop-OldServers {
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" |
        Where-Object { $_.CommandLine -match 'run-forever\.ps1' } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
        Where-Object { $_.CommandLine -match 'server\.js' } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Get-Process caddy -ErrorAction SilentlyContinue | Stop-Process -Force
}

if ($Remove) {
    foreach ($n in $Names) {
        Stop-ScheduledTask -TaskName $n -TaskPath $TaskDir -ErrorAction SilentlyContinue
        Unregister-ScheduledTask -TaskName $n -TaskPath $TaskDir -Confirm:$false -ErrorAction SilentlyContinue
    }
    Stop-OldServers
    Remove-NetFirewallRule -DisplayName 'Hosting HTTP 80', 'Hosting HTTPS 443' -ErrorAction SilentlyContinue
    Write-Host 'Removed all hosting tasks and firewall rules.' -ForegroundColor Yellow
    return
}

# ---------- checks
function Fail($msg) { Write-Host "`n  $msg`n" -ForegroundColor Red; exit 1 }
$NodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $NodeCmd) { Fail 'Node.js not found. Install the LTS version from https://nodejs.org, then reopen PowerShell.' }
$Node = $NodeCmd.Source
if (-not (Test-Path $Caddy)) { Fail "caddy.exe not found. Download it from https://caddyserver.com/download (Windows amd64) and save it as $Caddy" }
if (-not (Test-Path (Join-Path $Root 'duckdns.token'))) { Fail "Missing $Root\duckdns.token. Put your NEW DuckDNS token in it (one line)." }
if (-not (Test-Path (Join-Path $Backend '.env'))) { Fail "Missing $Backend\.env (APP_USER, APP_PASSWORD_HASH, JWT_SECRET, PORT=4000). See the README." }
# Caddy reads APP_USER and APP_PASSWORD_HASH from backend\.env to protect llm.* with the admin login.
$envText = Get-Content (Join-Path $Backend '.env') -Raw
if ($envText -notmatch '(?m)^\s*APP_USER\s*=\s*\S' -or $envText -notmatch '(?m)^\s*APP_PASSWORD_HASH\s*=\s*["'']?\$2[aby]\$') {
    Fail "backend\.env needs APP_USER and a bcrypt APP_PASSWORD_HASH (starting with `$2a`$ or `$2b`$). Caddy uses them for llm.noorpersonalspace.africa."
}
if (-not (Test-Path (Join-Path $Game 'neon_rift.html'))) { Fail "neon_rift.html not found in $Game" }

foreach ($port in 80, 443) {
    $busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
            Where-Object { (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).Name -ne 'caddy' }
    if ($busy) {
        $p = (Get-Process -Id $busy[0].OwningProcess).Name
        Fail "Port $port is already used by '$p'. Stop that program (for example IIS or another web server) and run this again."
    }
}

if (-not (Test-Path (Join-Path $Backend 'node_modules'))) {
    Write-Host 'Installing backend packages (npm install)...'
    Push-Location $Backend; & npm.cmd install --omit=dev; Pop-Location
    if ($LASTEXITCODE -ne 0) { Fail 'npm install failed in backend.' }
}
New-Item -ItemType Directory -Force $Logs | Out-Null

# ---------- local LLM dashboard (optional)
$HasLlm = Test-Path (Join-Path $LlmDir 'server.js')
if ($HasLlm) {
    if (-not (Test-Path (Join-Path $LlmDir 'node_modules'))) {
        Write-Host 'Installing LLM dashboard packages (npm install)...'
        Push-Location $LlmDir; & npm.cmd install --omit=dev; Pop-Location
        if ($LASTEXITCODE -ne 0) { Fail 'npm install failed in the LLM dashboard folder.' }
    }
    # The task runs as SYSTEM, so point it at YOUR user folder: that is where LM Studio keeps
    # its logs (.lmstudio) and the lms command. Edit llm.env to change the port or add LMSTUDIO_URL / LM_API_TOKEN.
    if (-not (Test-Path $LlmEnv)) {
        @(
            '# Environment for the LLM dashboard task (read by run-forever.ps1). Not committed to git.'
            "USERPROFILE=$env:USERPROFILE"
            "HOME=$env:USERPROFILE"
            'PORT=3100'
            '# LMSTUDIO_URL=http://localhost:1234'
            '# LM_API_TOKEN='
        ) | Set-Content -Encoding ASCII $LlmEnv
    }
} else {
    Write-Host "LLM dashboard not found in $LlmDir, skipping it (run again with -LlmDir <path> to add it)." -ForegroundColor Yellow
}

# ---------- firewall: only 80 and 443 are opened (4000 and 8080 stay private)
foreach ($r in @(@{ Name = 'Hosting HTTP 80'; Port = 80 }, @{ Name = 'Hosting HTTPS 443'; Port = 443 })) {
    if (-not (Get-NetFirewallRule -DisplayName $r.Name -ErrorAction SilentlyContinue)) {
        New-NetFirewallRule -DisplayName $r.Name -Direction Inbound -Protocol TCP -LocalPort $r.Port -Action Allow | Out-Null
    }
}

# ---------- scheduled tasks
$principal = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
$longRun   = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
               -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
$PS = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'

function Add-Service($name, $exe, $arguments, $workDir, $envFile = '') {
    $log  = Join-Path $Logs "$name.log"
    $taskArgs = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Runner`" -Exe `"$exe`" -Arguments `"$arguments`" -WorkDir `"$workDir`" -Log `"$log`""
    if ($envFile) { $taskArgs += " -EnvFile `"$envFile`"" }
    $act  = New-ScheduledTaskAction -Execute $PS -Argument $taskArgs -WorkingDirectory $workDir
    Stop-ScheduledTask -TaskName $name -TaskPath $TaskDir -ErrorAction SilentlyContinue
    Register-ScheduledTask -TaskName $name -TaskPath $TaskDir -Action $act -Trigger (New-ScheduledTaskTrigger -AtStartup) `
        -Settings $longRun -Principal $principal -Force | Out-Null
}

# Stop old copies so the new tasks start clean.
Stop-OldServers

Add-Service 'Backend'  $Node  'server.js'                                       $Backend
Add-Service 'NeonRift' $Node  'server.js 8080'                                  $Game
Add-Service 'Caddy'    $Caddy 'run --config Caddyfile --adapter caddyfile' $Root (Join-Path $Backend '.env')
if ($HasLlm) { Add-Service 'LLM' $Node 'server.js' $LlmDir $LlmEnv }

$ddnsAct  = New-ScheduledTaskAction -Execute $PS -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Root\duckdns-update.ps1`""
$every5   = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Days 3650)
$ddnsSet  = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 2)
Register-ScheduledTask -TaskName 'DuckDNS' -TaskPath $TaskDir -Action $ddnsAct -Trigger @((New-ScheduledTaskTrigger -AtStartup), $every5) `
    -Settings $ddnsSet -Principal $principal -Force | Out-Null

foreach ($n in $Names) {
    if (Get-ScheduledTask -TaskName $n -TaskPath $TaskDir -ErrorAction SilentlyContinue) { Start-ScheduledTask -TaskName $n -TaskPath $TaskDir }
}

# ---------- keep the PC awake when plugged in (a sleeping PC = site offline)
powercfg /change standby-timeout-ac 0 | Out-Null
powercfg /change hibernate-timeout-ac 0 | Out-Null

Start-Sleep -Seconds 8
Write-Host "`n  Setup done. Quick checks:" -ForegroundColor Green
$checks = @(@{ N = 'Backend (4000)'; U = 'http://127.0.0.1:4000/api/health' }, @{ N = 'NeonRift (8080)'; U = 'http://127.0.0.1:8080/' })
if ($HasLlm) { $checks += @{ N = 'LLM dashboard (3100)'; U = 'http://127.0.0.1:3100/api/health' } }
foreach ($t in $checks) {
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 $t.U | Out-Null; Write-Host "   OK    $($t.N)" -ForegroundColor Green }
    catch { Write-Host "   FAIL  $($t.N)  -> see $Logs" -ForegroundColor Red }
}
Write-Host "   DuckDNS log: $Logs\duckdns.log"
Write-Host "   Caddy log:   $Logs\Caddy.log  (certificates can take a minute on first run)"
Write-Host "`n  Then open https://game.noorpersonalspace.africa/?host from any PC.`n"
