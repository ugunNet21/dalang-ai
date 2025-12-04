// src/cli.js
const BrowserManager = require('./core/Browser');
const InstagramBot = require('./platforms/Instagram');
const TiktokBot = require('./platforms/Tiktok');
const { getSessionPath, sessionExists } = require('./utils/session');
require('dotenv').config();

const run = async () => {
    const platform = process.argv[2]; 
    
    if (!platform) {
        console.error("❌ Mohon sebutkan platform! Contoh: node src/cli.js ig");
        process.exit(1);
    }

    console.log(`🚀 Starting Bot for: ${platform.toUpperCase()}`);
    console.log(`📋 Mode: Reply to comments on target accounts\n`);
    
    const accounts = JSON.parse(process.env.ACCOUNTS || '[]');
    const targetAccounts = JSON.parse(process.env.TARGET_ACCOUNTS || '[]');
    const keywords = JSON.parse(process.env.KEYWORDS || '[]');

    if (accounts.length === 0) {
        console.error("❌ Tidak ada akun bot di .env! Silahkan edit .env dulu.");
        process.exit(1);
    }

    if (targetAccounts.length === 0) {
        console.error("❌ Tidak ada TARGET_ACCOUNTS di .env! Silahkan tambahkan akun yang ingin dimonitor.");
        process.exit(1);
    }

    if (keywords.length === 0) {
        console.error("❌ Tidak ada KEYWORDS di .env! Silahkan tambahkan keyword trigger.");
        process.exit(1);
    }

    const botUsername = accounts[0].username;
    
    console.log(`${'='.repeat(70)}`);
    console.log(`🎯 TARGET ACCOUNTS: ${targetAccounts.join(', ')}`);
    console.log(`🔑 KEYWORDS (for filtering comments):`);
    console.log(`   ${keywords.join(', ')}`);
    console.log(`👤 BOT ACCOUNT: ${botUsername}`);
    console.log(`${'='.repeat(70)}\n`);
    
    console.log(`💡 INFO: Bot akan membaca SEMUA komentar di setiap postingan,`);
    console.log(`   lalu HANYA reply ke komentar yang mengandung keyword di atas.\n`);

    const browser = await BrowserManager.init();
    
    // Loop semua akun bot (biasanya cuma 1)
    for (const acc of accounts) {
        console.log(`\n👤 Using Bot Account: ${acc.username}`);
        
        const sessionPath = getSessionPath(platform, acc.username);
        let contextOptions = { 
            locale: 'id-ID', 
            viewport: { width: 1280, height: 720 } 
        };
        
        if (sessionExists(platform, acc.username)) {
            contextOptions.storageState = sessionPath;
        }

        const context = await browser.newContext(contextOptions);
        const page = await context.newPage();

        try {
            let bot;
            if (platform === 'ig') {
                bot = new InstagramBot(page, acc.username, acc.password, sessionPath);
            } else if (platform === 'tiktok') {
                bot = new TiktokBot(page, acc.username, acc.password, sessionPath);
            } else {
                console.error(`❌ Platform ${platform} belum didukung.`);
                process.exit(1);
            }

            // 1. Login
            await bot.login();

            // 2. Monitor setiap akun target
            for (const targetAccount of targetAccounts) {
                console.log(`\n${'='.repeat(60)}`);
                console.log(`🔍 Monitoring: @${targetAccount}`);
                console.log(`${'='.repeat(60)}`);
                
                if (platform === 'ig') {
                    await bot.monitorAndReply(targetAccount, keywords);
                } else if (platform === 'tiktok') {
                    // TODO: Implementasi untuk TikTok
                    console.log(`[TikTok] monitorAndReply belum diimplementasi.`);
                }
                
                // Delay antar target account
                await page.waitForTimeout(8000);
            }

        } catch (e) {
            console.error(`❌ Error on account ${acc.username}:`, e);
        } finally {
            await context.close();
        }
    }

    console.log("\n✅ All tasks finished. Closing browser.");
    await browser.close();
    process.exit(0);
};

run();