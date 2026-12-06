const { getBalance, setBalance, randInt, bigReward } = require("./_bigWinHelper");

module.exports = {
  config: {
    name: "cardflip",
    aliases: ["flipcard"],
    version: "1.0",
    author: "ZYNX",
    countDown: 5,
    role: 0,
    category: "economy",
    shortDescription: { en: "Flip high or low card to win 10k-20k$" },
    guide: { en: "{pn} [high|low]" }
  },

  onStart: async function ({ api, event, args, usersData }) {
    const { senderID, threadID, messageID } = event;
    const choice = (args[0] || "high").toLowerCase() === "low" ? "low" : "high";
    const card = randInt(1, 13);
    const isHigh = card >= 7;
    const won = (choice === "high" && isHigh) || (choice === "low" && !isHigh);

    const userData = await usersData.get(senderID);
    const bal = getBalance(userData);
    const reward = won ? bigReward(10000, 20000) : 0;
    const loss = won ? 0 : Math.min(bal, 2000);
    const newBal = await setBalance(usersData, senderID, bal + reward - loss, userData);

    return api.sendMessage(
      `🃏 Card Drawn: [${card}/13] | Pick: ${choice.toUpperCase()}\n\n` +
      (won
        ? `✅ Right call! +${reward.toLocaleString()}$\n💰 Balance: ${newBal.toLocaleString()}$`
        : `❌ Wrong call! -${loss.toLocaleString()}$\n💰 Balance: ${newBal.toLocaleString()}$`),
      threadID,
      messageID
    );
  }
};
