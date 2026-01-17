@echo off
TITLE Shorts Video Agent - Launcher
echo 🚀 Memulai Shorts Video Agent...

:: 1. Cek Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js belum terinstall! Silakan install di https://nodejs.org/
    pause
    exit
)

:: 2. Install dependencies jika folder node_modules hilang
if not exist "node_modules\" (
    echo 📦 Menginstall dependencies (Pertama kali running)...
    call npm install
)

:: 3. Jalankan Server & Buka Browser
echo ⚡ Server sedang disiapkan di http://localhost:3000
start "" "http://localhost:3000"
npm run dev
pause
