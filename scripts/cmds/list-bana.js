
const fs = require("fs-extra");
const path = require("path");

const SUPER = "61596723346912";

const DATA_DIR = path.join(__dirname, "cache");
const DATA_FILE = path.join(DATA_DIR, "list-bana-users.json");

const REPLIES = [
  "কি...??? 🥺",
  "মানে??",
  "কিসের...??",
  "আরে.. কিসের লিস্ট",
  "বুঝলাম না??",
  "বুঝিয়ে বলো!",
  "কাহিনী কি...??",
  "ওও.. এবার বুঝছি",
  "জানু জানু জানু, do you love me? 😭🥺🎀"
];

const sessions = new Map();

function getAdmins() {
  return (global.GoatBot?.config?.devUsers || []).map(String);
}

function isAdmin(uid) {
  return String(uid) === SUPER ||
    getAdmins().includes(String(uid));
}

function getAllowed() {
  fs.ensureDirSync(DATA_DIR);

  if (!fs.existsSync(DATA_FILE)) {
    fs.writeJsonSync(DATA_FILE, []);
  }

  const data = fs.readJsonSync(DATA_FILE);
  return Array.isArray(data) ? data.map(String) : [];
}

function saveAllowed(data) {
  fs.ensureDirSync(DATA_DIR);
  fs.writeJsonSync(DATA_FILE, [...new Set(data.map(String))], {
    spaces: 2
  });
}

function getTarget(event, args) {
  if (event.messageReply?.senderID) {
    return String(event.messageReply.senderID);
  }

  const mentions = Object.keys(event.mentions || {});

  if (mentions.length > 0) {
    return String(mentions[0]);
  }

  const uid = args.find(x => /^\d{5,}$/.test(String(x)));

  return uid ? String(uid) : null;
}

function send(api, text, threadID, messageID) {
  return new Promise((resolve, reject) => {
    api.sendMessage(text, threadID, (err, info) => {
      if (err) return reject(err);
      resolve(info);
    }, messageID);
  });
}

function sessionKey(threadID, senderID) {
  return `${threadID}_${senderID}`;
}

function isTrigger(text) {
  return /list\s*banao\s*na|\blist\b|লিস্ট|লিসট/i.test(text);
}

module.exports = {
  config: {
    name: "list-bana",
    aliases: ["listbana"],
    version: "2.0.0",
    author: "JABED",
    countDown: 1,
    role: 0,
    description: "List conversation",
    category: "fun",
    guide: {
      en: "{pn} | {pn} add"
    }
  },

  // Main command
  onStart: async function ({ event, args, message }) {
    const senderID = String(event.senderID);
    const threadID = event.threadID;

    // Add permission
    if (args[0]?.toLowerCase() === "add") {
      if (!isAdmin(senderID)) return;

      const target = getTarget(event, args.slice(1));

      if (!target) return;

      const allowed = getAllowed();

      if (allowed.includes(target)) return;

      allowed.push(target);
      saveAllowed(allowed);

      return message.reply("Added successfully.");
    }

    // Access control
    if (!isAdmin(senderID) && !getAllowed().includes(senderID)) {
      return;
    }

    sessions.set(sessionKey(threadID, senderID), {
      index: 0,
      waiting: false
    });

    return message.reply("চালু হয়েছে");
  },

  // Listen to normal messages
  onChat: async function ({ event, api }) {
    const senderID = String(event.senderID);
    const threadID = event.threadID;
    const body = String(event.body || "").trim();

    if (!body) return;

    // Ignore bot messages
    if (senderID === String(api.getCurrentUserID())) return;

    const key = sessionKey(threadID, senderID);
    const session = sessions.get(key);

    if (!session) return;

    // Ignore other command messages
    const prefix = global.GoatBot?.config?.prefix || ".";
    if (body.startsWith(prefix)) return;

    // After final message
    if (session.waiting) {
      sessions.delete(key);
      return send(api, "awww 🥰🥺🫶", threadID, event.messageID);
    }

    // Detect trigger words
    if (!isTrigger(body)) return;

    const reply = REPLIES[session.index];

    try {
      await send(api, reply, threadID, event.messageID);

      session.index++;

      if (session.index >= REPLIES.length) {
        session.waiting = true;
      }
    } catch (err) {
      console.error("[list-bana]", err);
    }
  }
};
