
const {
    EmbedBuilder,
    PermissionsBitField,
    ChannelType
} = require("discord.js");

// ================= HELPERS =================

const PREFIX = "-";
const warns = new Map();

function embed(title, description, color = 0x8B5CF6) {
    return new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setDescription(description)
        .setTimestamp();
}

function success(message) {
    return embed("✅ Success", message, 0x57F287);
}

function error(message) {
    return embed("❌ Error", message, 0xED4245);
}

function getMember(message, arg) {
    return message.mentions.members.first() ||
        message.guild.members.cache.get(arg);
}

function getReason(args) {
    return args.join(" ") || "No reason provided";
}

function checkTarget(message, target) {
    if (!target) return "Member not found.";
    if (target.id === message.author.id)
        return "You cannot target yourself.";
    if (target.id === message.guild.ownerId)
        return "You cannot target the server owner.";
    if (target.id === message.client.user.id)
        return "You cannot target the bot.";
    if (target.roles.highest.position >=
        message.member.roles.highest.position &&
        message.author.id !== message.guild.ownerId)
        return "Your role must be higher than the target's role.";
    return null;
}

async function reply(message, e) {
    return message.reply({ embeds: [e] });
}

// ================= COMMANDS =================

module.exports.commands = [

    // 1. BAN
    {
        name: "ban",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
                return reply(message, error("You need Ban Members permission."));

            const target = getMember(message, args[0]);
            const reason = getReason(args.slice(1));
            const check = checkTarget(message, target);

            if (check) return reply(message, error(check));
            if (!target.bannable)
                return reply(message, error("I cannot ban this member."));

            await target.ban({ reason });
            reply(message, success(`Banned ${target.user.tag}\nReason: ${reason}`));
        }
    },

    // 2. KICK
    {
        name: "kick",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.KickMembers))
                return reply(message, error("You need Kick Members permission."));

            const target = getMember(message, args[0]);
            const reason = getReason(args.slice(1));
            const check = checkTarget(message, target);

            if (check) return reply(message, error(check));
            if (!target.kickable)
                return reply(message, error("I cannot kick this member."));

            await target.kick(reason);
            reply(message, success(`Kicked ${target.user.tag}\nReason: ${reason}`));
        }
    },

    // 3. TIMEOUT
    {
        name: "timeout",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
                return reply(message, error("You need Moderate Members permission."));

            const target = getMember(message, args[0]);
            const duration = parseInt(args[1]);
            const reason = getReason(args.slice(2));
            const check = checkTarget(message, target);

            if (check) return reply(message, error(check));
            if (!duration || duration < 1 || duration > 40320)
                return reply(message, error("Duration must be 1–40320 minutes."));
            if (!target.moderatable)
                return reply(message, error("I cannot timeout this member."));

            await target.timeout(duration * 60000, reason);
            reply(message, success(`Timed out ${target.user.tag} for ${duration} minutes.`));
        }
    },

    // 4. UNTIMEOUT
    {
        name: "untimeout",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
                return reply(message, error("Missing Moderate Members permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            await target.timeout(null);
            reply(message, success(`Timeout removed from ${target.user.tag}`));
        }
    },

    // 5. WARN
    {
        name: "warn",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            const reason = getReason(args.slice(1));
            const key = `${message.guild.id}-${target.id}`;

            if (!warns.has(key)) warns.set(key, []);
            warns.get(key).push({
                moderator: message.author.tag,
                reason,
                date: new Date()
            });

            reply(message, success(`Warned ${target.user.tag}\nReason: ${reason}`));
        }
    },

    // 6. WARNINGS
    {
        name: "warnings",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            if (!target) return reply(message, error("Member not found."));

            const list = warns.get(`${message.guild.id}-${target.id}`) || [];

            reply(message, embed(
                `Warnings: ${target.user.tag}`,
                list.length
                    ? list.map((w, i) => `**${i + 1}.** ${w.reason} | ${w.moderator}`).join("\n")
                    : "No warnings."
            ));
        }
    },

    // 7. CLEARWARNINGS
    {
        name: "clearwarnings",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ModerateMembers))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            if (!target) return reply(message, error("Member not found."));

            warns.delete(`${message.guild.id}-${target.id}`);
            reply(message, success(`Cleared warnings for ${target.user.tag}`));
        }
    },

    // 8. PURGE
    {
        name: "purge",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages))
                return reply(message, error("Missing Manage Messages permission."));

            const amount = parseInt(args[0]);
            if (!amount || amount < 1 || amount > 100)
                return reply(message, error("Choose an amount from 1–100."));

            const deleted = await message.channel.bulkDelete(amount, true);
            const msg = await message.channel.send(`🧹 Deleted ${deleted.size} messages.`);
            setTimeout(() => msg.delete().catch(() => {}), 3000);
        }
    },

    // 9. SLOWMODE
    {
        name: "slowmode",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
                return reply(message, error("Missing Manage Channels permission."));

            const seconds = parseInt(args[0]);
            if (isNaN(seconds) || seconds < 0 || seconds > 21600)
                return reply(message, error("Use 0–21600 seconds."));

            await message.channel.setRateLimitPerUser(seconds);
            reply(message, success(`Slowmode set to ${seconds} seconds.`));
        }
    },

    // 10. LOCK
    {
        name: "lock",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
                return reply(message, error("Missing Manage Channels permission."));

            await message.channel.permissionOverwrites.edit(
                message.guild.roles.everyone,
                { SendMessages: false }
            );
            reply(message, success("Channel locked."));
        }
    },

    // 11. UNLOCK
    {
        name: "unlock",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels))
                return reply(message, error("Missing Manage Channels permission."));

            await message.channel.permissionOverwrites.edit(
                message.guild.roles.everyone,
                { SendMessages: null }
            );
            reply(message, success("Channel unlocked."));
        }
    },

    // 12. UNBAN
    {
        name: "unban",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
                return reply(message, error("Missing Ban Members permission."));

            const id = args[0];
            if (!id) return reply(message, error("Provide a user ID."));

            await message.guild.members.unban(id);
            reply(message, success(`Unbanned user ${id}`));
        }
    },

    // 13. SOFTBAN
    {
        name: "softban",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            await target.ban({ deleteMessageSeconds: 86400, reason: "Softban" });
            await message.guild.members.unban(target.id, "Softban");
            reply(message, success(`Softbanned ${target.user.tag}`));
        }
    },

    // 14. MUTE (TEXT)
    {
        name: "mute",
        aliases: ["textmute"],
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
                return reply(message, error("Missing Manage Roles permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            let role = message.guild.roles.cache.find(r => r.name === "Muted");
            if (!role) {
                role = await message.guild.roles.create({ name: "Muted" });
                for (const channel of message.guild.channels.cache.values()) {
                    if (channel.isTextBased() && channel.permissionOverwrites) {
                        await channel.permissionOverwrites.edit(role, {
                            SendMessages: false,
                            AddReactions: false
                        }).catch(() => {});
                    }
                }
            }

            await target.roles.add(role);
            reply(message, success(`Muted ${target.user.tag}`));
        }
    },

    // 15. UNMUTE (TEXT)
    {
        name: "unmute",
        aliases: ["textunmute"],
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            const role = message.guild.roles.cache.find(r => r.name === "Muted");
            if (!role) return reply(message, error("Muted role not found."));

            await target.roles.remove(role);
            reply(message, success(`Unmuted ${target.user.tag}`));
        }
    },

    // 16. NICK
    {
        name: "nick",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageNicknames))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            const nick = args.slice(1).join(" ");
            if (!nick) return reply(message, error("Provide a nickname."));

            await target.setNickname(nick);
            reply(message, success(`Nickname changed for ${target.user.tag}`));
        }
    },

    // 17. ROLE
    {
        name: "role",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const role = message.mentions.roles.first() ||
                message.guild.roles.cache.get(args[1]);

            if (!target || !role)
                return reply(message, error("Usage: -role @member @role"));

            if (role.position >= message.member.roles.highest.position ||
                role.position >= message.guild.members.me.roles.highest.position)
                return reply(message, error("Role hierarchy prevents this action."));

            await target.roles.add(role);
            reply(message, success(`Added ${role.name} to ${target.user.tag}`));
        }
    },

    // 18. ADDROLE
    {
        name: "addrole",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const role = message.mentions.roles.first() ||
                message.guild.roles.cache.get(args[1]);

            if (!target || !role) return reply(message, error("Usage: -addrole @member @role"));
            if (role.position >= message.member.roles.highest.position ||
                role.position >= message.guild.members.me.roles.highest.position)
                return reply(message, error("Role hierarchy prevents this action."));

            await target.roles.add(role);
            reply(message, success(`Added ${role.name} to ${target.user.tag}`));
        }
    },

    // 19. REMOVEROLE
    {
        name: "removerole",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const role = message.mentions.roles.first() ||
                message.guild.roles.cache.get(args[1]);

            if (!target || !role) return reply(message, error("Usage: -removerole @member @role"));
            if (role.position >= message.member.roles.highest.position ||
                role.position >= message.guild.members.me.roles.highest.position)
                return reply(message, error("Role hierarchy prevents this action."));

            await target.roles.remove(role);
            reply(message, success(`Removed ${role.name} from ${target.user.tag}`));
        }
    },

    // 20. MASSROLE
    {
        name: "massrole",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageRoles))
                return reply(message, error("Missing permission."));

            const role = message.mentions.roles.first() ||
                message.guild.roles.cache.get(args[0]);

            if (!role) return reply(message, error("Provide a role."));
            if (role.position >= message.guild.members.me.roles.highest.position)
                return reply(message, error("Role is above or equal to my highest role."));

            await message.guild.members.fetch();

            let count = 0;
            for (const member of message.guild.members.cache.values()) {
                if (member.user.bot || member.roles.cache.has(role.id)) continue;
                await member.roles.add(role).catch(() => {});
                count++;
            }

            reply(message, success(`Added ${role.name} to ${count} members.`));
        }
    },

    // 21. MODLOGS
    {
        name: "modlogs",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ViewAuditLog))
                return reply(message, error("Missing View Audit Log permission."));

            const target = getMember(message, args[0]);
            if (!target) return reply(message, error("Member not found."));

            const entries = await message.guild.fetchAuditLogs({ limit: 100 });
            const logs = entries.entries.filter(e => e.target?.id === target.id);

            reply(message, embed(
                `Modlogs: ${target.user.tag}`,
                logs.size
                    ? logs.map(e => `${e.action} | ${e.executor?.tag || "Unknown"} | ${e.reason || "No reason"}`).slice(0, 10).join("\n")
                    : "No recent audit entries."
            ));
        }
    },

    // 22. CASE
    {
        name: "case",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ViewAuditLog))
                return reply(message, error("Missing permission."));

            const caseId = parseInt(args[0]);
            if (!caseId) return reply(message, error("Provide an audit entry ID."));

            const logs = await message.guild.fetchAuditLogs({ limit: 100 });
            const entry = logs.entries.find(e => e.id === args[0]);

            if (!entry) return reply(message, error("Case not found in recent audit logs."));

            reply(message, embed(
                `Audit Case ${caseId}`,
                `Action: ${entry.action}\nExecutor: ${entry.executor?.tag}\nTarget: ${entry.target}\nReason: ${entry.reason || "No reason"}`
            ));
        }
    },

    // 23. HACKBAN
    {
        name: "hackban",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers))
                return reply(message, error("Missing permission."));

            const id = args[0];
            if (!id || !/^\d{17,20}$/.test(id))
                return reply(message, error("Provide a valid Discord user ID."));

            await message.guild.members.ban(id, { reason: getReason(args.slice(1)) });
            reply(message, success(`Banned user ID ${id}`));
        }
    },

    // 24. VMUTE (VOICE)
    {
        name: "vmute",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.MuteMembers))
                return reply(message, error("Missing Mute Members permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            if (!target.voice.channel)
                return reply(message, error("Member is not in a voice channel."));

            await target.voice.setMute(true);
            reply(message, success(`Voice muted ${target.user.tag}`));
        }
    },

    // 25. VUNMUTE
    {
        name: "vunmute",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.MuteMembers))
                return reply(message, error("Missing permission."));

            const target = getMember(message, args[0]);
            const check = checkTarget(message, target);
            if (check) return reply(message, error(check));

            await target.voice.setMute(false);
            reply(message, success(`Voice unmuted ${target.user.tag}`));
        }
    },

    // 26. CLEAN
    {
        name: "clean",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages))
                return reply(message, error("Missing permission."));

            const amount = parseInt(args[0]);
            if (!amount || amount < 1 || amount > 100)
                return reply(message, error("Choose 1–100 messages."));

            const messages = await message.channel.messages.fetch({ limit: amount });
            const botMessages = messages.filter(m => m.author.id === client.user.id);

            const deleted = await message.channel.bulkDelete(botMessages, true);
            reply(message, success(`Deleted ${deleted.size} bot messages.`));
        }
    },

    // 27. MODSTATS
    {
        name: "modstats",
        async execute(client, message, args) {
            if (!message.member.permissions.has(PermissionsBitField.Flags.ViewAuditLog))
                return reply(message, error("Missing permission."));

            const logs = await message.guild.fetchAuditLogs({ limit: 100 });

            const stats = {};
            for (const entry of logs.entries.values()) {
                const executor = entry.executor?.tag || "Unknown";
                stats[executor] = (stats[executor] || 0) + 1;
            }

            reply(message, embed(
                "📊 Moderation Statistics",
                Object.entries(stats)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 10)
                    .map(([user, count]) => `**${user}**: ${count} audit entries`)
                    .join("\n") || "No recent activity."
            ));
        }
    },

    // 28. UNLOCK / LOCK aliases etc can be expanded later.
];
