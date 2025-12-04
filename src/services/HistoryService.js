// src/services/HistoryService.js
const fs = require('fs');
const path = require('path');

const HISTORY_FILE = path.join(__dirname, '../../history.csv');

// Inisialisasi Header CSV jika file belum ada
if (!fs.existsSync(HISTORY_FILE)) {
    fs.writeFileSync(HISTORY_FILE, 'timestamp,platform,bot_username,target_user,post_url,reply_text\n');
}

class HistoryService {
    constructor() {
        this.history = new Set(); // Gunakan Set untuk lookup lebih cepat
        this.load();
    }

    load() {
        if (fs.existsSync(HISTORY_FILE)) {
            const data = fs.readFileSync(HISTORY_FILE, 'utf-8');
            const lines = data.split('\n').slice(1); // Skip header
            
            lines.forEach(line => {
                if (line.trim()) {
                    const parts = line.split(',');
                    // Buat unique ID dari: bot_username + target_user + partial_text
                    // Format: timestamp,platform,bot_username,target_user,post_url,reply_text
                    if (parts.length >= 4) {
                        const uniqueId = `${parts[2]}_${parts[3]}`; // bot + target user
                        this.history.add(uniqueId);
                    }
                }
            });
            
            console.log(`[History] Loaded ${this.history.size} previous replies from history.`);
        }
    }

    /**
     * Cek apakah kombinasi bot + target user + text sudah pernah direply
     * @param {string} identifier - Bisa berupa URL post atau unique ID lain
     */
    isProcessed(identifier) {
        return this.history.has(identifier);
    }

    /**
     * Simpan record reply baru
     * @param {string} platform - ig/tiktok/youtube
     * @param {string} botUsername - Username bot yang mereply
     * @param {string} targetUser - Username yang dikomentari
     * @param {string} postUrl - URL postingan
     * @param {string} replyText - Text reply yang dikirim
     */
    save(platform, botUsername, targetUser, postUrl, replyText) {
        // Bersihkan koma dan newline agar CSV tidak rusak
        const safeReply = replyText.replace(/,/g, ';').replace(/\n/g, ' ').replace(/\r/g, '');
        const timestamp = new Date().toISOString();
        
        const line = `${timestamp},${platform},${botUsername},${targetUser},${postUrl},${safeReply}\n`;
        
        fs.appendFileSync(HISTORY_FILE, line);
        
        // Update memory
        const uniqueId = `${botUsername}_${targetUser}`;
        this.history.add(uniqueId);
        
        console.log(`[History] ✅ Saved reply to @${targetUser}`);
    }

    /**
     * Get statistik dari history
     */
    getStats() {
        if (!fs.existsSync(HISTORY_FILE)) return { total: 0 };
        
        const data = fs.readFileSync(HISTORY_FILE, 'utf-8');
        const lines = data.split('\n').slice(1).filter(l => l.trim());
        
        return {
            total: lines.length,
            byPlatform: this.countByColumn(lines, 1),
            byBot: this.countByColumn(lines, 2)
        };
    }

    countByColumn(lines, columnIndex) {
        const counts = {};
        lines.forEach(line => {
            const parts = line.split(',');
            if (parts[columnIndex]) {
                counts[parts[columnIndex]] = (counts[parts[columnIndex]] || 0) + 1;
            }
        });
        return counts;
    }
}

module.exports = new HistoryService();