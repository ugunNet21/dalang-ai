// src/config/ollama.js
const axios = require('axios');
require('dotenv').config();

/**
 * Generate AI reply yang natural dan relevan
 * @param {string} commentText - Komentar dari netizen
 * @returns {string} Reply yang natural
 */
const generateReply = async (commentText) => {
    try {
        // Prompt yang lebih spesifik untuk instansi pemerintah
        const prompt = `Kamu adalah staff humas instansi pemerintahan yang ramah dan profesional. 
                        Balas komentar netizen ini dengan sopan, informatif, dan relevan dalam 1 kalimat bahasa Indonesia yang natural.
                        Jangan gunakan emoji berlebihan, fokus pada isi yang membantu.

                        Komentar netizen: "${commentText}"

                        Balas:`;
        
        const response = await axios.post(`${process.env.OLLAMA_HOST}/api/generate`, {
            model: process.env.OLLAMA_MODEL,
            prompt: prompt,
            stream: false,
            options: {
                temperature: 0.7,  // Kreativitas sedang
                top_p: 0.9,
                max_tokens: 100
            }
        });

        let reply = response.data.response.trim();
        
        // Cleanup: Hapus quote marks jika ada
        reply = reply.replace(/^["']|["']$/g, '');
        
        // Validasi: pastikan tidak kosong
        if (!reply || reply.length < 5) {
            return getFallbackReply(commentText);
        }
        
        return reply;
        
    } catch (error) {
        console.error("❌ Ollama Error:", error.message);
        return getFallbackReply(commentText);
    }
};

/**
 * Fallback reply jika Ollama gagal
 * Disesuaikan dengan konteks komentar
 */
const getFallbackReply = (commentText) => {
    const lowerText = commentText.toLowerCase();
    
    // Rule-based fallback berdasarkan keyword
    if (lowerText.includes('pajak')) {
        return "Terima kasih atas pertanyaannya. Untuk info lebih lengkap bisa hubungi call center kami ya 📞";
    } else if (lowerText.includes('info') || lowerText.includes('cara')) {
        return "Informasi lengkapnya bisa dilihat di website resmi kami atau hubungi layanan customer service kami 🙏";
    } else if (lowerText.includes('mantap') || lowerText.includes('keren') || lowerText.includes('bagus')) {
        return "Terima kasih atas apresiasinya! Kami akan terus berusaha memberikan pelayanan terbaik 🙏";
    } else if (lowerText.includes('kapan') || lowerText.includes('dimana')) {
        return "Untuk info lebih detail bisa cek website resmi kami atau hubungi hotline kami ya 📱";
    } else {
        return "Terima kasih atas komentar dan perhatiannya. Semoga informasinya bermanfaat 🙏";
    }
};

/**
 * Test koneksi ke Ollama
 */
const testConnection = async () => {
    try {
        const response = await axios.get(`${process.env.OLLAMA_HOST}/api/tags`);
        console.log(`✅ Ollama connected. Available models:`, response.data.models.map(m => m.name));
        return true;
    } catch (error) {
        console.error(`❌ Ollama connection failed:`, error.message);
        return false;
    }
};

module.exports = { generateReply, testConnection };