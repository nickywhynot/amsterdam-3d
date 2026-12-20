@echo off
cd /d "%~dp0"
node tools\serve.cjs --open
if errorlevel 1 pause
