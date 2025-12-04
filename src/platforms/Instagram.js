// src/platforms/Instagram.js
const { generateReply } = require('../config/ollama');
const HistoryService = require('../services/HistoryService');

class InstagramBot {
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

    async randomScroll() {
        console.log(`[Humanizer] Scrolling randomly...`);
        await this.page.evaluate(async () => {
            const distance = Math.floor(Math.random() * 500) + 100;
            window.scrollBy(0, distance);
        });
        await this.humanDelay(2000, 4000);
    }

    async handlePopups() {
        try {
            const notNowBtn = await this.page.$('button:has-text("Not Now")');
            if (notNowBtn) {
                console.log(`[IG-${this.username}] Closing "Not Now" popup...`);
                await notNowBtn.click();
                await this.page.waitForTimeout(1000);
            }
        } catch (e) {
            // Ignore
        }
    }

    async login() {
        console.log(`[IG-${this.username}] Opening Instagram...`);
        await this.page.goto('https://www.instagram.com/');
        
        try {
            await this.page.waitForLoadState('domcontentloaded'); 
            await this.handlePopups();
        } catch (e) {
            console.log("⚠️ Loading state warning (ignoring):", e.message);
        }

        console.log(`[IG-${this.username}] Verifying session...`);
        
        try {
            await this.page.waitForSelector('svg[aria-label="Search"], svg[aria-label="Home"], svg[aria-label="Instagram"], div[role="navigation"]', { timeout: 8000 });
            
            console.log(`[IG-${this.username}] ✅ Login valid via Session!`);
            return; 

        } catch (e) {
            console.log(`[IG-${this.username}] ⚠️ Session invalid/expired.`);
        }

        if (!this.password || this.password.length < 5 || this.password === "LOGIN_VIA_GOOGLE_SKIP") {
            console.error(`[IG-${this.username}] ❌ Gagal memuat sesi & Password tidak tersedia (Login Google).`);
            console.error(`Saran: Hapus file session lama, lalu jalankan 'node src/login-tool.js ig ${this.username}' lagi.`);
            throw new Error("Login Failed: Session expired and no password provided.");
        }

        console.log(`[IG-${this.username}] Attempting manual login...`);
        await this.page.goto('https://www.instagram.com/accounts/login/');
        await this.page.waitForSelector('input[name="username"]');
        await this.page.fill('input[name="username"]', this.username);
        await this.humanDelay(500, 1000);
        await this.page.fill('input[name="password"]', this.password);
        await this.page.click('button[type="submit"]');
        await this.page.waitForNavigation({ waitUntil: 'networkidle' });
        
        await this.page.context().storageState({ path: this.sessionPath });
        console.log(`[IG-${this.username}] New session saved.`);
    }

    /**
     * FUNGSI BARU: Monitor postingan akun target dan reply komentar yang mengandung keyword
     */
    async monitorAndReply(targetAccount, keywords) {
        const isOwnPost = targetAccount === this.username;
        const accountType = isOwnPost ? '🏠 Own Account' : '🎯 Target Account';
        
        console.log(`[IG-${this.username}] ${accountType}: @${targetAccount}`);
        
        // 1. Buka profile akun target
        const profileUrl = `https://www.instagram.com/${targetAccount}/`;
        console.log(`[IG] 📂 Opening profile: ${profileUrl}`);
        
        await this.page.goto(profileUrl);
        await this.humanDelay(3000, 5000);

        // 2. Debug: Screenshot untuk cek apakah page loaded
        console.log(`[IG] 🔍 Searching for posts on page...`);

        // 3. Ambil postingan terbaru - GUNAKAN MULTIPLE SELECTORS
        let posts = [];
        
        // Coba beberapa selector berbeda (Instagram sering ganti)
        const selectors = [
            'article a[href*="/p/"]',           // Selector lama
            'a[href*="/p/"]',                   // Lebih general
            'div._ac7v a[href*="/p/"]',         // Selector grid post
            'div._aagw a',                       // Alternatif
        ];

        for (const selector of selectors) {
            try {
                posts = await this.page.$eval(
                    selector, 
                    anchors => anchors.slice(0, 5).map(a => a.href).filter(href => href.includes('/p/'))
                );
                
                if (posts.length > 0) {
                    console.log(`[IG] ✅ Found posts using selector: "${selector}"`);
                    break;
                }
            } catch (e) {
                console.log(`[IG] ⚠️ Selector "${selector}" failed, trying next...`);
            }
        }

        // Deduplicate URLs
        posts = [...new Set(posts)].slice(0, 3);

        if (posts.length === 0) {
            console.log(`[IG] ❌ Tidak ada postingan ditemukan di @${targetAccount}`);
            console.log(`[IG] 💡 Tips:`);
            console.log(`   - Pastikan akun @${targetAccount} adalah PUBLIC`);
            console.log(`   - Pastikan akun tersebut punya postingan`);
            console.log(`   - Instagram mungkin ganti selector HTML`);
            console.log(`   - Coba buka manual: ${profileUrl}`);
            return;
        }

        console.log(`[IG] ✅ Found ${posts.length} posts from @${targetAccount}:`);
        posts.forEach((url, idx) => {
            console.log(`   ${idx + 1}. ${url}`);
        });

        // 3. Loop setiap postingan
        for (const postUrl of posts) {
            console.log(`\n${'─'.repeat(70)}`);
            console.log(`📍 POST: ${postUrl}`);
            console.log(`${'─'.repeat(70)}`);
            
            await this.page.goto(postUrl);
            await this.humanDelay(3000, 4000);

            // 4. Expand komentar (klik "Load more comments" jika ada)
            console.log(`[IG] 📥 Loading all comments...`);
            await this.expandComments();

            // 5. Scrape semua komentar
            const comments = await this.scrapeComments();
            console.log(`[IG] 💬 Total Comments Found: ${comments.length}`);
            
            if (comments.length === 0) {
                console.log(`[IG] ⚠️ No comments found. Post might have comments disabled.`);
                continue;
            }

            // Debug: Tampilkan sample komentar
            console.log(`[IG] 📋 Sample comments (first 3):`);
            comments.slice(0, 3).forEach((c, idx) => {
                console.log(`   ${idx + 1}. @${c.username}: "${c.text.substring(0, 50)}..."`);
            });

            // 6. Filter komentar yang mengandung keyword
            const matchedComments = this.filterCommentsByKeywords(comments, keywords);
            console.log(`[IG] 🎯 Comments matching keywords: ${matchedComments.length}`);
            
            if (matchedComments.length === 0) {
                console.log(`[IG] ℹ️ No comments contain the target keywords. Skipping to next post.`);
                console.log(`[IG] 💡 Keywords: ${keywords.join(', ')}`);
                continue;
            }

            // Debug: Tampilkan matched comments
            console.log(`[IG] ✨ Matched comments:`);
            matchedComments.forEach((c, idx) => {
                console.log(`   ${idx + 1}. @${c.username}: "${c.text.substring(0, 60)}"`);
            });

            // 7. Reply ke komentar yang match
            for (const comment of matchedComments) {
                await this.replyToComment(comment, postUrl);
                await this.humanDelay(5000, 8000); // Delay antar reply
            }
        }
    }

    /**
     * Expand/load semua komentar di postingan
     */
    async expandComments() {
        try {
            let loadMoreBtn = await this.page.$('button:has-text("View all"), button:has-text("Load more comments")');
            let attempts = 0;
            
            while (loadMoreBtn && attempts < 3) {
                await loadMoreBtn.click();
                await this.humanDelay(2000, 3000);
                loadMoreBtn = await this.page.$('button:has-text("View all"), button:has-text("Load more comments")');
                attempts++;
            }
        } catch (e) {
            // Tidak ada tombol load more
        }
    }

    /**
     * Scrape semua komentar dari halaman post
     */
    async scrapeComments() {
        return await this.page.evaluate(() => {
            const comments = [];
            
            // Selector untuk li komentar
            const commentItems = document.querySelectorAll('ul ul li');
            
            commentItems.forEach((li, index) => {
                try {
                    // Ambil semua teks di dalam li
                    const fullText = li.innerText || '';
                    
                    // Skip jika bukan komentar asli
                    if (fullText.includes('View replies') || 
                        fullText.includes('Reply') && fullText.length < 20 ||
                        fullText.includes('Comment Options')) {
                        return;
                    }
                    
                    // Parse format: "username\ntext komentar\ntimestamp"
                    const lines = fullText.split('\n').filter(l => l.trim());
                    
                    if (lines.length >= 2) {
                        const username = lines[0].trim();
                        const text = lines.slice(1).join(' ').replace(/\d+[wdhms]Reply.*/i, '').trim();
                        
                        if (username && text && text.length > 2) {
                            comments.push({
                                username,
                                text,
                                index
                            });
                        }
                    }
                } catch (err) {
                    // Ignore
                }
            });
            
            return comments;
        });
    }

    /**
     * Filter komentar yang mengandung keyword
     */
    filterCommentsByKeywords(comments, keywords) {
        return comments.filter(comment => {
            const lowerText = comment.text.toLowerCase();
            
            // Check apakah ada keyword yang match
            const hasKeyword = keywords.some(keyword => 
                lowerText.includes(keyword.toLowerCase())
            );
            
            // Check history: sudah pernah direply atau belum
            const uniqueId = `${comment.username}_${comment.text.substring(0, 20)}`;
            const alreadyReplied = HistoryService.isProcessed(uniqueId);
            
            return hasKeyword && !alreadyReplied;
        });
    }

    /**
     * Reply ke komentar spesifik
     */
    async replyToComment(comment, postUrl) {
        try {
            console.log(`\n┌${'─'.repeat(68)}┐`);
            console.log(`│ 💬 REPLYING TO COMMENT`);
            console.log(`├${'─'.repeat(68)}┤`);
            console.log(`│ 👤 User: @${comment.username}`);
            console.log(`│ 💭 Comment: "${comment.text.substring(0, 50)}${comment.text.length > 50 ? '...' : ''}"`);
            console.log(`│ 🔗 Post URL: ${postUrl}`);
            
            // Generate AI reply berdasarkan komentar user
            const aiReply = await generateReply(comment.text);
            console.log(`│ 🤖 AI Reply: "${aiReply}"`);
            console.log(`└${'─'.repeat(68)}┘`);
            
            // Cari textarea komentar
            const textAreaSelector = 'textarea[aria-label="Add a comment…"]';
            await this.page.waitForSelector(textAreaSelector, { timeout: 5000 });
            
            // Klik area komentar
            await this.page.click(textAreaSelector);
            await this.humanDelay(500, 1000);
            
            // Ketik mention + reply
            const replyText = `@${comment.username} ${aiReply}`;
            await this.page.keyboard.type(replyText, { delay: 80 });
            await this.humanDelay(1000, 2000);
            
            // Post reply
            await this.page.keyboard.press('Enter');
            console.log(`✅ Reply sent successfully!`);
            
            // Save to history
            const uniqueId = `${this.username}_${comment.username}_${comment.text.substring(0, 20)}`;
            HistoryService.save('ig', this.username, comment.username, postUrl, replyText);
            
            return true;
            
        } catch (e) {
            console.log(`❌ Failed to reply: ${e.message}`);
            return false;
        }
    }

    /**
     * LEGACY: Fungsi lama (untuk backward compatibility)
     * Akan deprecated, gunakan monitorAndReply() untuk use case baru
     */
    async searchAndReply(keyword) {
        console.log(`[IG-${this.username}] ⚠️ searchAndReply() is deprecated. Use monitorAndReply() instead.`);
        console.log(`[IG-${this.username}] Searching: #${keyword}`);
        await this.page.goto(`https://www.instagram.com/explore/tags/${keyword}/`);
        await this.humanDelay(3000, 5000);

        let posts = await this.page.$$eval('article a', anchors => anchors.map(a => a.href));
        
        if (posts.length > 0) {
            const newPosts = posts.filter(url => !HistoryService.isProcessed(url));

            if (newPosts.length === 0) {
                console.log(`[IG] Semua postingan di halaman ini sudah dikomentari. Skip.`);
                return;
            }

            const choiceUrl = newPosts[Math.floor(Math.random() * Math.min(newPosts.length, 3))];
            console.log(`[IG] Opening post: ${choiceUrl}`);
            
            await this.page.goto(choiceUrl);
            await this.page.waitForTimeout(3000);

            const postText = await this.page.evaluate(() => {
                const h1 = document.querySelector('h1');
                if (h1) return h1.innerText;
                const caption = document.querySelector('ul li span'); 
                return caption ? caption.innerText : "Cool picture!";
            });

            console.log(`[Context] "${postText.substring(0, 30)}..."`);

            const replyText = await generateReply(postText);
            
            const success = await this.postComment(replyText);

            if (success) {
                HistoryService.save('ig', this.username, keyword, choiceUrl, replyText);
            }

        } else {
            console.log(`[IG] No posts found for #${keyword}`);
        }
    }

    async postComment(text) {
        try {
            const textAreaSelector = 'textarea[aria-label="Add a comment…"]';
            await this.page.waitForSelector(textAreaSelector, { timeout: 5000 });
            
            await this.page.click(textAreaSelector);
            await this.page.keyboard.type(text, { delay: 100 }); 
            await this.humanDelay(1000, 2000);
            
            await this.page.keyboard.press('Enter');
            console.log(`[IG] Comment Posted: "${text}"`);
            await this.humanDelay(3000, 4000);
            return true;
        } catch (e) {
            console.log(`[IG] Failed to comment (Box not found/Restricted).`);
            return false;
        }
    }
}

module.exports = InstagramBot;