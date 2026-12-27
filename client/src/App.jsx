import React, { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, Bot, Gavel, Globe, LogIn, Plus, Shield, Swords, Trophy, Users, Wifi, WifiOff, X, Zap } from "lucide-react";
import { socket, request, saveSession, loadSession, clearSession } from "./socket.js";
import Lobby from "./components/Lobby.jsx";
import Auction from "./components/Auction.jsx";
import BattleArena from "./components/BattleArena.jsx";
import AffinityIcon from "./components/AffinityIcon.jsx";
import ConnectionMonitor from "./components/ConnectionMonitor.jsx";

function getInviteCode() {
  const code=(new URLSearchParams(window.location.search).get("room")||"").trim().toUpperCase();
  return /^[A-Z]{4}$/.test(code)?code:"";
}
function setRoomInUrl(code) {
  const url=new URL(window.location.href);
  if(code)url.searchParams.set("room",code);else url.searchParams.delete("room");
  window.history.replaceState({},"",url.toString());
}
function Header({ connected, room }) {
  return <header className="app-header"><div className="header-inner">
    <div className="brand"><div className="brand-marvel">MARVEL</div><div className="brand-name">AUCTION<span> ARENA</span></div></div>
    <div className="flex items-center gap-3">{room&&<span className="small-tag hidden sm:inline-flex">ROOM {room.code}</span>}
      <div className={`connection-pill ${connected?"connection-online":"connection-offline"}`}>{connected?<Wifi size={15}/>:<WifiOff size={15}/>}<span>{connected?"Online":"Connecting"}</span></div>
    </div>
  </div></header>;
}
const FEATURES=[
  {icon:Gavel,title:"Live Auctions",text:"Bid against friends for legendary heroes and villains."},
  {icon:Users,title:"Build Your Squad",text:"Manage your budget and recruit powerful combinations."},
  {icon:Swords,title:"Epic Battles",text:"Watch your squad compete in a live tournament."},
  {icon:Bot,title:"AI Opponents",text:"Practice solo or fill empty slots with intelligent bots."}
];
const AFFINITIES=["Mystic","Tech","Mutant","Street","Cosmic"];
function Landing({ connected,busy,onCreate,onJoin }) {
  const initialCode=getInviteCode();
  const [mode,setMode]=useState(initialCode?"join":"create");
  const [name,setName]=useState("");const [code,setCode]=useState(initialCode);
  const cleanName=name.trim(),validName=cleanName.length>=1&&cleanName.length<=20,validCode=/^[A-Z]{4}$/.test(code);
  async function submit(e){e.preventDefault();if(!connected||busy||!validName)return;if(mode==="create")await onCreate(cleanName);else if(validCode)await onJoin(cleanName,code);}
  return <main className="landing-page animate-enter">
    <section className="landing-hero">
      <div className="hero-decoration"><div className="hero-ring hero-ring-one"/><div className="hero-ring hero-ring-two"/><div className="hero-ring hero-ring-three"/><Swords className="hero-swords" size={280} strokeWidth={.7}/></div>
      <div className="hero-content"><div className="hero-kicker"><Zap size={15}/>REAL-TIME MULTIPLAYER STRATEGY</div><h1 className="hero-title">DRAFT.<br/><span>BATTLE.</span><br/>DOMINATE.</h1><p className="hero-description">Enter the Marvel Auction Arena. Build your dream squad, outsmart your rivals and become the ultimate champion.</p>
        <div className="hero-stats"><div><strong>40</strong><span>Characters</span></div><div><strong>2–5</strong><span>Players</span></div><div><strong>5</strong><span>Affinities</span></div></div>
      </div>
    </section>
    <section className="landing-form-wrapper"><div className="panel landing-form">
      <div className="mb-5 flex items-center gap-3"><div className="landing-form-icon"><Shield size={28}/></div><div><p className="eyebrow">Your Mission Begins</p><h2 className="text-2xl font-black">Enter the Arena</h2></div></div>
      <div className="mode-tabs" role="group" aria-label="Room action">
        <button type="button" className={`mode-tab ${mode==="create"?"active":""}`} aria-pressed={mode==="create"} disabled={busy} onClick={()=>setMode("create")}><Plus size={18}/>Create Room</button>
        <button type="button" className={`mode-tab ${mode==="join"?"active":""}`} aria-pressed={mode==="join"} disabled={busy} onClick={()=>setMode("join")}><LogIn size={18}/>Join Room</button>
      </div>
      {initialCode&&mode==="join"&&<div className="invite-notice"><Users size={19}/>You've been invited to room <strong>{initialCode}</strong>.</div>}
      <form className="mt-6 space-y-5" onSubmit={submit}>
        <div><label htmlFor="playerName" className="field-label">Player Name</label><input id="playerName" className="field" type="text" placeholder="Enter your name" value={name} maxLength={20} autoComplete="nickname" required disabled={busy} onChange={e=>setName(e.target.value)}/><p className="field-hint">{name.length}/20 characters</p></div>
        {mode==="join"&&<div><label htmlFor="roomCode" className="field-label">Room Code</label><input id="roomCode" type="text" className="field room-code-input" placeholder="ABCD" maxLength={4} value={code} autoComplete="off" spellCheck={false} required disabled={busy} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g,"").slice(0,4))}/><p className="field-hint">Enter the four-letter code from your friend.</p></div>}
        <button type="submit" className="btn btn-primary btn-large w-full" disabled={busy||!connected||!validName||(mode==="join"&&!validCode)}>{busy?<span className="loading-spinner small"/>:mode==="create"?<Plus size={21}/>:<ArrowRight size={21}/>} {busy?"Connecting...":mode==="create"?"Create Private Room":"Join the Arena"}</button>
        {!connected&&<p className="flex items-center justify-center gap-2 text-center text-sm text-amber-400"><span className="loading-spinner small"/>Connecting to game server...</p>}
      </form>
      <div className="mt-5 flex flex-wrap justify-center gap-4 border-t border-white/10 pt-5 text-xs text-slate-500"><span className="flex items-center gap-1"><Globe size={13}/>Browser multiplayer</span><span className="flex items-center gap-1"><Shield size={13}/>Server-authoritative</span></div>
    </div></section>
    <section className="landing-features">{FEATURES.map(({icon:Icon,title,text})=><article className="panel feature-card" key={title}><div className="feature-icon"><Icon size={25}/></div><h3>{title}</h3><p>{text}</p></article>)}</section>
    <section className="panel affinity-guide"><div><p className="eyebrow">Master the Matchups</p><h2 className="text-xl font-black">Five Affinities</h2><p className="mt-2 text-sm text-slate-400">Each affinity counters the next in the cycle for a 20% combat advantage. Three or more teammates activate a 15% team synergy.</p></div><div className="affinity-cycle">{AFFINITIES.map((affinity,index)=><React.Fragment key={affinity}><div className="affinity-cycle-item"><AffinityIcon affinity={affinity} size={42}/><span>{affinity}</span></div>{index<AFFINITIES.length-1&&<ArrowRight size={16} className="shrink-0 text-slate-500"/>}</React.Fragment>)}</div><p className="text-xs text-slate-500">Cosmic counters Mystic, completing the cycle.</p></section>
  </main>;
}

export default function App() {
  const [connected,setConnected]=useState(socket.connected);
  const [room,setRoom]=useState(null);
  const [session,setSession]=useState(()=>loadSession());
  const [restoring,setRestoring]=useState(Boolean(session));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [clockOffset,setClockOffset]=useState(0);
  const sessionRef=useRef(session),busyRef=useRef(false),lastState=useRef(null);

  const acceptState=useCallback(state=>{
    if(!state||state.code!==sessionRef.current?.roomCode)return;
    const last=lastState.current;
    if(last?.code===state.code&&typeof state.revision==="number"&&typeof last.revision==="number"){
      if(state.revision<last.revision||(state.revision===last.revision&&state.serverTime<last.serverTime))return;
    }
    lastState.current={code:state.code,revision:state.revision,serverTime:state.serverTime};
    if(typeof state.serverTime==="number")setClockOffset(state.serverTime-Date.now());
    setRoom(state);
  },[]);
  const acceptSession=useCallback(response=>{
    const next={roomCode:response.roomCode,playerId:response.playerId,sessionToken:response.sessionToken};
    if(sessionRef.current?.sessionToken!==next.sessionToken)lastState.current=null;
    sessionRef.current=next;setSession(next);saveSession(next);setRoomInUrl(next.roomCode);acceptState(response.state);
  },[acceptState]);
  const resetLocalSession=useCallback((keepInvite=false)=>{
    clearSession();sessionRef.current=null;lastState.current=null;setSession(null);setRoom(null);setRestoring(false);
    if(!keepInvite)setRoomInUrl(null);
  },[]);

  useEffect(()=>{
    let active=true,epoch=0,retryTimer=null;
    const clearRetry=()=>{if(retryTimer!==null){clearTimeout(retryTimer);retryTimer=null;}};
    async function restore(currentEpoch){
      if(!active||currentEpoch!==epoch||!socket.connected)return;
      const stored=sessionRef.current;
      if(!stored){setRestoring(false);return;}
      setRestoring(true);
      try {
        const response=await request("room:reconnect",{code:stored.roomCode,sessionToken:stored.sessionToken});
        if(!active||currentEpoch!==epoch||!socket.connected||sessionRef.current?.sessionToken!==stored.sessionToken)return;
        acceptSession(response);setError("");setRestoring(false);
      } catch(failure){
        if(!active||currentEpoch!==epoch||!socket.connected||sessionRef.current?.sessionToken!==stored.sessionToken)return;
        setError(failure.message);
        if(failure.serverRejected){resetLocalSession(true);return;}
        retryTimer=setTimeout(()=>restore(currentEpoch),2000);
      }
    }
    function handleConnect(){if(!active)return;clearRetry();epoch++;setConnected(true);setError("");restore(epoch);}
    function handleDisconnect(){if(!active)return;epoch++;clearRetry();setConnected(false);setRestoring(Boolean(sessionRef.current));}
    function handleState(state){if(active)acceptState(state);}
    function handleClosed(payload){if(!active)return;epoch++;clearRetry();resetLocalSession();setError(payload?.message||"The room has closed.");}
    function handleReplaced(payload){if(!active)return;epoch++;clearRetry();resetLocalSession();setError(payload?.message||"This session is active in another tab.");}
    function handleGameError(payload){if(active)setError(payload?.message||"A game error occurred.");}
    function handleConnectionError(){if(active)setConnected(false);}
    const handlers={connect:handleConnect,disconnect:handleDisconnect,"room:state":handleState,"room:closed":handleClosed,"session:replaced":handleReplaced,"game:error":handleGameError,connect_error:handleConnectionError};
    for(const [event,fn] of Object.entries(handlers))socket.on(event,fn);
    if(socket.connected)handleConnect();else socket.connect();
    return()=>{active=false;clearRetry();for(const [event,fn] of Object.entries(handlers))socket.off(event,fn);};
  },[acceptSession,acceptState,resetLocalSession]);

  useEffect(()=>{
    if(!connected||restoring||!room||!session)return;
    let active=true;
    const interval=setInterval(async()=>{
      const stored=sessionRef.current;if(!stored||busyRef.current||!socket.connected)return;
      try{const response=await request("room:getState");if(active&&sessionRef.current?.sessionToken===stored.sessionToken)acceptState(response.state);}catch{/* A later update or reconnect will synchronize the room. */}
    },15000);
    return()=>{active=false;clearInterval(interval);};
  },[connected,restoring,room?.code,session?.playerId,acceptState]);
  useEffect(()=>{if(!error)return;const timeout=setTimeout(()=>setError(""),8000);return()=>clearTimeout(timeout);},[error]);

  const action=useCallback(async(event,payload={})=>{
    if(busyRef.current)return null;
    busyRef.current=true;setBusy(true);setError("");
    try{return await request(event,payload);}catch(failure){setError(failure.message);return null;}finally{busyRef.current=false;setBusy(false);}
  },[]);
  async function createRoom(name){const response=await action("room:create",{name});if(response)acceptSession(response);}
  async function joinRoom(name,code){const response=await action("room:join",{name,code});if(response)acceptSession(response);}
  async function leaveRoom(){
    const active=room?.phase!=="lobby"&&room?.phase!=="finished";
    if(!window.confirm(active?"Leave permanently? AI will take over your squad and you cannot rejoin using this session.":"Leave this room permanently?"))return;
    const response=await action("room:leave");if(response)resetLocalSession();
  }
  const me=room?.players.find(p=>p.id===session?.playerId)||null;
  const gameConnected=connected&&!restoring;
  const shared={room,me,action,busy,connected:gameConnected,onLeave:leaveRoom};
  return <div className="app-shell">
    <Header connected={gameConnected} room={room}/>
    {error&&<div className="error-toast" role="alert"><AlertCircle size={21} className="shrink-0"/><p className="flex-1">{error}</p><button className="icon-btn" aria-label="Dismiss error" onClick={()=>setError("")}><X size={18}/></button></div>}
    {room&&(!connected||restoring)&&<div className="connection-warning"><span className="loading-spinner small"/>{connected?"Restoring your game session...":"Connection lost. Attempting to reconnect..."}</div>}
    {room&&me&&<ConnectionMonitor room={room} me={me} action={action} busy={busy} connected={gameConnected} clockOffset={clockOffset}/>}
    {restoring&&!room?<main className="page-container"><section className="panel flex min-h-[420px] flex-col items-center justify-center gap-5 text-center"><span className="loading-spinner"/><h2 className="text-xl font-black">Restoring your session</h2><p className="text-slate-400">Reconnecting to your previous room. Your saved session is stored in this browser.</p>{!connected&&<button className="btn btn-secondary" onClick={()=>{if(window.confirm("Forget your saved session on this browser? Your old seat may remain on the server until it expires."))resetLocalSession();}}>Forget Saved Session</button>}</section></main>
    :!room||!me?<Landing connected={gameConnected} busy={busy} onCreate={createRoom} onJoin={joinRoom}/>
    :room.phase==="lobby"?<Lobby {...shared}/>
    :room.phase==="auction"||room.phase==="auction-result"?<Auction {...shared} clockOffset={clockOffset}/>
    :room.phase==="battle"||room.phase==="finished"?<BattleArena {...shared}/>
    :<main className="page-container"><section className="panel"><h2 className="text-xl font-black">Synchronizing game state</h2><p className="mt-2 text-slate-400">Waiting for the next server update.</p></section></main>}
    <footer className="app-footer"><div className="flex items-center justify-center gap-2"><Trophy size={14}/>Marvel: Auction Arena</div><p>Unofficial, non-commercial fan game. Marvel characters belong to their respective rights holders.</p></footer>
  </div>;
}
