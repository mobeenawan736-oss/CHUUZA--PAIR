
const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, Browsers } = require('@whiskeysockets/baileys');
const fs = require('fs');
const pino = require('pino');
const app = express();
app.use(express.static(__dirname));

async function handlePair(req, res){
  let num = req.query.number;
  if(!num) return res.json({error:"number missing"});
  num = num.replace(/[^0-9]/g, "");
  let dir = './session-'+num;
  if(fs.existsSync(dir)) fs.rmSync(dir,{recursive:true,force:true});
  try{
    const { state, saveCreds } = await useMultiFileAuthState(dir);
    const sock = makeWASocket({ 
      auth: state, 
      printQRInTerminal: false, 
      logger: pino({level: "silent"}),
      browser: Browsers.macOS("Chrome")
    });
    sock.ev.on('creds.update', saveCreds);
    await new Promise(r => setTimeout(r, 4000));
    let code = await sock.requestPairingCode(num);
    return res.json({ code: code });
  }catch(e){ 
    return res.json({ error: e.message }); 
  }
}

app.get('/pair', handlePair);
app.get('/api/pair', handlePair);
app.get('/code', handlePair);

const PORT = process.env.PORT || 8080;
app.listen(PORT, ()=> console.log("CHUUZA-MD Running on "+PORT));
