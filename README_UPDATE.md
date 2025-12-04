# 🤖 Auto Reply Bot - Instansi Pemerintahan

Bot otomatis untuk membalas komentar netizen di Instagram, TikTok, dan YouTube dengan AI (Ollama) yang natural dan relevan.

## 📋 Fitur Utama

✅ **Monitor Akun Target** - Pantau postingan akun instansi pemerintahan  
✅ **Deteksi Keyword** - Otomatis reply komentar yang mengandung keyword tertentu  
✅ **AI-Powered Reply** - Gunakan Ollama (LLM lokal) untuk generate balasan natural  
✅ **Anti Duplicate** - Tracking history agar tidak reply 2x ke user yang sama  
✅ **Multi-Platform** - Instagram, TikTok, YouTube (dalam 1 sistem)  
✅ **Human-like Behavior** - Random delay, scroll, humanizer pattern  

## 🎯 Use Case

**Problem:** Instansi pemerintahan kesulitan merespons komentar netizen secara cepat dan interaktif.

**Solution:** Bot ini akan:
1. Monitor postingan akun instansi (misal: @kemenkeu, @pajakri)
2. Membaca semua komentar di setiap postingan
3. Deteksi komentar yang mengandung keyword (misal: "info pajak", "cara bayar", "mantap")
4. Auto-reply dengan AI yang relevan dan natural
5. Tracking agar tidak double reply ke user yang sama

## 🏗️ Struktur Project

```
auto-reply-bot/
├── .env                       # Konfigurasi (Akun, Keywords, Target)
├── history.csv                # Log reply (auto-generated)
├── sessions/                  # Session cookies (auto-generated)
├── package.json
├── src/
│   ├── config/
│   │   └── ollama.js          # LLM AI Generator
│   ├── core/
│   │   └── Browser.js         # Playwright Manager
│   ├── platforms/
│   │   ├── Instagram.js       # ✅ Bot Instagram (READY)
│   │   ├── Tiktok.js          # ✅ Bot TikTok (READY)
│   │   └── Youtube.js         # ✅ Bot YouTube (READY)
│   ├── services/
│   │   └── HistoryService.js  # Tracking Anti-Duplicate
│   ├── utils/
│   │   └── session.js         # Session Manager
│   ├── cli.js                 # 🚀 Entry Point CLI
│   ├── login-tool.js          # 🔐 Tool Login Manual
│   └── server.js              # 🌐 API Server (opsional)
```

## 📦 Instalasi

### 1. Clone & Install Dependencies

```bash
git clone <repo-url>
cd auto-reply-bot
npm install
npx playwright install chromium
```

### 2. Install Ollama (AI Lokal)

**Linux/Mac:**
```bash
curl -fsSL https://ollama.com/install.sh | sh
ollama pull gemma3:1b
ollama serve
```

**Windows:**  
Download dari [ollama.com](https://ollama.com) lalu install model:
```bash
ollama pull gemma3:1b
```

### 3. Konfigurasi `.env`

```bash
cp .env.example .env
nano .env
```

**Contoh `.env`:**
```env
PORT=3000

# Ollama Config
OLLAMA_HOST=http://127.0.0.1:11434
OLLAMA_MODEL=gemma3:1b

# Akun Bot (untuk login dan reply)
ACCOUNTS='[{"username": "bot_humas_kemenkeu", "password": ""}]'

# Akun Target (yang akan dimonitor postingannya)
TARGET_ACCOUNTS='["kemenkeu", "pajakri", "jokowi"]'

# Keywords Trigger (bot akan reply jika ada keyword ini)
KEYWORDS='["info pajak", "cara bayar pajak", "mantap", "keren", "bagaimana caranya", "tolong info", "kapan", "dimana"]'
```

## 🔐 Login Tool (Penting!)

Karena Instagram/TikTok memblokir login otomatis, gunakan tool ini untuk login manual:

```bash
# Instagram
node src/login-tool.js ig bot_humas_kemenkeu

# TikTok
node src/login-tool.js tiktok bot_tiktok_humas

# YouTube (Google Login)
node src/login-tool.js youtube bot_youtube_humas
```

**Cara Pakai:**
1. Browser akan terbuka otomatis
2. Login manual dengan Google/FB/Apple
3. Tunggu sampai selesai login
4. Session akan disimpan otomatis ke folder `sessions/`

## 🚀 Cara Menjalankan Bot

### Mode CLI (Recommended)

```bash
# Instagram
node src/cli.js ig

# TikTok
node src/cli.js tiktok

# YouTube
node src/cli.js youtube
```

### Mode Server (API)

```bash
node src/server.js
```

Lalu trigger via API:
```bash
curl http://localhost:3000/run/ig
curl http://localhost:3000/run/tiktok
curl http://localhost:3000/run/youtube
```

## 📊 Flow Kerja Bot

```
1. Bot Login (pakai session)
2. Buka Profil Akun Target (@kemenkeu)
3. Ambil 3 Postingan Terbaru
4. Untuk Setiap Postingan:
   ├─ Baca Semua Komentar
   ├─ Filter Komentar yang Mengandung Keyword
   ├─ Cek History (sudah pernah reply atau belum?)
   ├─ Generate AI Reply (Ollama)
   └─ Post Reply + Save History
5. Ulangi untuk Akun Target Berikutnya
```

## 🎨 Contoh Output

```
🚀 Starting Bot for: IG
📋 Mode: Reply to comments on target accounts

🎯 Target Accounts: kemenkeu, pajakri
🔑 Keywords: info pajak, cara bayar pajak, mantap
👤 Bot Account: bot_humas_kemenkeu

============================================================
🔍 Monitoring: @kemenkeu
============================================================
[IG] ✅ Ditemukan 3 postingan dari @kemenkeu

📍 Membuka post: https://instagram.com/p/ABC123/
💬 Total komentar ditemukan: 45
🎯 Komentar yang match keyword: 3

💬 Replying to @user123: "Kapan batas waktu lapor pajak tahunan?"
🤖 AI Reply: "Batas waktu lapor pajak tahunan untuk pribadi adalah 31 Maret. Untuk info lebih lengkap bisa cek website resmi kami ya 📱"
✅ Reply berhasil dikirim!
[History] ✅ Saved reply to @user123
```

## 🛡️ Anti-Detection Features

✅ **Random Delays** - Jeda acak antar aksi (1-8 detik)  
✅ **Human Scroll** - Scroll acak seperti manusia  
✅ **Typing Speed** - Ketik dengan delay (80ms per karakter)  
✅ **Session Cookies** - Reuse session agar tidak login berulang  
✅ **User-Agent Rotation** - (Optional: bisa ditambahkan)  

## 📝 History Tracking

Bot menyimpan log di `history.csv`:

```csv
timestamp,platform,bot_username,target_user,post_url,reply_text
2025-01-15T10:30:00Z,ig,bot_humas,user123,https://instagram.com/p/ABC,@user123 Terima kasih...
```

**Fungsi:**
- Mencegah double reply ke user yang sama
- Audit trail untuk laporan
- Analisis efektivitas keyword

## ⚙️ Kustomisasi

### Ubah Prompt AI

Edit file `src/config/ollama.js`:

```javascript
const prompt = `Kamu adalah staff humas instansi pemerintahan yang ramah dan profesional. 
Balas komentar netizen ini dengan sopan, informatif, dan relevan dalam 1 kalimat bahasa Indonesia yang natural.
Jangan gunakan emoji berlebihan, fokus pada isi yang membantu.

Komentar netizen: "${commentText}"

Balas:`;
```

### Ubah Jumlah Postingan yang Dimonitor

Edit file `src/platforms/Instagram.js` line 90:

```javascript
// Dari 3 menjadi 5
anchors => anchors.slice(0, 5).map(a => a.href)
```

### Tambah Fallback Reply

Edit file `src/config/ollama.js`:

```javascript
const getFallbackReply = (commentText) => {
    if (commentText.includes('pajak')) {
        return "Silakan hubungi call center kami di 1500-200";
    }
    // Tambah rules lainnya...
};
```

## 🐛 Troubleshooting

### 1. Bot Tidak Menemukan Komentar

**Problem:** `Total komentar ditemukan: 0`

**Solusi:**
- Instagram sering ganti selector HTML
- Buka Instagram manual, inspect element pada komentar
- Update selector di `scrapeComments()` function

### 2. Login Gagal Terus

**Problem:** Session expired

**Solusi:**
```bash
# Hapus session lama
rm sessions/ig_bot_humas.json

# Login ulang
node src/login-tool.js ig bot_humas
```

### 3. Ollama Error

**Problem:** `Ollama connection failed`

**Solusi:**
```bash
# Pastikan Ollama running
ollama serve

# Test koneksi
curl http://localhost:11434/api/tags
```

### 4. Rate Limit / IP Block

**Problem:** Instagram/TikTok blokir karena terlalu aktif

**Solusi:**
- Tambah delay lebih lama (8-15 detik)
- Kurangi jumlah postingan yang dimonitor
- Gunakan proxy/VPN (advanced)

## 🔮 Roadmap

- [ ] Dashboard Web UI
- [ ] Database (PostgreSQL/MongoDB) pengganti CSV
- [ ] Multi-account rotation
- [ ] Proxy support
- [ ] Sentiment analysis (skip komentar negatif)
- [ ] Schedule CRON job
- [ ] Telegram notification
- [ ] WhatsApp integration

## 📄 License

MIT License - Silakan modifikasi sesuai kebutuhan instansi Anda.

## 🤝 Contributing

Pull requests are welcome! Untuk perubahan besar, silakan buka issue dulu.

---

**Dibuat dengan ❤️ untuk meningkatkan responsivitas instansi pemerintahan kepada masyarakat**