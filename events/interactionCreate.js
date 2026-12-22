
const slash = require("../slash");

const giveaway = require("../commands/giveaway");
const tickets = require("../commands/tickets");
const others = require("../commands/others");

module.exports = (client) => {
    client.on("interactionCreate", async (interaction) => {
        try {
            // SLASH COMMANDS
            if (interaction.isChatInputCommand()) {
                await slash.handleSlashCommand(interaction, client);
                return;
            }

            // ARTIX HELP PANEL BUTTONS
            if (
                interaction.isButton() &&
                interaction.customId.startsWith("artix_help_")
            ) {
                await slash.handleHelpButtons(interaction);
                return;
            }

            // GIVEAWAY BUTTONS
            if (
                interaction.isButton() &&
                interaction.customId.startsWith("giveaway_")
            ) {
                await giveaway.handleInteraction(interaction);
                return;
            }

            // TICKET BUTTONS
            if (
                interaction.isButton() &&
                interaction.customId.startsWith("hz_")
            ) {
                await tickets.handleInteraction(interaction);
                return;
            }

            // REACTION ROLES, POLLS & SUGGESTIONS
            if (
                interaction.isButton() &&
                (
                    interaction.customId.startsWith("rr_") ||
                    interaction.customId.startsWith("poll_") ||
                    interaction.customId.startsWith("suggest_")
                )
            ) {
                await others.handleInteraction(interaction);
                return;
            }

        } catch (error) {
            console.error("Artix Interaction Error:", error);

            const errorMessage = {
                content: "❌ An unexpected error occurred while processing this interaction.",
                ephemeral: true
            };

            if (interaction.replied || interaction.deferred) {
                await interaction.followUp(errorMessage).catch(() => {});
            } else {
                await interaction.reply(errorMessage).catch(() => {});
            }
        }
    });
};
