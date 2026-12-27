@echo off
cd /d "%~dp0frontend"
if not exist node_modules call npm install
echo Iniciando frontend en http://localhost:4200 ...
call npm start
pause
