@echo off
chcp 65001 >nul
title Сборка Крайград RP.apk
cd /d "%~dp0"

echo [1/4] Сборка игры...
call npm run build

echo [2/4] Установка Capacitor...
call npm install @capacitor/core @capacitor/cli @capacitor/android

echo [3/4] Инициализация Android-проекта...
if not exist "capacitor.config.json" (
    call npx cap init "Kraygrad RP" "com.kraygrad.rp" --web-dir=dist
)
if not exist "android" (
    call npx cap add android
)

echo [4/4] Копирование игры в Android и открытие сборки...
call npx cap sync android
call npx cap open android
pause
