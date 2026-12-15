@echo off
cd /d "%~dp0"
node launch.mjs --lan
if errorlevel 1 pause
