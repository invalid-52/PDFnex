@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 first. & pause & exit /b 1)
node scripts/preview.mjs --open
if errorlevel 1 pause
