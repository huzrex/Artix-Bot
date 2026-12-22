
const moderation = require("../commands/moderation");
const utility = require("../commands/utility");
const giveaway = require("../commands/giveaway");
const tickets = require("../commands/tickets");
const fun = require("../commands/fun");
const economy = require("../commands/economy");
const automod = require("../commands/automod");
const welcome = require("../commands/welcome");
const others = require("../commands/others");

const PREFIX = "-";

const modules = [
    moderation,
    utility,
    giveaway,
    tickets,
    fun,
    economy,
    automod,
    welcome,
    others
];

const economyCommands = new Set([
    "balance", "daily", "work", "beg",
    "deposit", "withdraw", "pay", "shop",
    "buy", "inventory", "sell", "eclb",
    "ecprofile", "fish", "mine"
]);

module.exports = async (client, message) => {
    try {
        // Ignore bots and system messages
        if (message.author.bot) return;

        // Ignore DMs
        if (!message.guild) return;

        // Run AutoMod
        if (automod.handleMessage) {
            await automod.handleMessage(message);
        }

        // Ignore messages without Artix prefix
        if (!message.content.startsWith(PREFIX)) return;

        // Parse command
        const args = message.content
            .slice(PREFIX.length)
            .trim()
            .split(/\s+/);

        const commandName = args.shift()?.toLowerCase();

        if (!commandName) return;

        // Economy maintenance handler
        if (economy.handleMessage) {
            await economy.handleMessage(client, message);
        }

        // Prevent economy commands during maintenance
        if (
            client.artixMaintenance &&
            economyCommands.has(commandName)
        ) {
            return;
        }

        // Find command
        let command;

        for (const module of modules) {
            if (!module.commands) continue;

            command = module.commands.find(cmd =>
                cmd.name?.toLowerCase() === commandName ||
                cmd.aliases?.some(alias =>
                    alias.toLowerCase() === commandName
                )
            );

            if (command) break;
        }

        if (!command) return;

        // Execute command
        await command.execute(client, message, args);

    } catch (error) {
        console.error("[Artix Message Handler Error]", error);

        if (message.guild && message.channel) {
            message.reply({
                content: "❌ An unexpected error occurred while executing this command.",
                allowedMentions: { repliedUser: false }
            }).catch(() => {});
        }
    }
};
