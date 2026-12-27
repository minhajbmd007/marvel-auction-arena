import React, { useState } from "react";
import { Trophy, Swords, LogOut, RefreshCw, Crown } from "lucide-react";
import CharacterPortrait from "./CharacterPortrait.jsx";
import SquadPanel from "./SquadPanel.jsx";
import "./ViewportDashboard.css";

function Fighter({character, name, power, won, draw}) {
  return <article className={`vd-fighter ${won ? 'vd-won' : ''}`}>
    <div className="vd-owner">{name}</div>
    <div className={`vd-art rarity-${character.rarity.toLowerCase()}`}><CharacterPortrait key={character.id} character={character} priority /></div>
    <strong className="vd-name">{character.name}</strong>
    <small>{character.affinity} · {character.rarity}</small>
    <strong className="vd-power">{power.finalPower}</strong>
    <small>Base {power.basePower} · {Math.round((power.variation-1)*100)}% variation</small>
    <small>Synergy {power.synergyMultiplier>1?'+15%':'—'} · Counter {power.affinityMultiplier>1?'+20%':'—'}</small>
    <b className={won?'text-green-400':draw?'text-amber-300':'text-red-400'}>{won?'VICTORY':draw?'DRAW':'DEFEATED'}</b>
  </article>;
}
function Scores({battle,me}) {
 const scores=[...battle.scoreboard].sort((a,b)=>b.battlePoints-a.battlePoints||b.duelWins-a.duelWins||b.totalDamage-a.totalDamage||b.squadPower-a.squadPower);
 return <div className="vd-scores"><div className="vd-score-row vd-score-head"><span>Player</span><span>W/D/L</span><span>Duels</span><span>PTS</span></div>{scores.map((s,i)=><div className="vd-score-row" key={s.playerId}><span className="vd-player" title={s.playerName}>{battle.winnerIds.includes(s.playerId)?'♛ ':`${i+1}. `}{s.playerName}{s.playerId===me.id?' (You)':''}</span><span>{s.matchesWon}/{s.matchesDrawn}/{s.matchesLost}</span><span>{s.duelWins}</span><b className="text-yellow-400">{s.battlePoints}</b></div>)}</div>;
}
export default function BattleArena({room,me,action,busy,connected,onLeave}) {
 const [tab,setTab]=useState('scores');
 const battle=room.battle,event=battle?.currentEvent,finished=Boolean(battle?.finished),host=room.hostId===me.id;
 if(!battle)return <main className="page-container vd-battle"><p>Preparing battle arena…</p></main>;
 const won=battle.winnerIds.includes(me.id);
 return <main className={`page-container vd-battle ${finished?'vd-finished':''}`}>
  <div className="vd-title"><h1>{finished?'TOURNAMENT RESULTS':'BATTLE ARENA'}</h1><span>{battle.currentTurn}/{battle.totalTurns} duels</span>{!finished&&<button className="btn btn-secondary" disabled={busy||!connected} onClick={onLeave}><LogOut size={15}/>Leave</button>}</div>
  <div className="vd-progress"><div style={{width:`${100*battle.currentTurn/Math.max(1,battle.totalTurns)}%`}}/></div>
  <div className="vd-main">
   <section className="panel vd-stage">
    {finished?<div className="vd-victory"><Trophy className="text-yellow-400" size={48}/><h2>{won?'VICTORY!':'BATTLE COMPLETE'}</h2><small>{battle.winnerIds.length>1?'Joint champions':'Arena champion'}</small><strong className="vd-champion">{battle.winnerName}</strong><div className="vd-actions">{host&&<button className="btn btn-primary" disabled={busy||!connected} onClick={()=>action('game:playAgain')}><RefreshCw size={16}/>Play Again</button>}<button className="btn btn-secondary" disabled={busy||!connected} onClick={onLeave}><LogOut size={16}/>Leave</button></div>{!host&&<small>Waiting for host to replay.</small>}</div>:event?<><div className="vd-round">Duel {event.round}/{event.totalRounds}</div><div className="vd-duel" key={event.id}><Fighter character={event.characterA} name={event.playerAName} power={event.powerA} won={event.winnerId===event.playerAId} draw={event.winnerId===null}/><Swords className="vd-versus text-red-400" size={24}/><Fighter character={event.characterB} name={event.playerBName} power={event.powerB} won={event.winnerId===event.playerBId} draw={event.winnerId===null}/></div><div className="vd-result" role="status">{event.description}{event.matchResult&&<small>{event.matchResult.winnerName?`${event.matchResult.winnerName} wins matchup`:'Match drawn'} · {event.matchResult.scoreA}–{event.matchResult.scoreB}</small>}</div></>:<div className="vd-victory"><Swords size={48}/><h2>PREPARE FOR BATTLE</h2></div>}
   </section>
   <section className="panel vd-details"><nav className="vd-tabs" aria-label="Battle details">{[['scores','Scores'],['log','Battle log'],['squads','Squads']].map(([id,label])=><button key={id} type="button" aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</nav><div className="vd-detail-body">{tab==='scores'?<Scores battle={battle} me={me}/>:tab==='log'?<div className="vd-log">{[...battle.log].reverse().map(item=><div key={item.id}><small>Turn {item.turn} · {item.powerA.finalPower} vs {item.powerB.finalPower}</small><p>{item.description}</p><small>{item.playerAName} vs {item.playerBName}</small>{item.matchResult&&<p>{item.matchResult.winnerName?`${item.matchResult.winnerName} wins matchup`:'Match drawn'}</p>}</div>)}</div>:room.players.map(p=><SquadPanel key={p.id} player={p} squadSize={room.settings.squadSize} startingBudget={room.settings.startingBudget} isMe={p.id===me.id} isHost={p.id===room.hostId}/>)}</div></section>
  </div>
 </main>;
}
