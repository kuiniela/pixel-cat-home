@echo off
chcp 65001 >nul
cd /d "%~dp0"
node scripts\build-single.js
echo.
echo 按任意键打开 dist 文件夹...
pause >nul
explorer dist
