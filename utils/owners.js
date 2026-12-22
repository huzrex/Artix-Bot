const fs = require("fs");
const path = require("path");

// Saved to the Railway volume when one is attached, otherwise ./data
// (which is wiped on every redeploy).
const DATA_DIR =
    process.env.RAILWAY_VOLUME_MOUNT_PATH ||
    path.join(__dirname, "..", "data");

const FILE = path.join(DATA_DIR, "extraowners.json");

function load() {
    try {
        return new Set(JSON.parse(fs.readFileSync(FILE, "utf8")));
    } catch (error) {
        // A damaged file must not be silently overwritten with an empty list.
        if (error.code !== "ENOENT") throw error;
        return new Set();
    }
}

const extraOwners = load();

function save() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify([...extraOwners]));
}

function isMainOwner(userId) {
    return Boolean(process.env.BOT_OWNER_ID) &&
        userId === process.env.BOT_OWNER_ID;
}

// Main owner or extra owner.
function isOwner(userId) {
    return isMainOwner(userId) || extraOwners.has(userId);
}

// Shared by the prefix and slash versions of the command.
function manageExtraOwners(actorId, action, targetId) {
    if (!isOwner(actorId)) {
        return "❌ Only the bot owner and extra owners can use this command.";
    }

    if (action === "list") {
        const list = [...extraOwners].map(id => `<@${id}>`).join("\n");
        return list ? `👑 **Extra owners**\n${list}` : "There are no extra owners yet.";
    }

    if (!["add", "remove"].includes(action) || !targetId) {
        return "Usage: `extraowner add @user`, `extraowner remove @user` or `extraowner list`";
    }

    if (isMainOwner(targetId)) {
        return "❌ That is the bot owner, who can't be added or removed.";
    }

    if (action === "add") {
        if (extraOwners.has(targetId)) return `<@${targetId}> is already an extra owner.`;

        extraOwners.add(targetId);
        save();
        return `✅ <@${targetId}> is now an extra owner.`;
    }

    if (!extraOwners.delete(targetId)) return `<@${targetId}> is not an extra owner.`;

    save();
    return `✅ <@${targetId}> is no longer an extra owner.`;
}

module.exports = { isOwner, manageExtraOwners };
