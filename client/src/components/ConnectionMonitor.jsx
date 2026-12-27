import React, { useEffect, useRef, useState } from "react";
import { Bell, Bot, ChevronDown, Clock, Pause, Shield, Wifi, WifiOff, X } from "lucide-react";

export function useServerClock(clockOffset = 0, interval = 250) {
  const [time, setTime] = useState(() => Date.now());
  useEffect(() => {
    setTime(Date.now());
    const timer = setInterval(() => setTime(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return time + clockOffset;
}

function formatTime(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return minutes ? `${minutes}:${String(seconds).padStart(2,"0")}` : `${seconds}s`;
}

function PlayerConnection({ player, room, serverNow, me, action, busy, connected }) {
  const isHost = room.hostId === me.id;
  let text, color, Icon;
  if (player.isBot) { text = "AI bot"; color = "text-sky-400"; Icon = Bot; }
  else if (player.connected) { text = "Online"; color = "text-green-400"; Icon = Wifi; }
  else if (player.aiControlled) { text = player.squad.length >= room.settings.squadSize ? "AI assigned · squad full" : room.auction?.paused ? "AI ready · auction paused" : "AI controlling bids"; color = "text-purple-300"; Icon = Bot; }
  else if (player.takeoverAt != null) {
    const left = player.takeoverAt - serverNow;
    text = left > 0 ? `AI takeover in ${formatTime(left)}` : "AI takeover pending";
    color = "text-amber-300"; Icon = Clock;
  } else if (player.reservationEndsAt != null) {
    text = `Offline · seat ${formatTime(player.reservationEndsAt - serverNow)}`; color = "text-amber-300"; Icon = WifiOff;
  } else { text = "Offline · game continues"; color = "text-amber-300"; Icon = WifiOff; }
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-white/10 bg-black/20 px-3 py-2">
      <Icon size={17} className={`${color} shrink-0`} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-bold text-slate-100">{player.name}{player.id===me.id && <span className="ml-1 text-[10px] text-sky-400">YOU</span>}</div>
        <div className={`break-words text-[11px] ${color}`}>{text}</div>
      </div>
      {isHost && room.phase === "lobby" && !player.isBot && !player.connected && (
        <button type="button" className="rounded border border-red-400/30 px-2 py-1 text-[10px] font-bold text-red-300 disabled:opacity-40" disabled={busy||!connected} onClick={()=>{if(window.confirm(`Release ${player.name}'s seat? They will no longer be able to rejoin with their saved session.`))action("room:removeDisconnected",{playerId:player.id});}}>Release seat</button>
      )}
    </div>
  );
}

// Dismiss auxiliary gameplay panels on mobile without swallowing game controls.
function useMobilePanelDismissal(phase) {
  useEffect(() => {
    if (phase === "lobby") return;
    const mobile = window.matchMedia("(max-width: 1023px)");
    const selector = [
      '.compact-connection-monitor[open]',
      '.compact-connection-monitor details[open]',
      '.compact-auction .vd-mobile-squads[open]',
      '.compact-auction .compact-live-bids[open]',
      '.compact-auction .compact-history[open]'
    ].join(',');

    function dismissOutside(event) {
      if (!mobile.matches) return;
      const path = event.composedPath();
      for (const panel of document.querySelectorAll(selector)) {
        if (!path.includes(panel)) panel.open = false;
      }
    }

    function dismissOnEscape(event) {
      if (!mobile.matches || event.key !== "Escape") return;
      const panels = Array.from(document.querySelectorAll(selector));
      const outermost = panels.filter(panel => !panels.some(other => other !== panel && other.contains(panel)));
      for (const panel of panels) panel.open = false;
      const focusedPanel = outermost.find(panel => panel.contains(document.activeElement));
      focusedPanel?.querySelector(":scope > summary")?.focus();
    }

    // Click works for touch, mouse and keyboard, and does not fire on a scroll gesture.
    // Capture observes the tap even if a child stops propagation; no default is canceled.
    document.addEventListener("click", dismissOutside, true);
    document.addEventListener("keydown", dismissOnEscape, true);
    return () => {
      document.removeEventListener("click", dismissOutside, true);
      document.removeEventListener("keydown", dismissOnEscape, true);
    };
  }, [phase]);
}

export default function ConnectionMonitor({ room, me, action, busy, connected, clockOffset }) {
  useMobilePanelDismissal(room.phase);
  const serverNow=useServerClock(clockOffset);
  const [toast,setToast]=useState(null);
  const seen=useRef({code:null,id:0});
  const notices=room.notices || [];
  const latest=notices.at(-1);
  useEffect(()=>{
    if(seen.current.code!==room.code){seen.current={code:room.code,id:latest?.id||0};setToast(null);return;}
    if(!latest||latest.id<=seen.current.id)return;
    const fresh=notices.filter(n=>n.id>seen.current.id);
    seen.current.id=latest.id;
    setToast(fresh.map(n=>n.message).slice(-3).join(" "));
  },[room.code,latest?.id]);
  useEffect(()=>{
    if(!toast)return;
    const timer=setTimeout(()=>setToast(null),7000);
    return()=>clearTimeout(timer);
  },[toast]);
  const canChange=room.hostId===me.id&&["lobby","auction","auction-result"].includes(room.phase);
  const offline=room.players.filter(p=>!p.isBot&&!p.connected).length;
  const compact = room.phase !== "lobby";
  return (
    <section className="mx-auto w-full max-w-[1600px] px-[13px] pt-4 sm:px-[30px]" aria-label="Connection monitor">
      <details className="panel compact-connection-monitor" key={compact ? "auction" : "other"} ref={element=>{if(element && !element.dataset.initialized){element.open=!compact;element.dataset.initialized="true";}}}>
        <summary className="compact-connection-summary">
          <Shield size={16} className="text-sky-400 shrink-0"/>
          <strong>Connections</strong>
          <span className={offline?"text-amber-300":"text-green-400"}>{offline?`${offline} offline`:"All connected"}</span>
          {room.players.filter(p=>!p.isBot&&!p.connected).map(p=><span key={p.id} className="text-amber-300">{p.name}: {p.aiControlled?"AI active":p.takeoverAt!=null?formatTime(p.takeoverAt-serverNow):"offline"}</span>)}
          <ChevronDown size={15} className="ml-auto shrink-0"/>
        </summary>
        <div className="compact-connection-body">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield size={19} className="text-sky-400" />
            <h2 className="text-sm font-black uppercase tracking-wider">Connection Monitor</h2>
            <span className={`small-tag ${offline?"text-amber-300":"text-green-400"}`}>{offline?`${offline} offline`:"All connected"}</span>
          </div>
          {canChange ? (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
              <input type="checkbox" className="h-4 w-4 accent-red-500" checked={Boolean(room.autoPauseOnDisconnect)} disabled={busy||!connected} onChange={e=>action("room:pauseSettings",{autoPauseOnDisconnect:e.target.checked})}/>
              Auto-pause when someone disconnects
            </label>
          ) : <span className="text-xs text-slate-400">Auto-pause: {room.autoPauseOnDisconnect?"On":"Off"}</span>}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {room.players.map(player=><PlayerConnection key={player.id} player={player} room={room} serverNow={serverNow} me={me} action={action} busy={busy} connected={connected}/>)}
        </div>
        {room.auction?.paused&&<div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-400/10 p-2 text-xs text-amber-200"><Pause size={17} className="shrink-0"/>Auction paused. Bidding and the auction countdown are frozen. The host must resume.</div>}
        <details className="mt-3 border-t border-white/10 pt-2">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-slate-400"><Bell size={14}/><span className="min-w-0 flex-1 truncate">{latest?latest.message:"No connection notifications yet"}</span><ChevronDown size={15}/><span className="text-[10px]">{notices.length}</span></summary>
          <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
            {notices.length? [...notices].reverse().map(n=><div key={n.id} className="flex gap-2 rounded bg-black/20 p-2 text-xs"><time className="shrink-0 text-slate-500" dateTime={new Date(n.timestamp).toISOString()}>{new Date(n.timestamp).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit",second:"2-digit"})}</time><span className="text-slate-300">{n.message}</span></div>):<p className="p-2 text-xs text-slate-500">Disconnect, reconnect, AI takeover and pause events appear here.</p>}
          </div>
        </details>
        </div>
      </details>
      {toast&&<div role="status" className="fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm items-start gap-3 rounded-xl border border-sky-400/40 bg-slate-900 p-4 text-sm text-slate-100 shadow-xl"><Bell size={19} className="mt-0.5 shrink-0 text-sky-400"/><p className="flex-1">{toast}</p><button type="button" aria-label="Dismiss notification" className="text-slate-400" onClick={()=>setToast(null)}><X size={18}/></button></div>}
    </section>
  );
}
