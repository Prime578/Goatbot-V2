const os = require("os");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs");
const path = require("path");

const W = 490, H = 840;

// ✅ Direct image link (Catbox) — works with canvas
const AVATAR1 = "https://files.catbox.moe/6vbm47.jpeg";
const FALLBACK_AVATAR = "https://i.ibb.co/MC6bT5V/default-avatar.png";

// ---------- Safe image loader with fallback ----------
async function loadSafeImage(primary, fallback) {
  try {
    return await loadImage(primary);
  } catch (e1) {
    console.warn(`[owner] Primary avatar failed (${primary}). Using fallback.`);
    try {
      return await loadImage(fallback);
    } catch (e2) {
      console.error("[owner] Fallback avatar also failed:", e2.message);
      return null;
    }
  }
}

function formatUptime(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / (3600 * 24));
  const hours = Math.floor((totalSeconds % (3600 * 24)) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

async function drawDodecagonAvatar(ctx, url, x, y, size, ringColors) {
  const sides = 12;
  const radius = size / 2;

  // Draw glowing dodecagon rings
  for (let i = 0; i < ringColors.length; i++) {
    ctx.beginPath();
    for (let j = 0; j < sides; j++) {
      const angle = (Math.PI * 2 / sides) * j;
      const rx = x + radius + Math.cos(angle) * (radius + i * 8);
      const ry = y + radius + Math.sin(angle) * (radius + i * 8);
      if (j === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.strokeStyle = ringColors[i];
    ctx.lineWidth = 4;
    ctx.shadowColor = ringColors[i];
    ctx.shadowBlur = 20;
    ctx.stroke();
  }

  ctx.shadowBlur = 0; // reset shadow before drawing image

  const img = await loadSafeImage(url, FALLBACK_AVATAR);

  // Placeholder if both images failed
  if (!img) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + radius, y + radius, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#333";
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 30px Arial";
    ctx.textAlign = "center";
    ctx.fillText("?", x + radius, y + radius + 10);
    ctx.restore();
    return;
  }

  // Clip avatar into dodecagon shape
  ctx.save();
  ctx.beginPath();
  for (let j = 0; j < sides; j++) {
    const angle = (Math.PI * 2 / sides) * j;
    const rx = x + radius + Math.cos(angle) * radius;
    const ry = y + radius + Math.sin(angle) * radius;
    if (j === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(img, x, y, size, size);
  ctx.restore();
}

async function drawPage1(ctx) {
  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#4b006e");
  gradient.addColorStop(1, "#1a001f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Floating particles
  const particles = [
    { x: 50, y: 120, r: 3 }, { x: 120, y: 230, r: 2.5 },
    { x: 300, y: 180, r: 3.5 }, { x: 400, y: 310, r: 2 },
    { x: 180, y: 360, r: 3 }, { x: 420, y: 430, r: 2.2 },
    { x: 80, y: 500, r: 3.2 }, { x: 350, y: 520, r: 2.7 },
    { x: 220, y: 600, r: 3.8 }, { x: 430, y: 670, r: 2.6 }
  ];
  for (const p of particles) {
    ctx.beginPath();
    ctx.fillStyle = "rgba(255, 102, 204, 0.15)";
    ctx.shadowColor = "rgba(255, 102, 204, 0.7)";
    ctx.shadowBlur = 10;
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Avatar
  await drawDodecagonAvatar(ctx, AVATAR1, W / 2 - 90, 60, 180, [
    "#ff99cc", "#ff33aa", "#cc0077"
  ]);

  // Name
  ctx.font = "bold 38px Arial";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ff99cc";
  ctx.shadowColor = "#ff33aa";
  ctx.shadowBlur = 25;
  ctx.fillText("SAMIR", W / 2, 295);

  // Subtitle
  ctx.font = "italic 20px Arial";
  ctx.fillStyle = "#ff66cc";
  ctx.shadowColor = "#cc3399";
  ctx.shadowBlur = 15;
  ctx.fillText("Owner Information", W / 2, 330);

  // Info panel background
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(40, 360, W - 80, 360);

  // Info panel border
  ctx.strokeStyle = "#cc3399";
  ctx.lineWidth = 2;
  ctx.shadowColor = "#ff66cc";
  ctx.shadowBlur = 12;
  ctx.strokeRect(40, 360, W - 80, 360);

  // Info lines
  ctx.font = "22px Arial";
  ctx.fillStyle = "#f2ccff";
  ctx.shadowColor = "#cc33aa";
  ctx.shadowBlur = 12;

  const lines = [
    "Nickname: Samir",
    "Age: 15+",
    "Number: 018xxxxxx96",
    "Gender: Male",
    "Religion: Islam",
    "Nationality: Bangladeshi",
    "Location: Tangail",
    "Class: 09",
    `Time: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Dhaka" })}`
  ];

  let y = 400;
  for (const line of lines) {
    ctx.fillText(line, W / 2, y);
    y += 38;
  }

  // Footer watermark
  ctx.font = "italic 18px Arial";
  ctx.fillStyle = "#e673ff";
  ctx.shadowColor = "#ff99ff";
  ctx.shadowBlur = 25;
  const obf = String.fromCharCode(169) + "JABED";
  ctx.fillText(obf, W / 2, H - 35);
}

module.exports = {
  config: {
    name: "owner",
    aliases: ["admin"],
    version: "1.2",
    author: "JABED",
    countDown: 5,
    role: 0,
    shortDescription: "Owner info card",
    longDescription: "Generates a glowing owner information card",
    category: "information"
  },

  onStart: async function ({ message }) {
    try {
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      await drawPage1(ctx);

      const buffer = canvas.toBuffer("image/png");
      const dir = path.join(__dirname, "cache");
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      const filePath = path.join(dir, "info_page.png");
      fs.writeFileSync(filePath, buffer);

      return message.reply({
        body: "👑 𝗢𝗪𝗡𝗘𝗥 𝗜𝗡𝗙𝗢",
        attachment: fs.createReadStream(filePath)
      });
    } catch (err) {
      console.error("[owner] Render error:", err);
      return message.reply(`❌ Failed to generate owner card: ${err.message}`);
    }
  }
};
