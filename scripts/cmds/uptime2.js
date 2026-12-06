const { createCanvas } = require("canvas");
const GIFEncoder = require("gifencoder");
const fs = require("fs-extra");
const path = require("path");
const os = require("os");

module.exports = {
  config: {
    name: "uptime2",
    aliases: ["upt2", "animupt"],
    version: "3.0",
    author: "ZYNX",
    countDown: 8,
    role: 0,
    shortDescription: {
      en: "Animated AI uptime GIF card",
      bn: "অ্যানিমেটেড AI আপটাইম GIF কার্ড"
    },
    longDescription: {
      en: "Generates a large multi-layer animated AI system uptime GIF",
      bn: "বড় সাইজ ও একাধিক AI অ্যানিমেশনসহ রিয়েল আপটাইম GIF তৈরি করে"
    },
    category: "system",
    guide: {
      en: "{pn}",
      bn: "{pn}"
    }
  },

  onStart: async function ({ message }) {
    const startExec = Date.now();
    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);

    const gifPath = path.join(
      cacheDir,
      `uptime2_${Date.now()}_${Math.floor(Math.random() * 10000)}.gif`
    );

    // রিয়েল সিস্টেম ডেটা সংগ্রহ
    const uptimeSec = process.uptime();
    const days = Math.floor(uptimeSec / 86400);
    const hours = Math.floor((uptimeSec % 86400) / 3600);
    const minutes = Math.floor((uptimeSec % 3600) / 60);
    const seconds = Math.floor(uptimeSec % 60);

    const uptimeStr = `${days}d ${hours}h ${minutes}m ${seconds}s`;
    const ramUsedMB = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);
    const ramTotalGB = (os.totalmem() / 1024 / 1024 / 1024).toFixed(1);
    const ramPercent = Math.min(100, Math.round((process.memoryUsage().rss / os.totalmem()) * 100));
    const load1m = os.loadavg()[0] ? os.loadavg()[0].toFixed(2) : "0.00";
    const cpuCount = os.cpus()?.length || 1;
    const ping = Math.max(1, Date.now() - startExec);

    // বড় সাইজ ও আরও বেশি ফ্রেম
    const width = 960;
    const height = 520;
    const totalFrames = 28;

    // AI Neural Nodes & Floating Particles
    const nodes = Array.from({ length: 34 }, (_, idx) => ({
      bx: ((idx * 137) % (width - 80)) + 40,
      by: ((idx * 89) % (height - 80)) + 40,
      r: (idx % 3) + 2,
      phase: idx * 0.55,
      ampX: 12 + (idx % 5) * 4,
      ampY: 10 + (idx % 4) * 4,
      speed: 0.8 + (idx % 5) * 0.22
    }));

    const encoder = new GIFEncoder(width, height);
    const outStream = fs.createWriteStream(gifPath);
    encoder.createReadStream().pipe(outStream);

    encoder.start();
    encoder.setRepeat(0);   // 0 = অসীম লুপ
    encoder.setDelay(75);   // প্রতি ফ্রেম 75ms (~13.3 fps)
    encoder.setQuality(10); // ভালো কোয়ালিটি ও স্পিড

    for (let f = 0; f < totalFrames; f++) {
      const t = f / totalFrames;
      const theta = t * Math.PI * 2;
      const pulse = (Math.sin(theta * 2) + 1) / 2;
      const wave2 = Math.cos(theta * 3);

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      // ১. ডিপ AI নিউরাল ব্যাকগ্রাউন্ড গ্রেডিয়েন্ট
      const bgGrad = ctx.createRadialGradient(
        width * 0.76,
        height * 0.5,
        30,
        width * 0.5,
        height * 0.5,
        width * 0.78
      );
      bgGrad.addColorStop(0, "#101b38");
      bgGrad.addColorStop(0.55, "#070c1b");
      bgGrad.addColorStop(1, "#04060e");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // ২. অ্যানিমেটেড পার্সপেক্টিভ গ্রিড
      ctx.strokeStyle = "rgba(56, 189, 248, 0.075)";
      ctx.lineWidth = 1;
      const shiftX = (f * 8) % 48;
      const shiftY = (f * 5) % 48;
      for (let gx = -48 + shiftX; gx < width; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, height);
        ctx.stroke();
      }
      for (let gy = -48 + shiftY; gy < height; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // ৩. AI নিউরাল নেটওয়ার্ক কানেকশন লাইন ও নোড
      const pts = nodes.map((n) => ({
        x: n.bx + Math.sin(theta * n.speed + n.phase) * n.ampX,
        y: n.by + Math.cos(theta * n.speed + n.phase) * n.ampY,
        r: n.r
      }));

      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x;
          const dy = pts[i].y - pts[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 125) {
            const alpha = (1 - dist / 125) * 0.24;
            ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }

      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle =
          i % 3 === 0
            ? `rgba(0, 245, 212, ${0.55 + pulse * 0.35})`
            : i % 3 === 1
            ? `rgba(56, 189, 248, ${0.55 + (1 - pulse) * 0.35})`
            : `rgba(192, 132, 252, 0.7)`;
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, pts[i].r, 0, Math.PI * 2);
        ctx.fill();
      }

      // ৪. আউটার নিয়ন ফ্রেম
      const frameGrad = ctx.createLinearGradient(0, 0, width, height);
      frameGrad.addColorStop(0, `rgba(0, 245, 212, ${0.55 + pulse * 0.45})`);
      frameGrad.addColorStop(0.5, `rgba(59, 130, 246, ${0.55 + (1 - pulse) * 0.45})`);
      frameGrad.addColorStop(1, `rgba(217, 70, 239, ${0.55 + pulse * 0.45})`);
      ctx.strokeStyle = frameGrad;
      ctx.lineWidth = 4;
      ctx.strokeRect(16, 16, width - 32, height - 32);

      // ৫. চলমান স্ক্যান বিম
      const scanY = 24 + t * (height - 48);
      const scanGrad = ctx.createLinearGradient(0, scanY - 16, 0, scanY + 16);
      scanGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
      scanGrad.addColorStop(0.5, "rgba(34, 211, 238, 0.14)");
      scanGrad.addColorStop(1, "rgba(34, 211, 238, 0)");
      ctx.fillStyle = scanGrad;
      ctx.fillRect(20, scanY - 16, width - 40, 32);

      // ৬. হেডার ও AI স্ট্যাটাস ব্যাজ
      const dotR = 7 + pulse * 3.5;
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(54, 62, dotR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 32px Sans";
      ctx.fillText("ZYNX AI TELEMETRY CORE", 78, 72);

      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 18px Sans";
      ctx.fillText(
        `AI ONLINE • ${os.platform().toUpperCase()} • ${cpuCount}C`,
        width - 295,
        68
      );

      // ৭. বাম পাশের মেইন টেলিমেট্রি কার্ড
      const cardX = 40;
      const cardY = 102;
      const cardW = 560;
      const cardH = 355;

      ctx.fillStyle = "rgba(9, 15, 32, 0.78)";
      ctx.fillRect(cardX, cardY, cardW, cardH);
      ctx.strokeStyle = "rgba(125, 211, 252, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cardX, cardY, cardW, cardH);

      ctx.fillStyle = "#00f5d4";
      ctx.font = "bold 32px Sans";
      ctx.fillText(`UPTIME : ${uptimeStr}`, cardX + 24, cardY + 54);

      ctx.fillStyle = "#f1f5f9";
      ctx.font = "bold 23px Sans";
      ctx.fillText(
        `RAM    : ${ramUsedMB} MB / ${ramTotalGB} GB (${ramPercent}%)`,
        cardX + 24,
        cardY + 104
      );
      ctx.fillText(
        `PING   : ${ping} ms   |   LOAD : ${load1m}`,
        cardX + 24,
        cardY + 146
      );
      ctx.fillText(
        `NODE   : ${process.version}   |   PID : ${process.pid}`,
        cardX + 24,
        cardY + 188
      );

      // ৮. অ্যানিমেটেড AI ওয়েভফর্ম / পালস স্পেকট্রাম
      const waveX = cardX + 24;
      const waveY = cardY + 235;
      const waveW = cardW - 48;
      const waveH = 56;

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.fillRect(waveX, waveY, waveW, waveH);

      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let x = 0; x <= waveW; x += 6) {
        const nx = x / waveW;
        const env = Math.sin(nx * Math.PI);
        const y =
          waveY +
          waveH / 2 +
          Math.sin(nx * 14 - theta * 2) * 16 * env +
          Math.cos(nx * 7 + theta * 2) * 6 * env * pulse;
        if (x === 0) ctx.moveTo(waveX + x, y);
        else ctx.lineTo(waveX + x, y);
      }
      ctx.stroke();

      // ৯. অ্যানিমেটেড মেমোরি বার
      const barX = cardX + 24;
      const barY = cardY + 308;
      const barW = cardW - 48;
      const barH = 18;

      ctx.fillStyle = "rgba(30, 41, 59, 0.95)";
      ctx.fillRect(barX, barY, barW, barH);

      const animatedPct = Math.max(8, Math.min(100, ramPercent + wave2 * 4));
      const fillW = (animatedPct / 100) * barW;
      const barGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
      barGrad.addColorStop(0, "#00f5d4");
      barGrad.addColorStop(0.5, "#38bdf8");
      barGrad.addColorStop(1, "#c084fc");
      ctx.fillStyle = barGrad;
      ctx.fillRect(barX, barY, fillW, barH);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "15px Sans";
      ctx.fillText(
        `NEURAL LOAD: ${Math.round(55 + pulse * 45)}%   |   BUFFER: ${animatedPct.toFixed(0)}%`,
        barX,
        cardY + 345
      );

      // ১০. ডান পাশের অ্যানিমেটেড AI রাডার / রিং ডায়াগ্রাম
      const rcx = 772;
      const rcy = 278;
      const maxR = 135;

      ctx.fillStyle = "rgba(9, 15, 32, 0.78)";
      ctx.fillRect(624, 102, 296, 355);
      ctx.strokeStyle = "rgba(192, 132, 252, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(624, 102, 296, 355);

      for (const ringRatio of [0.35, 0.68, 1]) {
        ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(rcx, rcy, maxR * ringRatio, 0, Math.PI * 2);
        ctx.stroke();
      }

      // ঘূর্ণায়মান রাডার সুইপ লাইন ও সেক্টর
      const sweepAngle = theta;
      ctx.strokeStyle = "#00f5d4";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rcx, rcy);
      ctx.lineTo(
        rcx + Math.cos(sweepAngle) * maxR,
        rcy + Math.sin(sweepAngle) * maxR
      );
      ctx.stroke();

      const radarGrad = ctx.createRadialGradient(rcx, rcy, 5, rcx, rcy, maxR);
      radarGrad.addColorStop(0, "rgba(0, 245, 212, 0.28)");
      radarGrad.addColorStop(1, "rgba(0, 245, 212, 0.02)");
      ctx.fillStyle = radarGrad;
      ctx.beginPath();
      ctx.moveTo(rcx, rcy);
      ctx.arc(rcx, rcy, maxR, sweepAngle - 0.65, sweepAngle);
      ctx.closePath();
      ctx.fill();

      // রাডারের ভেতর পালসিং কোর
      ctx.fillStyle = "#e879f9";
      ctx.beginPath();
      ctx.arc(rcx, rcy, 8 + pulse * 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "bold 16px Sans";
      ctx.fillText("AI CORE RADAR", 714, 132);

      // ১১. সব ফ্রেমে ছোট করে "made by ZYNX"
      ctx.fillStyle = "rgba(248, 250, 252, 0.75)";
      ctx.font = "italic 14px Sans";
      ctx.fillText("made by ZYNX", width - 134, height - 24);

      encoder.addFrame(ctx);
    }

    encoder.finish();

    await new Promise((resolve, reject) => {
      outStream.on("finish", resolve);
      outStream.on("error", reject);
    });

    try {
      // শুধুমাত্র GIF attachment পাঠানো হচ্ছে, কোনো text নেই
      await message.reply({
        attachment: fs.createReadStream(gifPath)
      });
    } finally {
      setTimeout(() => {
        fs.remove(gifPath).catch(() => {});
      }, 4000);
    }
  }
};
