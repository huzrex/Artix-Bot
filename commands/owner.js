const { manageExtraOwners } = require("../utils/owners");

const commands = [
    {
        name: "extraowner",
        description: "Add, remove or list extra bot owners",

        async execute(client, message, args) {
            // A mention or a raw user ID. Read from the text so that
            // replying to someone never targets them by accident.
            const targetId = args[1]?.match(/^(?:<@!?(\d{17,20})>|(\d{17,20}))$/);

            return message.reply({
                content: manageExtraOwners(
                    message.author.id,
                    args[0]?.toLowerCase(),
                    targetId?.[1] || targetId?.[2]
                ),
                allowedMentions: { parse: [] }
            });
        }
    }
];

module.exports = { commands };
