@echo off
echo Starting WakeFlow Mobile Server...
echo.
echo Finding your IP address...
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
    set ip=%%b
)
echo Your IP: %ip%
echo.
echo Starting server on port 8000...
echo.
echo Open http://%ip%:8000 on your mobile device
echo.
echo Press Ctrl+C to stop the server
echo.

REM Try Python first
python -m http.server 8000 2>nul
if %errorlevel% neq 0 (
    echo Python not found, trying Node.js...
    npx http-server . -p 8000 -o
)

pause
