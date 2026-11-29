@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\abrir-hangar.ps1"
if errorlevel 1 pause
