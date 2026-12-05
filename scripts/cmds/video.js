const yts = require("yt-search");
const ytdl = require("@distube/ytdl-core");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "video",
    aliases: ["v", "ytv"], // 👈 কনফ্লিক্ট এড়ানোর জন্য play এবং music বাদ দেওয়া হয়েছে
    version: "3.0.1",
    author: "JABED",
    countDown: 5,
    role: 0,
    description: "Download YouTube video or audio without external API.",
    category: "media",
    guide: "video [name] (for video)\nvideo -a [name] (for audio)"
  },

  onStart: async function ({ api, event, args }) {
    if (!args.length) return api.sendMessage("❌ Missing video/song name.", event.threadID, event.messageID);

    let query = args.join(" ");
    let isAudio = false;

    // -a ফ্ল্যাগ চেক করা (অডিও ডাউনলোডের জন্য)
    if (query.startsWith("-a ")) {
      isAudio = true;
      query = query.slice(3).trim();
      query += " song"; // গানের রেজাল্ট পাওয়ার জন্য "song" যোগ করা হলো
    }

    try {
      api.sendMessage("🔍 Searching, please wait...", event.threadID);
      
      const search = await yts(query);
      if (!search || !search.videos.length) throw new Error("No results found.");

      // ফিল্টার: শুধু ৩০ সেকেন্ড থেকে ১০ মিনিটের (৬০০ সেকেন্ড) ভিডিও নিবে
      const filteredResults = search.videos.filter(v => v.seconds >= 30 && v.seconds <= 600).slice(0, 6);
      
      if (filteredResults.length === 0) {
         return api.sendMessage("❌ No short videos found (under 10 minutes). Try another name.", event.threadID, event.messageID);
      }

      let msgBody = `🔎 Found ${filteredResults.length} results for "${query}".\nReply with the number to download:\n\n`;
      const listData = []; 
      const thumbnails = []; 

      for (let i = 0; i < filteredResults.length; i++) {
        const video = filteredResults[i];
        
        try {
          const imgStream = await global.utils.getStreamFromURL(video.thumbnail);
          thumbnails.push(imgStream);
        } catch (e) {}

        const views = video.views.toLocaleString();
        
        msgBody += `${i + 1}. ${video.title}\n`;
        msgBody += `⏱️ Time: ${video.timestamp} | 👤 ${video.author.name}\n\n`;
        
        // ভিডিওর আসল লিংকসহ ডাটা সেভ
        listData.push({ 
            title: video.title,
            url: video.url, 
            channel: video.author.name,
            views: views
        });
      }

      const sentMsg = await api.sendMessage(
        { body: msgBody, attachment: thumbnails },
        event.threadID
      );
      
      // onReply তে পাঠানোর জন্য isAudio সেভ করা হলো
      global.GoatBot.onReply.set(sentMsg.messageID, {
        commandName: this.config.name,
        author: event.senderID,
        videos: listData,
        isAudio: isAudio, 
        listMessageID: sentMsg.messageID 
      });

    } catch (err) {
      api.sendMessage(`❌ Search Error: ${err.message}`, event.threadID, event.messageID);
    }
  },
  
  onReply: async function({ api, event, Reply }) {
    if (event.senderID !== Reply.author) return;

    // লিস্ট মেসেজটি ডিলিট করে দেওয়া
    if (Reply.listMessageID) {
        api.unsendMessage(Reply.listMessageID);
    }
    
    const choice = parseInt(event.body.trim());
    if (isNaN(choice) || choice < 1 || choice > Reply.videos.length) {
      return api.sendMessage("❌ Invalid selection. Choose a valid number.", event.threadID, event.messageID);
    }
    
    const selectedVideo = Reply.videos[choice - 1];
    const videoUrl = selectedVideo.url; 
    const isAudio = Reply.isAudio; 
    
    try {
      api.setMessageReaction("⏳", event.messageID, () => {}, true);
      api.sendMessage(`⬇️ Downloading ${isAudio ? "Audio 🎧" : "Video 🎥"}, please wait...`, event.threadID);

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      
      const filePath = path.join(cacheDir, `yt_${Date.now()}.${isAudio ? "mp3" : "mp4"}`);

      // ytdl-core দিয়ে সরাসরি ডাউনলোড
      const stream = ytdl(videoUrl, {
        filter: isAudio ? "audioonly" : "videoandaudio",
        quality: isAudio ? "highestaudio" : "highestvideo"
      });

      // ফাইল সেভ করা
      await new Promise((resolve, reject) => {
        const writeStream = fs.createWriteStream(filePath);
        stream.pipe(writeStream);
        writeStream.on("finish", resolve);
        writeStream.on("error", reject);
        stream.on("error", reject);
      });

      const caption = isAudio 
        ? `🎧 Audio: ${selectedVideo.title}\n👤 Channel: ${selectedVideo.channel}`
        : `🎥 Title: ${selectedVideo.title}\n👤 Channel: ${selectedVideo.channel}\n👁️ Views: ${selectedVideo.views}`;

      // ফাইল পাঠানো
      await api.sendMessage(
        { body: caption, attachment: fs.createReadStream(filePath) },
        event.threadID,
        () => {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
          api.setMessageReaction("✅", event.messageID, () => {}, true);
        },
        event.messa
