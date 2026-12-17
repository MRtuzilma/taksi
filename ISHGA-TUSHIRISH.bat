@echo off
chcp 65001 >nul
cd /d "%~dp0"
title URGANCHGA
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js topilmadi. https://nodejs.org saytidan LTS versiyasini ornating, keyin shu faylni qayta oching.
  pause
  exit /b
)
start "" http://localhost:8080/
node server.js
pause
