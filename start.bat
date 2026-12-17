@echo off
cd /d "%~dp0"
echo =======================================================
echo   NutriBMI - Starting Full-Stack Application
echo =======================================================
echo 1. Starting Backend REST API Server (MongoDB)...
start /b node backend/server.js
timeout /t 2 >nul
echo 2. Starting Frontend Development Server (Vite)...
cd frontend
npm run dev
