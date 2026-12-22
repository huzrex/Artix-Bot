
const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} = require("discord.js");
const { manageExtraOwners } = require("./utils/owners");

const NEON = 0x9B5CFF;
const DARK = 0x160B2B;

const categories = {
    moderation: {
        name: "🛡️ Moderation",
        description: "Powerful server moderation tools.",
        commands: [
            "`-ban` `-unban` `-kick` `-softban`",
            "`-mute` `-unmute` `-timeout` `-untimeout`",
            "`-warn` `-warnings` `-clearwarnings`",
            "`-purge` `-clear` `-slowmode`",
            "`-lock` `-unlock` `-lockall` `-unlockall`",
            "`-hide` `-unhide` `-nuke`",
            "`-modlogs` `-role` `-nickname`",
            "`-announce` `-massban` `-report`"
        ]
    },

    utility: {
        name: "🔧 Utility",
        description: "Useful tools and server information.",
        commands: [
            "`-ping` `-botinfo` `-serverinfo` `-userinfo`",
            "`-avatar` `-banner` `-invite` `-uptime`",
            "`-channelinfo` `-roleinfo` `-emojiinfo`",
            "`-calc` `-say` `-poll` `-remind`",
            "`-afk` `-embed` `-membercount`",
            "`-help` `-support` `-vote`"
        ]
    },

    giveaways: {
        name: "🎉 Giveaways",
        description: "Manage giveaways and rewards.",
        commands: [
            "`-gstart` — Start a giveaway",
            "`-gend` — End a giveaway",
            "`-greroll` — Reroll the winner",
            "`-glist` — List active giveaways",
            "`-gcancel` — Cancel a giveaway",
            "`-ginfo` — Giveaway information"
        ]
    },

    tickets: {
        name: "🎫 Tickets",
        description: "Professional support ticket system.",
        commands: [
            "`-tsetup` — Create a ticket panel",
            "`-setupsend` — Send a saved panel",
            "`-tpanels` — View ticket panels",
            "`-ticketinfo` — Ticket information",
            "`-tclose` — Close a ticket",
            "`-tclaim` — Claim a ticket",
            "`-tadd` — Add a user to a ticket",
            "`-tremove` — Remove a ticket user",
            "`-ttranscript` — Generate a transcript"
        ]
    },

    fun: {
        name: "🎮 Fun",
        description: "Entertainment and social commands.",
        commands: [
            "`-8ball` `-coinflip` `-dice` `-joke`",
            "`-roast` `-compliment` `-ship` `-choose`",
            "`-reverse` `-rate` `-iq` `-meme`",
            "`-hug` `-highfive` `-fakeban`",
            "`-rps` `-trivia` `-quote`"
        ]
    },

    economy: {
        name: "💰 Economy",
        description: "Artix Currency virtual economy.",
        commands: [
            "`-balance` — Check your balance",
            "`-daily` — Claim daily rewards",
            "`-work` — Earn currency",
            "`-beg` — Ask for currency",
            "`-deposit` `-withdraw`",
            "`-pay` — Transfer currency",
            "`-shop` `-buy` `-sell`",
            "`-inventory` — View items",
            "`-eclb` — Economy leaderboard",
            "`-ecprofile` — Economy profile",
            "`-fish` `-mine` — Earn rewards",
            "`-economy` — Enable or disable economy",
            "`-economychannel` — Set economy channel",
            "`-econmaintenance` — Economy maintenance"
        ]
    },

    automod: {
        name: "🤖 AutoMod",
        description: "Automatic moderation and protection.",
        commands: [
            "`-automod` — AutoMod configuration",
            "`-antispam` — Anti-spam settings",
            "`-antilinks` — Link protection",
            "`-antiinvite` — Invite protection",
            "`-badwords` — Word filter",
            "`-anticaps` — Caps protection",
            "`-antimention` — Mention protection",
            "`-antiduplicate` — Duplicate message protection",
            "`-automodlogs` — AutoMod logs"
        ]
    },

    welcome: {
        name: "👋 Welcome",
        description: "Welcome and goodbye messages.",
        commands: [
            "`-setwelcome` — Set welcome channel",
            "`-setgoodbye` — Set goodbye channel",
            "`-welcome` — Welcome configuration",
            "`-goodbye` — Goodbye configuration",
            "`-welcomepreview` — Preview welcome embed",
            "`-goodbyepreview` — Preview goodbye embed"
        ]
    },

    server: {
        name: "🌐 Server Tools",
        description: "Community tools and server management.",
        commands: [
            "`-reactionrole` — Create reaction roles",
            "`-rrsetup` — Setup reaction roles",
            "`-suggest` — Submit suggestions",
            "`-suggestapprove` — Approve suggestions",
            "`-suggestdeny` — Deny suggestions",
            "`-logs` — Configure server logs",
            "`-stats` — Setup server statistics",
            "`-poll` — Create polls",
            "`-embed` — Create custom embeds"
        ]
    },

    other: {
        name: "✨ Other",
        description: "Additional Artix features.",
        commands: [
            "`/help` — Open command dashboard",
            "`/ping` — Check bot latency",
            "`/botinfo` — Bot information",
            "`/serverinfo` — Server information",
            "`/invite` — Invite Artix",
            "`/uptime` — Check bot uptime",
            "`-help` — Prefix help panel",
            "`-extraowner` `/extraowner` — Manage extra owners",
            "`-support` — Support information"
        ]
    }
};

const slashCommands = [
    new SlashCommandBuilder()
        .setName("help")
        .setDescription("Open the Artix command dashboard"),

    new SlashCommandBuilder()
        .setName("ping")
        .setDescription("Check Artix connection latency"),

    new SlashCommandBuilder()
        .setName("botinfo")
        .setDescription("View Artix bot information"),

    new SlashCommandBuilder()
        .setName("serverinfo")
        .setDescription("View this server's information"),

    new SlashCommandBuilder()
        .setName("invite")
        .setDescription("Get the Artix invite link"),

    new SlashCommandBuilder()
        .setName("uptime")
        .setDescription("Check Artix uptime"),

    new SlashCommandBuilder()
        .setName("extraowner")
        .setDescription("Manage extra bot owners (owners only)")
        .addSubcommand(sub => sub
            .setName("add")
            .setDescription("Add an extra owner")
            .addUserOption(option => option
                .setName("user")
                .setDescription("User to add")
                .setRequired(true)))
        .addSubcommand(sub => sub
            .setName("remove")
            .setDescription("Remove an extra owner")
            .addUserOption(option => option
                .setName("user")
                .setDescription("User to remove")
                .setRequired(true)))
        .addSubcommand(sub => sub
            .setName("list")
            .setDescription("List extra owners"))
].map(command => command.toJSON());

function dashboardEmbed() {
    const embed = new EmbedBuilder()
        .setColor(NEON)
        .setAuthor({
            name: "ARTIX • COMMAND CENTER",
            iconURL: "https://cdn.discordapp.com/embed/avatars/5.png"
        })
        .setTitle("✦ ARTIX SYSTEMS DASHBOARD")
        .setDescription(
            "```ansi\n\u001b[1;35mARTIX MULTIPURPOSE DISCORD SYSTEM\u001b[0m\n\u001b[1;37m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\u001b[0m\n\u001b[1;36m  MODERATION  •  AUTOMATION  •  COMMUNITY\u001b[0m\n```" +
            "\nWelcome to the **Artix Command Center**.\nSelect a category below to explore its commands."
        )
        .addFields(
            {
                name: "🛡️ Moderation",
                value: "Server protection and moderation tools.",
                inline: true
            },
            {
                name: "🔧 Utility",
                value: "Information, tools and convenience.",
                inline: true
            },
            {
                name: "🎉 Giveaways",
                value: "Giveaways and winner management.",
                inline: true
            },
            {
                name: "🎫 Tickets",
                value: "Support ticket management.",
                inline: true
            },
            {
                name: "🎮 Fun",
                value: "Games and entertainment.",
                inline: true
            },
            {
                name: "💰 Economy",
                value: "Artix Currency and rewards.",
                inline: true
            },
            {
                name: "🤖 AutoMod",
                value: "Automatic server protection.",
                inline: true
            },
            {
                name: "👋 Welcome",
                value: "Welcome and goodbye system.",
                inline: true
            },
            {
                name: "🌐 Server Tools",
                value: "Community and server features.",
                inline: true
            }
        )
        .setImage("https://dummyimage.com/900x2/9b5cff/9b5cff.png")
        .setFooter({
            text: "ARTIX • Advanced Discord Management System"
        })
        .setTimestamp();

    return embed;
}

function categoryEmbed(category) {
    const data = categories[category];

    return new EmbedBuilder()
        .setColor(NEON)
        .setAuthor({ name: "ARTIX • COMMAND DATABASE" })
        .setTitle(data.name)
        .setDescription(
            `> ${data.description}\n\n` +
            `**Available Commands**\n${data.commands.join("\n")}`
        )
        .setFooter({
            text: "ARTIX • Use the prefix - for commands"
        })
        .setTimestamp();
}

function categoryButtons() {
    const keys = Object.keys(categories);

    const row1 = new ActionRowBuilder();
    const row2 = new ActionRowBuilder();

    keys.forEach((key, index) => {
        const button = new ButtonBuilder()
            .setCustomId(`artix_help_${key}`)
            .setLabel(categories[key].name.replace(/^.{2}\s/, ""))
            .setStyle(ButtonStyle.Secondary);

        if (index < 5) row1.addComponents(button);
        else row2.addComponents(button);
    });

    return [row1, row2];
}

async function handleSlashCommand(interaction, client) {
    if (!interaction.isChatInputCommand()) return;

    const command = interaction.commandName;

    if (command === "extraowner") {
        return interaction.reply({
            content: manageExtraOwners(
                interaction.user.id,
                interaction.options.getSubcommand(),
                interaction.options.getUser("user")?.id
            ),
            allowedMentions: { parse: [] },
            ephemeral: true
        });
    }

    if (command === "help") {
        return interaction.reply({
            embeds: [dashboardEmbed()],
            components: categoryButtons()
        });
    }

    if (command === "ping") {
        const loadingEmbed = new EmbedBuilder()
            .setColor(NEON)
            .setTitle("📡 ARTIX CONNECTION DIAGNOSTICS")
            .setDescription(
                "```ansi\n\u001b[1;35mINITIALIZING CONNECTION TEST...\u001b[0m\n\u001b[1;36m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\u001b[0m\n\u001b[1;37mChecking gateway response...\u001b[0m\n\u001b[1;37mMeasuring API latency...\u001b[0m\n\u001b[1;37mAnalyzing connection stability...\u001b[0m\n```"
            )
            .setFooter({ text: "ARTIX • Diagnostics" });

        await interaction.reply({ embeds: [loadingEmbed] });

        const start = Date.now();

        await new Promise(resolve => setTimeout(resolve, 5000));

        const apiLatency = Date.now() - start;
        const gatewayLatency = client.ws.ping;

        const resultEmbed = new EmbedBuilder()
            .setColor(NEON)
            .setTitle("📡 ARTIX CONNECTION DIAGNOSTICS")
            .setDescription(
                "```ansi\n\u001b[1;32mCONNECTION TEST COMPLETE\u001b[0m\n\u001b[1;35m━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\u001b[0m\n\u001b[1;37mARTIX NETWORK STATUS: ONLINE\u001b[0m\n```"
            )
            .addFields(
                {
                    name: "🌐 Gateway Latency",
                    value: `\`${gatewayLatency} ms\``,
                    inline: true
                },
                {
                    name: "⚡ API Response",
                    value: `\`${apiLatency} ms\``,
                    inline: true
                },
                {
                    name: "🟢 Connection",
                    value: "Operational",
                    inline: true
                }
            )
            .setFooter({ text: "ARTIX • Connection Diagnostics" })
            .setTimestamp();

        return interaction.editReply({ embeds: [resultEmbed] });
    }

    if (command === "botinfo") {
        const embed = new EmbedBuilder()
            .setColor(NEON)
            .setTitle("✦ ARTIX • SYSTEM INFORMATION")
            .setThumbnail(client.user.displayAvatarURL())
            .addFields(
                { name: "Bot", value: client.user.tag, inline: true },
                { name: "Servers", value: `${client.guilds.cache.size}`, inline: true },
                { name: "Users Cached", value: `${client.users.cache.size}`, inline: true },
                { name: "Library", value: "Discord.js v14", inline: true },
                { name: "Runtime", value: "Node.js", inline: true },
                { name: "Status", value: "🟢 Operational", inline: true }
            )
            .setFooter({ text: "ARTIX • System Information" })
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    }

    if (command === "serverinfo") {
        const guild = interaction.guild;

        if (!guild) {
            return interaction.reply({
                content: "This command can only be used inside a server.",
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setColor(NEON)
            .setTitle(`✦ ${guild.name}`)
            .setThumbnail(guild.iconURL())
            .addFields(
                { name: "Server ID", value: guild.id, inline: true },
                { name: "Members", value: `${guild.memberCount}`, inline: true },
                { name: "Channels", value: `${guild.channels.cache.size}`, inline: true },
                { name: "Roles", value: `${guild.roles.cache.size}`, inline: true },
                { name: "Owner", value: `<@${guild.ownerId}>`, inline: true },
                { name: "Created", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true }
            )
            .setFooter({ text: "ARTIX • Server Intelligence" })
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    }

    if (command === "invite") {
        const link = `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot%20applications.commands`;

        const embed = new EmbedBuilder()
            .setColor(NEON)
            .setTitle("✦ INVITE ARTIX")
            .setDescription(`Add Artix to your server using the link below.\n\n[**➜ INVITE ARTIX**](${link})`)
            .setFooter({ text: "ARTIX • Bot Invitation" });

        return interaction.reply({
            embeds: [embed],
            ephemeral: true
        });
    }

    if (command === "uptime") {
        const uptime = client.uptime || 0;

        const days = Math.floor(uptime / 86400000);
        const hours = Math.floor((uptime % 86400000) / 3600000);
        const minutes = Math.floor((uptime % 3600000) / 60000);
        const seconds = Math.floor((uptime % 60000) / 1000);

        const embed = new EmbedBuilder()
            .setColor(NEON)
            .setTitle("✦ ARTIX • UPTIME")
            .setDescription(`\`\`\`ansi\n\u001b[1;32mSYSTEM ONLINE\u001b[0m\n\u001b[1;35m${days}d ${hours}h ${minutes}m ${seconds}s\u001b[0m\n\`\`\``)
            .setFooter({ text: "ARTIX • System Status" })
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    }
}

async function handleHelpButtons(interaction) {
    if (!interaction.isButton()) return;

    if (!interaction.customId.startsWith("artix_help_")) return;

    const category = interaction.customId.replace("artix_help_", "");

    if (!categories[category]) return;

    return interaction.reply({
        embeds: [categoryEmbed(category)],
        ephemeral: true
    });
}

module.exports = {
    commands: slashCommands,
    handleSlashCommand,
    handleHelpButtons
};
