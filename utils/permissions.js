const {
    PermissionsBitField,
    EmbedBuilder
} = require("discord.js");

// ======================================
// ARTIX PERMISSIONS SYSTEM
// ======================================

const OWNER_ID = process.env.BOT_OWNER_ID;

// ======================================
// OWNER CHECK
// ======================================

function isOwner(user) {
    return Boolean(
        OWNER_ID &&
        user &&
        user.id === OWNER_ID
    );
}

// ======================================
// ADMIN CHECK
// ======================================

function isAdmin(member) {
    if (!member) return false;

    return member.permissions.has(
        PermissionsBitField.Flags.Administrator
    );
}

// ======================================
// MODERATOR CHECK
// ======================================

function isModerator(member) {
    if (!member) return false;

    return member.permissions.has(
        PermissionsBitField.Flags.ModerateMembers
    ) ||
    member.permissions.has(
        PermissionsBitField.Flags.KickMembers
    ) ||
    member.permissions.has(
        PermissionsBitField.Flags.BanMembers
    );
}

// ======================================
// GENERIC PERMISSION CHECK
// ======================================

function hasPermission(member, permission) {
    if (!member || !permission) return false;

    return member.permissions.has(permission);
}

// ======================================
// MULTIPLE PERMISSIONS CHECK
// ======================================

function hasPermissions(member, permissions = []) {
    if (!member) return false;

    return member.permissions.has(permissions);
}

// ======================================
// BOT PERMISSION CHECK
// ======================================

function botHasPermission(message, permission) {
    if (!message.guild) return false;

    const botMember =
        message.guild.members.me;

    if (!botMember) return false;

    return botMember.permissions.has(permission);
}

// ======================================
// ROLE HIERARCHY CHECK
// ======================================

function canModerate(moderator, target, guildOwnerId) {
    if (!moderator || !target) return false;

    // Guild owner can moderate everyone.
    if (moderator.id === guildOwnerId) {
        return true;
    }

    // A user cannot moderate themselves.
    if (moderator.id === target.id) {
        return false;
    }

    // Server administrators can moderate below owner.
    if (
        moderator.permissions.has(
            PermissionsBitField.Flags.Administrator
        )
    ) {
        return target.id !== guildOwnerId;
    }

    // Higher role must be above target's highest role.
    return moderator.roles.highest.position >
        target.roles.highest.position;
}

// ======================================
// PERMISSION ERROR EMBED
// ======================================

function permissionError(permission) {
    return new EmbedBuilder()
        .setColor(0xEF4444)
        .setTitle("❌ Permission Denied")
        .setDescription(
            `You need the **${permission}** permission to use this command.`
        )
        .setFooter({
            text: "Artix • Security System"
        })
        .setTimestamp();
}

// ======================================
// BOT PERMISSION ERROR EMBED
// ======================================

function botPermissionError(permission) {
    return new EmbedBuilder()
        .setColor(0xEF4444)
        .setTitle("⚠️ Missing Bot Permission")
        .setDescription(
            `Artix needs the **${permission}** permission to perform this action.`
        )
        .setFooter({
            text: "Artix • Security System"
        })
        .setTimestamp();
}

// ======================================
// OWNER ERROR EMBED
// ======================================

function ownerError() {
    return new EmbedBuilder()
        .setColor(0xEF4444)
        .setTitle("🔒 Owner Only")
        .setDescription(
            "This command can only be used by the bot owner."
        )
        .setFooter({
            text: "Artix • Security System"
        })
        .setTimestamp();
}

// ======================================
// MODERATOR HIERARCHY ERROR
// ======================================

function hierarchyError() {
    return new EmbedBuilder()
        .setColor(0xEF4444)
        .setTitle("⚠️ Role Hierarchy")
        .setDescription(
            "You cannot moderate a member whose highest role is equal to or higher than yours."
        )
        .setFooter({
            text: "Artix • Security System"
        })
        .setTimestamp();
}

// ======================================
// EXPORTS
// ======================================

module.exports = {
    isOwner,
    isAdmin,
    isModerator,
    hasPermission,
    hasPermissions,
    botHasPermission,
    canModerate,
    permissionError,
    botPermissionError,
    ownerError,
    hierarchyError
};
