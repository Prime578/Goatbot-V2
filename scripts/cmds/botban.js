const fs = require("fs-extra");
const path = require("path");

const FILE = path.join(__dirname, "cache", "botban.json");
let DB = {}; // uid -> { name, time }

function load() {
	try {
		fs.ensureDirSync(path.dirname(FILE));
		DB = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, "utf8")) : {};
	} catch (e) { DB = {}; }
}
function save() {
	try { fs.writeFileSync(FILE, JSON.stringify(DB, null, 2)); } catch (e) {}
}
function isAdmin(uid) {
	const a = (global.GoatBot.config.adminBot || []).map(String);
	return a.includes(String(uid));
}
// এই UID ব্যান করা আছে কিনা (অ্যাডমিন কখনো ব্যান হয় না)
function isBannedId(uid) {
	uid = String(uid || "");
	return !!uid && !!DB[uid] && !isAdmin(uid);
}
function blocked(event) {
	return isBannedId(event.senderID || event.userID || event.author);
}

// ───────── কোন মেসেজ কার, সেটা মনে রাখে (ব্যান পরে করলেও/আনব্যান করলেও ঠিক কাজ করে) ─────────
const MSG_OWNER = new Map(); // messageID -> senderID
function remember(event) {
	try {
		if (!event || !["message", "message_reply"].includes(event.type)) return;
		if (!event.messageID || !event.senderID) return;
		MSG_OWNER.set(String(event.messageID), String(event.senderID));
		if (MSG_OWNER.size > 4000) MSG_OWNER.delete(MSG_OWNER.keys().next().value);
	} catch (e) {}
}

// ───────── API স্তরে ব্লক: বট যেভাবেই পাঠাক, ব্যান করা মানুষের জন্য কিছুই যাবে না ─────────
function shouldBlockSend(a) {
	const thread = a[1];
	// ১) ব্যান করা মানুষের ইনবক্সে পাঠানো
	if (!Array.isArray(thread) && isBannedId(thread)) return true;
	// ২) ব্যান করা মানুষের মেসেজে রিপ্লাই (command not found সহ সব বিল্ট-ইন রিপ্লাইও)
	const rid = typeof a[2] === "string" ? a[2] : a[3];
	if (rid && isBannedId(MSG_OWNER.get(String(rid)))) return true;
	// ৩) ব্যান করা মানুষকে ট্যাগ/মেনশন করে পাঠানো
	const m = a[0];
	if (m && typeof m === "object" && Array.isArray(m.mentions)) {
		if (m.mentions.some(x => x && isBannedId(x.id))) return true;
	}
	return false;
}
function patchApi(api) {
	if (!api || api.__bbPatched) return;
	if (typeof api.sendMessage === "function") {
		const origSend = api.sendMessage;
		api.sendMessage = function (...a) {
			try {
				if (shouldBlockSend(a)) {
					const cb = typeof a[2] === "function" ? a[2] : (typeof a[3] === "function" ? a[3] : null);
					const info = { messageID: "banned", threadID: a[1], timestamp: Date.now() };
					if (cb) cb(null, info);
					return Promise.resolve(info);
				}
			} catch (e) {}
			return origSend.apply(this, a);
		};
	}
	if (typeof api.setMessageReaction === "function") {
		const origReact = api.setMessageReaction;
		api.setMessageReaction = function (...a) {
			try {
				// ব্যান করা মানুষের মেসেজে বট রিঅ্যাক্টও দিবে না
				if (isBannedId(MSG_OWNER.get(String(a[1])))) {
					const cb = a.find(x => typeof x === "function");
					if (cb) cb(null);
					return Promise.resolve();
				}
			} catch (e) {}
			return origReact.apply(this, a);
		};
	}
	api.__bbPatched = true;
}

// ───────── কমান্ড স্তরে ব্লক: ব্যান করা মানুষের কোনো কমান্ড/চ্যাট/রিপ্লাই/রিঅ্যাকশন চলবেই না ─────────
const HOOKS = ["onStart", "onChat", "onReply", "onReaction"];
function patchCommands() {
	const cmds = global.GoatBot && global.GoatBot.commands;
	if (!cmds) return;
	for (const [, cmd] of cmds) {
		if (!cmd || (cmd.config && cmd.config.name === "botban")) continue;
		for (const h of HOOKS) {
			const fn = cmd[h];
			if (typeof fn !== "function" || fn.__bb) continue;
			const wrapped = function (a, ...rest) {
				try { if (a && a.event && blocked(a.event)) return; } catch (e) {}
				return fn.call(this, a, ...rest);
			};
			wrapped.__bb = true;
			cmd[h] = wrapped;
		}
	}
}

function getTargets(event, args) {
	const ids = new Set();
	if (event.messageReply) ids.add(String(event.messageReply.senderID));
	for (const id of Object.keys(event.mentions || {})) ids.add(String(id));
	for (const a of args) if (/^\d{8,}$/.test(a)) ids.add(a);
	return [...ids];
}

module.exports = {
	config: {
		name: "botban",
		aliases: ["bb", "silent"],
		version: "2.0",
		author: "Zihad",
		countDown: 2,
		role: 0, // role 0 না হলে সাধারণ মেম্বারের মেসেজে onChat চলে না; অ্যাডমিন চেক onStart এ আছে
		description: { en: "ব্যান করা মানুষকে বট কোনো রিপ্লাই দিবে না" },
		category: "owner",
		guide: {
			en: "{pn} (রিপ্লাই / ট্যাগ / UID) → ব্যান, আবার দিলে আনব্যান\n{pn} ban / {pn} unban (রিপ্লাই / ট্যাগ / UID)\n{pn} list"
		}
	},

	onLoad: function ({ api } = {}) {
		load();
		const getApi = () => api || (global.GoatBot && global.GoatBot.fcaApi);
		patchApi(getApi());
		const run = () => { patchCommands(); patchApi(getApi()); };
		setTimeout(run, 5000);
		setInterval(run, 15000); // নতুন লোড করা কমান্ডও কভার করবে
	},

	// প্রতিটা ইভেন্ট/মেসেজে সবার আগে চলে — মেসেজ কার সেটা মনে রাখে
	onAnyEvent: function ({ event }) { remember(event); },
	onChat: function ({ event }) { remember(event); },

	onStart: async function ({ message, event, args, usersData }) {
		if (!isAdmin(event.senderID)) return; // অ্যাডমিন ছাড়া কেউ ব্যবহার করতে পারবে না (চুপচাপ)

		const KNOWN = ["list", "l", "ban", "add", "-b", "unban", "remove", "rm", "-u", "un", "u"];
		let sub = (args[0] || "").toLowerCase();
		let rest = args.slice(1);
		// শুধু "bb" লিখে রিপ্লাই / ট্যাগ / UID দিলেই: ব্যান না থাকলে ব্যান, থাকলে আনব্যান
		if (!KNOWN.includes(sub)) {
			const ids = getTargets(event, args);
			if (ids.length) {
				sub = ids.every(id => DB[id]) ? "unban" : "ban";
				rest = args;
			}
		}

		if (["list", "l"].includes(sub)) {
			const ids = Object.keys(DB);
			if (!ids.length) return message.reply("✅ কেউ ব্যান নেই।");
			let t = `🚫 ব্যান লিস্ট (${ids.length})\n`;
			ids.forEach((id, i) => { t += `\n${i + 1}. ${DB[id].name || "Unknown"}\n   ${id}`; });
			return message.reply(t);
		}

		if (["ban", "add", "-b"].includes(sub)) {
			const ids = getTargets(event, rest);
			if (!ids.length) return message.reply("⚠️ রিপ্লাই দাও, ট্যাগ করো বা UID দাও।");
			let out = "";
			for (const id of ids) {
				if (isAdmin(id)) { out += `⛔ ${id} অ্যাডমিন, ব্যান করা যাবে না\n`; continue; }
				let name = "Unknown";
				try { name = await usersData.getName(id); } catch (e) {}
				DB[id] = { name, time: Date.now() };
				out += `🚫 ${name} (${id}) ব্যান\n`;
			}
			save();
			return message.reply(out.trim());
		}

		if (["unban", "remove", "rm", "-u", "un", "u"].includes(sub)) {
			const ids = getTargets(event, rest);
			if (!ids.length) return message.reply("⚠️ রিপ্লাই দাও, ট্যাগ করো বা UID দাও।");
			let out = "";
			for (const id of ids) {
				if (!DB[id]) { out += `ℹ️ ${id} ব্যান ছিল না\n`; continue; }
				const name = DB[id].name || id;
				delete DB[id];
				out += `✅ ${name} (${id}) আনব্যান\n`;
			}
			save();
			return message.reply(out.trim());
		}

		return message.reply("📌 ব্যবহার:\nbotban ban (রিপ্লাই/ট্যাগ/UID)\nbotban unban (রিপ্লাই/ট্যাগ/UID)\nbotban list");
	}
};
