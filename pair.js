const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, Browsers, DisconnectReason } = require('@whiskeysockets/baileys');
const fs = require('fs');
const pino = require('pino');
const app = express();
app.use(express.static(__dirname));

async function handlePair(req, res){
  let num = req.query.number;
  if(!num) return res.json({error:"number missing"});
  num = num.replace(/[^0-9]/g, "");
  console.log("Pair Request For:", num);
  let dir = './session-'+num;
  if(fs.existsSync(dir)) fs.rmSync(dir,{recursive:true,force:true});
  try{
    const { state, saveCreds } = await useMultiFileAuthState(dir);
    const sock = makeWASocket({ 
      auth: state, 
      printQRInTerminal: false, 
      logger: pino({level: "silent"}),
      browser: Browsers.macOS("Desktop")
    });
    sock.ev.on('creds.update', saveCreds);

    // WhatsApp se connect hone ka wait karo
    await new Promise((resolve) => {
      sock.ev.on('connection.update', (update) => {
        if(update.connection === 'open' || update.connection === 'connecting'){
          resolve();
        }
      });
      setTimeout(resolve, 5000);
    });

    let code = await sock.requestPairingCode(num);
    console.log("CHUUZA-MD Code:", code);
    // thodi der baad socket band kar do taake dobara use ho sake
    setTimeout(()=>{ try{sock.end()}catch(e){} }, 2000);
    return res.json({ code: code });
  }catch(e){ 
    console.log("PAIR ERROR:", e);
    return res.json({ error: e.message || "pair fail" }); 
  }
}

app.get('/pair', handlePair);
app.get('/api/pair', handlePair);
app.get('/code', handlePair);

const PORT = process.env.PORT || 8080;
app.listen(PORT, ()=> console.log("CHUUZA-MD Running on "+PORT));
