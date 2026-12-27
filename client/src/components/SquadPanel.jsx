import React from "react";
import { Users, Wallet, Zap, Shield, Bot, Crown } from "lucide-react";
import CharacterCard, { getTeamCounts, getSquadPower } from "./CharacterCard.jsx";

export default function SquadPanel({ player, squadSize, startingBudget, isMe=false, isHost=false, compact=false }) {
  if(!player)return null;
  const squad=player.squad||[],teamCounts=getTeamCounts(squad),activeSynergies=Object.entries(teamCounts).filter(([,count])=>count>=3);
  const emptySlots=Math.max(0,squadSize-squad.length),budgetPercent=startingBudget>0?Math.min(100,Math.max(0,player.budget/startingBudget*100)):0;
  const ai=player.isBot||player.aiControlled;
  const status=player.isBot?"AI BOT":player.aiControlled?"AI TAKEOVER":player.connected?"Online":player.takeoverAt?"Reconnecting":"Disconnected";
  return <section className={`panel squad-panel ${isMe?"my-squad-panel":""}`}>
    <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-3"><div className="player-avatar">{ai?<Bot size={20}/>:player.name.slice(0,2).toUpperCase()}</div><div className="min-w-0"><h3 className="flex items-center gap-2 truncate font-bold">{player.name}{isHost&&<Crown size={15} className="shrink-0 text-yellow-400"/>}</h3><div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">{isMe&&<span className="text-sky-400">YOU</span>}<span className={player.isBot?"text-sky-400":player.aiControlled?"text-purple-300":player.connected?"text-green-400":"text-amber-400"}>{status}</span></div></div></div><div className="flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1 text-xs"><Users size={13}/>{squad.length}/{squadSize}</div></div>
    <div className="my-4 grid grid-cols-2 gap-2"><div className="mini-metric"><span><Wallet size={13}/>Budget</span><strong className="text-green-400">${player.budget}</strong></div><div className="mini-metric"><span><Zap size={13}/>Power</span><strong className="text-yellow-400">{getSquadPower(squad)}</strong></div></div>
    <div className="mb-4"><div className="flex justify-between text-[11px] text-slate-400"><span>Remaining funds</span><span>${player.spent} spent</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-green-400 transition-all duration-500" style={{width:`${budgetPercent}%`}}/></div></div>
    {activeSynergies.length>0&&<div className="mb-3 flex flex-wrap gap-2">{activeSynergies.map(([team,count])=><div key={team} className="synergy-tag"><Shield size={12}/>{count} {team} · +15%</div>)}</div>}
    {!compact?<div className="space-y-2">{squad.map(character=><CharacterCard key={character.id} character={character} compact synergy={teamCounts[character.team]>=3}/>)}{Array.from({length:emptySlots},(_,i)=><CharacterCard key={`empty-${i}`} character={null}/>)}</div>:<div className="flex flex-wrap gap-1.5">{Array.from({length:squadSize},(_,i)=><div key={i} title={squad[i]?.name||"Empty squad slot"} className={`h-2 flex-1 rounded-full ${squad[i]?"bg-sky-400":"bg-white/10"}`}/>)}</div>}
  </section>;
}
