@echo off
setlocal
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js is not on PATH. Install Node.js LTS from https://nodejs.org/ and reopen Windows Terminal.
  pause
  exit /b 1
)
node "%~dp0run.mjs" --sound %*
if errorlevel 1 pause
