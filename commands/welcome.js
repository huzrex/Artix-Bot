
const {
    EmbedBuilder,
    PermissionsBitField
} = require("discord.js");

const commands = [
    {
        name: "setwelcome",
        description: "Set the welcome channel",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
                return message.reply("❌ You need Manage Server permission.");
            }

            const channel = message.mentions.channels.first();

            if (!channel) {
                return message.reply("❌ Mention a channel. Example: `-setwelcome #welcome`");
            }

            client.welcomeChannels ??= new Map();
            client.welcomeChannels.set(message.guild.id, channel.id);

            return message.reply(`✅ Welcome channel set to ${channel}.`);
        }
    },

    {
        name: "welcome",
        description: "Preview the welcome message",
        async execute(client, message) {
            const embed = createWelcomeEmbed(message.member);

            return message.channel.send({
                content: `🎉 Welcome ${message.author}!`,
                embeds: [embed]
            });
        }
    },

    {
        name: "setgoodbye",
        description: "Set the goodbye channel",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild)) {
                return message.reply("❌ You need Manage Server permission.");
            }

            const channel = message.mentions.channels.first();

            if (!channel) {
                return message.reply("❌ Mention a channel. Example: `-setgoodbye #welcome`");
            }

            client.goodbyeChannels ??= new Map();
            client.goodbyeChannels.set(message.guild.id, channel.id);

            return message.reply(`✅ Goodbye channel set to ${channel}.`);
        }
    }
];

function createWelcomeEmbed(member) {
    return new EmbedBuilder()
        .setColor("#8B5CF6")
        .setAuthor({
            name: `${member.user.username} just joined!`,
            iconURL: member.user.displayAvatarURL()
        })
        .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
        .setTitle("✨ Welcome to the Server!")
        .setDescription(
            `Hey ${member}, welcome to **${member.guild.name}**!\n\n` +
            "We're glad to have you here. Get comfortable, meet new people, " +
            "and enjoy your time with our community!\n\n" +
            "━━━━━━━━━━━━━━━━━━━━\n" +
            "📜 **Read the rules**\n" +
            "💬 **Say hello to everyone**\n" +
            "🎮 **Have fun and enjoy your stay**\n" +
            "━━━━━━━━━━━━━━━━━━━━\n\n" +
            "You're now part of our growing community. 💜"
        )
        .addFields(
            {
                name: "👤 Member",
                value: `${member.user.username}`,
                inline: true
            },
            {
                name: "📊 Member Count",
                value: `${member.guild.memberCount}`,
                inline: true
            }
        )
        .setFooter({
            text: `${member.guild.name} • Welcome to the family`
        })
        .setTimestamp();
}

module.exports = {
    commands,
    createWelcomeEmbed
};
