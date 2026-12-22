
const {
    EmbedBuilder,
    PermissionsBitField
} = require("discord.js");

const os = require("os");

const commands = [
    // 1. PING
    {
        name: "ping",
        aliases: ["latency"],
        async execute(client, message) {
            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle("🏓 Pong!")
                .addFields(
                    { name: "Bot Latency", value: `${client.ws.ping}ms`, inline: true },
                    { name: "API", value: `${Date.now() - message.createdTimestamp}ms`, inline: true }
                )
                .setTimestamp();

            message.reply({ embeds: [embed] });
        }
    },

    // 2. BOTINFO
    {
        name: "botinfo",
        aliases: ["about"],
        async execute(client, message) {
            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle("🤖 Huzrex Bot Information")
                .setThumbnail(client.user.displayAvatarURL())
                .addFields(
                    { name: "Bot", value: client.user.tag, inline: true },
                    { name: "Servers", value: `${client.guilds.cache.size}`, inline: true },
                    { name: "Users Cached", value: `${client.users.cache.size}`, inline: true },
                    { name: "Discord.js", value: require("discord.js").version, inline: true },
                    { name: "Node.js", value: process.version, inline: true },
                    { name: "Platform", value: os.platform(), inline: true }
                )
                .setFooter({ text: "Huzrex • All-in-One Discord Bot" })
                .setTimestamp();

            message.reply({ embeds: [embed] });
        }
    },

    // 3. SERVERINFO
    {
        name: "serverinfo",
        aliases: ["si"],
        async execute(client, message) {
            const guild = message.guild;

            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle(`🌐 ${guild.name}`)
                .setThumbnail(guild.iconURL({ size: 1024 }))
                .addFields(
                    { name: "Owner", value: `<@${guild.ownerId}>`, inline: true },
                    { name: "Members", value: `${guild.memberCount}`, inline: true },
                    { name: "Roles", value: `${guild.roles.cache.size}`, inline: true },
                    { name: "Channels", value: `${guild.channels.cache.size}`, inline: true },
                    { name: "Boosts", value: `${guild.premiumSubscriptionCount}`, inline: true },
                    { name: "Created", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true }
                )
                .setFooter({ text: `Server ID: ${guild.id}` })
                .setTimestamp();

            message.reply({ embeds: [embed] });
        }
    },

    // 4. USERINFO
    {
        name: "userinfo",
        aliases: ["ui", "whois"],
        async execute(client, message, args) {
            const user = message.mentions.users.first() ||
                await client.users.fetch(args[0]).catch(() => null) ||
                message.author;

            const member = await message.guild.members.fetch(user.id).catch(() => null);

            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle(`👤 ${user.tag}`)
                .setThumbnail(user.displayAvatarURL({ size: 1024 }))
                .addFields(
                    { name: "User ID", value: user.id },
                    { name: "Account Created", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
                    { name: "Joined Server", value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "Not a member", inline: true },
                    { name: "Bot", value: user.bot ? "Yes" : "No", inline: true }
                )
                .setTimestamp();

            message.reply({ embeds: [embed] });
        }
    },

    // 5. AVATAR
    {
        name: "avatar",
        aliases: ["pfp"],
        async execute(client, message, args) {
            const user = message.mentions.users.first() ||
                await client.users.fetch(args[0]).catch(() => null) ||
                message.author;

            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle(`${user.tag}'s Avatar`)
                .setImage(user.displayAvatarURL({ size: 1024 }))
                .setURL(user.displayAvatarURL({ size: 1024 }));

            message.reply({ embeds: [embed] });
        }
    },

    // 6. INVITE
    {
        name: "invite",
        aliases: ["inv"],
        async execute(client, message) {
            const url = `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot%20applications.commands`;

            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle("🔗 Invite Huzrex")
                .setDescription(`[Click here to invite Huzrex](${url})`)
                .setFooter({ text: "Huzrex • All-in-One Discord Bot" });

            message.reply({ embeds: [embed] });
        }
    },

    // 7. UPTIME
    {
        name: "uptime",
        aliases: ["up"],
        async execute(client, message) {
            const ms = client.uptime;

            const days = Math.floor(ms / 86400000);
            const hours = Math.floor(ms / 3600000) % 24;
            const minutes = Math.floor(ms / 60000) % 60;
            const seconds = Math.floor(ms / 1000) % 60;

            message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setColor(0x8B5CF6)
                        .setTitle("⏱️ Huzrex Uptime")
                        .setDescription(`${days}d ${hours}h ${minutes}m ${seconds}s`)
                ]
            });
        }
    },

    // 8. CHANNELINFO
    {
        name: "channelinfo",
        aliases: ["ci"],
        async execute(client, message) {
            const channel = message.mentions.channels.first() || message.channel;

            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle(`📺 ${channel.name}`)
                .addFields(
                    { name: "ID", value: channel.id },
                    { name: "Type", value: `${channel.type}`, inline: true },
                    { name: "Created", value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:R>`, inline: true }
                );

            message.reply({ embeds: [embed] });
        }
    },

    // 9. ROLEINFO
    {
        name: "roleinfo",
        aliases: ["ri"],
        async execute(client, message, args) {
            const role = message.mentions.roles.first() ||
                message.guild.roles.cache.get(args[0]);

            if (!role)
                return message.reply("❌ Please mention a role or provide its ID.");

            const embed = new EmbedBuilder()
                .setColor(role.color || 0x8B5CF6)
                .setTitle(`🎭 ${role.name}`)
                .addFields(
                    { name: "ID", value: role.id },
                    { name: "Members", value: `${role.members.size}`, inline: true },
                    { name: "Position", value: `${role.position}`, inline: true },
                    { name: "Hoisted", value: role.hoist ? "Yes" : "No", inline: true },
                    { name: "Mentionable", value: role.mentionable ? "Yes" : "No", inline: true }
                );

            message.reply({ embeds: [embed] });
        }
    },

    // 10. EMOJIINFO
    {
        name: "emojiinfo",
        aliases: ["ei"],
        async execute(client, message, args) {
            const emoji = message.guild.emojis.cache.find(e => e.name === args[0] || e.id === args[0]);

            if (!emoji)
                return message.reply("❌ Emoji not found.");

            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle(`😀 ${emoji.name}`)
                .setThumbnail(emoji.imageURL())
                .addFields(
                    { name: "ID", value: emoji.id },
                    { name: "Animated", value: emoji.animated ? "Yes" : "No", inline: true },
                    { name: "Available", value: emoji.available ? "Yes" : "No", inline: true }
                )
                .setDescription(`\`<${emoji.animated ? "a" : ""}:${emoji.name}:${emoji.id}>\n${emoji.imageURL()}`);

            message.reply({ embeds: [embed] });
        }
    },

    // 11. CALC
    {
        name: "calc",
        aliases: ["calculate"],
        async execute(client, message, args) {
            const expression = args.join("");

            if (!expression || !/^[\d+\-*/().% ]+$/.test(expression))
                return message.reply("❌ Provide a valid arithmetic expression.");

            try {
                const result = Function(`"use strict"; return (${expression})`)();

                if (!Number.isFinite(result))
                    return message.reply("❌ Invalid calculation.");

                message.reply({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(0x8B5CF6)
                            .setTitle("🧮 Calculator")
                            .addFields(
                                { name: "Expression", value: `\`${expression}\`` },
                                { name: "Result", value: `\`${result}\`` }
                            )
                    ]
                });
            } catch {
                message.reply("❌ Calculation failed.");
            }
        }
    },

    // 12. SAY
    {
        name: "say",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages))
                return message.reply("❌ You need Manage Messages permission.");

            const text = args.join(" ");
            if (!text) return message.reply("❌ Provide a message.");

            await message.delete().catch(() => {});

            message.channel.send({
                content: text,
                allowedMentions: { parse: [] }
            });
        }
    },

    // 13. POLL
    {
        name: "poll",
        async execute(client, message, args) {
            const question = args.join(" ");
            if (!question) return message.reply("❌ Provide a poll question.");

            const poll = await message.channel.send({
                embeds: [
                    new EmbedBuilder()
                        .setColor(0x8B5CF6)
                        .setTitle("📊 Poll")
                        .setDescription(question)
                        .setFooter({ text: `Created by ${message.author.tag}` })
                ]
            });

            await poll.react("👍");
            await poll.react("👎");
        }
    },

    // 14. REMIND
    {
        name: "remind",
        aliases: ["reminder"],
        async execute(client, message, args) {
            const seconds = parseInt(args[0]);
            const text = args.slice(1).join(" ");

            if (!seconds || seconds < 1 || seconds > 86400 || !text)
                return message.reply("Usage: -remind <seconds> <message> (max 24 hours)");

            message.reply(`⏰ I'll remind you in ${seconds} seconds.`);

            setTimeout(() => {
                message.author.send(`⏰ Reminder: ${text}`).catch(() => {});
            }, seconds * 1000);
        }
    },

    // 15. AFK
    {
        name: "afk",
        async execute(client, message, args) {
            const reason = args.join(" ") || "AFK";

            client.afkUsers ??= new Map();
            client.afkUsers.set(message.author.id, reason);

            message.reply(`💤 ${message.author}, you are now AFK: ${reason}`);
        }
    }
];

module.exports = { commands };
