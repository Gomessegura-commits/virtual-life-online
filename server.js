const http = require('http');
const { WebSocketServer } = require('ws');
const crypto = require('crypto');
const PORT = process.env.PORT || 2567;
const players = new Map();
const server = http.createServer((req,res)=>{res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify({name:'Virtual Life Habana Online',status:'ok',players:players.size}));});
const wss = new WebSocketServer({server, maxPayload: 4096});
function clean(v,n=32){return String(v??'').replace(/[<>\u0000-\u001f]/g,'').slice(0,n)}
function send(ws,obj){if(ws.readyState===1)ws.send(JSON.stringify(obj))}
function snapshot(){return [...players.values()]}
function broadcast(obj,except){const data=JSON.stringify(obj);for(const c of wss.clients)if(c!==except&&c.readyState===1)c.send(data)}
wss.on('connection',ws=>{
 const id=crypto.randomUUID();ws.player={id,nom:'Jugador',x:155,y:260,ropa:'#3b82f6',piel:'#c68a5b',cp:'#211',pelo:1};
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw.toString())}catch{return}if(!m||typeof m!=='object')return;
  if(m.type==='join'){
   ws.player.nom=clean(m.nom,36)||'Jugador';
   for(const k of ['ropa','piel','cp'])if(typeof m[k]==='string'&&/^#[0-9a-f]{3,8}$/i.test(m[k]))ws.player[k]=m[k];
   ws.player.pelo=Math.max(0,Math.min(5,Number(m.pelo)||1));
   send(ws,{type:'welcome',id,players:snapshot()});players.set(id,ws.player);broadcast({type:'player_join',player:ws.player},ws);return;
  }
  if(!players.has(id))return;
  if(m.type==='move'){
   const x=Number(m.x),y=Number(m.y);if(!Number.isFinite(x)||!Number.isFinite(y))return;
   ws.player.x=Math.max(-5000,Math.min(10000,x));ws.player.y=Math.max(-5000,Math.min(10000,y));
   ws.player.nom=clean(m.nom,36)||ws.player.nom;
   for(const k of ['ropa','piel','cp'])if(typeof m[k]==='string'&&/^#[0-9a-f]{3,8}$/i.test(m[k]))ws.player[k]=m[k];
   ws.player.pelo=Math.max(0,Math.min(5,Number(m.pelo)||1));
   broadcast({type:'players',players:snapshot()});
  }
  if(m.type==='chat'){
   const text=clean(m.text,180).trim();if(text)broadcast({type:'chat',id,nom:ws.player.nom,text});
  }
 });
 ws.on('close',()=>{players.delete(id);broadcast({type:'player_leave',id});});
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Virtual Life Habana Online en puerto ${PORT}`));
