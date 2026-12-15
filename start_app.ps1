$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting Albirr Address Manager..." -ForegroundColor Green

$backendJob = Start-Process -FilePath "$root\backend\.venv\Scripts\python.exe" `
    -ArgumentList "manage.py", "runserver", "127.0.0.1:8000" `
    -WorkingDirectory "$root\backend" `
    -PassThru

$frontendJob = Start-Process -FilePath "npm.cmd" `
    -ArgumentList "run", "dev" `
    -WorkingDirectory "$root\frontend" `
    -PassThru

Write-Host "Backend running on http://127.0.0.1:8000 (PID $($backendJob.Id))"
Write-Host "Frontend running on http://localhost:5173 (PID $($frontendJob.Id))"
Write-Host "Press Enter to stop both servers..."
Read-Host | Out-Null

Stop-Process -Id $backendJob.Id, $frontendJob.Id -ErrorAction SilentlyContinue
