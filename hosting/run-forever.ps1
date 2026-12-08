# Keeps one program running: if it stops or crashes, it is started again after 5 seconds.
# Used by the scheduled tasks that setup-windows.ps1 creates.
param(
    [Parameter(Mandatory)] [string] $Exe,
    [string] $Arguments = '',
    [Parameter(Mandatory)] [string] $WorkDir,
    [Parameter(Mandatory)] [string] $Log,
    # Optional KEY=VALUE file; each line becomes an environment variable for the program.
    [string] $EnvFile = ''
)
New-Item -ItemType Directory -Force (Split-Path $Log) | Out-Null
if ($EnvFile -and (Test-Path $EnvFile)) {
    foreach ($line in Get-Content $EnvFile) {
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
            $name = $Matches[1]; $value = $Matches[2]
            if ($value -match '^"(.*)"$' -or $value -match "^'(.*)'$") { $value = $Matches[1] }
            [Environment]::SetEnvironmentVariable($name, $value, 'Process')
        }
    }
}
Set-Location $WorkDir
while ($true) {
    "[$(Get-Date -Format s)] starting: $Exe $Arguments" | Add-Content $Log
    # Output of the latest run goes to <name>.log.out / .log.err (replaced on each restart).
    $p = Start-Process -FilePath $Exe -ArgumentList $Arguments -WorkingDirectory $WorkDir -NoNewWindow -PassThru -Wait `
            -RedirectStandardOutput "$Log.out" -RedirectStandardError "$Log.err"
    "[$(Get-Date -Format s)] exited with code $($p.ExitCode), restarting in 5s" | Add-Content $Log
    Start-Sleep -Seconds 5
}
