@echo off
title Wumpus World AI Agent — Frontend

echo.
echo   Wumpus World AI Agent — Starting...
echo.

where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo   ERROR: Node.js not found. Please install from https://nodejs.org
    pause
    exit /b 1
)

cd /d "%~dp0backend"

if not exist node_modules (
    echo   Installing dependencies...
    npm install
)

echo   Starting backend on http://localhost:3001 ...
echo.
echo   Open http://localhost:3001 in your browser
echo   Press Ctrl+C to stop
echo.

start "" http://localhost:3001
node server.js
