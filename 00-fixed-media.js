// Jin commands ki purani API band ho gayi, un ke chalne wale version.
// Ye file sab se pehle load hoti hai, is liye yahan wali command chalti hai.
const axios = require('axios');
const { cmd } = require('../arslan');
const { ytdlpToBuffer } = require('./utils/ytdlp');

const UA = { 'User-Agent': 'MafiaMD-Bot/2.0 (WhatsApp bot)' };
const MAX = 95 * 1024 * 1024;
const get = async (url, opts = {}) => (await axios.get(url, { timeout: 30000, headers: UA, ...opts })).data;
const file = async (url) => Buffer.from(await get(url, { responseType: 'arraybuffer', timeout: 180000, maxContentLength: MAX }));

function add(pattern, alias, category, usage, run) {
    cmd({ pattern, alias, category, desc: usage, filename: __filename }, async (conn, mek, m, { from, q, reply }) => {
        if (!q) return reply(`Usage: ${usage}`);
        const send = (content) => conn.sendMessage(from, content, { quoted: mek });
        try {
            await run(q.trim(), send, reply);
        } catch (e) {
            console.error(`[${pattern}]`, e.message);
            await reply(`❌ ${pattern} nahi ho saka: ${String(e.message).slice(0, 200)}`);
        }
    });
}

add('apk', ['apk2', 'app'], 'download', '.apk <app name>', async (q, send, reply) => {
    const d = await get('https://ws75.aptoide.com/api/7/apps/search', { params: { query: q, limit: 1 } });
    const app = d?.datalist?.list?.[0];
    if (!app?.file?.path) return reply('❌ App nahi mili.');
    if (app.file.filesize > MAX) return reply(`❌ ${app.name} 95MB se bari hai.`);
    await send({ document: await file(app.file.path), mimetype: 'application/vnd.android.package-archive', fileName: `${app.name}.apk`, caption: `📦 ${app.name}\n${app.package}` });
});

async function images(q, send, reply, extra) {
    const d = await get('https://api.openverse.org/v1/images/', { params: { q, page_size: 10, ...extra } });
    let sent = 0;
    for (const r of d.results || []) {
        if (sent === 3) break;
        try { await send({ image: await file(r.thumbnail), caption: `🖼️ ${q}` }); sent++; } catch (e) { /* toota link, agla */ }
    }
    if (!sent) await reply('❌ Koi picture nahi mili.');
}
add('img', ['image', 'gimage'], 'download', '.img <naam>', (q, send, reply) => images(q, send, reply));
add('wallpapers', ['wallpaper'], 'download', '.wallpapers <naam>', (q, send, reply) => images(q, send, reply, { aspect_ratio: 'wide' }));

add('gdrive', [], 'download', '.gdrive <Google Drive link>', async (q, send, reply) => {
    const id = (q.match(/(?:\/d\/|[?&]id=)([\w-]{15,})/) || [])[1];
    if (!id) return reply('❌ Sahi Google Drive file link dein.');
    const res = await axios.get(`https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, { responseType: 'arraybuffer', timeout: 180000, maxContentLength: MAX });
    const type = String(res.headers['content-type'] || '');
    if (type.includes('text/html')) return reply('❌ File public nahi hai.');
    const name = (String(res.headers['content-disposition'] || '').match(/filename="([^"]+)"/) || [])[1] || 'file';
    await send({ document: Buffer.from(res.data), mimetype: type, fileName: name });
});

add('mediafire', ['mfire'], 'download', '.mediafire <link>', async (q, send, reply) => {
    if (!/^https?:\/\/(www\.)?mediafire\.com\//i.test(q)) return reply('❌ Sahi MediaFire link dein.');
    const html = String(await get(q, { headers: { 'User-Agent': 'Mozilla/5.0' } }));
    const scrambled = (html.match(/data-scrambled-url="([^"]+)"/) || [])[1];
    const link = scrambled ? Buffer.from(scrambled, 'base64').toString()
        : (html.match(/href="(https:\/\/download[^"]+)"/) || [])[1];
    if (!link) return reply('❌ Is link se file nahi mili.');
    await send({ document: await file(link), mimetype: 'application/octet-stream', fileName: decodeURIComponent(link.split('/').pop()) });
});

add('fb', ['facebook', 'fbdl'], 'download', '.fb <Facebook video link>', async (q, send, reply) => {
    if (!/^https?:\/\/([\w-]+\.)?(facebook\.com|fb\.watch)\//i.test(q)) return reply('❌ Sahi Facebook link dein.');
    const r = await ytdlpToBuffer(q, 'video', { maxBytes: MAX });
    await send({ video: r.buffer, mimetype: 'video/mp4', caption: r.title || 'Facebook video' });
});

add('memesearch', ['memes'], 'fun', '.memesearch <topic>', async (q, send, reply) => {
    const d = await get(`https://meme-api.com/gimme/${encodeURIComponent(q.replace(/\s+/g, ''))}`).catch(() => get('https://meme-api.com/gimme'));
    if (!d?.url || d.nsfw) return reply('❌ Meme nahi mila, dobara try karein.');
    await send({ image: { url: d.url }, caption: d.title });
});

add('weather', ['mausam'], 'utility', '.weather <shehar>', async (q, send, reply) => {
    const d = await get(`https://wttr.in/${encodeURIComponent(q)}?format=j1`);
    const c = d.current_condition[0];
    await reply(`🌤️ *${q}*\n${c.weatherDesc[0].value}\n🌡️ ${c.temp_C}°C (feels ${c.FeelsLikeC}°C)\n💧 Humidity ${c.humidity}%\n🌬️ Hawa ${c.windspeedKmph} km/h`);
});

add('ip', [], 'utility', '.ip <address>', async (q, send, reply) => {
    const d = await get(`http://ip-api.com/json/${encodeURIComponent(q)}`);
    if (d.status !== 'success') return reply('❌ Sahi IP ya domain dein.');
    await reply(`🌐 *${d.query}*\nMulk: ${d.country}\nShehar: ${d.city}, ${d.regionName}\nISP: ${d.isp}`);
});
