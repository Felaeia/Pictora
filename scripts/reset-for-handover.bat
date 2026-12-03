@echo off
setlocal
rem Wipes ALL data (test registrations, payments, accounts, catalog) so the studio starts clean.
rem A backup is taken first. On the next start the sample catalog and the three sample accounts
rem (password pictora123) are created again: change the passwords in Admin, Staff straight away.
pushd "%~dp0.." || exit /b 1

powershell -NoProfile -Command "if (Get-Process pocketbase -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq (Resolve-Path '.\pocketbase.exe').Path }) { exit 1 }"
if errorlevel 1 (
    echo Pictora is running. Close the server window first, then run this again.
    popd
    exit /b 1
)
echo This deletes every client, payment, account and catalog entry.
set /p OK=Type RESET to continue: 
if not "%OK%"=="RESET" ( echo Cancelled. & popd & exit /b 0 )

call "%~dp0backup.bat" || ( echo Backup failed, nothing was deleted. & popd & exit /b 1 )
rmdir /s /q pb_data
echo Done. Start the server with run.bat.
popd
