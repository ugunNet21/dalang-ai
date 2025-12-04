// src/core/Browser.js
const { chromium } = require('playwright');

class BrowserManager {
    constructor() {
        this.browser = null;
    }

    async init() {
        if (!this.browser) {
            this.browser = await chromium.launch({
                headless: false, // Set false agar bisa lihat proses (terutama login)
                args: ['--disable-blink-features=AutomationControlled'] // Anti-detect basic
            });
        }
        return this.browser;
    }

    async close() {
        if (this.browser) await this.browser.close();
    }
}

module.exports = new BrowserManager();