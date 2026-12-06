# Keeps one program running: if it stops or crashes, it is started again after 5 seconds.
# Used by the scheduled tasks that setup-windows.ps1 creates.
param(
    [Parameter(Mandatory)] [string] $Exe,
    [string] $Arguments = '',
    [Parameter(Mandatory)] [string] $WorkDir,
    [Parameter(Mandatory)] [string] $Log
)
New-Item -ItemType Directory -Force (Split-Path $Log) | Out-Null
Set-Location $WorkDir
while ($true) {
    "[$(Get-Date -Format s)] starting: $Exe $Arguments" | Add-Content $Log
    # Output of the latest run goes to <name>.log.out / .log.err (replaced on each restart).
    $p = Start-Process -FilePath $Exe -ArgumentList $Arguments -WorkingDirectory $WorkDir -NoNewWindow -PassThru -Wait `
            -RedirectStandardOutput "$Log.out" -RedirectStandardError "$Log.err"
    "[$(Get-Date -Format s)] exited with code $($p.ExitCode), restarting in 5s" | Add-Content $Log
    Start-Sleep -Seconds 5
}
