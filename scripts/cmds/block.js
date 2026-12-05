
const OWNER_UIDS = ["61572367886521"];
const OWNER_THREAD_IDS = ["1430299995207984"];

if (!global.blockStore) global.blockStore = new Set();
if (!global.blockedThreads) global.blockedThreads = new Set();

module.exports = {
  config: {
    name: "block",
    aliases: ["ban", "blk"],
    version: "1.0.0",
    author: "JABED VAO",
    countDown: 2,
    role: 2,
    shortDescription: "Block user from using bot",
    longDescription: "Block / unblock a user or thread from using the bot. Blocked users' messages are ignored.",
    category: "system",
    guide: {
      en: "{pn} @mention / reply / UID - block user\n{pn} unblock @mention / reply / UID\n{pn} list - show blocked list"
    }
  },

  onStart: async function ({ api, event, args, message }) {
    const { senderID, threadID, mentions, messageReply } = event;
    const action = (args[0] || "").toLowerCase();

    if (action === "list") {
      const list = [...global.blockStore];
      if (!list.length) return message.reply("✅ No blocked users.");
      let msg = `🚫 Blocked Users (${list.length}):\n━━━━━━━━━━━━━━\n`;
      for (const uid of list) {
        let name = uid;
        try {
          const info = await api.getUserInfo(uid);
          name = info[uid]?.name || uid;
        } catch {}
        msg += `• ${name} - ${uid}\n`;
      }
      return message.reply(msg);
    }

    let targetID = null;
    if (Object.keys(mentions || {}).length > 0) {
      targetID = Object.keys(mentions)[0];
    } else if (messageReply) {
      targetID = messageReply.senderID;
    } else if (args[1] && /^\d+$/.test(args[1])) {
      targetID = args[1];
    } else if (args[0] && /^\d+$/.test(args[0])) {
      targetID = args[0];
    }

    if (!targetID) return message.reply("❌ Usage:\n.block @user\n.block reply\n.block 1000xxxx\n.block unblock @user\n.block list");

    if (OWNER_UIDS.includes(targetID))
      return message.reply("❌ You can't block an owner.");

    if (action === "unblock" || action === "unban") {
      if (!global.blockStore.has(targetID))
        return message.reply("User is not blocked.");
      global.blockStore.delete(targetID);
      return message.reply(`✅ Unblocked: ${targetID}`);
    }

    global.blockStore.add(targetID);

    let name = targetID;
    try {
      const info = await api.getUserInfo(targetID);
      name = info[targetID]?.name || targetID;
    } catch {}

    const alertMsg = `🚨 USER BLOCKED 🚨\n━━━━━━━━━━━━━━\n👤 User: ${name}\n🆔 UID: ${targetID}\n👮 By: ${senderID}\n🧵 From Thread: ${threadID}`;
    for (const gcID of OWNER_THREAD_IDS) {
      try { await api.sendMessage(alertMsg, gcID); } catch {}
    }

    return message.reply(`🚫 Blocked ${name} (${targetID})\nThey can no longer use the bot.`);
  },

  onChat: async function ({ event }) {
    if (global.blockStore.has(String(event.senderID))) {
      return;
    }
  }
};
