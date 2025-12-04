// src/login-tool.js
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

// Setup Folder Session
const SESSION_DIR = path.join(__dirname, '../sessions');
if (!fs.existsSync(SESSION_DIR)) fs.mkdirSync(SESSION_DIR);

(async () => {
    // Ambil argumen platform (ig atau tiktok)
    const platform = process.argv[2]; 
    const username = process.argv[3]; // Opsional, hanya untuk penamaan file

    if (!platform || !['ig', 'tiktok'].includes(platform)) {
        console.error("❌ Cara pakai: node src/login-tool.js <ig|tiktok> <username_anda>");
        console.error("Contoh: node src/login-tool.js ig akun_saya");
        process.exit(1);
    }
    
    const fileName = username ? `${platform}_${username}.json` : `${platform}_session.json`;
    const filePath = path.join(SESSION_DIR, fileName);

    console.log(`🔵 Membuka Browser untuk Login Manual ${platform.toUpperCase()}...`);
    console.log(`⚠️  Silahkan Login pakai Google/FB/Apple. Saya akan menunggu...`);

    const browser = await chromium.launch({ 
        headless: false, // Wajib false agar Anda bisa lihat
        args: ['--disable-blink-features=AutomationControlled'] // Biar Google gak curiga
    });
    
    const context = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/110.0.0.0 Safari/537.36'
    });
    
    const page = await context.newPage();
    
    const url = platform === 'ig' ? 'https://www.instagram.com/' : 'https://www.tiktok.com/login';
    await page.goto(url);

    // --- LOOP MENUNGGU LOGIN SUKSES ---
    // Kita cek apakah elemen profil sudah muncul
    let isLoggedIn = false;
    let attempts = 0;
    
    // Selector indikator login sukses
    const successSelector = platform === 'ig' 
        ? 'svg[aria-label="Search"], svg[aria-label="Home"]' 
        : '[data-e2e="profile-icon"]';

    while (!isLoggedIn) {
        try {
            // Cek setiap 2 detik
            await page.waitForTimeout(2000);
            if (await page.$(successSelector)) {
                isLoggedIn = true;
                console.log("✅ Terdeteksi sudah login!");
            } else {
                process.stdout.write("."); // Indikator loading
                attempts++;
                // Timeout setelah 5 menit (300 detik)
                if (attempts > 150) {
                    console.error("\n❌ Waktu habis. Silahkan coba lagi.");
                    await browser.close();
                    process.exit(1);
                }
            }
        } catch (e) {
            // Ignore errors
        }
    }

    // Simpan Session
    console.log(`\n💾 Menyimpan sesi ke: ${filePath}`);
    await context.storageState({ path: filePath });
    
    console.log("🎉 BERHASIL! Sekarang Anda bisa menjalankan bot utama.");
    console.log("Tutup browser...");
    await browser.close();
})();