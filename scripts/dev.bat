@echo off
rem Development: PocketBase on :8090 and the Vite dev server on :5173, each in its own window.
pushd "%~dp0.." || exit /b 1
if not exist node_modules call npm ci
start "Pictora PocketBase" cmd /k "pocketbase.exe serve --http=0.0.0.0:8090"
start "Pictora Vite" cmd /k "npm run dev"
popd
