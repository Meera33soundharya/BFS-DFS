@echo off
echo Starting Maze Race Game...
echo.
echo NOTE: Please keep this window open while playing.
echo.
echo Access the game in your browser at: http://localhost:5173
echo.

:: Ensure we are in the correct script directory
cd /d "%~dp0"

:: Open the browser immediately
start http://localhost:5173

:: Launch Vite directly using node to avoid npm path issues with '&' symbols
node "node_modules\vite\bin\vite.js"

pause
