@echo off
setlocal
rem Copies pb_data\ (database + signatures) to backups\<date_time>\. Stop the server first so the copy is consistent.
pushd "%~dp0.." || exit /b 1
if not exist pb_data ( echo Nothing to back up: pb_data not found. & popd & exit /b 1 )

powershell -NoProfile -Command "if (Get-Process pocketbase -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq (Resolve-Path '.\pocketbase.exe').Path }) { exit 1 }"
if errorlevel 1 (
    echo Pictora is running. Close the server window first, then run this again.
    popd
    exit /b 1
)

for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set STAMP=%%t
robocopy pb_data "backups\%STAMP%\pb_data" /E /NFL /NDL /NJH /NJS /NP >nul
if %errorlevel% geq 8 ( echo Backup failed. & popd & exit /b 1 )
echo Backup saved to backups\%STAMP%
popd
