
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionsBitField
} = require("discord.js");

const panels = new Map();
const tickets = new Map();

const PREFIX = "-";

function isAdmin(member) {
    return member.permissions.has(
        PermissionsBitField.Flags.Administrator
    );
}

function panelEmbed(panel) {
    return new EmbedBuilder()
        .setColor("#8B5CF6")
        .setAuthor({
            name: "HUZREX • SUPPORT CENTER",
            iconURL: panel.guild.iconURL() || undefined
        })
        .setTitle(`🎫 ${panel.name}`)
        .setDescription(panel.description)
        .addFields({
            name: "📩 Need Assistance?",
            value:
                "Click the button below to open a private support ticket.\n\n" +
                "Our support team will assist you as soon as possible."
        })
        .setFooter({
            text: `Huzrex Tickets • Panel ID: ${panel.id}`
        })
        .setTimestamp();
}

function panelButtons(id) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`hz_create_${id}`)
            .setLabel("Create Ticket")
            .setEmoji("🎫")
            .setStyle(ButtonStyle.Primary)
    );
}

function ticketEmbed(ticket) {
    return new EmbedBuilder()
        .setColor("#8B5CF6")
        .setAuthor({ name: "HUZREX • TICKET SUPPORT" })
        .setTitle("🎫 Support Ticket Opened")
        .setDescription(
            `Welcome <@${ticket.owner}>!\n\n` +
            "Thank you for contacting our support team.\n" +
            "Please explain your issue clearly and wait for a staff member to assist you.\n\n" +
            "━━━━━━━━━━━━━━━━━━━━\n" +
            "📌 **Ticket Information**\n" +
            `**Ticket ID:** ${ticket.id}\n` +
            `**Category:** ${ticket.panelName}\n` +
            `**Status:** 🟢 Open\n` +
            `**Claimed By:** ${ticket.claimed ? `<@${ticket.claimed}>` : "Unclaimed"}\n` +
            "━━━━━━━━━━━━━━━━━━━━\n\n" +
            "Please keep all information relevant to your ticket."
        )
        .setFooter({ text: "Huzrex Professional Ticket System" })
        .setTimestamp();
}

function ticketButtons(channelId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`hz_claim_${channelId}`)
            .setLabel("Claim")
            .setEmoji("🛡️")
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId(`hz_close_${channelId}`)
            .setLabel("Close")
            .setEmoji("🔒")
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId(`hz_transcript_${channelId}`)
            .setLabel("Transcript")
            .setEmoji("📄")
            .setStyle(ButtonStyle.Secondary)
    );
}

async function createTicket(interaction, panel) {
    const guild = interaction.guild;
    const user = interaction.user;

    const existing = guild.channels.cache.find(
        c => c.topic?.includes(`HZ_OWNER:${user.id}`)
    );

    if (existing) {
        return interaction.editReply(
            `⚠️ You already have an open ticket: ${existing}`
        );
    }

    const category = guild.channels.cache.get(panel.categoryId);

    if (!category || category.type !== ChannelType.GuildCategory) {
        return interaction.editReply(
            "❌ This panel's ticket category is unavailable."
        );
    }

    const id = Math.floor(100000 + Math.random() * 900000).toString();

    const channel = await guild.channels.create({
        name: `ticket-${user.username.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)}-${id}`,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `HZ_OWNER:${user.id} | HZ_TICKET:${id} | HZ_PANEL:${panel.id}`,
        permissionOverwrites: [
            {
                id: guild.roles.everyone.id,
                deny: [PermissionsBitField.Flags.ViewChannel]
            },
            {
                id: user.id,
                allow: [
                    PermissionsBitField.Flags.ViewChannel,
                    PermissionsBitField.Flags.SendMessages,
                    PermissionsBitField.Flags.ReadMessageHistory,
                    PermissionsBitField.Flags.AttachFiles
                ]
            },
            {
                id: guild.members.me.id,
                allow: [
                    PermissionsBitField.Flags.ViewChannel,
                    PermissionsBitField.Flags.SendMessages,
                    PermissionsBitField.Flags.ReadMessageHistory,
                    PermissionsBitField.Flags.ManageChannels
                ]
            },
            ...(panel.staffRoleId ? [{
                id: panel.staffRoleId,
                allow: [
                    PermissionsBitField.Flags.ViewChannel,
                    PermissionsBitField.Flags.SendMessages,
                    PermissionsBitField.Flags.ReadMessageHistory
                ]
            }] : [])
        ]
    });

    const ticket = {
        id,
        owner: user.id,
        panelId: panel.id,
        panelName: panel.name,
        claimed: null,
        openedAt: Date.now()
    };

    tickets.set(channel.id, ticket);

    await channel.send({
        content: `${user}${panel.staffRoleId ? ` <@&${panel.staffRoleId}>` : ""}`,
        embeds: [ticketEmbed(ticket)],
        components: [ticketButtons(channel.id)]
    });

    return interaction.editReply(`✅ Your ticket is ready: ${channel}`);
}

async function saveTranscript(channel) {
    const messages = await channel.messages.fetch({ limit: 100 });

    return messages
        .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
        .map(m =>
            `[${new Date(m.createdTimestamp).toLocaleString()}] ${m.author.tag}: ${m.content}`
        )
        .join("\n");
}

async function handleInteraction(interaction) {
    if (!interaction.isButton()) return;

    // CREATE TICKET
    if (interaction.customId.startsWith("hz_create_")) {
        const id = interaction.customId.replace("hz_create_", "");
        const panel = panels.get(id);

        await interaction.deferReply({ ephemeral: true });

        if (!panel) {
            return interaction.editReply(
                "❌ Panel configuration unavailable. Please contact staff."
            );
        }

        try {
            return await createTicket(interaction, panel);
        } catch (error) {
            console.error(error);
            return interaction.editReply(
                "❌ Ticket creation failed. Check bot permissions."
            );
        }
    }

    // CLAIM TICKET (ADMIN ONLY)
    if (interaction.customId.startsWith("hz_claim_")) {
        if (!isAdmin(interaction.member)) {
            return interaction.reply({
                content: "❌ Only administrators can claim tickets.",
                ephemeral: true
            });
        }

        const ticket = tickets.get(interaction.channel.id);

        if (!ticket) {
            return interaction.reply({
                content: "❌ Ticket information unavailable.",
                ephemeral: true
            });
        }

        if (ticket.claimed) {
            return interaction.reply({
                content: `⚠️ Already claimed by <@${ticket.claimed}>.`,
                ephemeral: true
            });
        }

        ticket.claimed = interaction.user.id;

        const embed = ticketEmbed(ticket);

        await interaction.message.edit({
            embeds: [embed],
            components: [ticketButtons(interaction.channel.id)]
        });

        return interaction.reply(
            `🛡️ Ticket claimed by administrator ${interaction.user}.`
        );
    }

    // CLOSE TICKET
    if (interaction.customId.startsWith("hz_close_")) {
        const ticket = tickets.get(interaction.channel.id);

        if (!ticket) {
            return interaction.reply({
                content: "❌ Ticket information unavailable.",
                ephemeral: true
            });
        }

        const allowed =
            interaction.user.id === ticket.owner ||
            isAdmin(interaction.member);

        if (!allowed) {
            return interaction.reply({
                content: "❌ Only the ticket owner or administrators can close this ticket.",
                ephemeral: true
            });
        }

        await interaction.reply("🔒 Ticket will close in 5 seconds.");

        setTimeout(async () => {
            tickets.delete(interaction.channel.id);
            await interaction.channel.delete("Ticket closed").catch(() => {});
        }, 5000);
    }

    // TRANSCRIPT
    if (interaction.customId.startsWith("hz_transcript_")) {
        if (!isAdmin(interaction.member)) {
            return interaction.reply({
                content: "❌ Administrators only.",
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            const transcript = await saveTranscript(interaction.channel);

            return interaction.editReply({
                content: "📄 Transcript of the latest 100 messages:",
                files: [{
                    attachment: Buffer.from(transcript || "No messages found."),
                    name: `transcript-${interaction.channel.id}.txt`
                }]
            });
        } catch (error) {
            console.error(error);
            return interaction.editReply("❌ Couldn't generate transcript.");
        }
    }
}

const commands = [
    {
        name: "tsetup",
        description: "Create a custom ticket panel",
        async execute(client, message) {
            if (!isAdmin(message.member)) {
                return message.reply("❌ Administrator permission required.");
            }

            const filter = m => m.author.id === message.author.id;

            async function ask(question) {
                await message.channel.send(question);

                const collected = await message.channel.awaitMessages({
                    filter,
                    max: 1,
                    time: 60000,
                    errors: ["time"]
                });

                return collected.first().content;
            }

            try {
                const name = await ask("📝 **Ticket Setup 1/4**\nEnter your panel name:");
                const description = await ask("📄 **Ticket Setup 2/4**\nEnter your panel description:");
                const categoryInput = await ask("📂 **Ticket Setup 3/4**\nMention the ticket category or enter its category ID:");
                const channelInput = await ask("📢 **Ticket Setup 4/4**\nMention the channel where the panel will be posted:");

                const categoryId = categoryInput.replace(/[<#>]/g, "");
                const channelId = channelInput.replace(/[<#>]/g, "");

                const category = message.guild.channels.cache.get(categoryId);
                const channel = message.guild.channels.cache.get(channelId);

                if (!category || category.type !== ChannelType.GuildCategory) {
                    return message.reply("❌ Invalid ticket category.");
                }

                if (!channel || channel.type !== ChannelType.GuildText) {
                    return message.reply("❌ Invalid panel channel.");
                }

                const id = Math.floor(1000 + Math.random() * 9000).toString();

                const panel = {
                    id,
                    guild: message.guild,
                    name,
                    description,
                    categoryId,
                    channelId,
                    staffRoleId: process.env.TICKET_STAFF_ROLE_ID || null
                };

                panels.set(id, panel);

                const embed = panelEmbed(panel);

                await message.channel.send({
                    embeds: [embed],
                    content:
                        `✅ **Ticket panel setup completed!**\n` +
                        `📌 Panel Name: ${name}\n` +
                        `🆔 Panel ID: \`${id}\`\n` +
                        `📢 Target Channel: <#${channelId}>\n` +
                        `📂 Ticket Category: ${category.name}\n\n` +
                        `Use \`-setupsend ${id}\` to publish it.`
                });
            } catch {
                return message.reply("⏰ Setup timed out. Run `-tsetup` again.");
            }
        }
    },

    {
        name: "setupsend",
        description: "Publish a saved ticket panel",
        async execute(client, message, args) {
            if (!isAdmin(message.member)) {
                return message.reply("❌ Administrator permission required.");
            }

            const id = args[0];
            const panel = panels.get(id);

            if (!panel) {
                return message.reply("❌ Panel not found. Run `-tsetup` first.");
            }

            const channel = message.guild.channels.cache.get(panel.channelId);

            if (!channel) {
                return message.reply("❌ Target channel unavailable.");
            }

            await channel.send({
                embeds: [panelEmbed(panel)],
                components: [panelButtons(panel.id)]
            });

            return message.reply(
                `🚀 **Panel published successfully!**\n` +
                `🆔 Panel ID: \`${panel.id}\`\n` +
                `📢 Channel: ${channel}`
            );
        }
    },

    {
        name: "tpanels",
        description: "View saved ticket panels",
        async execute(client, message) {
            if (!isAdmin(message.member)) {
                return message.reply("❌ Administrator permission required.");
            }

            const list = [...panels.values()].filter(
                p => p.guild.id === message.guild.id
            );

            if (!list.length) return message.reply("No panels configured.");

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle("🎫 Saved Ticket Panels")
                .setDescription(
                    list.map(p =>
                        `**${p.name}**\nID: \`${p.id}\` • Channel: <#${p.channelId}>`
                    ).join("\n\n")
                );

            return message.reply({ embeds: [embed] });
        }
    },

    {
        name: "ticketinfo",
        description: "View current ticket information",
        async execute(client, message) {
            const ticket = tickets.get(message.channel.id);

            if (!ticket) {
                return message.reply("❌ This channel isn't a recognized ticket.");
            }

            const embed = new EmbedBuilder()
                .setColor("#8B5CF6")
                .setTitle("🎫 Ticket Information")
                .addFields(
                    { name: "Ticket ID", value: ticket.id, inline: true },
                    { name: "Owner", value: `<@${ticket.owner}>`, inline: true },
                    { name: "Claimed By", value: ticket.claimed ? `<@${ticket.claimed}>` : "Unclaimed", inline: true },
                    { name: "Panel", value: ticket.panelName },
                    { name: "Opened", value: `<t:${Math.floor(ticket.openedAt / 1000)}:R>` }
                );

            return message.reply({ embeds: [embed] });
        }
    }
];

module.exports = {
    commands,
    handleInteraction
};
