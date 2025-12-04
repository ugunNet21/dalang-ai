// src/platforms/Tiktok.js
const { generateReply } = require('../config/ollama');
const HistoryService = require('../services/HistoryService');

class TiktokBot {
    constructor(page, username, password, sessionPath) {
        this.page = page;
        this.username = username;
        this.password = password;
        this.sessionPath = sessionPath;
    }

    async humanDelay(min = 1000, max = 3000) {
        const delay = Math.floor(Math.random() * (max - min + 1) + min);
        await this.page.waitForTimeout(delay);
    }

    async login() {
        console.log(`[TikTok-${this.username}] Checking login status...`);
        await this.page.goto('https://www.tiktok.com/');
        await this.page.waitForTimeout(3000);

        const isLoggedIn = await this.page.$('[data-e2e="profile-icon"]');

        if (isLoggedIn) {
            console.log(`[TikTok-${this.username}] Already logged in via Session!`);
            return;
        }

        console.log(`[TikTok-${this.username}] Performing login...`);
        await this.page.goto('https://www.tiktok.com/login/phone-or-email/email');
        
        try {
            await this.page.waitForSelector('input[name="username"]');
            await this.page.fill('input[name="username"]', this.username);
            await this.page.fill('input[type="password"]', this.password);
            await this.page.click('button[type="submit"]');
            
            console.log("⚠️  PLEASE SOLVE CAPTCHA MANUALLY IN BROWSER ⚠️");
            
            await this.page.waitForSelector('[data-e2e="profile-icon"]', { timeout: 120000 });
            
            console.log(`[TikTok-${this.username}] Login Success! Saving session...`);
            await this.page.context().storageState({ path: this.sessionPath });
            console.log(`[TikTok-${this.username}] Session saved.`);

        } catch (e) {
            console.error(`[TikTok] Login process failed or timed out: ${e.message}`);
        }
    }

    /**
     * Monitor dan reply komentar di video akun target
     */
    async monitorAndReply(targetAccount, keywords) {
        console.log(`[TikTok-${this.username}] 🎯 Monitoring account: @${targetAccount}`);
        
        // 1. Buka profile akun target
        await this.page.goto(`https://www.tiktok.com/@${targetAccount}`);
        await this.humanDelay(3000, 5000);

        // 2. Ambil video terbaru (3 video terakhir)
        const videos = await this.page.$$eval(
            'div[data-e2e="user-post-item"] a',
            anchors => anchors.slice(0, 3).map(a => a.href)
        );

        if (videos.length === 0) {
            console.log(`[TikTok] ⚠️ Tidak ada video di akun @${targetAccount}`);
            return;
        }

        console.log(`[TikTok] ✅ Ditemukan ${videos.length} video dari @${targetAccount}`);

        // 3. Loop setiap video
        for (const videoUrl of videos) {
            console.log(`\n[TikTok] 📍 Membuka video: ${videoUrl}`);
            await this.page.goto(videoUrl);
            await this.humanDelay(3000, 4000);

            // 4. Scroll ke section komentar
            await this.page.evaluate(() => window.scrollBy(0, 300));
            await this.humanDelay(2000, 3000);

            // 5. Scrape komentar
            const comments = await this.scrapeComments();
            console.log(`[TikTok] 💬 Total komentar ditemukan: ${comments.length}`);

            // 6. Filter komentar yang mengandung keyword
            const matchedComments = this.filterCommentsByKeywords(comments, keywords);
            console.log(`[TikTok] 🎯 Komentar yang match keyword: ${matchedComments.length}`);

            // 7. Reply ke komentar yang match
            for (const comment of matchedComments) {
                await this.replyToComment(comment, videoUrl);
                await this.humanDelay(5000, 8000);
            }
        }
    }

    /**
     * Scrape komentar dari video TikTok
     */
    async scrapeComments() {
        return await this.page.evaluate(() => {
            const comments = [];
            const commentElements = document.querySelectorAll('[data-e2e="comment-item"]');
            
            commentElements.forEach((el, index) => {
                try {
                    const usernameEl = el.querySelector('[data-e2e="comment-username"]');
                    const username = usernameEl ? usernameEl.innerText : 'unknown';
                    
                    const textEl = el.querySelector('[data-e2e="comment-level-1"]');
                    const text = textEl ? textEl.innerText : '';
                    
                    if (text.trim()) {
                        comments.push({
                            username,
                            text,
                            index
                        });
                    }
                } catch (err) {
                    console.log('Error parsing comment:', err);
                }
            });
            
            return comments;
        });
    }

    /**
     * Filter komentar berdasarkan keyword
     */
    filterCommentsByKeywords(comments, keywords) {
        return comments.filter(comment => {
            const lowerText = comment.text.toLowerCase();
            
            const hasKeyword = keywords.some(keyword => 
                lowerText.includes(keyword.toLowerCase())
            );
            
            const uniqueId = `${comment.username}_${comment.text.substring(0, 20)}`;
            const alreadyReplied = HistoryService.isProcessed(uniqueId);
            
            return hasKeyword && !alreadyReplied;
        });
    }

    /**
     * Reply komentar di TikTok
     */
    async replyToComment(comment, videoUrl) {
        try {
            console.log(`[TikTok] 💬 Replying to @${comment.username}: "${comment.text.substring(0, 40)}..."`);
            
            const aiReply = await generateReply(comment.text);
            console.log(`[TikTok] 🤖 AI Reply: "${aiReply}"`);
            
            // Klik tombol reply pada komentar
            const replyButtons = await this.page.$$('[data-e2e="comment-reply-btn"]');
            if (replyButtons[comment.index]) {
                await replyButtons[comment.index].click();
                await this.humanDelay(1000, 2000);
            }
            
            // Ketik reply
            const commentInputSelector = '[data-e2e="comment-input"]';
            await this.page.waitForSelector(commentInputSelector, { timeout: 5000 });
            await this.page.click(commentInputSelector);
            
            const replyText = `@${comment.username} ${aiReply}`;
            await this.page.keyboard.type(replyText, { delay: 80 });
            await this.humanDelay(1000, 2000);
            
            // Post reply
            await this.page.keyboard.press('Enter');
            console.log(`[TikTok] ✅ Reply berhasil dikirim!`);
            
            // Save history
            const uniqueId = `${comment.username}_${comment.text.substring(0, 20)}`;
            HistoryService.save('tiktok', this.username, comment.username, videoUrl, replyText);
            
            return true;
            
        } catch (e) {
            console.log(`[TikTok] ❌ Gagal reply komentar: ${e.message}`);
            return false;
        }
    }

    /**
     * LEGACY: Fungsi lama (deprecated)
     */
    async searchAndReply(keyword) {
        console.log(`[TikTok-${this.username}] ⚠️ searchAndReply() is deprecated. Use monitorAndReply() instead.`);
        console.log(`[TikTok-${this.username}] Searching: ${keyword}`);
        
        await this.page.goto(`https://www.tiktok.com/search?q=${keyword}`);
        await this.page.waitForSelector('[data-e2e="search_top-item"]');
        await this.page.click('[data-e2e="search_top-item"]');
        await this.page.waitForTimeout(3000);

        const description = await this.page.evaluate(() => {
            const el = document.querySelector('[data-e2e="browse-video-desc"]');
            return el ? el.innerText : "Video seru";
        });

        console.log(`[TikTok] Context: ${description.substring(0, 30)}...`);
        const replyText = await generateReply(description);
        console.log(`[TikTok] Generated: ${replyText}`);

        try {
            await this.page.click('[data-e2e="comment-input-inner"]');
            await this.page.keyboard.type(replyText, { delay: 50 });
            await this.page.waitForTimeout(500);
            await this.page.keyboard.press('Enter');
            console.log(`[TikTok] Comment posted.`);
        } catch (e) {
            console.error(`[TikTok] Failed to comment: ${e.message}`);
        }
    }
}

module.exports = TiktokBot;