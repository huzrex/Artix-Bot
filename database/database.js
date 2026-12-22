
const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// Database directory
const databaseFolder = path.join(__dirname);

if (!fs.existsSync(databaseFolder)) {
    fs.mkdirSync(databaseFolder, { recursive: true });
}

// Database file
const db = new Database(path.join(databaseFolder, "artix.sqlite"));

// Performance & safety settings
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// ==============================
// DATABASE TABLES
// ==============================

db.exec(`
CREATE TABLE IF NOT EXISTS users (
    user_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    balance INTEGER DEFAULT 0,
    bank INTEGER DEFAULT 0,
    daily_time INTEGER DEFAULT 0,
    work_time INTEGER DEFAULT 0,
    inventory TEXT DEFAULT '[]',
    PRIMARY KEY (user_id, guild_id)
);

CREATE TABLE IF NOT EXISTS guild_settings (
    guild_id TEXT PRIMARY KEY,
    prefix TEXT DEFAULT '-',
    economy_enabled INTEGER DEFAULT 1,
    economy_channel TEXT DEFAULT NULL,
    economy_maintenance INTEGER DEFAULT 0,
    welcome_channel TEXT DEFAULT NULL,
    goodbye_channel TEXT DEFAULT NULL,
    logs_channel TEXT DEFAULT NULL,
    ticket_category TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS warnings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    moderator_id TEXT NOT NULL,
    reason TEXT DEFAULT 'No reason provided',
    created_at INTEGER DEFAULT (strftime('%s','now'))
);

CREATE TABLE IF NOT EXISTS giveaways (
    message_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    prize TEXT NOT NULL,
    winner_count INTEGER DEFAULT 1,
    end_time INTEGER NOT NULL,
    ended INTEGER DEFAULT 0,
    entrants TEXT DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS tickets (
    channel_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    claimed_by TEXT DEFAULT NULL,
    status TEXT DEFAULT 'open',
    created_at INTEGER DEFAULT (strftime('%s','now'))
);

CREATE TABLE IF NOT EXISTS ticket_panels (
    panel_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    category_id TEXT DEFAULT NULL,
    title TEXT DEFAULT 'Support Tickets',
    description TEXT DEFAULT 'Click below to create a ticket.',
    button_label TEXT DEFAULT 'Create Ticket'
);

CREATE TABLE IF NOT EXISTS bot_stats (
    key TEXT PRIMARY KEY,
    value TEXT
);
`);

// ==============================
// USERS / ECONOMY
// ==============================

const getUser = db.prepare(`
    SELECT * FROM users
    WHERE user_id = ? AND guild_id = ?
`);

const createUser = db.prepare(`
    INSERT OR IGNORE INTO users (user_id, guild_id)
    VALUES (?, ?)
`);

function ensureUser(userId, guildId) {
    createUser.run(userId, guildId);
    return getUser.get(userId, guildId);
}

function getBalance(userId, guildId) {
    const user = ensureUser(userId, guildId);

    return {
        wallet: user.balance,
        bank: user.bank,
        total: user.balance + user.bank
    };
}

function addMoney(userId, guildId, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Amount must be a positive safe integer.");
    }

    ensureUser(userId, guildId);

    db.prepare(`
        UPDATE users
        SET balance = balance + ?
        WHERE user_id = ? AND guild_id = ?
    `).run(amount, userId, guildId);

    return getBalance(userId, guildId);
}

function removeMoney(userId, guildId, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Amount must be a positive safe integer.");
    }

    ensureUser(userId, guildId);

    const user = getUser.get(userId, guildId);

    if (user.balance < amount) {
        return false;
    }

    db.prepare(`
        UPDATE users
        SET balance = balance - ?
        WHERE user_id = ? AND guild_id = ?
    `).run(amount, userId, guildId);

    return getBalance(userId, guildId);
}

function deposit(userId, guildId, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Invalid amount.");
    }

    ensureUser(userId, guildId);

    const user = getUser.get(userId, guildId);

    if (user.balance < amount) return false;

    db.prepare(`
        UPDATE users
        SET balance = balance - ?,
            bank = bank + ?
        WHERE user_id = ? AND guild_id = ?
    `).run(amount, amount, userId, guildId);

    return getBalance(userId, guildId);
}

function withdraw(userId, guildId, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Invalid amount.");
    }

    ensureUser(userId, guildId);

    const user = getUser.get(userId, guildId);

    if (user.bank < amount) return false;

    db.prepare(`
        UPDATE users
        SET bank = bank - ?,
            balance = balance + ?
        WHERE user_id = ? AND guild_id = ?
    `).run(amount, amount, userId, guildId);

    return getBalance(userId, guildId);
}

function transferMoney(fromId, toId, guildId, amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
        throw new Error("Invalid amount.");
    }

    if (fromId === toId) return false;

    ensureUser(fromId, guildId);
    ensureUser(toId, guildId);

    const transfer = db.transaction(() => {
        const sender = getUser.get(fromId, guildId);

        if (sender.balance < amount) return false;

        db.prepare(`
            UPDATE users SET balance = balance - ?
            WHERE user_id = ? AND guild_id = ?
        `).run(amount, fromId, guildId);

        db.prepare(`
            UPDATE users SET balance = balance + ?
            WHERE user_id = ? AND guild_id = ?
        `).run(amount, toId, guildId);

        return true;
    });

    return transfer();
}

function getLeaderboard(guildId, limit = 10) {
    return db.prepare(`
        SELECT user_id, balance, bank, (balance + bank) AS total
        FROM users
        WHERE guild_id = ?
        ORDER BY total DESC
        LIMIT ?
    `).all(guildId, limit);
}

// ==============================
// GUILD SETTINGS
// ==============================

function getSettings(guildId) {
    db.prepare(`
        INSERT OR IGNORE INTO guild_settings (guild_id)
        VALUES (?)
    `).run(guildId);

    return db.prepare(`
        SELECT * FROM guild_settings WHERE guild_id = ?
    `).get(guildId);
}

function setSetting(guildId, setting, value) {
    const allowedSettings = [
        "prefix",
        "economy_enabled",
        "economy_channel",
        "economy_maintenance",
        "welcome_channel",
        "goodbye_channel",
        "logs_channel",
        "ticket_category"
    ];

    if (!allowedSettings.includes(setting)) {
        throw new Error("Invalid guild setting.");
    }

    getSettings(guildId);

    db.prepare(`
        UPDATE guild_settings
        SET ${setting} = ?
        WHERE guild_id = ?
    `).run(value, guildId);

    return getSettings(guildId);
}

// ==============================
// MODERATION WARNINGS
// ==============================

function addWarning(guildId, userId, moderatorId, reason) {
    return db.prepare(`
        INSERT INTO warnings
        (guild_id, user_id, moderator_id, reason)
        VALUES (?, ?, ?, ?)
    `).run(guildId, userId, moderatorId, reason);
}

function getWarnings(guildId, userId) {
    return db.prepare(`
        SELECT * FROM warnings
        WHERE guild_id = ? AND user_id = ?
        ORDER BY id DESC
    `).all(guildId, userId);
}

function removeWarning(warningId, guildId) {
    return db.prepare(`
        DELETE FROM warnings
        WHERE id = ? AND guild_id = ?
    `).run(warningId, guildId);
}

function clearWarnings(guildId, userId) {
    return db.prepare(`
        DELETE FROM warnings
        WHERE guild_id = ? AND user_id = ?
    `).run(guildId, userId);
}

// ==============================
// GIVEAWAYS
// ==============================

function saveGiveaway(data) {
    return db.prepare(`
        INSERT OR REPLACE INTO giveaways
        (message_id, guild_id, channel_id, prize,
         winner_count, end_time, ended, entrants)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        data.messageId,
        data.guildId,
        data.channelId,
        data.prize,
        data.winnerCount || 1,
        data.endTime,
        data.ended ? 1 : 0,
        JSON.stringify(data.entrants || [])
    );
}

function getGiveaway(messageId) {
    const giveaway = db.prepare(`
        SELECT * FROM giveaways WHERE message_id = ?
    `).get(messageId);

    if (!giveaway) return null;

    giveaway.entrants = JSON.parse(giveaway.entrants || "[]");

    return giveaway;
}

function getActiveGiveaways(guildId) {
    return db.prepare(`
        SELECT * FROM giveaways
        WHERE guild_id = ? AND ended = 0
    `).all(guildId).map(giveaway => ({
        ...giveaway,
        entrants: JSON.parse(giveaway.entrants || "[]")
    }));
}

// ==============================
// TICKETS
// ==============================

function saveTicket(data) {
    return db.prepare(`
        INSERT OR REPLACE INTO tickets
        (channel_id, guild_id, user_id, claimed_by, status)
        VALUES (?, ?, ?, ?, ?)
    `).run(
        data.channelId,
        data.guildId,
        data.userId,
        data.claimedBy || null,
        data.status || "open"
    );
}

function getTicket(channelId) {
    return db.prepare(`
        SELECT * FROM tickets WHERE channel_id = ?
    `).get(channelId);
}

function updateTicket(channelId, updates) {
    const allowed = ["claimed_by", "status"];

    for (const key of Object.keys(updates)) {
        if (!allowed.includes(key)) {
            throw new Error("Invalid ticket field.");
        }

        db.prepare(`
            UPDATE tickets SET ${key} = ?
            WHERE channel_id = ?
        `).run(updates[key], channelId);
    }

    return getTicket(channelId);
}

function saveTicketPanel(data) {
    return db.prepare(`
        INSERT OR REPLACE INTO ticket_panels
        (panel_id, guild_id, channel_id, category_id,
         title, description, button_label)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        data.panelId,
        data.guildId,
        data.channelId,
        data.categoryId || null,
        data.title || "Support Tickets",
        data.description || "Click below to create a ticket.",
        data.buttonLabel || "Create Ticket"
    );
}

function getTicketPanel(panelId) {
    return db.prepare(`
        SELECT * FROM ticket_panels WHERE panel_id = ?
    `).get(panelId);
}

function getTicketPanels(guildId) {
    return db.prepare(`
        SELECT * FROM ticket_panels WHERE guild_id = ?
    `).all(guildId);
}

// ==============================
// GENERIC BOT DATA
// ==============================

function setData(key, value) {
    db.prepare(`
        INSERT OR REPLACE INTO bot_stats (key, value)
        VALUES (?, ?)
    `).run(key, JSON.stringify(value));
}

function getData(key) {
    const result = db.prepare(`
        SELECT value FROM bot_stats WHERE key = ?
    `).get(key);

    return result ? JSON.parse(result.value) : null;
}

function deleteData(key) {
    return db.prepare(`
        DELETE FROM bot_stats WHERE key = ?
    `).run(key);
}

// ==============================
// EXPORTS
// ==============================

module.exports = {
    db,

    ensureUser,
    getBalance,
    addMoney,
    removeMoney,
    deposit,
    withdraw,
    transferMoney,
    getLeaderboard,

    getSettings,
    setSetting,

    addWarning,
    getWarnings,
    removeWarning,
    clearWarnings,

    saveGiveaway,
    getGiveaway,
    getActiveGiveaways,

    saveTicket,
    getTicket,
    updateTicket,
    saveTicketPanel,
    getTicketPanel,
    getTicketPanels,

    setData,
    getData,
    deleteData
};
