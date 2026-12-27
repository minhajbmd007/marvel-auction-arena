import React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, Gavel, History, Layers, LogOut, Pause, Play, Timer, Trophy, Users, Wallet } from "lucide-react";
import CharacterCard from "./CharacterCard.jsx";
import SquadPanel from "./SquadPanel.jsx";
import { useServerClock } from "./ConnectionMonitor.jsx";
import "./AuctionDashboard.css";
import "./ViewportDashboard.css";
import "./MobileFocus.css";

function AuctionTimer({ auction, remaining, duration }) {
  const seconds=Math.ceil(remaining/1000),percentage=Math.min(100,remaining/(duration*1000)*100);
  return <div className={`auction-timer ${auction.paused?"!border-amber-400/40 !bg-amber-400/10 !text-amber-300":seconds<=5?"timer-urgent":""}`}>
    <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider">{auction.paused?<Pause size={19}/>:<Timer size={19}/>} {auction.paused?"Auction Paused":seconds===0?"Closing":"Time Remaining"}</div><div className="timer-digits">{String(seconds).padStart(2,"0")}<span>s</span></div></div>
    <div className="timer-track"><div className={`timer-fill ${auction.paused?"!bg-amber-400 !transition-none":""}`} style={{width:`${percentage}%`}}/></div>
    <p className="mt-2 text-xs text-slate-400">{auction.paused?"Time is frozen. No human or AI bids are accepted until the host resumes.":"Bids in the final 5 seconds reset the countdown to 5 seconds."}</p>
  </div>;
}
function AuctionResult({ result,me }) {
  const won=result.winnerId===me.id;
  return <div key={result.id} className={`auction-result ${result.sold?"result-sold":"result-passed"}`} role="status">
    <div className="gavel-stage"><Gavel size={62} className="gavel-animation"/><div className="gavel-base"/></div><h2 className="display-title text-center">{result.sold?"SOLD!":"PASSED!"}</h2><h3 className="mt-2 text-2xl font-black">{result.character.name}</h3>
    {result.sold?<><p className="mt-3 text-slate-300">{won?"You won this character!":`Won by ${result.winnerName}`}</p><div className="mt-2 text-4xl font-black text-green-400">${result.price}</div>{result.forcedAllocation&&<p className="mt-2 text-xs text-amber-300">Automatically allocated after repeated passes.</p>}</>:<p className="mt-3 text-slate-400">No bids received. The character returns to the pool.</p>}
    <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400"><span className="loading-spinner small"/>Preparing the next stage...</div>
  </div>;
}
export default function Auction({room,me,action,busy,connected,clockOffset,onLeave}) {
  const serverNow=useServerClock(clockOffset,100);
  const auction=room.auction,result=room.lastResult,isHost=room.hostId===me.id;
  const paused=Boolean(auction?.paused),remaining=auction?Math.max(0,paused?auction.remainingMs:auction.endsAt-serverNow):0;
  const squadFull=me.squad.length>=room.settings.squadSize,isHighest=auction?.highestBidderId===me.id;
  const nextBid=auction?.highestBid==null?(me.budget===0?0:1):auction.highestBid+1,canAfford=me.budget>=nextBid;
  const canBid=Boolean(auction)&&room.phase==="auction"&&connected&&!busy&&!paused&&remaining>0&&!squadFull&&!isHighest&&canAfford;
  const totalSlots=room.players.length*room.settings.squadSize,filledSlots=room.players.reduce((total,p)=>total+p.squad.length,0);
  let bidLabel=`Bid $${nextBid}`;
  if(!connected)bidLabel="Reconnecting...";else if(paused)bidLabel="Auction Paused";else if(squadFull)bidLabel="Squad Complete";else if(isHighest)bidLabel="You Are Winning";else if(!canAfford)bidLabel="Insufficient Budget";else if(remaining<=0)bidLabel="Auction Closing";else if(busy)bidLabel="Submitting...";else if(nextBid===0)bidLabel="Claim for $0";
  const metrics=[{icon:Gavel,color:"text-red-400",title:"Auction",value:`#${room.auctionNumber}`},{icon:Wallet,color:"text-green-400",title:"Your Budget",value:`$${me.budget}`},{icon:Layers,color:"text-sky-400",title:"Cards in Pool",value:room.remainingCharacters},{icon:Users,color:"text-purple-400",title:"Draft Progress",value:`${filledSlots}/${totalSlots}`}];
  return <main className="page-container compact-auction">
    <div className="page-heading"><div><div className="eyebrow">Live Draft · Room {room.code}</div><h1 className="display-title">AUCTION HOUSE</h1><p className="text-slate-400">Outbid your rivals. Build your ultimate squad.</p></div><div className="flex flex-wrap items-center gap-2"><span className={`small-tag ${paused?"text-amber-300":""}`}>{paused?<Pause size={12}/>:<span className={`status-dot ${connected?"online":"offline"}`}/>} {paused?"PAUSED":connected?"LIVE":"OFFLINE"}</span><button className="btn btn-secondary" onClick={onLeave} disabled={busy||!connected}><LogOut size={16}/>Leave</button></div></div>
    <div className="compact-metrics mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">{metrics.map(({icon:Icon,color,title,value})=><div className="panel dashboard-metric" key={title}><Icon className={color} size={22}/><div><span>{title}</span><strong>{value}</strong></div></div>)}</div>
    <div className="mobile-focus-toolbar"><strong className="mf-budget">${me.budget} <small>left</small></strong><span>Squad {me.squad.length}/{room.settings.squadSize}</span><span>Lot {room.auctionNumber}</span><button type="button" className="mf-leave" disabled={busy||!connected} onClick={onLeave} aria-label="Leave room"><LogOut size={15}/> Leave</button></div>
    <details className="vd-mobile-squads"><summary>Squads &amp; history</summary><div className="vd-mobile-overlay">{room.players.map(p=><SquadPanel key={p.id} player={p} squadSize={room.settings.squadSize} startingBudget={room.settings.startingBudget} isMe={p.id===me.id} isHost={room.hostId===p.id}/>)}<h3>Draft progress: {filledSlots}/{totalSlots} · Pool: {room.remainingCharacters}</h3><h3>Live bids ({auction?.bidCount||0})</h3>{[...(auction?.bids||[])].reverse().map(bid=><p key={bid.id}>{bid.playerName} — ${bid.amount}</p>)}<h3>Auction history</h3>{[...room.auctionHistory].reverse().map(item=><p key={item.id}>{item.character.name} — {item.sold?`${item.winnerName} · $${item.price}`:"Passed"}</p>)}</div></details>
    <div className="compact-progress mb-5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-red-600 via-purple-500 to-yellow-400 transition-all duration-500" style={{width:`${filledSlots/Math.max(totalSlots,1)*100}%`}}/></div>
    <div className="auction-layout">
      <div className="compact-squad-column order-2 lg:order-1"><div className="mb-3 eyebrow">Your Squad</div><SquadPanel player={me} squadSize={room.settings.squadSize} startingBudget={room.settings.startingBudget} isMe isHost={isHost}/></div>
      <section className="panel order-1 auction-main lg:order-2">
        {room.phase==="auction"&&auction?<>
          <div className="section-heading"><span className="eyebrow">Now on the Block</span><span className="small-tag">LOT #{room.auctionNumber}</span></div>
          <div className="compact-feature-card" key={auction.id}><CharacterCard character={auction.character} className="card-reveal"/></div>
          <div className="compact-bid-controls">
            <div className="compact-bid-readouts">
              <AuctionTimer auction={auction} remaining={remaining} duration={room.settings.bidTimer}/>
              <div className="current-bid-panel" key={`${auction.id}-${auction.bidCount}`}>
                <div><p className="compact-bid-caption">Highest bid</p><div className="compact-bid-price">{auction.highestBid===null?"—":`$${auction.highestBid}`}</div></div>
                <div className="min-w-0 text-right"><p className="compact-bid-caption">Leading bidder</p><p className="truncate font-bold" title={auction.highestBidderName||"No bids yet"}>{auction.highestBidderName||"No bids yet"}</p></div>
              </div>
            </div>
            <div className="compact-bid-actions">
              <button className={`btn btn-large ${isHighest||squadFull?"btn-success":"btn-primary"}`} disabled={!canBid} onClick={()=>action("auction:bid",{amount:nextBid,auctionId:auction.id})}>{paused?<Pause size={19}/>:isHighest||squadFull?<CheckCircle2 size={19}/>:<Gavel size={19}/>} {bidLabel}</button>
              {isHost&&<button type="button" className={`btn ${paused?"btn-primary":"btn-secondary"}`} disabled={busy||!connected||(!paused&&remaining<=0)} onClick={()=>action(paused?"auction:resume":"auction:pause",{auctionId:auction.id})}>{paused?<Play size={17}/>:<Pause size={17}/>} {paused?"Resume":"Pause"}</button>}
            </div>
            {paused&&<p className="compact-action-hint text-amber-300">{isHost?"Resume when everyone is ready.":"Waiting for host to resume."}</p>}
            {me.budget===0&&!squadFull&&auction.highestBid!==null&&!isHighest&&!paused&&<p className="compact-action-hint text-amber-300">Wait for an uncontested card to claim for $0.</p>}
          </div>
          <details className="compact-live-bids"><summary className="section-heading"><span className="font-bold">Live bids · {auction.bidCount}</span><span className="small-tag">Expand</span></summary><div className="bid-list mt-3">{auction.bids.length===0?<p className="py-5 text-center text-sm text-slate-500">Be the first to bid.</p>:[...auction.bids].reverse().map(bid=><div key={bid.id} className="bid-entry"><span className={bid.playerId===me.id?"font-bold text-sky-400":"text-slate-300"}>{bid.playerName}</span><strong className="text-green-400">${bid.amount}</strong></div>)}</div></details>
        </>:result?<AuctionResult result={result} me={me}/>:<div className="flex min-h-[400px] flex-col items-center justify-center gap-4"><span className="loading-spinner"/><p className="text-slate-400">Preparing the auction...</p></div>}
      </section>
      <aside className="compact-squad-column order-3 space-y-4"><div className="eyebrow">Rival Squads</div>{room.players.filter(p=>p.id!==me.id).map(p=><SquadPanel key={p.id} player={p} squadSize={room.settings.squadSize} startingBudget={room.settings.startingBudget} isHost={room.hostId===p.id}/>)}</aside>
    </div>
    <details className="panel compact-history"><summary className="section-heading"><div className="flex items-center gap-2"><History size={20} className="text-slate-400"/><h2>Auction History</h2></div><span className="small-tag">Expand</span></summary><div className="history-list mt-4">{room.auctionHistory.length===0?<p className="py-5 text-center text-sm text-slate-500">Completed auctions will appear here.</p>:[...room.auctionHistory].reverse().map(item=><div className="history-row" key={item.id}><span className="text-xs text-slate-500">#{item.auctionNumber}</span><span className={`rarity-${item.character.rarity.toLowerCase()} rarity-label font-bold`}>{item.character.name}</span><ArrowRight size={14} className="text-slate-600"/><span className="break-words text-sm text-slate-300">{item.sold?item.winnerName:"Passed"}</span><strong className={item.sold?"text-green-400":"text-slate-500"}>{item.sold?`$${item.price}`:"—"}</strong></div>)}</div></details>
  </main>;
}
