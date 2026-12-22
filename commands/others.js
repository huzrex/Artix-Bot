
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionsBitField
} = require("discord.js");

const configs = new Map();
const polls = new Map();
const suggestions = new Map();
const statsChannels = new Map();

function getConfig(guildId) {
    if (!configs.has(guildId)) {
        configs.set(guildId, {
            logs: null,
            suggestions: null
        });
    }
    return configs.get(guildId);
}

function staff(member) {
    return member.permissions.has(
        PermissionsBitField.Flags.ManageGuild
    );
}

function parseParts(args) {
    return args.join(" ").split("|").map(x => x.trim());
}

const commands = [

    // REACTION ROLES
    {
        name: "rrpanel",
        description: "Create a reaction role button",
        async execute(client, message, args) {
            if (!staff(message.member))
                return message.reply("❌ Manage Server permission required.");

            const role = message.mentions.roles.first();
            const label = args.slice(1).join(" ") || "Get Role";

            if (!role)
                return message.reply("Usage: `-rrpanel @role Button Label`");

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle("🎭 Reaction Roles")
                .setDescription(`Click the button below to get **${role.name}**.`);

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`rr_${role.id}`)
                    .setLabel(label.slice(0, 80))
                    .setStyle(ButtonStyle.Primary)
            );

            return message.channel.send({
                embeds: [embed],
                components: [row]
            });
        }
    },

    // LOGGING
    {
        name: "setlogs",
        description: "Set the server logging channel",
        async execute(client, message) {
            if (!staff(message.member))
                return message.reply("❌ Manage Server permission required.");

            const channel = message.mentions.channels.first();
            if (!channel)
                return message.reply("Usage: `-setlogs #channel`");

            getConfig(message.guild.id).logs = channel.id;
            return message.reply(`✅ Server logs set to ${channel}.`);
        }
    },

    // SUGGESTIONS
    {
        name: "setsuggestions",
        description: "Set the suggestions channel",
        async execute(client, message) {
            if (!staff(message.member))
                return message.reply("❌ Manage Server permission required.");

            const channel = message.mentions.channels.first();
            if (!channel)
                return message.reply("Usage: `-setsuggestions #channel`");

            getConfig(message.guild.id).suggestions = channel.id;
            return message.reply(`✅ Suggestions channel set to ${channel}.`);
        }
    },
    {
        name: "suggest",
        description: "Submit a server suggestion",
        async execute(client, message, args) {
            const text = args.join(" ");
            if (!text) return message.reply("Write a suggestion first.");

            const channelId = getConfig(message.guild.id).suggestions;
            const channel = message.guild.channels.cache.get(channelId);

            if (!channel)
                return message.reply("❌ Suggestions channel isn't configured.");

            const id = Date.now().toString();

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle("💡 New Suggestion")
                .setDescription(text)
                .addFields({
                    name: "Submitted By",
                    value: `${message.author}`,
                    inline: true
                })
                .setFooter({ text: `Suggestion ID: ${id}` })
                .setTimestamp();

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`suggest_yes_${id}`)
                    .setLabel("Approve")
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId(`suggest_no_${id}`)
                    .setLabel("Decline")
                    .setStyle(ButtonStyle.Danger)
            );

            const sent = await channel.send({
                embeds: [embed],
                components: [row]
            });

            suggestions.set(id, sent.id);
            return message.reply("✅ Your suggestion has been submitted!");
        }
    },

    // POLLS
    {
        name: "poll",
        description: "Create a poll with up to four options",
        async execute(client, message, args) {
            const parts = parseParts(args);
            const question = parts[0];
            const options = parts.slice(1).filter(Boolean);

            if (!question || options.length < 2 || options.length > 4) {
                return message.reply(
                    "Usage: `-poll Question | Option 1 | Option 2 | Option 3`"
                );
            }

            const id = Date.now().toString();
            const votes = new Map();

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle("📊 " + question)
                .setDescription(
                    options.map((o, i) => `**${i + 1}.** ${o}`).join("\n\n")
                )
                .setFooter({ text: "Huzrex Poll • Click to vote" });

            const row = new ActionRowBuilder();

            options.forEach((option, index) => {
                row.addComponents(
                    new ButtonBuilder()
                        .setCustomId(`poll_${id}_${index}`)
                        .setLabel(option.slice(0, 80))
                        .setStyle(ButtonStyle.Primary)
                );
            });

            polls.set(id, { votes, options });

            return message.channel.send({
                embeds: [embed],
                components: [row]
            });
        }
    },

    // CUSTOM EMBED
    {
        name: "embed",
        description: "Create a custom embed",
        async execute(client, message, args) {
            if (!staff(message.member))
                return message.reply("❌ Manage Server permission required.");

            const parts = parseParts(args);
            const title = parts[0];
            const description = parts[1];

            if (!title || !description) {
                return message.reply(
                    "Usage: `-embed Title | Description`"
                );
            }

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle(title.slice(0, 256))
                .setDescription(description.slice(0, 4000))
                .setFooter({ text: message.guild.name })
                .setTimestamp();

            return message.channel.send({ embeds: [embed] });
        }
    },

    // SERVER STATS
    {
        name: "setstats",
        description: "Create server statistics channels",
        async execute(client, message) {
            if (!staff(message.member))
                return message.reply("❌ Manage Server permission required.");

            const guild = message.guild;

            const members = await guild.channels.create({
                name: `Members: ${guild.memberCount}`,
                type: ChannelType.GuildVoice
            });

            const bots = await guild.channels.create({
                name: `Bots: ${guild.members.cache.filter(m => m.user.bot).size}`,
                type: ChannelType.GuildVoice
            });

            statsChannels.set(guild.id, {
                members: members.id,
                bots: bots.id
            });

            return message.reply("✅ Server statistics channels created.");
        }
    }
];

// BUTTON HANDLER
async function handleInteraction(interaction) {
    if (!interaction.isButton()) return;

    // REACTION ROLES
    if (interaction.customId.startsWith("rr_")) {
        const roleId = interaction.customId.slice(3);
        const role = interaction.guild.roles.cache.get(roleId);

        if (!role)
            return interaction.reply({
                content: "❌ Role not found.",
                ephemeral: true
            });

        if (interaction.member.roles.cache.has(roleId)) {
            await interaction.member.roles.remove(role);
            return interaction.reply({
                content: `➖ Removed **${role.name}**.`,
                ephemeral: true
            });
        }

        await interaction.member.roles.add(role);
        return interaction.reply({
            content: `✅ You received **${role.name}**!`,
            ephemeral: true
        });
    }

    // POLLS
    if (interaction.customId.startsWith("poll_")) {
        const [, id, optionIndex] = interaction.customId.split("_");
        const poll = polls.get(id);

        if (!poll)
            return interaction.reply({
                content: "❌ This poll is no longer available.",
                ephemeral: true
            });

        poll.votes.set(interaction.user.id, Number(optionIndex));

        const totals = poll.options.map((_, i) =>
            [...poll.votes.values()].filter(v => v === i).length
        );

        return interaction.reply({
            content: `🗳️ Vote recorded!\n${poll.options.map((o, i) => `${o}: ${totals[i]} votes`).join("\n")}`,
            ephemeral: true
        });
    }

    // SUGGESTIONS
    if (interaction.customId.startsWith("suggest_")) {
        if (!staff(interaction.member)) {
            return interaction.reply({
                content: "❌ Only staff can review suggestions.",
                ephemeral: true
            });
        }

        const parts = interaction.customId.split("_");
        const action = parts[1];
        const id = parts[2];

        const embed = EmbedBuilder.from(
            interaction.message.embeds[0]
        );

        embed.setColor(action === "yes" ? "#22C55E" : "#EF4444");
        embed.addFields({
            name: "Status",
            value: action === "yes" ? "✅ Approved" : "❌ Declined"
        });

        await interaction.message.edit({
            embeds: [embed],
            components: []
        });

        return interaction.reply({
            content: "Suggestion reviewed.",
            ephemeral: true
        });
    }
}

// LOGGING EVENTS
function attach(client) {
    client.on("messageDelete", async message => {
        if (!message.guild || message.author?.bot) return;

        const channelId = getConfig(message.guild.id).logs;
        const channel = message.guild.channels.cache.get(channelId);
        if (!channel) return;

        const embed = new EmbedBuilder()
            .setColor("#EF4444")
            .setTitle("🗑️ Message Deleted")
            .addFields(
                { name: "User", value: `${message.author}`, inline: true },
                { name: "Channel", value: `${message.channel}`, inline: true },
                { name: "Content", value: message.content || "No text content" }
            )
            .setTimestamp();

        channel.send({ embeds: [embed] }).catch(() => {});
    });

    client.on("guildMemberAdd", member => {
        const channelId = getConfig(member.guild.id).logs;
        const channel = member.guild.channels.cache.get(channelId);
        if (!channel) return;

        channel.send(`📥 ${member.user.tag} joined the server.`);
    });

    client.on("guildMemberRemove", member => {
        const channelId = getConfig(member.guild.id).logs;
        const channel = member.guild.channels.cache.get(channelId);
        if (!channel) return;

        channel.send(`📤 ${member.user.tag} left the server.`);
    });
}

module.exports = {
    commands,
    handleInteraction,
    attach
};
