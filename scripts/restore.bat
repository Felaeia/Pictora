@echo off
setlocal
rem Restores pb_data\ from a folder in backups\. The current data is saved first as backups\before_restore_<time>.
pushd "%~dp0.." || exit /b 1

powershell -NoProfile -Command "if (Get-Process pocketbase -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq (Resolve-Path '.\pocketbase.exe').Path }) { exit 1 }"
if errorlevel 1 (
    echo Pictora is running. Close the server window first, then run this again.
    popd
    exit /b 1
)

echo Available backups:
dir /b /ad backups 2>nul
echo.
set /p NAME=Type the backup folder name to restore (empty to cancel): 
if "%NAME%"=="" ( popd & exit /b 0 )
if not exist "backups\%NAME%\pb_data" ( echo No such backup. & popd & exit /b 1 )

for /f %%t in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd_HHmmss"') do set STAMP=%%t
if exist pb_data robocopy pb_data "backups\before_restore_%STAMP%\pb_data" /E /NFL /NDL /NJH /NJS /NP >nul
rmdir /s /q pb_data
robocopy "backups\%NAME%\pb_data" pb_data /E /NFL /NDL /NJH /NJS /NP >nul
if %errorlevel% geq 8 ( echo Restore failed. Your previous data is in backups\before_restore_%STAMP% & popd & exit /b 1 )
echo Restored %NAME%. Previous data kept in backups\before_restore_%STAMP%
popd
