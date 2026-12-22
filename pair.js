const express = require('express');
const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const fs = require('fs');
const app = express();
app.use(express.static(__dirname));

async function handlePair(req, res){
  let num = req.query.number;
  if(!num) return res.json({error:"number missing"});
  let dir = './session-'+num;
  if(fs.existsSync(dir)) fs.rmSync(dir,{recursive:true,force:true});
  const { state, saveCreds } = await useMultiFileAuthState(dir);
  const sock = makeWASocket({ auth: state, printQRInTerminal: false, browser: ["CHUUZA-MD","Chrome","1.0"] });
  sock.ev.on('creds.update', saveCreds);
  setTimeout(async () => {
    try {
      let code = await sock.requestPairingCode(num);
      console.log("CHUUZA-MD Pair Code:", code);
      res.json({ code: code });
    } catch(e){ res.json({ error: "pair fail" }); }
  }, 3000);
}

app.get('/pair', handlePair);
app.get('/api/pair', handlePair);
app.get('/code', handlePair);

app.listen(3000, ()=> console.log("CHUUZA-MD Pairing Running"));
