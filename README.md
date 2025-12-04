## About

## Struktur
```bash
auto-reply-bot/
├── .env                  # Konfigurasi sensitif (Akun, URL Ollama)
├── package.json
├── src/
│   ├── config/           # Konfigurasi Env & Database
│   │   ├── env.js
│   │   └── ollama.js     # Koneksi ke Ollama Local
│   ├── core/             # Core Logic
│   │   ├── Browser.js    # Wrapper Playwright (Singleton)
│   │   └── Scraper.js    # Base Class untuk Scraper
│   ├── platforms/        # Logic spesifik per Sosmed
│   │   └── Instagram.js  # Implementasi Instagram
│   ├── services/         # Business Logic
│   │   ├── LlmService.js # Service generate text
│   │   └── QueueService.js # Mengatur antrian akun/keyword
│   ├── utils/
│   │   └── logger.js
│   └── server.js         # Entry point Express
```

## Lib
```bash
npm init -y
npm install express playwright dotenv axios winston
npx playwright install chromium
npm install --save-dev nodemon
```

## Run
```bash
# run server
node src/server.js

# cara server
http://localhost:3000/run/ig

# pakai cli
node src/cli.js ig
node src/cli.js tiktok

# pakai tool - ganti anone_dev dengan username ig
node src/login-tool.js ig anone_dev

```

## Postman
```bash
curl -X POST http://localhost:3000/trigger/instagram
```