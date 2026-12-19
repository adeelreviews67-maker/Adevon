// ADEVONE SERVER - Node.js - Run: npm install && node server.js
// Serves index.html (user) + admin.html (admin) + live API + file DB
const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'adevone-db.json');
app.use(express.json({limit:'5mb'}));
app.use(express.static(__dirname));
function loadDB(){ try{ if(fs.existsSync(DB_FILE)) return JSON.parse(fs.readFileSync(DB_FILE,'utf8')); }catch(e){} return {users:{},deposits:{},withdrawals:{},transactions:{},tickets:{},ads:{},pay:{Binance:{address:'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb',id:'123456',network:'TRC20'},'Trust Wallet':{address:'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb',network:'TRC20'}},settings:{commission:30,minWithdraw:10,minDeposit:10}}; }
let DB = loadDB();
function saveDB(){ fs.writeFileSync(DB_FILE, JSON.stringify(DB,null,2)); }
function uid(p){ return p+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,7).toUpperCase(); }
// --- API ---
app.get('/api/db', (req,res)=>res.json(DB));
app.post('/api/sync', (req,res)=>{ if(req.body && typeof req.body==='object'){ DB={...DB,...req.body}; saveDB(); } res.json({ok:true}); });
app.get('/api/health', (req,res)=>res.json({ok:true, users:Object.keys(DB.users||{}).length, time:new Date().toISOString()}));
app.get('/api/users', (req,res)=>res.json(DB.users||{}));
app.post('/api/users', (req,res)=>{ const u=req.body; if(!u.email) return res.status(400).json({error:'email required'}); const id=u.id||uid('U'); DB.users[id]={...u,id}; saveDB(); res.json(DB.users[id]); });
app.get('/api/ads', (req,res)=>res.json(Object.values(DB.ads||{}).filter(a=>!a.publishAt||a.publishAt<=Date.now())));
app.post('/api/ads', (req,res)=>{ const id=uid('AD'); DB.ads[id]={...req.body,id,createdAt:Date.now()}; saveDB(); res.json(DB.ads[id]); });
app.post('/api/deposits', (req,res)=>{ const id=uid('TXN'); DB.deposits[id]={...req.body,id,status:'pending',createdAt:Date.now()}; saveDB(); res.json(DB.deposits[id]); });
app.post('/api/deposits/:id/approve', (req,res)=>{ const d=DB.deposits[req.params.id]; if(!d) return res.status(404).json({error:'not found'}); const u=DB.users[d.uid]; if(u) u.available=(u.available||0)+d.amount; d.status='approved'; DB.transactions[d.id]={id:d.id,uid:d.uid,type:'deposit',amount:d.amount,status:'approved',createdAt:Date.now()}; saveDB(); res.json(d); });
app.post('/api/deposits/:id/reject', (req,res)=>{ const d=DB.deposits[req.params.id]; if(!d) return res.status(404).json({error:'not found'}); d.status='rejected'; saveDB(); res.json(d); });
app.post('/api/withdrawals', (req,res)=>{ const w=req.body; const u=DB.users[w.uid]; if(!u) return res.status(404).json({error:'user not found'}); if(!w.amount || w.amount>u.available) return res.status(400).json({error:'amount above available balance'}); if(u.withdrawFrozen) return res.status(403).json({error:'withdrawals frozen'}); u.available-=w.amount; u.pending=(u.pending||0)+w.amount; const id=uid('TXN'); DB.withdrawals[id]={...w,id,status:'pending',createdAt:Date.now()}; saveDB(); res.json(DB.withdrawals[id]); });
app.post('/api/withdrawals/:id/approve', (req,res)=>{ const w=DB.withdrawals[req.params.id]; if(!w) return res.status(404).json({error:'not found'}); const u=DB.users[w.uid]; if(u) u.pending=Math.max(0,(u.pending||0)-w.amount); w.status='approved'; saveDB(); res.json(w); });
app.post('/api/withdrawals/:id/reject', (req,res)=>{ const w=DB.withdrawals[req.params.id]; if(!w) return res.status(404).json({error:'not found'}); const u=DB.users[w.uid]; if(u){ u.available=(u.available||0)+w.amount; u.pending=Math.max(0,(u.pending||0)-w.amount); } w.status='rejected'; saveDB(); res.json(w); });
app.post('/api/tickets', (req,res)=>{ const id=uid('TK'); DB.tickets[id]={...req.body,id,status:'open',createdAt:Date.now()}; saveDB(); res.json(DB.tickets[id]); });
app.get('/api/pay', (req,res)=>res.json(DB.pay||{}));
app.post('/api/pay', (req,res)=>{ DB.pay=req.body; saveDB(); res.json(DB.pay); });
app.get('/api/settings', (req,res)=>res.json(DB.settings||{}));
app.post('/api/settings', (req,res)=>{ DB.settings={...DB.settings,...req.body}; saveDB(); res.json(DB.settings); });
// --- Pages ---
app.get('/', (req,res)=>res.sendFile(path.join(__dirname,'index.html')));
app.get('/admin', (req,res)=>res.sendFile(path.join(__dirname,'admin.html')));
app.listen(PORT, ()=>console.log('ADEVONE Server running on http://localhost:'+PORT+' | User: / | Admin: /admin'));
