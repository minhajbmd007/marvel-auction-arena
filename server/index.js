import "dotenv/config";
import express from "express";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { Server } from "socket.io";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3001;
const PRODUCTION = process.env.NODE_ENV === "production";
const MIN_PLAYERS = 2, MAX_PLAYERS = 5, MAX_ROOMS = 100;
const GRACE = 30_000, LOBBY_RESERVATION = 600_000, EMPTY_TTL = 600_000;
const IDLE_TTL = 21_600_000, ANTI_SNIPE = 5_000, RESULT_MS = 2_200, TURN_MS = 1_800;
const DEFAULTS = Object.freeze({ startingBudget: 20, squadSize: 5, bidTimer: 15 });
const COUNTERS = Object.freeze({ Mystic: "Tech", Tech: "Mutant", Mutant: "Street", Street: "Cosmic", Cosmic: "Mystic" });
const RARITIES = ["Common", "Rare", "Epic", "Omega"];
const TEAMS = ["Avengers", "X-Men", "Guardians", "Villains", "Defenders"];
const STATS = ["Strength", "Intelligence", "Speed", "Durability", "Energy", "Fighting"];
const BOT_NAMES = ["J.A.R.V.I.S.", "F.R.I.D.A.Y.", "Ultron AI", "Vision AI", "K.A.R.E.N."];
const CHARACTERS = JSON.parse(fs.readFileSync(path.join(__dirname, "characters.json"), "utf8"));
if (!Array.isArray(CHARACTERS) || CHARACTERS.length !== 40 || new Set(CHARACTERS.map(c => c.id)).size !== 40 || CHARACTERS.some(c => ![c.id,c.name,c.alias].every(v => typeof v === "string" && v.length) || !RARITIES.includes(c.rarity) || !Object.hasOwn(COUNTERS,c.affinity) || !TEAMS.includes(c.team) || STATS.some(k => !Number.isInteger(c.stats?.[k]) || c.stats[k] < 0 || c.stats[k] > 100))) {
  throw new Error("Invalid 40-character database.");
}

const app = express();
const httpServer = http.createServer(app);
if (PRODUCTION) app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: ["'self'", "data:"], fontSrc: ["'self'", "data:"],
  connectSrc: PRODUCTION ? ["'self'", "wss:"] : ["'self'", "ws:", "wss:"],
  objectSrc: ["'none'"], frameAncestors: ["'none'"], upgradeInsecureRequests: PRODUCTION ? [] : null
}}, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: "16kb" }));
app.use("/api", rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));
const io = new Server(httpServer, { maxHttpBufferSize: 10_000, pingInterval: 25_000, pingTimeout: 20_000, serveClient: false });
const rooms = new Map();
const now = () => Date.now();
const alive = room => rooms.get(room.code) === room;
const playerById = (room,id) => room.players.find(p => p.id === id);
const humanOnline = room => room.players.some(p => !p.isBot && p.connected);
const eligible = room => room.players.filter(p => p.squad.length < room.settings.squadSize);
const complete = room => eligible(room).length === 0;
const drafting = room => room.phase === "auction" || room.phase === "auction-result";
const shuffle = items => { const a = [...items]; for(let i=a.length-1;i>0;i--){const j=randomInt(i+1); [a[i],a[j]]=[a[j],a[i]];} return a; };
const cleanName = v => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g," ").trim().slice(0,20) : "";
const cleanCode = v => typeof v === "string" ? v.trim().toUpperCase() : "";

function newPlayer(name, isBot = false) {
  return { id: randomUUID(), sessionToken: isBot ? null : randomBytes(32).toString("hex"), name, isBot, connected: true, socketId: null, disconnectedAt: null, graceTimer: null, budget: DEFAULTS.startingBudget, spent: 0, squad: [] };
}
function newRoom(host) {
  let code;
  do { code = Array.from({length:4}, () => "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[randomInt(26)]).join(""); } while (rooms.has(code));
  return { code, hostId: host.id, phase: "lobby", settings: {...DEFAULTS}, players:[host], deck:[], passedCards:[], consecutivePasses:0, auction:null, auctionNumber:0, auctionHistory:[], lastResult:null, battle:null, timers:{auction:null,bots:null,transition:null,battle:null}, createdAt:now(), updatedAt:now(), emptySince:null, revision:0, notices:[], noticeSeq:0, autoPauseOnDisconnect:false, pendingAutoPause:false };
}
function resetPlayer(p,settings) { p.budget=settings.startingBudget; p.spent=0; p.squad=[]; }
function automated(p) { return p.isBot || (!p.connected && p.disconnectedAt !== null && now()-p.disconnectedAt >= GRACE); }
function notice(room,type,message,playerId=null) {
  const item={id:++room.noticeSeq,type,message,playerId,timestamp:now()};
  room.notices.push(item); if(room.notices.length>40) room.notices.shift();
}
function publicPlayer(room,p) {
  const aiControlled = p.isBot || (drafting(room) && automated(p));
  return { id:p.id,name:p.name,isBot:p.isBot,connected:p.connected,budget:p.budget,spent:p.spent,squad:p.squad,
    disconnectedAt:p.disconnectedAt, aiControlled,
    takeoverAt: !p.isBot && !p.connected && drafting(room) && !aiControlled ? p.disconnectedAt+GRACE : null,
    reservationEndsAt: !p.isBot && !p.connected && room.phase === "lobby" ? p.disconnectedAt+LOBBY_RESERVATION : null };
}
function publicRoom(room) {
  const a=room.auction, b=room.battle;
  return {code:room.code,hostId:room.hostId,phase:room.phase,settings:room.settings,players:room.players.map(p=>publicPlayer(room,p)),
    auction:a?{id:a.id,character:a.character,highestBid:a.highestBid,highestBidderId:a.highestBidderId,highestBidderName:a.highestBidderName,endsAt:a.endsAt,startedAt:a.startedAt,bidCount:a.bidCount,bids:a.bids,paused:a.paused,remainingMs:a.paused?a.remainingMs:null,pausedBy:a.pausedBy}:null,
    auctionNumber:room.auctionNumber,remainingCharacters:room.deck.length+room.passedCards.length,auctionHistory:room.auctionHistory.slice(-30),lastResult:room.lastResult,
    battle:b?{totalTurns:b.totalTurns,currentTurn:b.currentTurn,scoreboard:b.scoreboard,log:b.log,currentEvent:b.currentEvent,winnerIds:b.winnerIds,winnerId:b.winnerId,winnerName:b.winnerName,finished:b.finished}:null,
    autoPauseOnDisconnect:room.autoPauseOnDisconnect,notices:room.notices,revision:room.revision,serverTime:now()};
}
function broadcast(room) { if(!alive(room)) return; room.updatedAt=now(); room.revision++; io.to(room.code).emit("room:state",publicRoom(room)); }
function clearTimer(room,key) { if(room.timers[key]!==null){clearTimeout(room.timers[key]);clearInterval(room.timers[key]);room.timers[key]=null;} }
function clearTimers(room) { Object.keys(room.timers).forEach(k=>clearTimer(room,k)); }
function clearGrace(p) { if(p.graceTimer!==null){clearTimeout(p.graceTimer);p.graceTimer=null;} }
function removeRoom(room) { clearTimers(room); room.players.forEach(clearGrace); rooms.delete(room.code); io.to(room.code).emit("room:closed",{message:"This room has expired."}); io.in(room.code).socketsLeave(room.code); }
function updateEmpty(room) { if(humanOnline(room)) room.emptySince=null; else if(room.emptySince===null) room.emptySince=now(); }
function transferHost(room) {
  const old=playerById(room,room.hostId);
  if(old && !old.isBot && old.connected) return;
  const next=room.players.find(p=>!p.isBot && p.connected);
  if(next && next.id!==room.hostId){room.hostId=next.id;notice(room,"host",`${next.name} is now the room host.`,next.id);}
}
function context(socket) { const room=rooms.get(socket.data.roomCode); const player=room&&playerById(room,socket.data.playerId); return player&&!player.isBot&&player.connected&&player.socketId===socket.id?{room,player}:null; }
function clearSocket(socket) {socket.data.roomCode=null;socket.data.playerId=null;}
function detach(socket,permanent=false) {
  const ctx=context(socket); if(!ctx){clearSocket(socket);return;}
  const {room,player:p}=ctx;
  clearGrace(p); p.connected=false;p.socketId=null;p.disconnectedAt=now();
  socket.leave(room.code);clearSocket(socket);
  if(permanent){
    p.sessionToken=null;
    if(room.phase==="lobby"){room.players=room.players.filter(x=>x.id!==p.id);notice(room,"leave",`${p.name} left the room.`,p.id);}
    else {p.isBot=true;p.connected=true;p.disconnectedAt=null;notice(room,"ai",`${p.name} left. AI has taken over permanently.`,p.id);p.name=`${p.name.slice(0,15)} [AI]`;}
  } else {
    notice(room,"disconnect",`${p.name} disconnected.`,p.id);
    if(drafting(room)) {
      p.graceTimer=setTimeout(()=>{
        p.graceTimer=null;
        if(!alive(room)||!room.players.includes(p)||p.connected||p.isBot||!drafting(room))return;
        notice(room,"ai",`AI is now controlling ${p.name}'s bidding.`,p.id);
        broadcast(room);
      },GRACE);
    }
  }
  transferHost(room);updateEmpty(room);
  if(!room.players.length){removeRoom(room);return;}
  if(!permanent && room.autoPauseOnDisconnect && humanOnline(room)){
    if(room.phase==="auction"){
      const wasPaused=room.auction?.paused;
      if(!pauseAuction(room,"Automatic pause",`${p.name} disconnected.`)&&!wasPaused)room.pendingAutoPause=true;
    }
    else if(room.phase==="auction-result") room.pendingAutoPause=true;
  }
  broadcast(room);
}
function attach(socket,room,p) {
  const existing=context(socket);
  if(existing && (existing.room!==room || existing.player!==p)) throw new Error("Leave your current room first.");
  const wasOffline=!p.connected;
  const hadAI=wasOffline && automated(p) && drafting(room);
  const previous=io.sockets.sockets.get(p.socketId);
  if(previous && previous.id!==socket.id){clearSocket(previous);previous.leave(room.code);previous.emit("session:replaced",{message:"Your session was opened in another tab."});}
  clearGrace(p);p.connected=true;p.socketId=socket.id;p.disconnectedAt=null;
  socket.data.roomCode=room.code;socket.data.playerId=p.id;socket.join(room.code);
  if(wasOffline)notice(room,"reconnect",`${p.name} reconnected.${hadAI?" Human bidding control restored.":""}`,p.id);
  if(room.pendingAutoPause && room.players.every(x=>x.isBot||x.connected))room.pendingAutoPause=false;
  updateEmpty(room);transferHost(room);
}
function sessionPayload(room,p){return {roomCode:room.code,playerId:p.id,sessionToken:p.sessionToken,state:publicRoom(room)};}
function validSettings(s){return Number.isInteger(s.startingBudget)&&s.startingBudget>=5&&s.startingBudget<=100&&Number.isInteger(s.squadSize)&&s.squadSize>=1&&s.squadSize<=8&&Number.isInteger(s.bidTimer)&&s.bidTimer>=5&&s.bidTimer<=60;}

function startGame(room) {
  clearTimers(room);room.phase="auction";room.deck=shuffle(CHARACTERS);room.passedCards=[];room.consecutivePasses=0;room.auction=null;room.auctionNumber=0;room.auctionHistory=[];room.lastResult=null;room.battle=null;room.pendingAutoPause=false;
  room.players.forEach(p=>resetPlayer(p,room.settings));beginAuction(room);
}
function beginAuction(room) {
  if(!alive(room))return;
  clearTimer(room,"transition");clearTimer(room,"auction");clearTimer(room,"bots");
  if(complete(room)){startBattle(room);return;}
  if(!room.deck.length){room.deck=shuffle(room.passedCards);room.passedCards=[];}
  if(!room.deck.length){resetToLobby(room);io.to(room.code).emit("game:error",{message:"Character pool exhausted unexpectedly."});return;}
  const startedAt=now();room.phase="auction";room.auctionNumber++;room.lastResult=null;
  room.auction={id:randomUUID(),character:room.deck.shift(),highestBid:null,highestBidderId:null,highestBidderName:null,startedAt,endsAt:startedAt+room.settings.bidTimer*1000,bidCount:0,bids:[],botPlans:new Map(),paused:false,remainingMs:null,pausedBy:null};
  const pending=room.pendingAutoPause;room.pendingAutoPause=false;
  if(pending && room.autoPauseOnDisconnect && humanOnline(room) && room.players.some(p=>!p.isBot&&!p.connected)) pauseAuction(room,"Automatic pause","A player disconnected between auctions.");
  else {scheduleEnd(room);startBots(room);}
  broadcast(room);
}
function scheduleEnd(room) {
  clearTimer(room,"auction");const a=room.auction;
  if(!alive(room)||room.phase!=="auction"||!a||a.paused)return;
  room.timers.auction=setTimeout(()=>{if(!alive(room)||room.auction!==a||a.paused)return;if(now()<a.endsAt)scheduleEnd(room);else finishAuction(room);},Math.max(0,a.endsAt-now()));
}
function pauseAuction(room,by,reason="") {
  const a=room.auction;
  if(room.phase!=="auction"||!a||a.paused||now()>=a.endsAt)return false;
  a.remainingMs=Math.max(1,a.endsAt-now());a.paused=true;a.pausedBy=by;
  clearTimer(room,"auction");clearTimer(room,"bots");
  notice(room,"pause",`${by==="Automatic pause"?"Auction automatically paused.":`Auction paused by ${by}.`}${reason?` ${reason}`:""}`);return true;
}
function resumeAuction(room,by) {
  const a=room.auction;if(room.phase!=="auction"||!a?.paused)return false;
  a.endsAt=now()+a.remainingMs;a.remainingMs=null;a.paused=false;a.pausedBy=null;
  notice(room,"resume",`${by} resumed the auction.`);scheduleEnd(room);startBots(room);return true;
}
function placeBid(room,p,amount,auctionId) {
  const a=room.auction;
  if(room.phase!=="auction"||!a)return "There is no active auction.";
  if(auctionId!==a.id)return "This auction has already changed.";
  if(a.paused)return "The auction is paused.";
  if(now()>=a.endsAt)return "The auction has ended.";
  if(p.squad.length>=room.settings.squadSize)return "Your squad is already full.";
  if(!Number.isSafeInteger(amount)||amount<0)return "Bid must be a valid whole dollar amount.";
  if(amount>p.budget)return "You do not have enough budget.";
  if(a.highestBidderId===p.id)return "You are already the highest bidder.";
  const minimum=a.highestBid===null?(p.budget===0?0:1):a.highestBid+1;
  if(amount!==minimum)return `The next bid must be $${minimum}.`;
  a.highestBid=amount;a.highestBidderId=p.id;a.highestBidderName=p.name;a.bidCount++;
  const bid={id:randomUUID(),playerId:p.id,playerName:p.name,amount,timestamp:now()};a.bids.push(bid);if(a.bids.length>30)a.bids.shift();
  const extended=a.endsAt-now()<ANTI_SNIPE;if(extended)a.endsAt=now()+ANTI_SNIPE;
  scheduleEnd(room);io.to(room.code).emit("auction:bid",{...bid,auctionId:a.id,extended,endsAt:a.endsAt});broadcast(room);return null;
}
const basePower=c=>STATS.reduce((sum,k)=>sum+c.stats[k],0);
const teamCount=(s,t)=>s.filter(c=>c.team===t).length;
function botPlan(room,p) {
  const c=room.auction.character,slots=room.settings.squadSize-p.squad.length;
  let willingness=(p.budget/Math.max(1,slots))*({Common:.55,Rare:.9,Epic:1.35,Omega:1.9}[c.rarity])+(teamCount(p.squad,c.team)>=2?1.5:0)+(basePower(c)>=500?1:0)+randomInt(0,3)-1;
  if(slots===1&&["Epic","Omega"].includes(c.rarity))willingness=Math.max(willingness,p.budget*.8);
  return {maxBid:p.budget===0?0:Math.max(1,Math.min(p.budget,Math.floor(willingness))),nextDecisionAt:now()+randomInt(900,2800),interested:randomInt(100)<({Common:55,Rare:75,Epic:90,Omega:100}[c.rarity])};
}
function startBots(room) {
  clearTimer(room,"bots");
  room.timers.bots=setInterval(()=>{
    const a=room.auction;if(!alive(room)||room.phase!=="auction"||!a||a.paused){clearTimer(room,"bots");return;}
    if(now()>=a.endsAt)return;
    for(const p of shuffle(eligible(room).filter(automated))){
      if(a.highestBidderId===p.id)continue;
      if(!a.botPlans.has(p.id))a.botPlans.set(p.id,botPlan(room,p));const plan=a.botPlans.get(p.id);
      if(now()<plan.nextDecisionAt)continue;plan.nextDecisionAt=now()+randomInt(900,2400);
      const bid=a.highestBid===null?(p.budget===0?0:1):a.highestBid+1;
      if(bid>p.budget||bid>plan.maxBid)continue;
      if(!plan.interested&&room.consecutivePasses<2&&p.budget!==0&&eligible(room).length!==1)continue;
      if(a.endsAt-now()>3500&&a.highestBidderId!==null&&randomInt(100)<45)continue;
      if(!placeBid(room,p,bid,a.id))break;
    }
  },350);
}
function finishAuction(room) {
  const a=room.auction;if(!alive(room)||room.phase!=="auction"||!a||a.paused||now()<a.endsAt)return;
  clearTimer(room,"auction");clearTimer(room,"bots");
  let winner=a.highestBidderId?playerById(room,a.highestBidderId):null,price=a.highestBid??0,forcedAllocation=false;
  if(!winner){room.consecutivePasses++;if(room.consecutivePasses>=5){const candidates=eligible(room);if(candidates.length){const min=Math.min(...candidates.map(p=>p.squad.length));const tied=candidates.filter(p=>p.squad.length===min);winner=tied[randomInt(tied.length)];price=0;forcedAllocation=true;}}}
  if(winner){winner.budget-=price;winner.spent+=price;winner.squad.push(a.character);room.consecutivePasses=0;}else room.passedCards.push(a.character);
  const result={id:a.id,auctionNumber:room.auctionNumber,character:a.character,sold:!!winner,winnerId:winner?.id??null,winnerName:winner?.name??null,price:winner?price:null,forcedAllocation,timestamp:now()};
  room.auctionHistory.push(result);if(room.auctionHistory.length>100)room.auctionHistory.shift();room.lastResult=result;room.auction=null;room.phase="auction-result";
  io.to(room.code).emit("auction:result",result);broadcast(room);room.timers.transition=setTimeout(()=>{if(alive(room))beginAuction(room);},RESULT_MS);
}

const synergy=(c,s)=>teamCount(s,c.team)>=3?1.15:1;
const squadPower=s=>Math.round(s.reduce((sum,c)=>sum+basePower(c)*synergy(c,s),0));
function duelPower(c,s,opponent){const bp=basePower(c),synergyMultiplier=synergy(c,s),affinityMultiplier=COUNTERS[c.affinity]===opponent.affinity?1.2:1,variation=randomInt(95,106)/100;return {basePower:bp,synergyMultiplier,affinityMultiplier,variation,finalPower:Math.round(bp*synergyMultiplier*affinityMultiplier*variation)};}
function compareScores(a,b){return b.battlePoints-a.battlePoints||b.duelWins-a.duelWins||b.totalDamage-a.totalDamage||b.squadPower-a.squadPower;}
function startBattle(room){
  clearTimers(room);room.players.forEach(clearGrace);room.phase="battle";room.auction=null;room.pendingAutoPause=false;
  const schedule=[];
  for(let i=0;i<room.players.length;i++)for(let j=i+1;j<room.players.length;j++){
    const a=room.players[i],b=room.players[j],sa=shuffle(a.squad),sb=shuffle(b.squad),matchId=randomUUID();
    for(let k=0;k<room.settings.squadSize;k++)schedule.push({matchId,playerAId:a.id,playerBId:b.id,characterA:sa[k],characterB:sb[k],round:k+1,totalRounds:room.settings.squadSize,isFinalRound:k===room.settings.squadSize-1});
  }
  const scoreboard=room.players.map(p=>({playerId:p.id,playerName:p.name,isBot:p.isBot,squadPower:squadPower(p.squad),battlePoints:0,duelWins:0,duelLosses:0,duelDraws:0,matchesWon:0,matchesLost:0,matchesDrawn:0,totalDamage:0}));
  room.battle={schedule,scoreboard,totalTurns:schedule.length,currentTurn:0,log:[],currentEvent:null,matchResults:new Map(),winnerIds:[],winnerId:null,winnerName:null,finished:false};
  broadcast(room);io.to(room.code).emit("battle:start",{totalTurns:schedule.length});room.timers.battle=setTimeout(()=>runTurn(room),2500);
}
function runTurn(room){
  const b=room.battle;if(!alive(room)||room.phase!=="battle"||!b||b.finished)return;
  if(b.currentTurn>=b.totalTurns){finishBattle(room);return;}
  const t=b.schedule[b.currentTurn],a=playerById(room,t.playerAId),d=playerById(room,t.playerBId);
  const powerA=duelPower(t.characterA,a.squad,t.characterB),powerB=duelPower(t.characterB,d.squad,t.characterA);
  const sa=b.scoreboard.find(s=>s.playerId===a.id),sb=b.scoreboard.find(s=>s.playerId===d.id);
  sa.totalDamage+=powerA.finalPower;sb.totalDamage+=powerB.finalPower;
  if(!b.matchResults.has(t.matchId))b.matchResults.set(t.matchId,{aWins:0,bWins:0});
  const m=b.matchResults.get(t.matchId);let winnerId=null,winnerName=null,description;
  if(powerA.finalPower>powerB.finalPower){sa.duelWins++;sb.duelLosses++;m.aWins++;winnerId=a.id;winnerName=a.name;description=`${t.characterA.name} defeats ${t.characterB.name}!`;}
  else if(powerB.finalPower>powerA.finalPower){sb.duelWins++;sa.duelLosses++;m.bWins++;winnerId=d.id;winnerName=d.name;description=`${t.characterB.name} defeats ${t.characterA.name}!`;}
  else {sa.duelDraws++;sb.duelDraws++;description=`${t.characterA.name} and ${t.characterB.name} fight to a draw!`;}
  let matchResult=null;
  if(t.isFinalRound){let matchWinner=null;
    if(m.aWins>m.bWins){sa.matchesWon++;sb.matchesLost++;sa.battlePoints+=3;matchWinner=a;}
    else if(m.bWins>m.aWins){sb.matchesWon++;sa.matchesLost++;sb.battlePoints+=3;matchWinner=d;}
    else{sa.matchesDrawn++;sb.matchesDrawn++;sa.battlePoints++;sb.battlePoints++;}
    matchResult={winnerId:matchWinner?.id??null,winnerName:matchWinner?.name??null,scoreA:m.aWins,scoreB:m.bWins};
  }
  b.currentTurn++;
  const event={id:randomUUID(),turn:b.currentTurn,totalTurns:b.totalTurns,matchId:t.matchId,round:t.round,totalRounds:t.totalRounds,playerAId:a.id,playerAName:a.name,playerBId:d.id,playerBName:d.name,characterA:t.characterA,characterB:t.characterB,powerA,powerB,winnerId,winnerName,description,matchResult,timestamp:now()};
  b.currentEvent=event;b.log.push(event);io.to(room.code).emit("battle:turn",event);broadcast(room);room.timers.battle=setTimeout(()=>runTurn(room),TURN_MS);
}
function finishBattle(room){
  clearTimer(room,"battle");const b=room.battle;b.scoreboard.sort(compareScores);const top=b.scoreboard[0],winners=b.scoreboard.filter(s=>compareScores(s,top)===0);
  b.winnerIds=winners.map(s=>s.playerId);b.winnerId=winners.length===1?top.playerId:null;b.winnerName=winners.map(s=>s.playerName).join(" & ");b.finished=true;room.phase="finished";
  io.to(room.code).emit("battle:finished",{winnerId:b.winnerId,winnerIds:b.winnerIds,winnerName:b.winnerName,scoreboard:b.scoreboard});broadcast(room);
}
function resetToLobby(room){
  clearTimers(room);room.phase="lobby";room.deck=[];room.passedCards=[];room.consecutivePasses=0;room.auction=null;room.auctionNumber=0;room.auctionHistory=[];room.lastResult=null;room.battle=null;room.pendingAutoPause=false;
  room.players.forEach(clearGrace);room.players=room.players.filter(p=>p.isBot||p.connected||now()-p.disconnectedAt<LOBBY_RESERVATION);room.players.forEach(p=>resetPlayer(p,room.settings));transferHost(room);updateEmpty(room);broadcast(room);
}

function ok(ack,data={}){if(typeof ack==="function")ack({ok:true,...data});}
function fail(socket,ack,message){if(typeof ack==="function")ack({ok:false,error:message});else socket.emit("game:error",{message});}
function register(socket,event,handler,{member=false,host=false}={}){
  socket.on(event,(payload,ack)=>{
    if(typeof payload==="function"){ack=payload;payload={};}payload=payload??{};
    if(typeof payload!=="object"||Array.isArray(payload))return fail(socket,ack,"Invalid request.");
    const ts=now();socket.data.eventTimes=socket.data.eventTimes.filter(t=>ts-t<10000);if(socket.data.eventTimes.length>=60)return fail(socket,ack,"Too many requests. Please slow down.");socket.data.eventTimes.push(ts);
    const ctx=context(socket);
    if((member||host)&&!ctx)return fail(socket,ack,"You are not connected to a room.");
    if(host&&ctx.room.hostId!==ctx.player.id)return fail(socket,ack,"Only the room host can do this.");
    try{handler(payload,ack,ctx);}catch(error){console.error(`Socket event error (${event}):`,error);fail(socket,ack,"An unexpected server error occurred.");}
  });
}
io.on("connection",socket=>{
  clearSocket(socket);socket.data.eventTimes=[];
  const reg=(event,handler,options)=>register(socket,event,handler,options);
  const reject=(ack,message)=>fail(socket,ack,message);
  reg("room:create",(data,ack,ctx)=>{
    const name=cleanName(data.name);if(!name)return reject(ack,"Please enter your player name.");if(ctx)return reject(ack,"Leave your current room first.");if(rooms.size>=MAX_ROOMS)return reject(ack,"The server is full. Try again later.");
    const p=newPlayer(name),room=newRoom(p);rooms.set(room.code,room);attach(socket,room,p);ok(ack,sessionPayload(room,p));broadcast(room);
  });
  reg("room:join",(data,ack,ctx)=>{
    const code=cleanCode(data.code),name=cleanName(data.name);if(!/^[A-Z]{4}$/.test(code))return reject(ack,"Enter a valid four-letter room code.");if(!name)return reject(ack,"Please enter your player name.");if(ctx)return reject(ack,"Leave your current room first.");
    const room=rooms.get(code);if(!room)return reject(ack,"Room not found.");if(room.phase!=="lobby")return reject(ack,"This game has already started.");if(room.players.length>=MAX_PLAYERS)return reject(ack,"This room is full.");if(room.players.some(p=>p.name.toLowerCase()===name.toLowerCase()))return reject(ack,"That player name is already taken.");
    const p=newPlayer(name);resetPlayer(p,room.settings);room.players.push(p);attach(socket,room,p);ok(ack,sessionPayload(room,p));broadcast(room);
  });
  reg("room:reconnect",(data,ack,ctx)=>{
    const room=rooms.get(cleanCode(data.code));if(!room)return reject(ack,"Your previous room no longer exists.");if(typeof data.sessionToken!=="string"||!(/^[0-9a-f]{64}$/).test(data.sessionToken))return reject(ack,"Invalid session.");
    const p=room.players.find(x=>!x.isBot&&x.sessionToken===data.sessionToken);if(!p)return reject(ack,"Your previous session has expired.");
    if(ctx&&(ctx.room!==room||ctx.player!==p))return reject(ack,"Leave your current room first.");
    if(room.phase==="lobby"&&!p.connected&&now()-p.disconnectedAt>=LOBBY_RESERVATION)return reject(ack,"Your lobby reservation has expired.");
    if(room.emptySince!==null&&now()-room.emptySince>=EMPTY_TTL)return reject(ack,"Your previous room has expired.");
    attach(socket,room,p);ok(ack,sessionPayload(room,p));broadcast(room);
  });
  reg("room:leave",(_data,ack)=>{detach(socket,true);ok(ack);});
  reg("room:settings",(data,ack,{room})=>{
    if(room.phase!=="lobby")return reject(ack,"Settings cannot change during a game.");if(!validSettings(data))return reject(ack,"Use budget $5–$100, squad size 1–8 and timer 5–60 seconds.");
    room.settings={startingBudget:data.startingBudget,squadSize:data.squadSize,bidTimer:data.bidTimer};room.players.forEach(p=>resetPlayer(p,room.settings));ok(ack);broadcast(room);
  },{host:true});
  reg("room:pauseSettings",(data,ack,{room})=>{
    if(!["lobby","auction","auction-result"].includes(room.phase))return reject(ack,"Pause settings are available in the lobby or draft.");if(typeof data.autoPauseOnDisconnect!=="boolean")return reject(ack,"Invalid pause setting.");
    room.autoPauseOnDisconnect=data.autoPauseOnDisconnect;if(!room.autoPauseOnDisconnect)room.pendingAutoPause=false;notice(room,"setting",`Automatic disconnect pause ${room.autoPauseOnDisconnect?"enabled":"disabled"}.`);ok(ack);broadcast(room);
  },{host:true});
  reg("room:addBot",(_data,ack,{room})=>{
    if(room.phase!=="lobby")return reject(ack,"Bots can only be added in the lobby.");if(room.players.length>=MAX_PLAYERS)return reject(ack,"This room is full.");
    const names=new Set(room.players.map(p=>p.name.toLowerCase()));const name=BOT_NAMES.find(n=>!names.has(n.toLowerCase()))??`AI Bot ${randomInt(100,999)}`;const p=newPlayer(name,true);resetPlayer(p,room.settings);room.players.push(p);ok(ack);broadcast(room);
  },{host:true});
  reg("room:removeBot",(data,ack,{room})=>{
    if(room.phase!=="lobby")return reject(ack,"Bots can only be removed in the lobby.");const p=playerById(room,data.playerId);if(!p?.isBot)return reject(ack,"AI bot not found.");clearGrace(p);room.players=room.players.filter(x=>x!==p);ok(ack);broadcast(room);
  },{host:true});
  reg("room:removeDisconnected",(data,ack,{room})=>{
    if(room.phase!=="lobby")return reject(ack,"Offline seats can only be released in the lobby.");const p=playerById(room,data.playerId);if(!p||p.isBot||p.connected)return reject(ack,"That player is not an offline human.");clearGrace(p);p.sessionToken=null;room.players=room.players.filter(x=>x!==p);notice(room,"leave",`${p.name}'s offline lobby seat was released by the host.`,p.id);ok(ack);broadcast(room);
  },{host:true});
  reg("game:start",(_data,ack,{room})=>{
    if(room.phase!=="lobby")return reject(ack,"The game has already started.");if(room.players.length<MIN_PLAYERS)return reject(ack,"At least two players are required. Add an AI bot to play solo.");if(room.players.some(p=>!p.isBot&&!p.connected))return reject(ack,"Wait for offline players or release their seats in Connection Monitor.");if(room.players.length*room.settings.squadSize>CHARACTERS.length)return reject(ack,"There are not enough characters for these settings.");startGame(room);ok(ack);
  },{host:true});
  reg("auction:pause",(data,ack,{room,player})=>{
    if(!room.auction||room.auction.id!==data.auctionId)return reject(ack,"This auction has already changed.");if(!pauseAuction(room,player.name))return reject(ack,"This auction cannot be paused right now.");ok(ack);broadcast(room);
  },{host:true});
  reg("auction:resume",(data,ack,{room,player})=>{
    if(!room.auction||room.auction.id!==data.auctionId)return reject(ack,"This auction has already changed.");if(!resumeAuction(room,player.name))return reject(ack,"This auction is not paused.");ok(ack);broadcast(room);
  },{host:true});
  reg("auction:bid",(data,ack,{room,player})=>{const error=placeBid(room,player,data.amount,data.auctionId);if(error)return reject(ack,error);ok(ack);},{member:true});
  reg("game:playAgain",(_data,ack,{room})=>{if(room.phase!=="finished")return reject(ack,"Finish the current battle first.");resetToLobby(room);ok(ack);},{host:true});
  reg("room:getState",(_data,ack,{room})=>ok(ack,{state:publicRoom(room)}),{member:true});
  socket.on("disconnect",()=>detach(socket));
});

const cleanup=setInterval(()=>{
  const ts=now();for(const room of rooms.values()){
    if(room.phase==="lobby"){
      const expired=room.players.filter(p=>!p.isBot&&!p.connected&&ts-p.disconnectedAt>=LOBBY_RESERVATION);
      if(expired.length){for(const p of expired){clearGrace(p);p.sessionToken=null;notice(room,"leave",`${p.name}'s lobby reservation expired.`,p.id);}room.players=room.players.filter(p=>!expired.includes(p));if(!room.players.length){removeRoom(room);continue;}transferHost(room);broadcast(room);}
    }
    updateEmpty(room);if((room.emptySince!==null&&ts-room.emptySince>=EMPTY_TTL)||ts-room.updatedAt>=IDLE_TTL)removeRoom(room);
  }
},15000);cleanup.unref();
app.get("/api/health",(_req,res)=>res.json({status:"ok",game:"Marvel Auction Arena",characters:CHARACTERS.length,activeRooms:rooms.size,connectedSockets:io.engine.clientsCount,uptime:Math.floor(process.uptime())}));
app.get("/api/characters",(_req,res)=>res.json(CHARACTERS));
app.get("/api/settings",(_req,res)=>res.json({defaults:DEFAULTS,minPlayers:MIN_PLAYERS,maxPlayers:MAX_PLAYERS,affinities:COUNTERS,characterCount:CHARACTERS.length,reconnectGraceSeconds:GRACE/1000,lobbyReservationSeconds:LOBBY_RESERVATION/1000}));
app.use("/api",(_req,res)=>res.status(404).json({error:"API endpoint not found."}));
const dist=path.resolve(__dirname,"../client/dist"),index=path.join(dist,"index.html");
if(fs.existsSync(index)){app.use(express.static(dist,{index:false,maxAge:PRODUCTION?"1h":0}));app.get("*",(_req,res)=>{res.setHeader("Cache-Control","no-cache");res.sendFile(index);});}
else {app.get("/",(_req,res)=>res.json({message:"Marvel Auction Arena backend is running.",frontend:"Build the React client to enable the game interface.",health:"/api/health",characters:"/api/characters"}));app.use((_req,res)=>res.status(404).json({error:"Route not found."}));}
app.use((error,_req,res,next)=>{console.error("HTTP error:",error.message);if(res.headersSent)return next(error);const status=error.status===400?400:500;res.status(status).json({error:status===400?"Invalid request.":"Internal server error."});});
httpServer.listen(PORT,"0.0.0.0",()=>{console.log(`\nMARVEL: AUCTION ARENA\nServer running on port ${PORT}\nLocal URL: http://localhost:${PORT}\nCharacters loaded: ${CHARACTERS.length}\nEnvironment: ${PRODUCTION?"Production":"Development"}\nSocket.io multiplayer engine ready.\nReconnection and auction pause enabled.\n`);});
let stopping=false;
function shutdown(signal){if(stopping)return;stopping=true;console.log(`Received ${signal}. Shutting down server.`);clearInterval(cleanup);for(const room of rooms.values()){clearTimers(room);room.players.forEach(clearGrace);}const timer=setTimeout(()=>process.exit(1),5000);timer.unref();io.close(()=>{clearTimeout(timer);process.exit(0);});}
process.on("SIGTERM",()=>shutdown("SIGTERM"));process.on("SIGINT",()=>shutdown("SIGINT"));
