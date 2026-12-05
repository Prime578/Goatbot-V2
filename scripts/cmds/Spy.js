
 * spy.js  -  Game Profile Card (animated GIF)
 * Author  : Zihad
 * Usage   : spy | spy @tag | spy <uid> | reply to someone + spy
 *
 * Needs   : canvas, axios, fs-extra  (GoatBot already has these)
 * GIF lib : gifencoder  OR  gif-encoder-2  (one of them)
 *           npm i gifencoder   (if neither is installed, a PNG card is sent)
 *
 * Game plays are read from  userData.data.gamePlays  e.g.
 *   { quiz: 3, slot: 1, dice: 5, ... }
 * Other game commands can add plays with:   global.spyAddPlay(usersData, uid, "slot")
 */

const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

let GIFEncoder, GIF2;
try { GIFEncoder = require("gifencoder"); } catch (e) { }
try { GIF2 = require("gif-encoder-2"); } catch (e) { }

const GAMES_L = [["quiz", "Quiz"], ["cartoon", "Cartoon"], ["waifu", "Waifu"], ["guess", "Guess"], ["slot", "Slot"], ["dice", "Dice"]];
const GAMES_R = [["flag", "Flag"], ["freefire", "Free Fire"], ["aniquiz", "Aniquiz"], ["mine", "Mine"], ["actor", "Actor"], ["spin", "Spin"]];
const ACCENT = { quiz: "#38bdf8", cartoon: "#f472b6", waifu: "#fb7185", guess: "#facc15", slot: "#f97316", dice: "#a3e635", flag: "#60a5fa", freefire: "#ef4444", aniquiz: "#fde047", mine: "#94a3b8", actor: "#c084fc", spin: "#2dd4bf" };

// other game commands can call this to count plays
global.spyAddPlay = async function (usersData, uid, game) {
  const d = (await usersData.get(uid, "data")) || {};
  d.gamePlays = d.gamePlays || {};
  d.gamePlays[game] = (d.gamePlays[game] || 0) + 1;
  await usersData.set(uid, d, "data");
};

let rankCache = { t: 0, exp: null, money: null, p: null };
async function getRanks(usersData) {
  if (rankCache.exp && Date.now() - rankCache.t < 120000) return rankCache;
  if (rankCache.p) return rankCache.p;
  rankCache.p = (async () => {
    const all = await usersData.getAll();
    const e = new Map(), m = new Map();
    [...all].sort((a, b) => (b.exp || 0) - (a.exp || 0)).forEach((x, i) => e.set(String(x.userID), i + 1));
    [...all].sort((a, b) => (b.money || 0) - (a.money || 0)).forEach((x, i) => m.set(String(x.userID), i + 1));
    rankCache = { t: Date.now(), exp: e, money: m, p: null };
    return rankCache;
  })().catch(() => { rankCache.p = null; return { exp: new Map(), money: new Map() }; });
  return rankCache.p;
}

const levelOf = exp => Math.floor((1 + Math.sqrt(1 + (8 * exp) / 5)) / 2);
const baseExp = l => (5 * l * (l - 1)) / 2;
const fmt = n => Number(n || 0).toLocaleString("en-US");

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function txt(ctx, s, x, y, size, color, weight = "bold", align = "left") {
  ctx.font = `${weight} ${size}px sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(String(s), x, y);
}
function card(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 22);
  ctx.fillStyle = "#171a36";
  ctx.fill();
}
function heading(ctx, s, y, lineEnd) {
  txt(ctx, s, 36, y, 34, "#ffffff", "bold", "left");
  const g = ctx.createLinearGradient(36, 0, lineEnd, 0);
  g.addColorStop(0, "#a855f7");
  g.addColorStop(1, "#22d3ee");
  ctx.fillStyle = g;
  ctx.fillRect(36, y + 20, lineEnd - 36, 5);
}

const avCache = new Map();
function getAvatar(uid) {
  const c = avCache.get(uid);
  if (c && Date.now() - c.t < 600000) return c.p;
  const p = fetchAvatar(uid);
  avCache.set(uid, { t: Date.now(), p });
  return p;
}
async function fetchAvatar(uid) {
  const url = `https://graph.facebook.com/${uid}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;
  try {
    const r = await axios.get(url, { responseType: "arraybuffer", timeout: 8000 });
    return await loadImage(Buffer.from(r.data));
  } catch (e) {
    const c = createCanvas(300, 300), x = c.getContext("2d");
    x.fillStyle = "#2a2d55"; x.fillRect(0, 0, 300, 300);
    x.fillStyle = "#8b8fc7"; x.beginPath(); x.arc(150, 120, 55, 0, 7); x.fill();
    x.beginPath(); x.arc(150, 300, 100, 0, 7); x.fill();
    return c;
  }
}

// static layer (everything that never moves)
function drawBase(d, avatar) {
  const c = createCanvas(1200, 1710), ctx = c.getContext("2d");

  // background
  const bg = ctx.createLinearGradient(0, 0, 0, 1710);
  bg.addColorStop(0, "#0f1128");
  bg.addColorStop(1, "#0a0b1d");
  ctx.fillStyle = bg;
  ctx.fillRect(10, 10, 1180, 1690);

  // header
  card(ctx, 35, 30, 1130, 250);
  ctx.save();
  ctx.beginPath(); ctx.arc(170, 155, 98, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(avatar, 72, 57, 196, 196);
  ctx.restore();
  ctx.beginPath(); ctx.arc(170, 155, 98, 0, Math.PI * 2);
  ctx.lineWidth = 4; ctx.strokeStyle = "#0a0b1d"; ctx.stroke();

  let name = d.name || "Unknown";
  if (name.length > 18) name = name.slice(0, 17) + "…";
  txt(ctx, name, 320, 105, 50, "#ffffff", "bold");
  txt(ctx, "ID: " + d.uid, 320, 152, 28, "#9ca3c4", "normal");
  txt(ctx, d.nickname || "No Nickname", 320, 180, 21, "#7c82a8", "normal");
  txt(ctx, d.vip ? "VIP PLAYER" : "FREE PLAYER", 320, 212, 27, d.vip ? "#facc15" : "#8b90b3", "bold");
  txt(ctx, "LEVEL " + d.level, 1110, 105, 32, "#ffffff", "bold", "right");
  txt(ctx, fmt(d.exp) + " EXP", 1110, 146, 25, "#c084fc", "bold", "right");

  // 3 stat cards
  const stats = [["BALANCE", fmt(d.money), "#10e68c"], ["LEVEL", d.level, "#ffffff"], ["GAME PLAYS", d.totalPlays, "#c084fc"]];
  stats.forEach((s, i) => {
    const x = 35 + i * 375;
    card(ctx, x, 305, 350, 130);
    txt(ctx, s[0], x + 25, 343, 24, "#8b90b3", "bold");
    txt(ctx, s[1], x + 25, 402, 44, s[2], "bold");
  });

  // user details
  heading(ctx, "USER DETAILS", 500, 410);
  const det = [
    ["EXP", `${d.curExp} / ${d.needExp}`, "EXP Rank", "#" + d.expRank],
    ["Money Rank", "#" + d.moneyRank, "Tasks", d.tasks],
    ["Achievements", d.achievements, "VIP Status", d.vip ? "VIP" : "NORMAL"]
  ];
  det.forEach((r, i) => {
    const y = 550 + i * 88;
    card(ctx, 35, y, 550, 75);
    card(ctx, 615, y, 550, 75);
    txt(ctx, r[0], 57, y + 28, 22, "#8b90b3", "bold");
    txt(ctx, r[1], 563, y + 48, 24, "#c084fc", "bold", "right");
    txt(ctx, r[2], 637, y + 28, 22, "#8b90b3", "bold");
    txt(ctx, r[3], 1143, y + 48, 24, "#c084fc", "bold", "right");
  });

  // game achievements
  heading(ctx, "GAME ACHIEVEMENTS", 852, 455);
  const drawGame = (g, x, y) => {
    const plays = d.gamePlays[g[0]] || 0;
    card(ctx, x, y, 550, 105);
    ctx.fillStyle = ACCENT[g[0]];
    rr(ctx, x + 22, y + 20, 18, 18, 5); ctx.fill();
    txt(ctx, g[1], x + 58, y + 31, 27, "#ffffff", "bold");
    txt(ctx, plays + " Plays", x + 528, y + 31, 22, "#fbbf24", "bold", "right");
    rr(ctx, x + 22, y + 52, 506, 12, 6); ctx.fillStyle = "#23264a"; ctx.fill();
    if (plays > 0) {
      const w = Math.max(14, 506 * Math.min(plays / 10, 1));
      rr(ctx, x + 22, y + 52, w, 12, 6); ctx.fillStyle = "#10e68c"; ctx.fill();
    }
    txt(ctx, plays > 0 ? "ACTIVE PLAYER" : "NOT PLAYED", x + 22, y + 88, 18, plays > 0 ? "#10e68c" : "#8b90b3", "bold");
  };
  for (let i = 0; i < 6; i++) {
    const y = 900 + i * 123;
    drawGame(GAMES_L[i], 35, y);
    drawGame(GAMES_R[i], 615, y);
  }

  const now = new Date();
  const p = n => String(n).padStart(2, "0");
  let h = now.getHours(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  txt(ctx, `Updated: ${p(now.getDate())}/${p(now.getMonth() + 1)}/${now.getFullYear()} • ${p(h)}:${p(now.getMinutes())} ${ap}`, 600, 1675, 23, "#7c82a8", "normal", "center");
  return c;
}

function makeStars() {
  const s = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 45; i++) s.push({ x: 20 + rnd() * 1160, y: 20 + rnd() * 1670, r: 1.2 + rnd() * 2.2, p: rnd() * Math.PI * 2 });
  return s;
}

async function buildCard(d) {
  const avatar = await getAvatar(d.uid);
  const base = drawBase(d, avatar);
  const stars = makeStars();
  const W = 540, H = 770, N = 10;

  const canvas = createCanvas(W, H), ctx = canvas.getContext("2d");
  const frame = i => {
    const t = (i / N) * Math.PI * 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.scale(0.45, 0.45);

    // rotating gradient border
    const bx = Math.cos(t) * 700, by = Math.sin(t) * 900;
    const bg = ctx.createLinearGradient(600 - bx, 855 * 2 - by - 855 * 0, 600 + bx, 855 * 2 + by - 855 * 0);
    bg.addColorStop(0, "#ff3b3b"); bg.addColorStop(0.5, "#22d3ee"); bg.addColorStop(1, "#ff3b3b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 1710);

    ctx.drawImage(base, 0, 0);

    // twinkling stars
    stars.forEach(s => {
      const a = 0.15 + 0.85 * Math.abs(Math.sin(t + s.p));
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;

    // rotating avatar ring
    const rx = Math.cos(t) * 112, ry = Math.sin(t) * 112;
    const rg = ctx.createLinearGradient(170 - rx, 155 - ry, 170 + rx, 155 + ry);
    rg.addColorStop(0, "#22d3ee"); rg.addColorStop(0.5, "#a855f7"); rg.addColorStop(1, "#22d3ee");
    ctx.beginPath(); ctx.arc(170, 155, 105, 0, Math.PI * 2);
    ctx.lineWidth = 14; ctx.strokeStyle = rg; ctx.stroke();
    return ctx;
  };

  const out = path.join(__dirname, "tmp", `spy_${d.uid}_${Date.now()}`);
  fs.ensureDirSync(path.join(__dirname, "tmp"));

  if (GIFEncoder) {
    const enc = new GIFEncoder(W, H);
    const chunks = [];
    const done = new Promise(res => { const st = enc.createReadStream(); st.on("data", x => chunks.push(x)); st.on("end", res); });
    enc.start(); enc.setRepeat(0); enc.setDelay(130); enc.setQuality(25);
    for (let i = 0; i < N; i++) enc.addFrame(frame(i));
    enc.finish(); await done;
    fs.writeFileSync(out + ".gif", Buffer.concat(chunks));
    return out + ".gif";
  }
  if (GIF2) {
    const enc = new GIF2(W, H, "neuquant", false);
    enc.start(); enc.setRepeat(0); enc.setDelay(130); enc.setQuality(25);
    for (let i = 0; i < N; i++) enc.addFrame(frame(i));
    enc.finish();
    fs.writeFileSync(out + ".gif", enc.out.getData());
    return out + ".gif";
  }
  frame(0);
  fs.writeFileSync(out + ".png", canvas.toBuffer("image/png"));
  return out + ".png";
}

module.exports = {
  config: {
    name: "spy",
    version: "1.0",
    author: "Zihad",
    countDown: 10,
    role: 0,
    description: "Game profile card (animated GIF): level, EXP, ranks, balance and game plays",
    category: "info",
    guide: { en: "{pn} | {pn} @tag | {pn} <uid> | reply + {pn}" }
  },

  onStart: async function ({ event, args, message, usersData, threadsData }) {
    try {
      let uid = event.senderID;
      if (event.messageReply) uid = event.messageReply.senderID;
      else if (Object.keys(event.mentions || {}).length) uid = Object.keys(event.mentions)[0];
      else if (args[0] && /^\d{6,}$/.test(args[0])) uid = args[0];

      getAvatar(uid); // start avatar download right away
      const u = (await usersData.get(uid)) || {};
      const money = u.money || 0, exp = u.exp || 0;
      const data = u.data || {};
      const gamePlays = data.gamePlays || {};
      const totalPlays = Object.values(gamePlays).reduce((a, b) => a + (Number(b) || 0), 0);

      const level = levelOf(exp);
      const curExp = exp - baseExp(level);
      const needExp = 5 * level;

      const [rk, nickname] = await Promise.all([
        getRanks(usersData).catch(() => null),
        (async () => {
          try {
            const t = await threadsData.get(event.threadID);
            const m = (t.members || []).find(x => String(x.userID) === String(uid));
            return m && m.nickname ? m.nickname : "";
          } catch (e) { return ""; }
        })()
      ]);
      const expRank = (rk && rk.exp && rk.exp.get(String(uid))) || "?";
      const moneyRank = (rk && rk.money && rk.money.get(String(uid))) || "?";

      const file = await buildCard({
        uid, name: u.name || (await usersData.getName(uid)), nickname,
        money, exp, level, curExp, needExp, expRank, moneyRank,
        gamePlays, totalPlays,
        tasks: Array.isArray(data.tasks) ? data.tasks.length : (data.tasks || 0),
        achievements: Array.isArray(data.achievements) ? data.achievements.length : (data.achievements || 0),
        vip: !!(data.vip || u.vip)
      });

      await message.reply({ body: "", attachment: fs.createReadStream(file) });
      fs.unlink(file, () => { });
    } catch (err) {
      console.error("[spy]", err);
      message.reply("❌ Error: " + (err.message || err));
    }
  }
};
