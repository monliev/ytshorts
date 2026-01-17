#!/bin/bash
# 1-CLICK START FOR MAC/LINUX
echo "🚀 Memulai Shorts Video Agent..."

# 1. Cek Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js belum terinstall! Silakan install di https://nodejs.org/"
    exit 1
fi

# 2. Install dependencies jika folder node_modules hilang
if [ ! -d "node_modules" ]; then
    echo "📦 Menginstall dependencies (Pertama kali running)..."
    npm install
fi

# 3. Jalankan Server & Buka Browser
echo "⚡ Server sedang disiapkan di http://localhost:3000"
(sleep 3 && open "http://localhost:3000") &
npm run dev
