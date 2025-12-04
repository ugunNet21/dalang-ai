// src/test-selector.js
// Tool untuk test selector Instagram tanpa menjalankan bot penuh

const { chromium } = require('playwright');
const { getSessionPath, sessionExists } = require('./utils/session');
require('dotenv').config();

const testSelectors = async () => {
    const username = process.argv[2] || 'gugunii';
    const targetAccount = process.argv[3] || username; // Default ke akun sendiri
    
    console.log(`🧪 Testing Instagram selectors for @${targetAccount}`);
    console.log(`   Using bot account: ${username}\n`);
    
    const sessionPath = getSessionPath('ig', username);
    
    if (!sessionExists('ig', username)) {
        console.error('❌ Session not found! Please run: node src/login-tool.js ig ' + username);
        process.exit(1);
    }
    
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext({
        storageState: sessionPath,
        viewport: { width: 1280, height: 720 }
    });
    const page = await context.newPage();
    
    try {
        // 1. Buka profile
        const profileUrl = `https://www.instagram.com/${targetAccount}/`;
        console.log(`📂 Opening: ${profileUrl}`);
        await page.goto(profileUrl);
        await page.waitForTimeout(5000);
        
        // 2. Klik tab "Posts" untuk melihat grid posts
        try {
            // Cari dan klik tab Posts
            const tabs = await page.$('a[role="tab"]');
            console.log(`Found ${tabs.length} tabs`);
            
            for (const tab of tabs) {
                const svg = await tab.$('svg[aria-label="Posts"]');
                if (svg) {
                    console.log(`📸 Clicking Posts tab...`);
                    await tab.click();
                    await page.waitForTimeout(2000);
                    break;
                }
            }
        } catch (e) {
            console.log(`ℹ️  Could not find Posts tab`);
        }
        
        // 3. Scroll untuk trigger lazy load
        await page.evaluate(() => window.scrollBy(0, 800));
        await page.waitForTimeout(3000);
        
        // 4. Test berbagai selector untuk posts/reels
        console.log(`\n🔍 Testing POST selectors:\n`);
        
        const postSelectors = [
            'a[href*="/reel/"]',
            'a[href*="/p/"]',
            'div._aagw a',
            'article div a',
            'main article a',
        ];
        
        for (const selector of postSelectors) {
            try {
                const elements = await page.$(selector);
                const hrefs = await page.$eval(selector, els => 
                    els.map(a => a.href).filter(h => h && (h.includes('/p/') || h.includes('/reel/'))).slice(0, 3)
                );
                
                if (hrefs.length > 0) {
                    console.log(`✅ "${selector}" - Found: ${hrefs.length}`);
                    hrefs.forEach((url, i) => console.log(`   ${i + 1}. ${url}`));
                } else {
                    console.log(`❌ "${selector}" - Found: 0`);
                }
            } catch (e) {
                console.log(`❌ "${selector}" - Error`);
            }
        }
        
        // 5. Klik post/reel pertama untuk test comment selector
        console.log(`\n📍 Opening first post/reel to test COMMENT selectors...\n`);
        
        const firstPost = await page.$('main a[href*="/p/"], main a[href*="/reel/"]');
        if (firstPost) {
            const href = await firstPost.getAttribute('href');
            console.log(`Clicking: ${href}`);
            await firstPost.click();
            await page.waitForTimeout(5000);
            
            // Scroll ke comments
            await page.evaluate(() => window.scrollBy(0, 300));
            await page.waitForTimeout(2000);
            
            console.log(`🔍 Testing COMMENT selectors:\n`);
            
            // Test parsing comments dengan cara baru
            const parsedComments = await page.evaluate(() => {
                const comments = [];
                const commentItems = document.querySelectorAll('ul ul li');
                
                commentItems.forEach((li, index) => {
                    const fullText = li.innerText || '';
                    
                    if (fullText.includes('View replies') || 
                        fullText.includes('Comment Options')) {
                        return;
                    }
                    
                    const lines = fullText.split('\n').filter(l => l.trim());
                    
                    if (lines.length >= 2) {
                        const username = lines[0].trim();
                        const text = lines.slice(1).join(' ').replace(/\d+[wdhms]Reply.*/i, '').trim();
                        
                        if (username && text && text.length > 2) {
                            comments.push({ username, text, index });
                        }
                    }
                });
                
                return comments;
            });
            
            console.log(`✅ Parsed ${parsedComments.length} comments:`);
            parsedComments.slice(0, 5).forEach((c, i) => {
                console.log(`   ${i + 1}. @${c.username}: "${c.text}"`);
            });
        } else {
            console.log(`❌ Could not find any post to click`);
        }
        
        console.log(`\n✅ Test complete! Browser will stay open for 30 seconds...`);
        await page.waitForTimeout(30000);
        
    } catch (e) {
        console.error('❌ Test error:', e.message);
    } finally {
        await browser.close();
    }
};

testSelectors();