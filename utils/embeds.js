const {
    EmbedBuilder
} = require("discord.js");

// ======================================
// ARTIX EMBED SYSTEM
// ======================================

const COLORS = {
    primary: 0x8B5CF6,   // Neon Purple
    secondary: 0xA855F7, // Bright Purple
    success: 0x22C55E,   // Green
    error: 0xEF4444,     // Red
    warning: 0xF59E0B,   // Orange
    info: 0x3B82F6,      // Blue
    dark: 0x18181B,      // Dark
    gold: 0xFBBF24       // Gold
};

const BRAND = {
    name: "Artix • Premium Discord Bot",
    icon: null
};

// ======================================
// BASE EMBED
// ======================================

function baseEmbed() {
    return new EmbedBuilder()
        .setColor(COLORS.primary)
        .setTimestamp()
        .setFooter({
            text: BRAND.name
        });
}

// ======================================
// SUCCESS EMBED
// ======================================

function success(title, description) {
    return baseEmbed()
        .setColor(COLORS.success)
        .setTitle(`✅ ${title}`)
        .setDescription(description);
}

// ======================================
// ERROR EMBED
// ======================================

function error(title, description) {
    return baseEmbed()
        .setColor(COLORS.error)
        .setTitle(`❌ ${title}`)
        .setDescription(description);
}

// ======================================
// WARNING EMBED
// ======================================

function warning(title, description) {
    return baseEmbed()
        .setColor(COLORS.warning)
        .setTitle(`⚠️ ${title}`)
        .setDescription(description);
}

// ======================================
// INFO EMBED
// ======================================

function info(title, description) {
    return baseEmbed()
        .setColor(COLORS.info)
        .setTitle(`ℹ️ ${title}`)
        .setDescription(description);
}

// ======================================
// PREMIUM PURPLE EMBED
// ======================================

function premium(title, description) {
    return baseEmbed()
        .setColor(COLORS.primary)
        .setTitle(`💜 ${title}`)
        .setDescription(description);
}

// ======================================
// LOADING EMBED
// ======================================

function loading(title = "Please Wait", description = "Artix is processing your request...") {
    return baseEmbed()
        .setColor(COLORS.secondary)
        .setTitle(`⏳ ${title}`)
        .setDescription(description);
}

// ======================================
// COMMAND EMBED
// ======================================

function command(name, description, usage, category) {
    return baseEmbed()
        .setTitle(`⚡ ${name}`)
        .setDescription(description)
        .addFields(
            {
                name: "Usage",
                value: `\`${usage}\``,
                inline: true
            },
            {
                name: "Category",
                value: category || "Utility",
                inline: true
            }
        );
}

// ======================================
// MODERATION EMBED
// ======================================

function moderation(action, user, moderator, reason) {
    return baseEmbed()
        .setColor(COLORS.primary)
        .setTitle(`🛡️ ${action}`)
        .addFields(
            {
                name: "Target",
                value: `${user}`,
                inline: true
            },
            {
                name: "Moderator",
                value: `${moderator}`,
                inline: true
            },
            {
                name: "Reason",
                value: reason || "No reason provided."
            }
        );
}

// ======================================
// USER EMBED
// ======================================

function user(user) {
    return baseEmbed()
        .setTitle(`👤 ${user.username}`)
        .setThumbnail(user.displayAvatarURL())
        .addFields(
            {
                name: "User ID",
                value: user.id,
                inline: true
            },
            {
                name: "Bot",
                value: user.bot ? "Yes" : "No",
                inline: true
            }
        );
}

// ======================================
// SERVER EMBED
// ======================================

function server(guild) {
    return baseEmbed()
        .setTitle(`🌐 ${guild.name}`)
        .setThumbnail(guild.iconURL())
        .addFields(
            {
                name: "Members",
                value: `${guild.memberCount}`,
                inline: true
            },
            {
                name: "Channels",
                value: `${guild.channels.cache.size}`,
                inline: true
            },
            {
                name: "Roles",
                value: `${guild.roles.cache.size}`,
                inline: true
            }
        );
}

// ======================================
// CUSTOM EMBED
// ======================================

function custom(options = {}) {
    const embed = baseEmbed();

    if (options.title) {
        embed.setTitle(options.title);
    }

    if (options.description) {
        embed.setDescription(options.description);
    }

    if (options.color) {
        embed.setColor(options.color);
    }

    if (options.thumbnail) {
        embed.setThumbnail(options.thumbnail);
    }

    if (options.image) {
        embed.setImage(options.image);
    }

    if (options.author) {
        embed.setAuthor(options.author);
    }

    if (options.fields) {
        embed.addFields(options.fields);
    }

    if (options.footer) {
        embed.setFooter(options.footer);
    }

    if (options.url) {
        embed.setURL(options.url);
    }

    return embed;
}

// ======================================
// EXPORTS
// ======================================

module.exports = {
    COLORS,
    baseEmbed,
    success,
    error,
    warning,
    info,
    premium,
    loading,
    command,
    moderation,
    user,
    server,
    custom
};
