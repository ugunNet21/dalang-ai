// src/utils/session.js
const fs = require('fs');
const path = require('path');

const SESSION_DIR = path.join(__dirname, '../../sessions');

// Pastikan folder sessions ada
if (!fs.existsSync(SESSION_DIR)) {
    fs.mkdirSync(SESSION_DIR);
}

const getSessionPath = (platform, username) => {
    return path.join(SESSION_DIR, `${platform}_${username}.json`);
};

const sessionExists = (platform, username) => {
    return fs.existsSync(getSessionPath(platform, username));
};

module.exports = { getSessionPath, sessionExists };