# Status and control for the \Hosting\ scheduled tasks. Called by the backend's admin API
# (which runs as SYSTEM), and usable by hand from an admin PowerShell:
#   .\service-control.ps1                          (status of everything, as JSON)
#   .\service-control.ps1 -Action restart -Name NeonRift
#
# Services run inside run-forever.ps1, which relaunches the program 5 seconds after it exits.
# So "restart" just ends the program and lets that loop start it again.
param(
    [ValidateSet('status', 'start', 'stop', 'restart')] [string] $Action = 'status',
    [ValidateSet('', 'Backend', 'NeonRift', 'Caddy', 'DuckDNS', 'LLM')] [string] $Name = ''
)
$ErrorActionPreference = 'Stop'
$TaskPath = '\Hosting\'
$Names = 'Backend', 'NeonRift', 'Caddy', 'DuckDNS', 'LLM'

function Get-Runner([string] $n) {
    $needle = [regex]::Escape("\logs\$n.log")
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" |
        Where-Object { $_.CommandLine -match 'run-forever\.ps1' -and $_.CommandLine -match $needle } |
        Select-Object -First 1
}

function Get-Program($runner) {
    if (-not $runner) { return $null }
    Get-CimInstance Win32_Process -Filter "ParentProcessId=$($runner.ProcessId)" |
        Where-Object { $_.Name -ne 'conhost.exe' } |
        Select-Object -First 1
}

function Format-Date($d) {
    if (-not $d -or $d.Year -lt 2000) { return $null }
    return $d.ToString('o')
}

function Get-ServiceStatus([string] $n) {
    $t = Get-ScheduledTask -TaskPath $TaskPath -TaskName $n -ErrorAction SilentlyContinue
    if (-not $t) { return [ordered]@{ name = $n; installed = $false; running = $false } }
    $info = $t | Get-ScheduledTaskInfo
    $o = [ordered]@{
        name       = $n
        installed  = $true
        taskState  = "$($t.State)"
        lastRun    = Format-Date $info.LastRunTime
        lastResult = $info.LastTaskResult
        nextRun    = Format-Date $info.NextRunTime
        running    = $false
        pid        = $null
        started    = $null
        memoryMB   = $null
    }
    if ($n -eq 'DuckDNS') {
        # A short job that runs every 5 minutes: "healthy" means it is scheduled and its last run succeeded.
        $o.running = ("$($t.State)" -ne 'Disabled') -and ($info.LastTaskResult -eq 0)
        return $o
    }
    $prog = Get-Program (Get-Runner $n)
    if ($prog) {
        $p = Get-Process -Id $prog.ProcessId -ErrorAction SilentlyContinue
        $o.running = $true
        $o.pid = $prog.ProcessId
        if ($p) {
            $o.started = Format-Date $p.StartTime
            $o.memoryMB = [math]::Round($p.WorkingSet64 / 1MB, 1)
        }
    }
    return $o
}

function Stop-Service2([string] $n) {
    Stop-ScheduledTask -TaskPath $TaskPath -TaskName $n -ErrorAction SilentlyContinue
    $r = Get-Runner $n
    if ($r) {
        $prog = Get-Program $r
        Stop-Process -Id $r.ProcessId -Force -ErrorAction SilentlyContinue
        if ($prog) { Stop-Process -Id $prog.ProcessId -Force -ErrorAction SilentlyContinue }
    }
}

try {
    switch ($Action) {
        'status' {
            $list = if ($Name) { @(Get-ServiceStatus $Name) } else { $Names | ForEach-Object { Get-ServiceStatus $_ } }
            [ordered]@{ ok = $true; services = @($list) } | ConvertTo-Json -Depth 4 -Compress
            return
        }
        default { if (-not $Name) { throw 'Name is required for this action.' } }
    }

    $msg = ''
    switch ($Action) {
        'start' {
            if ($Name -eq 'DuckDNS') { Start-ScheduledTask -TaskPath $TaskPath -TaskName $Name; $msg = 'DuckDNS update started.' }
            elseif (Get-Runner $Name) { $msg = "$Name is already running." }
            else { Start-ScheduledTask -TaskPath $TaskPath -TaskName $Name; $msg = "$Name started." }
        }
        'stop' {
            if ($Name -eq 'DuckDNS') { Disable-ScheduledTask -TaskPath $TaskPath -TaskName $Name | Out-Null; $msg = 'DuckDNS updates paused (task disabled).' }
            else { Stop-Service2 $Name; $msg = "$Name stopped." }
        }
        'restart' {
            if ($Name -eq 'DuckDNS') {
                Enable-ScheduledTask -TaskPath $TaskPath -TaskName $Name | Out-Null
                Start-ScheduledTask -TaskPath $TaskPath -TaskName $Name
                $msg = 'DuckDNS enabled and update started.'
            } else {
                $prog = Get-Program (Get-Runner $Name)
                if ($prog) {
                    Stop-Process -Id $prog.ProcessId -Force
                    $msg = "$Name is restarting (back in about 5 seconds)."
                } else {
                    Stop-Service2 $Name
                    Start-ScheduledTask -TaskPath $TaskPath -TaskName $Name
                    $msg = "$Name started."
                }
            }
        }
    }
    [ordered]@{ ok = $true; message = $msg } | ConvertTo-Json -Compress
} catch {
    [ordered]@{ ok = $false; message = $_.Exception.Message } | ConvertTo-Json -Compress
    exit 1
}
