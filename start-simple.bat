@echo off
chcp 65001 > nul
title 食堂菜单系统 - 简化版

echo.
echo ========================================
echo    食堂菜单系统 - 简化版
echo ========================================
echo.

:: 检查Node.js
node --version > nul 2>&1
if errorlevel 1 (
    echo ❌ 错误：未找到Node.js，请先安装Node.js
    pause
    exit /b 1
)

echo ✅ Node.js环境检查通过

:: 检查依赖
if not exist "node_modules" (
    echo 📦 依赖包不存在，正在安装...
    npm install
    if errorlevel 1 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
    echo ✅ 依赖安装完成
) else (
    echo ✅ 依赖包已存在
)

:: 启动简化版服务器
echo.
echo 🚀 启动简化版服务器...

echo.

node server-simple.js

pause


