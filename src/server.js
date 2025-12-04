// src/server.js
const express = require('express');
const BrowserManager = require('./core/Browser');
const InstagramBot = require('./platforms/Instagram');
const TiktokBot = require('./platforms/Tiktok');
// const YoutubeBot = require('./platforms/Youtube'); // Opsional
const { getSessionPath, sessionExists } = require('./utils/session'); // Import baru
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

const accounts = JSON.parse(process.env.ACCOUNTS || '[]');
const keywords = JSON.parse(process.env.KEYWORDS || '[]');

app.get('/run/:platform', async (req, res) => {
    const platform = req.params.platform;
    res.json({ message: `Starting bot for ${platform}... Check terminal.` });

    console.log(`\n--- STARTING BOT: ${platform.toUpperCase()} ---`);
    const browser = await BrowserManager.init();
    const acc = accounts[0]; // Pakai akun pertama

    // 1. Cek apakah ada file session
    let contextOptions = { 
        locale: 'id-ID',
        viewport: { width: 1280, height: 720 } 
    };

    const sessionPath = getSessionPath(platform, acc.username);
    
    if (sessionExists(platform, acc.username)) {
        console.log(`[System] Loading saved session for ${acc.username}...`);
        contextOptions.storageState = sessionPath; // INJECT SESSION DISINI
    } else {
        console.log(`[System] No session found. Will perform manual login.`);
    }

    const context = await browser.newContext(contextOptions);
    const page = await context.newPage();

    try {
        let bot;
        // Kita oper sessionPath ke class bot agar dia bisa save nanti
        if (platform === 'ig') {
            bot = new InstagramBot(page, acc.username, acc.password, sessionPath);
        } else if (platform === 'tiktok') {
            bot = new TiktokBot(page, acc.username, acc.password, sessionPath);
        }

        // Jalankan Login (Logic login akan diperbarui di bawah)
        await bot.login();
        
        // Loop Keywords
        for (const keyword of keywords) {
            await bot.searchAndReply(keyword);
            await page.waitForTimeout(3000);
        }

    } catch (error) {
        console.error("Bot Error:", error);
    } finally {
        console.log(`--- FINISHED ${platform.toUpperCase()} ---`);
        // await context.close(); 
    }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));