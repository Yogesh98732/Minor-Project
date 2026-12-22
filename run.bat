@echo off
title Fitness_Stage - Starting...
color 0A

echo.
echo  ========================================
echo   Fitness_Stage - Fitness Tracker App
echo  ========================================
echo.

:: Set Node path
set NODE="C:\Program Files\nodejs\node.exe"
set NPM="C:\Program Files\nodejs\npm.cmd"

:: Check Node
%NODE% --version >nul 2>&1
if errorlevel 1 (
  echo  [ERROR] Node.js not found at C:\Program Files\nodejs
  echo  Please install Node.js from https://nodejs.org
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('%NODE% --version') do set NODEVER=%%v
echo  Node.js : %NODEVER%
echo.

:: ── Install root deps (concurrently) ─────────────────────────
if not exist "node_modules\concurrently" (
  echo  [1/3] Installing root dependencies...
  call %NPM% install --silent
  echo       Done.
) else (
  echo  [1/3] Root dependencies already installed.
)

:: ── Install server deps ───────────────────────────────────────
if not exist "server\node_modules\express" (
  echo  [2/3] Installing server dependencies...
  call %NPM% install --prefix server --silent
  echo       Done.
) else (
  echo  [2/3] Server dependencies already installed.
)

:: ── Install client deps ───────────────────────────────────────
if not exist "client\node_modules\vite" (
  echo  [3/3] Installing client dependencies...
  call %NPM% install --prefix client --silent
  echo       Done.
) else (
  echo  [3/3] Client dependencies already installed.
)

echo.
echo  ========================================
echo   Starting Fitness_Stage...
echo  ========================================
echo.
echo  Backend  : http://localhost:4000
echo  Frontend : http://localhost:5173
echo.
echo  Login with:
echo    Email   : demo@Fitness_Stage.app
echo    Password: demo1234
echo.
echo  (Make sure you ran database\setup.sql
echo   and database\seed.sql in MySQL Workbench)
echo.
echo  Press Ctrl+C to stop.
echo  ========================================
echo.

:: Open browser after 4 seconds
start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:5173"

:: Start both servers
call %NPM% run dev
pause
