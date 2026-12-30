@echo off
cd /d "%~dp0"
node station.cjs map
if errorlevel 1 pause
