// src/platforms/Youtube.js
const { generateReply } = require('../config/ollama');
const HistoryService = require('../services/HistoryService');

class YoutubeBot {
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
        console.log(`[YouTube] ⚠️  Note: YouTube login requires Google account.`);
        console.log(`[YouTube] Please use login-tool.js or manual cookie injection.`);
        
        await this.page.goto('https://www.youtube.com');
        await this.humanDelay(3000, 5000);
        
        // Check if logged in by looking for user avatar
        const isLoggedIn = await this.page.$('button[aria-label*="Account"]');
        
        if (isLoggedIn) {
            console.log(`[YouTube] ✅ Already logged in!`);
        } else {
            console.log(`[YouTube] ⚠️  Not logged in. Bot will work in read-only mode.`);
        }
    }

    /**
     * Monitor dan reply komentar di video channel target
     */
    async monitorAndReply(targetChannel, keywords) {
        console.log(`[YouTube-${this.username}] 🎯 Monitoring channel: ${targetChannel}`);
        
        // 1. Buka channel page
        await this.page.goto(`https://www.youtube.com/@${targetChannel}/videos`);
        await this.humanDelay(3000, 5000);

        // Scroll untuk load videos
        await this.page.evaluate(() => window.scrollBy(0, 500));
        await this.humanDelay(2000, 3000);

        // 2. Ambil video terbaru (3 video terakhir)
        const videos = await this.page.$$eval(
            'ytd-rich-item-renderer a#video-title-link',
            anchors => anchors.slice(0, 3).map(a => a.href)
        );

        if (videos.length === 0) {
            console.log(`[YouTube] ⚠️ Tidak ada video di channel ${targetChannel}`);
            return;
        }

        console.log(`[YouTube] ✅ Ditemukan ${videos.length} video dari ${targetChannel}`);

        // 3. Loop setiap video
        for (const videoUrl of videos) {
            console.log(`\n[YouTube] 📍 Membuka video: ${videoUrl}`);
            await this.page.goto(videoUrl);
            await this.humanDelay(4000, 6000);

            // 4. Scroll ke section komentar
            await this.page.evaluate(() => window.scrollBy(0, 600));
            await this.humanDelay(3000, 4000);

            // Wait for comments to load
            try {
                await this.page.waitForSelector('ytd-comment-thread-renderer', { timeout: 10000 });
            } catch (e) {
                console.log(`[YouTube] ⚠️ Komentar tidak dimuat atau dinonaktifkan.`);
                continue;
            }

            // 5. Scrape komentar
            const comments = await this.scrapeComments();
            console.log(`[YouTube] 💬 Total komentar ditemukan: ${comments.length}`);

            // 6. Filter komentar yang mengandung keyword
            const matchedComments = this.filterCommentsByKeywords(comments, keywords);
            console.log(`[YouTube] 🎯 Komentar yang match keyword: ${matchedComments.length}`);

            // 7. Reply ke komentar yang match
            for (const comment of matchedComments) {
                await this.replyToComment(comment, videoUrl);
                await this.humanDelay(6000, 10000); // YouTube rate limit lebih ketat
            }
        }
    }

    /**
     * Scrape komentar dari video YouTube
     */
    async scrapeComments() {
        return await this.page.evaluate(() => {
            const comments = [];
            const commentThreads = document.querySelectorAll('ytd-comment-thread-renderer');
            
            commentThreads.forEach((thread, index) => {
                try {
                    const authorEl = thread.querySelector('#author-text');
                    const username = authorEl ? authorEl.innerText.trim() : 'unknown';
                    
                    const textEl = thread.querySelector('#content-text');
                    const text = textEl ? textEl.innerText.trim() : '';
                    
                    if (text) {
                        comments.push({
                            username,
                            text,
                            index,
                            element: thread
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
     * Reply komentar di YouTube
     */
    async replyToComment(comment, videoUrl) {
        try {
            console.log(`[YouTube] 💬 Replying to @${comment.username}: "${comment.text.substring(0, 40)}..."`);
            
            const aiReply = await generateReply(comment.text);
            console.log(`[YouTube] 🤖 AI Reply: "${aiReply}"`);
            
            // Hover komentar untuk memunculkan tombol reply
            const commentThreads = await this.page.$$('ytd-comment-thread-renderer');
            if (commentThreads[comment.index]) {
                await commentThreads[comment.index].hover();
                await this.humanDelay(500, 1000);
                
                // Klik tombol reply
                const replyButton = await commentThreads[comment.index].$('button[aria-label="Reply"]');
                if (replyButton) {
                    await replyButton.click();
                    await this.humanDelay(1000, 2000);
                    
                    // Tunggu reply box muncul
                    const replyBox = await this.page.waitForSelector('#contenteditable-root[aria-label="Add a reply..."]', { timeout: 5000 });
                    
                    // Ketik reply
                    await replyBox.click();
                    await this.humanDelay(500, 1000);
                    
                    const replyText = `@${comment.username} ${aiReply}`;
                    await this.page.keyboard.type(replyText, { delay: 80 });
                    await this.humanDelay(1500, 2500);
                    
                    // Klik tombol submit reply
                    const submitButton = await this.page.$('ytd-button-renderer#submit-button button[aria-label="Reply"]');
                    if (submitButton) {
                        await submitButton.click();
                        console.log(`[YouTube] ✅ Reply berhasil dikirim!`);
                        
                        // Save history
                        const uniqueId = `${comment.username}_${comment.text.substring(0, 20)}`;
                        HistoryService.save('youtube', this.username, comment.username, videoUrl, replyText);
                        
                        return true;
                    }
                }
            }
            
            return false;
            
        } catch (e) {
            console.log(`[YouTube] ❌ Gagal reply komentar: ${e.message}`);
            return false;
        }
    }

    /**
     * LEGACY: Fungsi lama (deprecated)
     */
    async searchAndReply(keyword) {
        console.log(`[YouTube] ⚠️ searchAndReply() is deprecated. Use monitorAndReply() instead.`);
        console.log(`[YouTube] Searching: ${keyword}`);
        
        await this.page.goto(`https://www.youtube.com/results?search_query=${keyword}`);
        await this.page.waitForSelector('ytd-video-renderer');
        
        const videos = await this.page.$$('ytd-video-renderer a#thumbnail');
        if (videos.length > 0) {
            await videos[0].click();
            await this.page.waitForLoadState('domcontentloaded');
            await this.page.waitForTimeout(3000);
            
            await this.page.evaluate(() => window.scrollBy(0, 500));
            await this.page.waitForTimeout(2000);

            const title = await this.page.evaluate(() => {
                const el = document.querySelector('h1.ytd-watch-metadata');
                return el ? el.innerText : "Video Content";
            });

            console.log(`[YouTube] Context: ${title}`);
            const replyText = await generateReply(title);
            console.log(`[YouTube-Simulation] Would type: "${replyText}" into comment box.`);
        }
    }
}

module.exports = YoutubeBot;