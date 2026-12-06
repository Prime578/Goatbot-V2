const STICKER_IDS = [
	"369239263222822", "369239343222814", "369239409889474", "526214687478254", "526214714144918",
	"526214750811581", "526214774144912", "526214807478242", "526214830811573", "526214864144903",
	"526214894144900", "526214924144897", "526214957478227", "526214987478224", "526215020811554",
	"526215054144884", "526215080811548", "526215110811545", "526215144144875", "526215177478205",
	"526215207478202", "526215240811532", "526215270811529", "526215304144859", "526215334144856",
	"526215364144853", "526215397478183", "526215427478180", "526215460811510", "526215494144840",
	"526215524144837", "526215557478167", "526215590811497", "526215624144827", "526215654144824",
	"526215684144821", "526215717478151", "526215750811481", "526215780811478", "526215814144808",
	"526215844144805", "526215877478135", "526215910811465", "526215944144795", "526215974144792",
	"526216004144789", "526216037478119", "526216070811449", "526216100811446", "526216134144776",
	"526216164144773", "526216197478103", "526216230811433", "526216264144763", "526216294144760",
	"526216324144757", "526216357478087", "526216390811417", "526216424144747", "526216454144744",
	"526216484144741", "526216517478071", "526216550811401", "526216580811398", "526216614144728",
	"526216644144725", "526216677478055", "526216710811385", "526216744144715", "526216774144712",
	"526216804144709", "526216837478039", "526216870811369", "526216900811366", "526216934144696",
	"526216964144693", "526216997478023", "526217030811353", "526217064144683", "526217094144680",
	"526217124144677", "526217157478007", "526217190811337", "526217224144667", "526217254144664",
	"526217284144661", "526217317477991", "526217350811321", "526217380811318", "526217414144648",
	"526217444144645", "526217477477975", "526217510811305", "526217544144635", "526217574144632",
	"526217604144629", "526217637477959", "526217670811289", "526217700811286", "526217734144616"
];

const COOLDOWN_MS = 4000; // গ্রুপে দ্রুত স্প্যাম ঠেকাতে ৪ সেকেন্ড কুলডাউন
const lastStickerReply = new Map();

function pickRandomSticker() {
	return STICKER_IDS[Math.floor(Math.random() * STICKER_IDS.length)];
}

function isStickerEvent(event) {
	if (event?.type === "sticker") return true;
	const attachments = Array.isArray(event?.attachments) ? event.attachments : [];
	return attachments.some(att => att && (att.type === "sticker" || Boolean(att.stickerID)));
}

module.exports = {
	config: {
		name: "autosticker",
		aliases: ["stickerauto", "as"],
		version: "2.0.0",
		author: "ZYNX",
		countDown: 2,
		role: 0,
		category: "fun",
		shortDescription: {
			en: "Reply with a sticker whenever someone sends a sticker in group"
		},
		longDescription: {
			en: "Automatically reply with one of 100 stickers when a sticker is sent in chat, with per-thread on/off toggle."
		},
		guide: {
			en: "{pn} on — enable sticker reply\n{pn} off — disable sticker reply\n{pn} status — check status"
		}
	},

	onStart: async function ({ api, event, args, threadsData, prefix }) {
		const { threadID, messageID } = event;
		const activePrefix = prefix || global.GoatBot?.config?.prefix || "/";
		const action = (args[0] || "").toLowerCase();

		const threadData = (await threadsData.get(threadID)) || {};
		const currentData = threadData.data || {};
		const isEnabled = currentData.autoSticker !== false; // ডিফল্টভাবে ON

		if (action === "on") {
			await threadsData.set(threadID, {
				data: {
					...currentData,
					autoSticker: true
				}
			});
			return api.sendMessage("✅ Auto Sticker ON করা হয়েছে।", threadID, messageID);
		}

		if (action === "off") {
			await threadsData.set(threadID, {
				data: {
					...currentData,
					autoSticker: false
				}
			});
			return api.sendMessage("⛔ Auto Sticker OFF করা হয়েছে।", threadID, messageID);
		}

		if (action === "status") {
			return api.sendMessage(
				`📌 Auto Sticker: ${isEnabled ? "ON ✅" : "OFF ⛔"} (${STICKER_IDS.length} stickers)`,
				threadID,
				messageID
			);
		}

		return api.sendMessage(
			`ব্যবহার:\n• ${activePrefix}autosticker on\n• ${activePrefix}autosticker off\n• ${activePrefix}autosticker status`,
			threadID,
			messageID
		);
	},

	onChat: async function ({ api, event, threadsData }) {
		const { senderID, threadID, messageID } = event;
		if (!threadID || !senderID) return;
		if (String(senderID) === String(api.getCurrentUserID())) return;

		// কেউ স্টিকার পাঠালেই শুধু কাজ করবে
		if (!isStickerEvent(event)) return;

		const threadData = (await threadsData.get(threadID)) || {};
		const isEnabled = threadData.data?.autoSticker !== false;
		if (!isEnabled) return;

		const now = Date.now();
		const lastTime = lastStickerReply.get(threadID) || 0;
		if (now - lastTime < COOLDOWN_MS) return;
		lastStickerReply.set(threadID, now);

		const sticker = pickRandomSticker();
		return api.sendMessage({ sticker }, threadID, messageID);
	}
};
