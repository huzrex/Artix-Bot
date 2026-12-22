
const {
    EmbedBuilder,
    PermissionsBitField
} = require("discord.js");

const configs = new Map();
const messageLogs = new Map();
const warnings = new Map();

function getConfig(guildId) {
    if (!configs.has(guildId)) {
        configs.set(guildId, {
            enabled: true,
            links: false,
            invites: true,
            badwords: [],
            spam: true,
            caps: true,
            mentions: true,
            duplicates: true,
            maxMentions: 5,
            spamLimit: 5,
            spamWindow: 5000,
            timeoutDuration: 60000
        });
    }

    return configs.get(guildId);
}

function isStaff(member) {
    return member.permissions.has(
        PermissionsBitField.Flags.Administrator
    ) || member.permissions.has(
        PermissionsBitField.Flags.ManageMessages
    );
}

function getWarningKey(guildId, userId) {
    return `${guildId}-${userId}`;
}

async function punish(message, reason) {
    const key = getWarningKey(message.guild.id, message.author.id);

    const count = (warnings.get(key) || 0) + 1;
    warnings.set(key, count);

    await message.delete().catch(() => {});

    const embed = new EmbedBuilder()
        .setColor("#EF4444")
        .setTitle("🛡️ Huzrex AutoMod")
        .setDescription(
            `**User:** ${message.author}\n` +
            `**Reason:** ${reason}\n` +
            `**Warning:** ${count}/3`
        )
        .setFooter({ text: "Automatic moderation system" })
        .setTimestamp();

    const notice = await message.channel.send({
        embeds: [embed]
    }).catch(() => null);

    if (count >= 3 && message.member.moderatable) {
        await message.member.timeout(
            getConfig(message.guild.id).timeoutDuration,
            `Huzrex AutoMod: ${reason}`
        ).catch(() => {});

        warnings.set(key, 0);
    }

    if (notice) {
        setTimeout(() => {
            notice.delete().catch(() => {});
        }, 8000);
    }
}

async function handleMessage(message) {
    if (!message.guild || message.author.bot || !message.member) return;

    const config = getConfig(message.guild.id);

    if (!config.enabled || isStaff(message.member)) return;

    // Ignore prefix commands
    if (message.content.startsWith("-")) return;

    const content = message.content;
    const lower = content.toLowerCase();

    if (config.mentions &&
        message.mentions.users.size > config.maxMentions) {
        return punish(message, "Mention spam");
    }

    if (config.invites &&
        /(discord\.gg\/|discord\.com\/invite\/)/i.test(content)) {
        return punish(message, "Discord invite links are not allowed");
    }

    if (config.links &&
        /(https?:\/\/|www\.)/i.test(content)) {
        return punish(message, "Links are not allowed");
    }

    if (config.badwords.length &&
        config.badwords.some(word =>
            lower.includes(word.toLowerCase())
        )) {
        return punish(message, "Inappropriate language");
    }

    if (config.caps && content.length >= 10) {
        const letters = content.replace(/[^a-zA-Z]/g, "");
        const uppercase = letters.replace(/[^A-Z]/g, "");

        if (letters.length >= 10 &&
            uppercase.length / letters.length >= 0.75) {
            return punish(message, "Excessive caps");
        }
    }

    const key = `${message.guild.id}-${message.author.id}`;
    const now = Date.now();

    if (!messageLogs.has(key)) {
        messageLogs.set(key, []);
    }

    const logs = messageLogs.get(key);

    logs.push({
        content: lower,
        time: now
    });

    const recent = logs.filter(
        entry => now - entry.time < config.spamWindow
    );

    messageLogs.set(key, recent);

    if (config.spam && recent.length >= config.spamLimit) {
        messageLogs.set(key, []);
        return punish(message, "Message spam");
    }

    if (config.duplicates && recent.length >= 3) {
        const duplicates = recent.filter(
            entry => entry.content === lower
        );

        if (duplicates.length >= 3) {
            messageLogs.set(key, []);
            return punish(message, "Repeated messages");
        }
    }
}

const commands = [
    {
        name: "automod",
        description: "Manage Huzrex AutoMod",
        async execute(client, message, args) {
            if (!message.member.permissions.has(
                PermissionsBitField.Flags.ManageGuild
            )) {
                return message.reply("❌ You need Manage Server permission.");
            }

            const config = getConfig(message.guild.id);
            const setting = args[0]?.toLowerCase();
            const value = args[1]?.toLowerCase();

            if (!setting) {
                const embed = new EmbedBuilder()
                    .setColor("#8B5CF6")
                    .setTitle("🛡️ Huzrex AutoMod")
                    .setDescription("Current AutoMod configuration")
                    .addFields(
                        { name: "System", value: config.enabled ? "🟢 Enabled" : "🔴 Disabled", inline: true },
                        { name: "Anti-Spam", value: config.spam ? "🟢 On" : "🔴 Off", inline: true },
                        { name: "Anti-Links", value: config.links ? "🟢 On" : "🔴 Off", inline: true },
                        { name: "Anti-Invites", value: config.invites ? "🟢 On" : "🔴 Off", inline: true },
                        { name: "Bad Words", value: config.badwords.length ? "🟢 On" : "🔴 Off", inline: true },
                        { name: "Anti-Caps", value: config.caps ? "🟢 On" : "🔴 Off", inline: true },
                        { name: "Anti-Mentions", value: config.mentions ? "🟢 On" : "🔴 Off", inline: true },
                        { name: "Anti-Duplicates", value: config.duplicates ? "🟢 On" : "🔴 Off", inline: true }
                    )
                    .setFooter({ text: "Huzrex Security System" });

                return message.reply({ embeds: [embed] });
            }

            if (["on", "off"].includes(setting)) {
                config.enabled = setting === "on";
                return message.reply(`🛡️ AutoMod is now **${setting}**.`);
            }

            if (["spam", "links", "invites", "caps", "mentions", "duplicates"].includes(setting)) {
                if (!["on", "off"].includes(value)) {
                    return message.reply(`Usage: \`-automod ${setting} on/off\``);
                }

                config[setting] = value === "on";
                return message.reply(`✅ Anti-${setting} is now **${value}**.`);
            }

            if (setting === "badwords") {
                const action = value;
                const word = args.slice(2).join(" ").toLowerCase();

                if (action === "add") {
                    if (!word) return message.reply("Provide a word to add.");
                    if (config.badwords.includes(word)) return message.reply("That word is already filtered.");

                    config.badwords.push(word);
                    return message.reply(`✅ Added \`${word}\` to the filter.`);
                }

                if (action === "remove") {
                    if (!word) return message.reply("Provide a word to remove.");

                    config.badwords = config.badwords.filter(w => w !== word);
                    return message.reply(`✅ Removed \`${word}\` from the filter.`);
                }

                if (action === "list") {
                    return message.reply(
                        config.badwords.length
                            ? `**Filtered words:** ${config.badwords.map(w => `\`${w}\``).join(", ")}`
                            : "No filtered words configured."
                    );
                }

                return message.reply("Usage: `-automod badwords add/remove/list <word>`");
            }

            return message.reply(
                "Unknown setting. Use `-automod` to view settings."
            );
        }
    }
];

module.exports = {
    commands,
    handleMessage
};
