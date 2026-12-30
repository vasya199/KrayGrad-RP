@echo off
chcp 65001 >nul
title Kraygrad RP - Server 3000 + PC Client

cd /d "%~dp0"

if not exist "dist\index.html" (
    if exist "package.json" (
        echo [1/3] Папка dist не найдена, собираю проект...
        call npm run build
    )
)

echo [2/3] Запуск веб-сервера для телефона на порту 3000...
start "Kraygrad RP Web-Server (Port 3000)" cmd /k "node server.js"

timeout /t 2 /nobreak >nul

echo [3/3] Запуск игры на ПК (npm start)...
call npm start
