# Panduan Shorts Video Agent Portable (1-Klik) 🚀

Aplikasi ini sekarang mendukung "Portable Mode". Anda bisa memindahkan folder project ini ke PC lain dan menjalankannya dengan satu klik.

## Persiapan di PC Baru
Hanya ada 2 syarat agar aplikasi ini jalan di PC manapun:

### 1. Install Node.js
Download dan install dari: [https://nodejs.org/](https://nodejs.org/) (Pilih versi LTS).

### 2. Sertakan FFmpeg (Tanpa Install System)
Agar Anda tidak perlu install FFmpeg lewat command line/terminal di PC baru, Anda bisa memasukkan file FFmpeg langsung ke dalam folder aplikasi:
1.  Buat folder baru bernama `bin` di dalam folder utama project ini.
2.  Download FFmpeg:
    *   **Windows**: Download dari [gyan.dev](https://www.gyan.dev/ffmpeg/builds/ffmpeg-git-essentials.7z), ambil file `ffmpeg.exe` dan `ffprobe.exe` di dalam folder `bin`.
    *   **Mac**: Download dari [evermeet.cx](https://evermeet.cx/ffmpeg/), ambil file `ffmpeg` dan `ffprobe`.
3.  Masukkan file-file tersebut ke folder `bin` di project ini.

## Cara Menjalankan
Cukup klik file berikut sesuai sistem operasi Anda:

*   **Mac/Linux**: Klik 2x file `START-MAC.sh`
*   **Windows**: Klik 2x file `START-WINDOWS.bat`

---
*Aplikasi akan otomatis menginstall library yang dibutuhkan saat pertama kali dijalankan.*
