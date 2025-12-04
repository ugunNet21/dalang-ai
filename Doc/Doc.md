# 🚀 Quick Start Guide

## ❓ Masalah yang Sering Terjadi

### **"Tidak ada postingan ditemukan"**

**Penyebab:** Instagram ganti selector HTML atau akun private/tidak ada post.

**Solusi:**

1. **Test selector dulu:**
```bash
node src/test-selector.js gugunii gugunii
```

Output akan menunjukkan selector mana yang bekerja.

2. **Pastikan akun PUBLIC:**
   - Buka Instagram manual
   - Cek apakah akun target public dan punya postingan

3. **Update selector di Instagram.js** jika perlu.

---

## 📝 Cara Menggunakan (Step by Step)

### **1. Setup Environment**

Edit `.env`:
```env
# Akun bot Anda (yang akan reply)
ACCOUNTS='[{"username": "gugunii", "password": ""}]'

# Akun yang dimonitor (bisa akun sendiri atau orang lain)
# Untuk monitoring postingan SENDIRI, isi dengan username Anda:
TARGET_ACCOUNTS='["gugunii"]'

# Atau untuk monitoring akun LAIN:
# TARGET_ACCOUNTS='["narendramodiin", "ganjar_pranowo"]'

# Keywords untuk filter KOMENTAR (bukan filter postingan!)
# Bot hanya reply ke komentar yang mengandung kata-kata ini
KEYWORDS='["info", "pajak", "cara", "mantap", "keren", "bagaimana"]'
```

**PENTING:** 
- `TARGET_ACCOUNTS` = akun yang POSTINGANNYA dimonitor
- `KEYWORDS` = kata-kata dalam KOMENTAR netizen yang akan di-reply

---

### **2. Login (Wajib!)**

```bash
npm run login:ig
# Atau: node src/login-tool.js ig gugunii
```

- Browser akan terbuka
- Login manual dengan Google/Facebook/Apple
- Tunggu sampai berhasil login
- Session akan tersimpan otomatis

---

### **3. Test Selector**

Sebelum run bot, test dulu apakah selector bekerja:

```bash
# Test di akun sendiri
npm run test:selector gugunii gugunii

# Test di akun lain
npm run test:selector gugunii narendramodiin
```

Output yang bagus:
```
✅ "a[href*="/p/"]"
   Found: 12 elements
   Sample URLs:
     1. https://www.instagram.com/p/ABC123/
     2. https://www.instagram.com/p/DEF456/
```

---

### **4. Jalankan Bot**

```bash
npm run bot:ig
# Atau: node src/cli.js ig
```

---

## 📊 Memahami Output Bot

### **Output Sukses:**

```
🚀 Starting Bot for: IG
======================================================================
🎯 TARGET ACCOUNTS: gugunii
🔑 KEYWORDS (for filtering comments):
   info, pajak, cara, mantap, keren
👤 BOT ACCOUNT: gugunii
======================================================================

💡 INFO: Bot akan membaca SEMUA komentar di setiap postingan,
   lalu HANYA reply ke komentar yang mengandung keyword di atas.

============================================================
🔍 Monitoring: @gugunii
============================================================
[IG-gugunii] 🏠 Own Account: @gugunii
[IG] 📂 Opening profile: https://www.instagram.com/gugunii/
[IG] 🔍 Searching for posts on page...
[IG] ✅ Found posts using selector: "a[href*="/p/"]"
[IG] ✅ Found 3 posts from @gugunii:
   1. https://www.instagram.com/p/ABC123/
   2. https://www.instagram.com/p/DEF456/
   3. https://www.instagram.com/p/GHI789/

──────────────────────────────────────────────────────────────────────
📍 POST: https://www.instagram.com/p/ABC123/
──────────────────────────────────────────────────────────────────────
[IG] 📥 Loading all comments...
[IG] 💬 Total Comments Found: 23
[IG] 📋 Sample comments (first 3):
   1. @user1: "Mantap banget nih kontennya!"
   2. @user2: "Info lengkapnya dong kak"
   3. @user3: "Keren! 🔥"
[IG] 🎯 Comments matching keywords: 3
[IG] ✨ Matched comments:
   1. @user1: "Mantap banget nih kontennya!"
   2. @user2: "Info lengkapnya dong kak"
   3. @user3: "Keren! 🔥"

┌────────────────────────────────────────────────────────────────────┐
│ 💬 REPLYING TO COMMENT
├────────────────────────────────────────────────────────────────────┤
│ 👤 User: @user1
│ 💭 Comment: "Mantap banget nih kontennya!"
│ 🔗 Post URL: https://www.instagram.com/p/ABC123/
│ 🤖 AI Reply: "Terima kasih atas apresiasinya! Kami akan terus..."
└────────────────────────────────────────────────────────────────────┘
✅ Reply sent successfully!
[History] ✅ Saved reply to @user1
```

---

### **Output Gagal:**

**Scenario 1: Tidak ada postingan**
```
[IG] ❌ Tidak ada postingan ditemukan di @narendramodiin
[IG] 💡 Tips:
   - Pastikan akun @narendramodiin adalah PUBLIC
   - Pastikan akun tersebut punya postingan
   - Instagram mungkin ganti selector HTML
   - Coba buka manual: https://www.instagram.com/narendramodiin/
```

**Solusi:** Jalankan `npm run test:selector` untuk cek selector.

---

**Scenario 2: Tidak ada komentar yang match**
```
[IG] 💬 Total Comments Found: 45
[IG] 🎯 Comments matching keywords: 0
[IG] ℹ️ No comments contain the target keywords. Skipping to next post.
[IG] 💡 Keywords: info, pajak, cara, mantap
```

**Solusi:** 
- Tambah lebih banyak keyword di `.env`
- Atau ganti keyword yang lebih umum seperti: `"terima", "kasih", "gimana", "dong"`

---

## 🎯 Mode Own Post vs Target Account

### **Own Post Mode** (Monitor postingan SENDIRI)

```env
ACCOUNTS='[{"username": "gugunii", "password": ""}]'
TARGET_ACCOUNTS='["gugunii"]'
```

Bot akan:
1. Login sebagai `gugunii`
2. Monitor postingan milik `gugunii` (diri sendiri)
3. Reply komentar netizen di postingan sendiri

---

### **Target Account Mode** (Monitor postingan ORANG LAIN)

```env
ACCOUNTS='[{"username": "bot_humas", "password": ""}]'
TARGET_ACCOUNTS='["kemenkeu", "pajakri"]'
```

Bot akan:
1. Login sebagai `bot_humas`
2. Monitor postingan milik `kemenkeu` dan `pajakri`
3. Reply komentar netizen di postingan mereka

---

## 🔧 Troubleshooting Commands

```bash
# Test koneksi Ollama
npm run test:ollama

# Test selector Instagram
npm run test:selector gugunii gugunii

# Login ulang
npm run login:ig

# Hapus session lama
rm sessions/ig_gugunii.json
npm run login:ig
```

---

## 📈 Tips Optimasi

### **Keyword yang Bagus:**

❌ **Terlalu spesifik:** `"info pajak lengkap"` (jarang match)  
✅ **Lebih umum:** `"info", "pajak", "lengkap"` (pisah jadi 3 keyword)

❌ **Terlalu panjang:** `"bagaimana cara bayar pajak online"`  
✅ **Pendek & natural:** `"bagaimana", "cara", "bayar", "pajak"`

### **Jumlah Keyword Ideal:**

- 10-20 keyword untuk coverage bagus
- Mix antara:
  - Question words: `kapan, dimana, bagaimana, berapa`
  - Action words: `cara, info, tolong, bantu`
  - Reactions: `mantap, keren, bagus, setuju`

---

## 🚨 Warning

1. **Jangan spam!** Instagram/TikTok bisa banned akun jika terlalu aktif
2. **Delay antar reply:** Min 5 detik (sudah diset di code)
3. **Max posts per session:** 3 posts per akun (sudah diset di code)
4. **Manual review:** Cek `history.csv` untuk monitor reply bot

---

**Need help?** Check `README.md` atau open issue di GitHub.