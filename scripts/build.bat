@echo off
rem Typecheck and build the app into pb_public\ (PocketBase serves it on the same port as the API).
pushd "%~dp0.." || exit /b 1
if not exist node_modules call npm ci || exit /b 1
call npm run build
set RC=%errorlevel%
popd
exit /b %RC%
