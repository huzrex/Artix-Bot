
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionsBitField
} = require("discord.js");

const giveaways = new Map();

function createEmbed(giveaway) {
    return new EmbedBuilder()
        .setColor(0x8B5CF6)
        .setTitle("🎉 GIVEAWAY")
        .setDescription(
            `**Prize:** ${giveaway.prize}\n\n` +
            `**Host:** <@${giveaway.host}>\n` +
            `**Winners:** ${giveaway.winnersCount}\n` +
            `**Participants:** ${giveaway.entries.size}\n\n` +
            `Ends: <t:${Math.floor(giveaway.endTime / 1000)}:R>\n\n` +
            "Click the button below to enter!"
        )
        .setFooter({ text: "Huzrex Giveaways" })
        .setTimestamp();
}

function createButton(giveaway) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`giveaway_${giveaway.id}`)
            .setLabel("🎉 Enter Giveaway")
            .setStyle(ButtonStyle.Success)
    );
}

async function endGiveaway(client, giveaway, reroll = false) {
    if (giveaway.ended && !reroll) return;

    giveaway.ended = true;

    const winners = [...giveaway.entries]
        .sort(() => Math.random() - 0.5)
        .slice(0, giveaway.winnersCount);

    const channel = await client.channels.fetch(giveaway.channel).catch(() => null);
    if (!channel) return;

    const message = await channel.messages.fetch(giveaway.message).catch(() => null);

    if (message) {
        await message.edit({
            embeds: [
                new EmbedBuilder()
                    .setColor(0x8B5CF6)
                    .setTitle("🎉 Giveaway Ended")
                    .setDescription(
                        `**Prize:** ${giveaway.prize}\n` +
                        `**Winner(s):** ${winners.length ? winners.map(id => `<@${id}>`).join(", ") : "No valid entries"}\n` +
                        `**Host:** <@${giveaway.host}>`
                    )
                    .setTimestamp()
            ],
            components: []
        }).catch(() => {});
    }

    if (winners.length) {
        await channel.send(
            `🎉 Congratulations ${winners.map(id => `<@${id}>`).join(", ")}! You won **${giveaway.prize}**!`
        );
    } else {
        await channel.send("The giveaway ended with no valid entries.");
    }

    if (!reroll) giveaways.delete(giveaway.id);
}

// ================= COMMANDS =================

module.exports.commands = [

    // START GIVEAWAY
    {
        name: "gstart",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
                return message.reply("❌ You need Manage Server permission.");

            const duration = parseInt(args[0]);
            const winnersCount = parseInt(args[1]);
            const prize = args.slice(2).join(" ");

            if (!duration || duration < 1 || duration > 10080 ||
                !winnersCount || winnersCount < 1 || winnersCount > 20 ||
                !prize) {
                return message.reply(
                    "Usage: `-gstart <minutes> <winners> <prize>`\n" +
                    "Example: `-gstart 60 1 Nitro`"
                );
            }

            const giveaway = {
                id: `${message.guild.id}-${Date.now()}`,
                guild: message.guild.id,
                channel: message.channel.id,
                host: message.author.id,
                prize,
                winnersCount,
                endTime: Date.now() + duration * 60000,
                entries: new Set(),
                ended: false,
                message: null
            };

            const giveawayMessage = await message.channel.send({
                embeds: [createEmbed(giveaway)],
                components: [createButton(giveaway)]
            });

            giveaway.message = giveawayMessage.id;
            giveaways.set(giveaway.id, giveaway);

            message.reply(`✅ Giveaway started! Ends in ${duration} minutes.`);

            setTimeout(() => {
                endGiveaway(client, giveaway);
            }, duration * 60000);
        }
    },

    // END GIVEAWAY
    {
        name: "gend",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
                return message.reply("❌ You need Manage Server permission.");

            const id = args[0];
            const giveaway = giveaways.get(id);

            if (!giveaway)
                return message.reply("❌ Giveaway not found. Use `-glist`.");

            await endGiveaway(client, giveaway);
            message.reply("✅ Giveaway ended.");
        }
    },

    // REROLL
    {
        name: "greroll",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
                return message.reply("❌ You need Manage Server permission.");

            const id = args[0];
            const giveaway = giveaways.get(id);

            if (!giveaway)
                return message.reply("❌ Giveaway not found.");

            await endGiveaway(client, giveaway, true);
            message.reply("🎉 Giveaway rerolled.");
        }
    },

    // CANCEL
    {
        name: "gcancel",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageGuild))
                return message.reply("❌ You need Manage Server permission.");

            const giveaway = giveaways.get(args[0]);
            if (!giveaway)
                return message.reply("❌ Giveaway not found.");

            giveaway.ended = true;

            const channel = await client.channels.fetch(giveaway.channel);
            const msg = await channel.messages.fetch(giveaway.message);

            await msg.edit({
                embeds: [
                    new EmbedBuilder()
                        .setColor(0xED4245)
                        .setTitle("❌ Giveaway Cancelled")
                        .setDescription(`Prize: ${giveaway.prize}`)
                ],
                components: []
            });

            giveaways.delete(giveaway.id);
            message.reply("Giveaway cancelled.");
        }
    },

    // LIST
    {
        name: "glist",
        async execute(client, message) {
            const active = [...giveaways.values()]
                .filter(g => g.guild === message.guild.id && !g.ended);

            if (!active.length)
                return message.reply("No active giveaways.");

            const embed = new EmbedBuilder()
                .setColor(0x8B5CF6)
                .setTitle("🎉 Active Giveaways")
                .setDescription(
                    active.map(g =>
                        `**${g.prize}**\nID: \`${g.id}\`\nChannel: <#${g.channel}>\nEnds: <t:${Math.floor(g.endTime / 1000)}:R>`
                    ).join("\n\n")
                );

            message.reply({ embeds: [embed] });
        }
    }
];

// ================= BUTTON HANDLER =================

module.exports.handleInteraction = async interaction => {
    if (!interaction.isButton()) return;
    if (!interaction.customId.startsWith("giveaway_")) return;

    const id = interaction.customId.replace("giveaway_", "");
    const giveaway = giveaways.get(id);

    if (!giveaway || giveaway.ended || Date.now() >= giveaway.endTime) {
        return interaction.reply({
            content: "This giveaway has ended.",
            ephemeral: true
        });
    }

    if (giveaway.entries.has(interaction.user.id)) {
        return interaction.reply({
            content: "You already entered this giveaway.",
            ephemeral: true
        });
    }

    giveaway.entries.add(interaction.user.id);

    await interaction.reply({
        content: "🎉 You entered the giveaway!",
        ephemeral: true
    });

    const channel = await interaction.client.channels.fetch(giveaway.channel);
    const msg = await channel.messages.fetch(giveaway.message);

    await msg.edit({
        embeds: [createEmbed(giveaway)],
        components: [createButton(giveaway)]
    });
};
