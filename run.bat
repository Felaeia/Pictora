@echo off
setlocal
pushd "%~dp0" || exit /b 1
title Pictora Server

if "%~1"=="--dev" goto :dev
if "%~1"=="--build" goto :build
goto :server

:dev
call "%~dp0scripts\dev.bat"
popd
exit /b %ERRORLEVEL%

:build
call "%~dp0scripts\build.bat"
if %errorlevel% neq 0 (
    echo Build failed. Not starting the server.
    pause
    popd
    exit /b 1
)

:server
if not exist "%~dp0pocketbase.exe" (
    echo pocketbase.exe is missing. Download PocketBase 0.41 for Windows and put pocketbase.exe next to run.bat.
    pause
    popd
    exit /b 1
)
if not exist "%~dp0pb_public\index.html" (
    echo The app is not built yet. Run:  run.bat --build
    pause
    popd
    exit /b 1
)

set PORT=8090
if exist "%~dp0.env" for /f "usebackq tokens=1,* delims==" %%a in ("%~dp0.env") do if /i "%%a"=="PICTORA_PORT" set PORT=%%b

set IP=
for /f "usebackq tokens=*" %%a in (`powershell -NoProfile -Command "[System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() | Where-Object { $_.OperationalStatus -eq 'Up' -and $_.NetworkInterfaceType -ne 'Loopback' -and $_.Description -notmatch 'Virtual|VMware|Hyper-V|WSL|TAP' } | ForEach-Object { $_.GetIPProperties().UnicastAddresses | Where-Object { $_.Address.AddressFamily -eq 'InterNetwork' } | ForEach-Object { $_.Address.ToString() } } | Select-Object -First 1"`) do set IP=%%a
if "%IP%"=="" set IP=127.0.0.1
set IP=%IP: =%

echo.
echo ========================================================
echo   Pictora Server
echo ========================================================
echo.
echo   Clients (registration):  http://%IP%:%PORT%
echo   Staff login:             http://%IP%:%PORT%/#/login
echo   On this PC:              http://localhost:%PORT%/#/login
echo   Admin dashboard:   http://%IP%:%PORT%/_/   (PocketBase superuser)
echo.
echo   Put  http://%IP%:%PORT%  in the app under
echo   Admin, Studio and QR, so QR code 2 opens the right page.
echo.
echo   First run signs in as admin / cashier / photographer with
echo   the password  pictora123 . Change them in Admin, Staff.
echo ========================================================
echo.

"%~dp0pocketbase.exe" serve --http=0.0.0.0:%PORT%
popd
