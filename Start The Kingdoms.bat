@echo off
setlocal
title The Kingdoms
pushd "%~dp0" || goto failed
where node.exe >nul 2>&1 || goto neednode
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" || goto neednode
if not exist "node_modules\ws\index.js" goto install
if exist "node_modules\three\examples\js\loaders\GLTFLoader.js" goto launch
:install
if not exist "package-lock.json" (
  echo Game files are missing. Extract the complete game folder again.
  goto failed
)
echo Installing game dependencies for the first launch...
call npm.cmd ci
if errorlevel 1 goto failed
:launch
echo Starting The Kingdoms. Keep this window open while playing.
node scripts\serve.mjs --host 127.0.0.1 --open
if errorlevel 1 goto failed
popd
exit /b 0
:neednode
echo Install Node.js 24 or newer from https://nodejs.org/ and run this file again.
:failed
echo See "how to start.txt" for help.
pause
exit /b 1
