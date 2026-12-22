
const { EmbedBuilder } = require("discord.js");

const commands = [
    {
        name: "8ball",
        description: "Ask the magic 8ball",
        async execute(client, message, args) {
            const answers = [
                "Yes, definitely! ✨",
                "Absolutely!",
                "It looks promising.",
                "Probably yes.",
                "Ask again later.",
                "I'm not sure 🤔",
                "Probably not.",
                "My sources say no.",
                "Definitely not! ❌"
            ];

            if (!args.length) return message.reply("Ask me a question!");

            return message.reply(
                `🎱 **${answers[Math.floor(Math.random() * answers.length)]}**`
            );
        }
    },

    {
        name: "coinflip",
        description: "Flip a coin",
        async execute(client, message) {
            const result = Math.random() < 0.5 ? "Heads 🪙" : "Tails 🪙";
            return message.reply(`**${result}**`);
        }
    },

    {
        name: "dice",
        description: "Roll a dice",
        async execute(client, message) {
            const result = Math.floor(Math.random() * 6) + 1;
            return message.reply(`🎲 You rolled **${result}**!`);
        }
    },

    {
        name: "joke",
        description: "Get a random joke",
        async execute(client, message) {
            const jokes = [
                "Why do programmers prefer dark mode? Because light attracts bugs! 🐛",
                "Why did the computer go to the doctor? It caught a virus!",
                "Why was the JavaScript developer sad? Because they didn't know how to null their feelings.",
                "What do you call a Minecraft player who never mines? A crafter!",
                "Why did the gamer cross the road? To get to the next level!",
                "I told my PC a joke. It crashed laughing.",
                "Why do Java developers wear glasses? Because they can't C#!"
            ];

            return message.reply(jokes[Math.floor(Math.random() * jokes.length)]);
        }
    },

    {
        name: "roast",
        description: "Roast someone",
        async execute(client, message) {
            const user = message.mentions.users.first() || message.author;

            const roasts = [
                "Your Wi-Fi has more personality than you.",
                "You're the human version of a loading screen.",
                "Even NPCs have better dialogue.",
                "Your brain runs on Internet Explorer.",
                "You have the energy of a disconnected controller.",
                "You're so slow, even a snail would rage quit.",
                "Your luck needs a software update."
            ];

            return message.channel.send(
                `${user}, ${roasts[Math.floor(Math.random() * roasts.length)]} 🔥`
            );
        }
    },

    {
        name: "compliment",
        description: "Give someone a compliment",
        async execute(client, message) {
            const user = message.mentions.users.first() || message.author;

            const compliments = [
                "You're an absolute legend! 👑",
                "You make this server better!",
                "Your energy is unmatched! ✨",
                "You're a great person to have around!",
                "Your gaming skills are legendary!",
                "You're built different. 💜",
                "Keep being awesome!"
            ];

            return message.channel.send(
                `${user}, ${compliments[Math.floor(Math.random() * compliments.length)]}`
            );
        }
    },

    {
        name: "ship",
        description: "Check friendship compatibility",
        async execute(client, message) {
            const user1 = message.author;
            const user2 = message.mentions.users.first();

            if (!user2) return message.reply("Mention someone to check compatibility!");

            const percent = Math.floor(Math.random() * 101);

            const embed = new EmbedBuilder()
                .setColor("#EC4899")
                .setTitle("💞 Friendship Compatibility")
                .setDescription(`${user1} + ${user2}`)
                .addFields({
                    name: "Compatibility",
                    value: `**${percent}%** 💖`
                })
                .setFooter({ text: "Just for fun! Not a real measurement." });

            return message.channel.send({ embeds: [embed] });
        }
    },

    {
        name: "choose",
        description: "Choose between options",
        async execute(client, message, args) {
            const options = args.join(" ").split("|").map(x => x.trim()).filter(Boolean);

            if (options.length < 2) {
                return message.reply("Usage: `-choose Pizza | Burger | Pasta`");
            }

            const choice = options[Math.floor(Math.random() * options.length)];

            return message.reply(`🤔 I choose **${choice}**!`);
        }
    },

    {
        name: "reverse",
        description: "Reverse your text",
        async execute(client, message, args) {
            const text = args.join(" ");

            if (!text) return message.reply("Give me some text to reverse!");

            return message.reply(text.split("").reverse().join(""));
        }
    },

    {
        name: "rate",
        description: "Rate something out of 10",
        async execute(client, message, args) {
            const thing = args.join(" ");

            if (!thing) return message.reply("What should I rate?");

            const rating = Math.floor(Math.random() * 11);

            return message.reply(`⭐ I rate **${thing}**: **${rating}/10**`);
        }
    },

    {
        name: "iq",
        description: "Check someone's random fun IQ score",
        async execute(client, message) {
            const user = message.mentions.users.first() || message.author;
            const iq = Math.floor(Math.random() * 201);

            return message.reply(`🧠 ${user}'s **fun IQ score** is ${iq}!`);
        }
    },

    {
        name: "hug",
        description: "Send a friendly hug",
        async execute(client, message) {
            const user = message.mentions.users.first();

            if (!user) return message.reply("Mention someone to send a hug!");

            return message.channel.send(`🫂 ${message.author} sends a friendly hug to ${user}!`);
        }
    },

    {
        name: "highfive",
        description: "Give someone a high five",
        async execute(client, message) {
            const user = message.mentions.users.first();

            if (!user) return message.reply("Mention someone for a high five!");

            return message.channel.send(`🙌 ${message.author} gives ${user} a high five!`);
        }
    },

    {
        name: "meme",
        description: "Get a random meme",
        async execute(client, message) {
            const memes = [
                "https://i.imgflip.com/1bij.jpg",
                "https://i.imgflip.com/30b1gx.jpg",
                "https://i.imgflip.com/26am.jpg",
                "https://i.imgflip.com/1g8my4.jpg"
            ];

            return message.channel.send(
                memes[Math.floor(Math.random() * memes.length)]
            );
        }
    },

    {
        name: "fakeban",
        description: "Prank someone with a fake ban",
        async execute(client, message) {
            const user = message.mentions.users.first();

            if (!user) return message.reply("Mention someone to prank!");

            return message.channel.send(
                `🚨 ${user} has been **fake banned** from the server! 😂`
            );
        }
    }
];

module.exports = { commands };
