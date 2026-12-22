
require("dotenv").config();

const {
    Client,
    GatewayIntentBits,
    Partials,
    REST,
    Routes
} = require("discord.js");

const fs = require("fs");
const path = require("path");

// Database
const db = require("./database/database");

// ================================
// ARTIX CONFIGURATION
// ================================

const PREFIX = process.env.PREFIX || "-";
const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN) {
    console.error("❌ DISCORD_TOKEN is missing!");
    process.exit(1);
}

// ================================
// DISCORD CLIENT
// ================================

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildModeration,
        GatewayIntentBits.GuildMessageReactions
    ],

    partials: [
        Partials.Channel,
        Partials.Message,
        Partials.Reaction,
        Partials.User,
        Partials.GuildMember
    ]
});

// ================================
// COMMAND SYSTEM
// ================================

client.commands = new Map();
client.commandModules = [];

const commandsPath = path.join(__dirname, "commands");

if (fs.existsSync(commandsPath)) {
    const commandFiles = fs
        .readdirSync(commandsPath)
        .filter(file => file.endsWith(".js"));

    for (const file of commandFiles) {
        try {
            const filePath = path.join(commandsPath, file);
            const commandModule = require(filePath);

            client.commandModules.push(commandModule);

            if (Array.isArray(commandModule.commands)) {
                for (const command of commandModule.commands) {
                    if (!command.name || typeof command.execute !== "function") {
                        console.warn(`Invalid command in ${file}`);
                        continue;
                    }

                    client.commands.set(
                        command.name.toLowerCase(),
                        command
                    );

                    if (Array.isArray(command.aliases)) {
                        for (const alias of command.aliases) {
                            client.commands.set(
                                alias.toLowerCase(),
                                command
                            );
                        }
                    }
                }
            }

            console.log(`📦 Loaded module: ${file}`);

        } catch (error) {
            console.error(`❌ Failed loading ${file}:`, error);
        }
    }
}

console.log(`✅ Loaded ${client.commands.size} commands`);

// ================================
// MODULE ATTACHMENTS
// ================================

for (const module of client.commandModules) {
    if (typeof module.attach === "function") {
        try {
            module.attach(client);
        } catch (error) {
            console.error("Module attach error:", error);
        }
    }
}

// ================================
// AUTOMOD
// ================================

const automod = client.commandModules.find(
    module => typeof module.handleMessage === "function"
);

// ================================
// MESSAGE CREATE
// ================================

client.on("messageCreate", async message => {
    try {
        if (!message.guild) return;
        if (message.author.bot) return;

        // Run AutoMod first
        if (automod && typeof automod.handleMessage === "function") {
            await automod.handleMessage(message);
        }

        // Prefix commands
        if (!message.content.startsWith(PREFIX)) return;

        const args = message.content
            .slice(PREFIX.length)
            .trim()
            .split(/\s+/);

        const commandName = args.shift()?.toLowerCase();

        if (!commandName) return;

        const command = client.commands.get(commandName);

        if (!command) return;

        // Bot permission check
        if (command.botPermissions) {
            const botMember = message.guild.members.me;

            if (!botMember) return;

            const missingPermissions = command.botPermissions.filter(
                permission => !botMember.permissions.has(permission)
            );

            if (missingPermissions.length > 0) {
                return message.reply(
                    "❌ I don't have the required permissions."
                );
            }
        }

        await command.execute(message, args, client);

    } catch (error) {
        console.error("Command error:", error);

        try {
            await message.reply(
                "❌ Something went wrong while executing that command."
            );
        } catch {}
    }
});

// ================================
// INTERACTION CREATE
// ================================

client.on("interactionCreate", async interaction => {
    try {
        // Slash commands
        if (interaction.isChatInputCommand()) {
            const slashModule = require("./slash");

            if (typeof slashModule.handleCommand === "function") {
                await slashModule.handleCommand(interaction, client);
                return;
            }

            if (typeof slashModule.execute === "function") {
                await slashModule.execute(interaction, client);
                return;
            }
        }

        // Buttons, menus, tickets, giveaways, etc.
        for (const module of client.commandModules) {
            if (typeof module.handleInteraction === "function") {
                const handled = await module.handleInteraction(
                    interaction,
                    client
                );

                if (handled === true) return;
            }
        }

    } catch (error) {
        console.error("Interaction error:", error);

        if (interaction.isRepliable()) {
            try {
                const response = {
                    content: "❌ An error occurred while processing this interaction.",
                    ephemeral: true
                };

                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp(response);
                } else {
                    await interaction.reply(response);
                }
            } catch {}
        }
    }
});

// ================================
// WELCOME & GOODBYE EVENTS
// ================================

client.on("guildMemberAdd", async member => {
    for (const module of client.commandModules) {
        if (typeof module.handleMemberAdd === "function") {
            try {
                await module.handleMemberAdd(member, client);
            } catch (error) {
                console.error("Welcome error:", error);
            }
        }
    }
});

client.on("guildMemberRemove", async member => {
    for (const module of client.commandModules) {
        if (typeof module.handleMemberRemove === "function") {
            try {
                await module.handleMemberRemove(member, client);
            } catch (error) {
                console.error("Goodbye error:", error);
            }
        }
    }
});

// ================================
// SLASH COMMAND REGISTRATION
// ================================

async function registerSlashCommands() {
    if (!CLIENT_ID) {
        console.warn("⚠️ CLIENT_ID missing. Skipping slash registration.");
        return;
    }

    try {
        const slashModule = require("./slash");

        const slashCommands =
            slashModule.commands ||
            slashModule.slashCommands ||
            [];

        if (!Array.isArray(slashCommands) || slashCommands.length === 0) {
            console.warn("⚠️ No slash commands exported from slash.js.");
            return;
        }

        const rest = new REST({ version: "10" }).setToken(TOKEN);

        if (GUILD_ID) {
            await rest.put(
                Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
                { body: slashCommands }
            );

            console.log("✅ Guild slash commands registered!");
        } else {
            await rest.put(
                Routes.applicationCommands(CLIENT_ID),
                { body: slashCommands }
            );

            console.log("✅ Global slash commands registered!");
        }

    } catch (error) {
        console.error("❌ Slash registration error:", error);
    }
}

// ================================
// READY EVENT & ROTATING STATUS
// ================================

client.once("ready", async () => {
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
    console.log(`🤖 Artix is online as ${client.user.tag}`);
    console.log(`🆔 Bot ID: ${client.user.id}`);
    console.log(`🌐 Servers: ${client.guilds.cache.size}`);
    console.log(`📦 Prefix: ${PREFIX}`);
    console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

    const statuses = [
        "Type /help for a wave of commands!",
        "Ensuring uptime stability ⚡",
        "Boosting performance to max levels 🚀",
        "Artix | Your ultimate Discord companion ✨"
    ];

    let index = 0;

    function updateStatus() {
        client.user.setPresence({
            activities: [
                {
                    name: statuses[index],
                    type: 0
                }
            ],
            status: "dnd"
        });

        index = (index + 1) % statuses.length;
    }

    updateStatus();

    // Rotate every 10 seconds
    setInterval(updateStatus, 10000);

    await registerSlashCommands();
});

// ================================
// ERROR HANDLING
// ================================

client.on("error", error => {
    console.error("Discord client error:", error);
});

process.on("unhandledRejection", error => {
    console.error("Unhandled rejection:", error);
});

process.on("uncaughtException", error => {
    console.error("Uncaught exception:", error);
});

// ================================
// START BOT
// ================================

client.login(TOKEN).catch(error => {
    console.error("❌ Discord login failed:", error);
    process.exit(1);
});
