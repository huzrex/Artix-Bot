const {
    EmbedBuilder,
    PermissionsBitField
} = require("discord.js");

const db = require("../database/database");
const OWNER_ID = process.env.BOT_OWNER_ID;

// ================================
// SETTINGS
// ================================

function getSettings(guildId) {
    const row = db.getSettings(guildId);

    return {
        enabled: Boolean(row.economy_enabled),
        channel: row.economy_channel || null
    };
}

function saveSettings(guildId, config) {
    db.setSetting(
        guildId,
        "economy_enabled",
        config.enabled ? 1 : 0
    );

    db.setSetting(
        guildId,
        "economy_channel",
        config.channel || null
    );
}

// ================================
// USER DATA
// ================================

function getUser(guildId, userId) {
    const row = db.ensureUser(userId, guildId);

    const initKey = `economy:init:${guildId}:${userId}`;
    const stateKey = `economy:state:${guildId}:${userId}`;

    const state = db.getData(stateKey) || {};

    // Give a new player 500 currency once.
    if (!db.getData(initKey)) {
        db.addMoney(userId, guildId, 500);
        db.setData(initKey, true);
    }

    const updated = db.ensureUser(userId, guildId);

    return {
        wallet: updated.balance,
        bank: updated.bank,

        inventory: (() => {
            const parsed = JSON.parse(
                updated.inventory || "{}"
            );

            return Array.isArray(parsed) ? {} : parsed;
        })(),

        lastDaily: updated.daily_time || 0,
        lastWork: updated.work_time || 0,

        lastFish: state.lastFish || 0,
        lastMine: state.lastMine || 0
    };
}

function saveUser(guildId, userId, data) {
    db.ensureUser(userId, guildId);

    db.db.prepare(`
        UPDATE users
        SET balance = ?,
            bank = ?,
            inventory = ?,
            daily_time = ?,
            work_time = ?
        WHERE user_id = ? AND guild_id = ?
    `).run(
        data.wallet,
        data.bank,
        JSON.stringify(data.inventory || {}),
        data.lastDaily || 0,
        data.lastWork || 0,
        userId,
        guildId
    );

    db.setData(
        `economy:state:${guildId}:${userId}`,
        {
            lastFish: data.lastFish || 0,
            lastMine: data.lastMine || 0
        }
    );
}

// ================================
// HELPERS
// ================================

function format(amount) {
    return `${amount.toLocaleString()} Artix Currency`;
}

function maintenanceEmbed() {
    return new EmbedBuilder()
        .setColor("#F59E0B")
        .setTitle("🔧 Artix Economy Maintenance")
        .setDescription(
            "**Artix Economy is currently under maintenance.**\n\n" +
            "We will be back soon with new features!\n\n" +
            "Thank you for your patience. 💜"
        )
        .setFooter({
            text: "Artix Economy"
        })
        .setTimestamp();
}

async function checkEconomy(message) {
    const config = getSettings(message.guild.id);

    if (db.getData("artix:economy:maintenance")) {
        await message.reply({
            embeds: [maintenanceEmbed()]
        });

        return false;
    }

    if (!config.enabled) {
        await message.reply({
            embeds: [maintenanceEmbed()]
        });

        return false;
    }

    if (
        config.channel &&
        message.channel.id !== config.channel
    ) {
        await message.reply(
            `❌ Artix Economy commands are only available in <#${config.channel}>.`
        );

        return false;
    }

    return true;
}

// ================================
// COMMANDS
// ================================

const commands = [

    // 1. ECONOMY SETTINGS

    {
        name: "economy",
        description: "Enable or disable Artix Economy",

        async execute(client, message, args) {
            if (!message.member.permissions.has(
                PermissionsBitField.Flags.Administrator
            )) {
                return message.reply(
                    "❌ Administrator permission required."
                );
            }

            const config = getSettings(message.guild.id);
            const option = args[0]?.toLowerCase();

            if (option === "on") {
                config.enabled = true;

                saveSettings(message.guild.id, config);

                return message.reply(
                    "🟢 **Artix Economy is now enabled!**"
                );
            }

            if (option === "off") {
                config.enabled = false;

                saveSettings(message.guild.id, config);

                return message.reply(
                    "🔴 **Artix Economy is now disabled!**"
                );
            }

            return message.reply(
                `Artix Economy: **${config.enabled ? "Enabled 🟢" : "Disabled 🔴"}**\n` +
                "Usage: `-economy on/off`"
            );
        }
    },

    // 2. ECONOMY CHANNEL

    {
        name: "economychannel",
        description: "Set the economy command channel",

        async execute(client, message, args) {
            if (!message.member.permissions.has(
                PermissionsBitField.Flags.Administrator
            )) {
                return message.reply(
                    "❌ Administrator permission required."
                );
            }

            const config = getSettings(message.guild.id);

            if (args[0]?.toLowerCase() === "off") {
                config.channel = null;

                saveSettings(message.guild.id, config);

                return message.reply(
                    "✅ Economy channel restriction removed."
                );
            }

            const channel = message.mentions.channels.first();

            if (!channel) {
                return message.reply(
                    "Usage: `-economychannel #channel` or `-economychannel off`"
                );
            }

            config.channel = channel.id;

            saveSettings(message.guild.id, config);

            return message.reply(
                `✅ Artix Economy commands are now restricted to ${channel}.`
            );
        }
    },

    // 3. OWNER MAINTENANCE

    {
        name: "econmaintenance",
        description: "Owner-only Artix Economy maintenance mode",

        async execute(client, message, args) {
            if (
                !OWNER_ID ||
                message.author.id !== OWNER_ID
            ) {
                return message.reply(
                    "❌ Only the bot owner can use this command."
                );
            }

            const option = args[0]?.toLowerCase();

            if (option === "on") {
                client.artixMaintenance = true;

                db.setData(
                    "artix:economy:maintenance",
                    true
                );

                return message.reply(
                    "🔧 **Artix Economy maintenance enabled globally.**"
                );
            }

            if (option === "off") {
                client.artixMaintenance = false;

                db.setData(
                    "artix:economy:maintenance",
                    false
                );

                return message.reply(
                    "🟢 **Artix Economy maintenance disabled globally.**"
                );
            }

            return message.reply(
                `Maintenance: **${client.artixMaintenance ? "ON 🔧" : "OFF 🟢"}**\n` +
                "Usage: `-econmaintenance on/off`"
            );
        }
    },

    // 4. BALANCE

    {
        name: "balance",
        description: "View your Artix Currency balance",

        async execute(client, message, args) {
            if (!await checkEconomy(message)) return;

            const user =
                message.mentions.users.first() ||
                message.author;

            const data = getUser(
                message.guild.id,
                user.id
            );

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle(
                    `💰 ${user.username}'s Artix Balance`
                )
                .addFields(
                    {
                        name: "💵 Wallet",
                        value: format(data.wallet),
                        inline: true
                    },
                    {
                        name: "🏦 Bank",
                        value: format(data.bank),
                        inline: true
                    },
                    {
                        name: "💎 Net Worth",
                        value: format(
                            data.wallet + data.bank
                        )
                    }
                )
                .setThumbnail(
                    user.displayAvatarURL()
                )
                .setFooter({
                    text: "Artix Economy • Artix"
                });

            return message.reply({
                embeds: [embed]
            });
        }
    },

    // 5. DAILY

    {
        name: "daily",
        description: "Claim your daily reward",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const now = Date.now();

            const cooldown =
                24 * 60 * 60 * 1000;

            if (
                now - data.lastDaily <
                cooldown
            ) {
                const remaining =
                    cooldown -
                    (now - data.lastDaily);

                return message.reply(
                    `⏳ Come back in **${Math.ceil(remaining / 3600000)} hours**.`
                );
            }

            const reward = 1000;

            data.wallet += reward;
            data.lastDaily = now;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `🎁 You claimed **${format(reward)}** as your daily reward!`
            );
        }
    },

    // 6. WORK

    {
        name: "work",
        description: "Work to earn Artix Currency",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const now = Date.now();

            if (
                now - data.lastWork <
                60000
            ) {
                return message.reply(
                    "⏳ You can work again in 1 minute."
                );
            }

            const jobs = [
                "helped a developer build a website",
                "moderated a gaming server",
                "designed a Discord banner",
                "fixed a computer",
                "created a Minecraft resource pack"
            ];

            const reward =
                Math.floor(Math.random() * 300) + 100;

            data.wallet += reward;
            data.lastWork = now;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `💼 You ${jobs[Math.floor(Math.random() * jobs.length)]}!\n` +
                `You earned **${format(reward)}**.`
            );
        }
    },

    // 7. BEG

    {
        name: "beg",
        description: "Try to receive some free currency",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const reward =
                Math.floor(Math.random() * 100) + 1;

            data.wallet += reward;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `🙏 Someone gave you **${format(reward)}**!`
            );
        }
    },

    // 8. DEPOSIT

    {
        name: "deposit",
        description: "Deposit currency into your bank",

        async execute(client, message, args) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const amount =
                args[0]?.toLowerCase() === "all"
                    ? data.wallet
                    : Number(args[0]);

            if (
                !Number.isInteger(amount) ||
                amount <= 0 ||
                amount > data.wallet
            ) {
                return message.reply(
                    "❌ Invalid amount."
                );
            }

            data.wallet -= amount;
            data.bank += amount;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `🏦 Deposited **${format(amount)}**.`
            );
        }
    },

    // 9. WITHDRAW

    {
        name: "withdraw",
        description: "Withdraw currency from your bank",

        async execute(client, message, args) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const amount =
                args[0]?.toLowerCase() === "all"
                    ? data.bank
                    : Number(args[0]);

            if (
                !Number.isInteger(amount) ||
                amount <= 0 ||
                amount > data.bank
            ) {
                return message.reply(
                    "❌ Invalid amount."
                );
            }

            data.bank -= amount;
            data.wallet += amount;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `💵 Withdrew **${format(amount)}**.`
            );
        }
    },

    // 10. PAY

    {
        name: "pay",
        description: "Send Artix Currency to another user",

        async execute(client, message, args) {
            if (!await checkEconomy(message)) return;

            const target =
                message.mentions.users.first();

            const amount = Number(args[1]);

            if (
                !target ||
                target.bot ||
                target.id === message.author.id
            ) {
                return message.reply(
                    "❌ Mention a valid user."
                );
            }

            const sender = getUser(
                message.guild.id,
                message.author.id
            );

            const receiver = getUser(
                message.guild.id,
                target.id
            );

            if (
                !Number.isInteger(amount) ||
                amount <= 0 ||
                amount > sender.wallet
            ) {
                return message.reply(
                    "❌ Invalid amount."
                );
            }

            sender.wallet -= amount;
            receiver.wallet += amount;

            saveUser(
                message.guild.id,
                message.author.id,
                sender
            );

            saveUser(
                message.guild.id,
                target.id,
                receiver
            );

            return message.reply(
                `💸 Sent **${format(amount)}** to ${target}.`
            );
        }
    },

    // 11. SHOP

    {
        name: "shop",
        description: "View the Artix shop",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle("🛒 Artix Economy Shop")
                .setDescription(
                    "**1. VIP Badge** — 5,000 Artix Currency\n" +
                    "**2. Premium Badge** — 10,000 Artix Currency\n" +
                    "**3. Legendary Badge** — 25,000 Artix Currency\n" +
                    "**4. Gaming Badge** — 2,500 Artix Currency\n" +
                    "**5. Developer Badge** — 15,000 Artix Currency\n\n" +
                    "Buy items with `-buy <item number>`"
                )
                .setFooter({
                    text: "Artix Economy Shop"
                });

            return message.reply({
                embeds: [embed]
            });
        }
    },

    // 12. BUY

    {
        name: "buy",
        description: "Purchase an item from the shop",

        async execute(client, message, args) {
            if (!await checkEconomy(message)) return;

            const items = {
                1: {
                    name: "VIP Badge",
                    price: 5000
                },
                2: {
                    name: "Premium Badge",
                    price: 10000
                },
                3: {
                    name: "Legendary Badge",
                    price: 25000
                },
                4: {
                    name: "Gaming Badge",
                    price: 2500
                },
                5: {
                    name: "Developer Badge",
                    price: 15000
                }
            };

            const item = items[args[0]];

            if (!item) {
                return message.reply(
                    "❌ Invalid item. Use `-shop`."
                );
            }

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            if (data.wallet < item.price) {
                return message.reply(
                    "❌ Not enough Artix Currency."
                );
            }

            data.wallet -= item.price;

            data.inventory[item.name] =
                (data.inventory[item.name] || 0) + 1;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `🛍️ Purchased **${item.name}**!`
            );
        }
    },

    // 13. INVENTORY

    {
        name: "inventory",
        description: "View your purchased items",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const items =
                Object.entries(data.inventory);

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle(
                    `🎒 ${message.author.username}'s Inventory`
                )
                .setDescription(
                    items.length
                        ? items.map(
                            ([name, amount]) =>
                                `**${name}** × ${amount}`
                        ).join("\n")
                        : "Your inventory is empty."
                );

            return message.reply({
                embeds: [embed]
            });
        }
    },

    // 14. SELL

    {
        name: "sell",
        description: "Sell an item from your inventory",

        async execute(client, message, args) {
            if (!await checkEconomy(message)) return;

            const items = {
                "vip badge": 2500,
                "premium badge": 5000,
                "legendary badge": 12500,
                "gaming badge": 1250,
                "developer badge": 7500
            };

            const name =
                args.join(" ").toLowerCase();

            const price = items[name];

            if (!price) {
                return message.reply(
                    "❌ That item cannot be sold."
                );
            }

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const itemName =
                Object.keys(data.inventory).find(
                    x => x.toLowerCase() === name
                );

            if (
                !itemName ||
                data.inventory[itemName] <= 0
            ) {
                return message.reply(
                    "❌ You don't own this item."
                );
            }

            data.inventory[itemName]--;
            data.wallet += price;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `💰 Sold **${itemName}** for **${format(price)}**.`
            );
        }
    },

    // 15. LEADERBOARD

    {
        name: "eclb",
        description: "View the Artix Economy leaderboard",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const entries =
                db.getLeaderboard(
                    message.guild.id,
                    10
                );

            const embed = new EmbedBuilder()
                .setColor("#FBBF24")
                .setTitle(
                    "🏆 Artix Economy Leaderboard"
                )
                .setDescription(
                    entries.length
                        ? entries.map((data, i) => {
                            return (
                                `**${i + 1}.** <@${data.user_id}> — ` +
                                `${format(data.total)}`
                            );
                        }).join("\n")
                        : "No players yet."
                )
                .setFooter({
                    text: "Artix Economy • Top 10"
                });

            return message.reply({
                embeds: [embed]
            });
        }
    },

    // 16. PROFILE

    {
        name: "ecprofile",
        description: "View your economy profile",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle(
                    `👤 ${message.author.username}'s Artix Profile`
                )
                .setThumbnail(
                    message.author.displayAvatarURL()
                )
                .addFields(
                    {
                        name: "💵 Wallet",
                        value: format(data.wallet),
                        inline: true
                    },
                    {
                        name: "🏦 Bank",
                        value: format(data.bank),
                        inline: true
                    },
                    {
                        name: "💎 Net Worth",
                        value: format(
                            data.wallet + data.bank
                        )
                    }
                )
                .setFooter({
                    text: "Artix Economy Profile"
                });

            return message.reply({
                embeds: [embed]
            });
        }
    },

    // 17. FISH

    {
        name: "fish",
        description: "Catch a fish and earn currency",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            if (
                Date.now() - data.lastFish <
                30000
            ) {
                return message.reply(
                    "🎣 Wait 30 seconds before fishing again."
                );
            }

            data.lastFish = Date.now();

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            const reward =
                Math.floor(Math.random() * 250) + 50;

            data.wallet += reward;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `🎣 You caught a fish and sold it for **${format(reward)}**!`
            );
        }
    },

    // 18. MINE

    {
        name: "mine",
        description: "Mine resources for currency",

        async execute(client, message) {
            if (!await checkEconomy(message)) return;

            const data = getUser(
                message.guild.id,
                message.author.id
            );

            if (
                Date.now() - data.lastMine <
                30000
            ) {
                return message.reply(
                    "⛏️ Wait 30 seconds before mining again."
                );
            }

            data.lastMine = Date.now();

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            const reward =
                Math.floor(Math.random() * 350) + 50;

            data.wallet += reward;

            saveUser(
                message.guild.id,
                message.author.id,
                data
            );

            return message.reply(
                `⛏️ You mined valuable resources and earned **${format(reward)}**!`
            );
        }
    }
];

// ================================
// EVENT HANDLER
// ================================

async function handleMessage(client, message) {
    client.artixMaintenance = Boolean(
        db.getData("artix:economy:maintenance")
    );
}

// ================================
// EXPORTS
// ================================

module.exports = {
    commands,
    handleMessage
};
