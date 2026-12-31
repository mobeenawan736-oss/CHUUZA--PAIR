const { cmd } = require("../arslan");
const moment = require("moment");
const fs = require("fs");
const path = require("path");
const { fakevCard } = require('../lib/fakevCard');
const config = require("../config");

let botStartTime = Date.now(); // Recording the start time of the bot
const ALIVE_IMG = config.IMAGE_PATH; // ★ 𝐌𝐀𝐅𝐈𝐀-𝐌𝐃 ☝︎ branding image

cmd({
    pattern: "alive",
    desc: "Check if the bot is active.",
    category: "owner",
    react: "💡",
    filename: __filename
}, async (conn, mek, m, { reply, from }) => {
    try {
        const brand = conn.brand || null;
        const botDisplayName = (brand && brand.botName) || config.BOT_NAME || '★ 𝐌𝐀𝐅𝐈𝐀-𝐌𝐃 ☝︎';
        const channelJid = (brand && brand.channelJid) || config.CHANNEL_JID;
        const channelName = botDisplayName;

        const pushname = m.pushName || "User"; // Username or default value
        const currentTime = moment().format("HH:mm:ss");
        const currentDate = moment().format("dddd, MMMM Do YYYY");

        const runtimeMilliseconds = Date.now() - botStartTime;
        const runtimeSeconds = Math.floor((runtimeMilliseconds / 1000) % 60);
        const runtimeMinutes = Math.floor((runtimeMilliseconds / (1000 * 60)) % 60);
        const runtimeHours = Math.floor(runtimeMilliseconds / (1000 * 60 * 60));

        const formattedInfo = `
╭┄┄┄┄[ *${botDisplayName} sᴛᴀᴛᴜs* ]┄┄┄┄
┊
┊     Hi 🫵🏽 ${pushname}
┊
┊🕒 *ᴛɪᴍᴇ*: ${currentTime}
┊📅 *ᴅᴀᴛᴇ*: ${currentDate}
┊⏳ *ᴜᴘᴛɪᴍᴇ*: ${runtimeHours} hours, ${runtimeMinutes} minutes, ${runtimeSeconds} seconds
╰───────────────

${brand && brand.ownerName ? `👑 *Owner*: ${brand.ownerName}\n` : ''}${brand && brand.botDesc ? `📝 ${brand.botDesc}\n` : ''}
> 🤖 *Status*: *${botDisplayName} is Alive and Ready!*

🎉 *Enjoy the Service!*
        `.trim();

        await conn.sendMessage(from, { text: formattedInfo, mentions: [m.sender] }, { quoted: fakevCard });

    } catch (error) {
        console.error("Error in alive command: ", error.message);
        
        // Respond with error details 
        const errorMessage = `
❌ An error occurred while processing the alive command.
🛠 *Error Details*:
${error.message}

Please report this issue or try again later.
        `.trim();
        return reply(errorMessage);
    }
});
