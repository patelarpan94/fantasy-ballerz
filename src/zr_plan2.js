/* ============================================================================
   PLANNER PRO (2.43, Arp 2026-11-05: "we should be able to do more, show me
   the best you can do").
   - Smarter search: a beam search keeps the 3 best partial plans at every
     step instead of one, so a weaker first move that sets up a better chain
     can still win.
   - Your controls (saved per login): skip any suggested player, mark each
     category Target (counts 1.5x) or Punt (ignored), allow or forbid drops,
     and how many pickups to use.
   - Each move shows what it is worth on its own and which categories it moves.
   - A who-plays-when grid: every player on your roster plus the planned
     pickups, each remaining day: starts, sits (no open slot), no game, gone.
   - Add pre-picks the planned drop in the add sheet.
   - The search runs after the page paints, so the dashboard never waits on it.
   ============================================================================ */
// open roster spots (BUG-296): ROSTER_MAX counts the IR slots, but only activeMax() players may be off IR,
// so a full active roster has no open spot even with an empty IR slot. Pending claims with no drop use a spot too.
const plOpen=T=>{const sl=typeof legalSlots==="function"?legalSlots(T):null,ns=sl?Object.keys(sl):rosterNow(T),act=sl?ns.filter(n=>sl[n]!==13).length:ns.length;
  const aMax=typeof activeMax==="function"?activeMax():ROSTER_MAX,cl=!mirror()&&typeof myClaims==="function"?myClaims(T).filter(c=>c.season===SEASON&&!c.drop).length:0;
  return Math.max(0,Math.min(ROSTER_MAX-ns.length,aMax-act)-cl);};
// BUG-302 (Arp 2026-11-05): a player you picked up can't be dropped on the day you picked him up.
// Pickup day = the add's day in the move log (mirror mode: the first day ESPN listed him). A planned drop is
// made on day d0 before the first tip-off (BUG-327), so it has to be a later day than the pickup: d0 >= pickup day + 1.
function plPickDay(T,n){for(let i=TXLOG.length-1;i>=0;i--){const t=TXLOG[i];if(t.ok&&t.add===n&&tnum(t.team)===T&&t.type!=="trade")return t.day??t.addDay??null;}
  const iv=(OWN[n]||[]).find(i=>i.team===T&&i.to===Infinity);return iv?iv.from:null;}
const plMinDrop=(T,n)=>{const P=plPickDay(T,n);return P==null?0:P+1;};
const PLO=()=>{const o=(UI.dash&&UI.dash.plan)||{};return {x:o.x||[],d:Array.isArray(o.d)?o.d:null,c:o.c||{},n:o.n||0,ad:o.ad||[]};};
function dPlanSave(o){if(prefKey())dashBoardSet({plan:o});else UI={...UI,dash:{...(UI.dash||{}),plan:o}};DPL_K="";}
function dPlanBuild2(T,o){const opp=dOpp(T);if(!opp)return null;
  const days=DAYS.filter(sp=>sp>=TODAY);if(!days.length)return {opp,done:true};
  const B=fcProj(opp).fin,now=score(T),K=now.length,lim=+L.addLimit||0,mode=L.addMode||"matchup";
  // BUG-306: pickups already made this matchup count against the limit in mirror mode too (the move log is empty there)
  const usedWk=typeof plUsedWk==="function"?plUsedWk(T):0;
  const usedDay=mode==="day"&&lim?plUsedDay(T,TODAY):0;let cap=mode==="day"&&lim?Math.max(0,lim*days.length-usedDay):Math.max(0,(lim?addLimitFor(TODAY):PL_MAX)-usedWk);cap=Math.max(0,Math.min(cap,PL_MAX));
  const budget=o.n?Math.min(o.n,cap):cap,perDay=mode==="day"&&lim?lim:99;
  let W=CATS.map(()=>1);
  // BUG-415 (Arp 2026-12-29): moves are chosen with the same category chances as the matchup card (wpCat, BUG-350). The search used the
  // older curve and only the results were shown with the newer one, so the first move could be the wrong one in close categories
  const opS={now:score(opp),fin:B},cP=(tot,c)=>typeof wpCat==="function"?wpCat({now,fin:tot},opS,c):dLogit(val(tot,c),val(B,c),c);
  const cAll=tot=>CATS.map(c=>cP(tot,c)),sum=a=>a.reduce((s,v)=>s+v,0);
  const zOfP=p=>{const r=recentPG(p.n,14),pj=pgLine(p.pj);return pj?zOf(pj):r?zOf(r.pg):-5;};
  const regs=dNowP(T).map(p=>({n:p.n,t:p.t,el:(p.el&&p.el.length?p.el:(DIR[p.n]&&DIR[p.n].el)||[11]),pj:pjOf(p),z:zOfP(p),ir:slotOn(p,TODAY)===13,out:p.st==="OUT",on0:startedOn(p,TODAY),minD:plMinDrop(T,p.n)}));
  const act=regs.filter(x=>!x.ir);
  const fits=(el,slot)=>slot===11||el.includes(slot);
  const MEMO=new Map();const dayLine=(sp,xs,fo)=>{const mk=sp+"|"+(fo?fo.n+fo.f:"")+"|"+xs.map(x=>x.n).sort().join(",");const hit=MEMO.get(mk);if(hit)return hit;const owner=new Array(LINEUP.length).fill(null),tot=new Array(K).fill(0);
    const tryA=(x,seen)=>{for(let j=0;j<LINEUP.length;j++){if(seen[j]||!fits(x.el,LINEUP[j]))continue;seen[j]=1;if(owner[j]==null||tryA(owner[j],seen)){owner[j]=x;return true;}}return false;};
    // BUG-351: a player whose game today has started stays in his spot (counted first) and adds only the part of the game left
    const lk=x=>sp===TODAY&&x.on0&&locked({t:x.t},sp)?1:0;
    xs.slice().sort((a,b)=>(lk(b)-lk(a))||b.z-a.z).forEach(x=>{if(tryA(x,[])&&x.pj){const f=(lk(x)?liveLeft(x.t,sp):1)*(fo&&fo.n===x.n?fo.f:playP(x.n,sp));x.pj.forEach((v,i)=>tot[i]+=(+v||0)*f);}});
    const out={tot,used:new Set(owner.filter(Boolean).map(x=>x.n)),free:owner.filter(v=>v==null).length};MEMO.set(mk,out);return out;};
  const plays=(x,sp)=>playP(x.n,sp)>0&&gameOn(x.t,sp)&&(sp>TODAY||!locked({t:x.t},sp)||(x.on0&&upcoming(x.t,sp)));
  // fo {n,d,f}: what if player n sits (f 0) or plays (f 1) on day d
  const evalPlan=(pl,fo)=>{const tot=now.slice(),use={};
    days.forEach(sp=>{const xs=act.filter(r=>!(pl.drops[r.n]!=null&&sp>=pl.drops[r.n])&&plays(r,sp)&&!(fo&&fo.d===sp&&fo.n===r.n&&!fo.f));
      pl.adds.forEach(a=>{if(sp>=a.from&&sp<=a.to&&plays(a.x,sp))xs.push(a.x);});
      const r=dayLine(sp,xs,fo&&fo.d===sp?fo:null);r.tot.forEach((v,i)=>tot[i]+=v);use[sp]={used:r.used,free:r.free,on:new Set(xs.map(x=>x.n))};});
    const pc=cAll(tot);return {tot,pc,exp:sum(pc),s:pc.reduce((s,v,i)=>s+W[i]*v,0),use};};
  // best path: from where each category stands with no moves, target the ones in reach and punt the lost ones (Arp 2026-11-05: automatic, still adjustable)
  const p0=evalPlan({drops:{},adds:[]}).pc;
  const autoC=CATS.map((c,i)=>p0[i]<=(c[1]==="pct"?.12:.06)?"p":p0[i]<.85?"t":"n");
  const strat=CATS.map((c,i)=>({c,p:p0[i],auto:autoC[i],eff:o.c[c[0]]||autoC[i],own:!!o.c[c[0]]}));
  W=strat.map(x=>x.eff==="p"?0:x.eff==="t"?1.5:1);
  const b0=evalPlan({drops:{},adds:[]});
  const skip=new Set(o.x);
  // BUG-413 (Arp 2026-12-29): don't suggest getting back a player you dropped this matchup
  const wk0=Math.max(1,DAYS[0]||TODAY),dropWk=new Set(Object.entries(OWN).filter(([n,ivs])=>ivs.some(iv=>iv.team===T&&iv.to!==Infinity&&iv.to>=wk0)).map(([n])=>n));
  const faAll=Object.values(DIR).filter(D=>!ownerNow(D.n)&&!skip.has(D.n)&&!dropWk.has(D.n)&&INJ[D.n]!=="OUT"&&D.t&&days.some(sp=>gameOn(D.t,sp))).map(D=>{const r=recentPG(D.n,14),pj=pgLine(D.pj)||(r&&r.pg);if(!pj)return null;
      return {n:D.n,t:D.t,el:(D.el&&D.el.length?D.el:[11]),pj,z:zOf(pj),w:onWaivers(D.n),wd:wvDay(D.n),wc:wvClear(D.n)};}).filter(Boolean).sort((a,b)=>b.z-a.z);
  // BUG-418 (Arp 2026-12-30): the search only looked at the 18 best free agents overall, so a specialist never came up even when his category
  // was the target. Now the best four in each targeted category join them: by what they add over the games left, playing regularly lately
  const fa=faAll.slice(0,18),zb=zBase();
  strat.filter(q=>q.eff==="t").forEach(({c})=>{const b=zb[c[0]];if(!b)return;
    faAll.slice(18).filter(x=>!fa.includes(x)).map(x=>{const r=recentPG(x.n,14);if(!r||r.g<3)return null;const cz=((c[1]==="pct"?x.pj[c[2]]-b.lg*x.pj[c[3]]:x.pj[c[2]])-b.m)/b.sd;
      return cz>.5?{x,v:cz*days.filter(sp=>sp>=Math.max(TODAY+plLag(),x.w?x.wd:0)&&plays(x,sp)).length}:null;}).filter(q=>q&&q.v>0).sort((p,q)=>q.v-p.v).slice(0,4).forEach(q=>{q.x.sc=c[0];fa.push(q.x);});});
  const openN=plOpen(T);
  const keepRk=Object.keys(TEAMS).length*13,zs=n=>{const r=recentPG(n,400);return r?zOf(r.pg):-9;};
  // players you're willing to drop: your list, or until you set one, the 3 weakest who aren't top-ranked (Arp 2026-11-05)
  // BUG-349 (Arp 2026-11-16: "no pickups for cloud team"): the draft rank (rk) kept Brook Lopez/Julian Champagnie (rk 112-113, weakest this season) off the list,
  // so no free agent beat anyone left. Now only true stars by rank (top 3 per team) and the team's 8 best this season are kept off
  const actZ=act.filter(r=>!r.out).map(r=>({...r,zs:zs(r.n)})),core=new Set(actZ.slice().sort((a,b)=>b.zs-a.zs).slice(0,8).map(r=>r.n)),starRk=Object.keys(TEAMS).length*3;
  const sugg=actZ.filter(r=>!core.has(r.n)&&!(DIR[r.n]&&DIR[r.n].rk&&DIR[r.n].rk<=starRk)).sort((a,b)=>a.zs-b.zs).slice(0,3);
  // planner pickups you made join the list automatically (BUG-301, zx_track.js sets o.ad / o.d)
  // BUG-343: so does every pickup made this matchup that is still on the team (trades aside), until you set your own list
  const trIn=new Set(TXLOG.filter(t=>t.ok&&t.type==="trade").flatMap(t=>tnum(t.from)===T?t.get:tnum(t.to)===T?t.give:[]));
  const wkAdd=Object.entries(OWN).filter(([n,ivs])=>!trIn.has(n)&&ivs.some(iv=>iv.team===T&&iv.from>=Math.max(1,DAYS[0]||TODAY)&&iv.from<=TODAY+1)).map(([n])=>n);
  const adA=[...new Set([...(o.ad||[]),...wkAdd])].filter(n=>act.some(r=>r.n===n)&&!sugg.some(r=>r.n===n));
  // BUG-315: a list whose players have all left the roster (dropped since) goes back to the automatic suggestions
  const dKeep=o.d?o.d.filter(n=>act.some(r=>r.n===n)):null;
  const dAuto=!o.d||(o.d.length>0&&!dKeep.length),dl=dAuto?[...sugg.map(r=>r.n),...adA]:dKeep;
  const dropC=dAuto?[...sugg,...act.filter(r=>adA.includes(r.n)).map(r=>({...r,zs:zs(r.n)}))]:act.filter(r=>dl.includes(r.n)).map(r=>({...r,zs:-99})).slice(0,8);
  const end=days[days.length-1];
  // BUG-412 (Arp 2026-12-29: "i picked up sexton based on its recs and now its asking me to pick up kevin today"): a player you picked up
  // this matchup is only dropped for a clear gain, not to chase a streamer worth a few hundredths. If the planner suggested him, the days it
  // planned him for (plh entry .to, zx_track.js) are protected the same way; after those days he's a normal drop candidate again.
  const CHURN=.25,wkSet=new Set(wkAdd),keepTo=n=>{const e=typeof plhList==="function"?plhList().find(e=>e.a===n&&e.wk===DAYS[0]&&(e.T||T)===T):null;return e&&e.to!=null?e.to:null;};
  dropC.forEach(p=>{if(wkSet.has(p.n)||(o.ad||[]).includes(p.n)){p.rp=1;p.kt=keepTo(p.n);}});
  const dropBar=(p,dd)=>p.rp&&(p.kt==null||dd<=p.kt)?CHURN:0;
  // every next move from a plan, scored
  // position limits (BUG-326, ESPN: max 4 C off IR): the roster on any day left can't go over a limit it isn't already over
  const PLIM=typeof posMaxL==="function"?posMaxL():{},limK=Object.keys(PLIM).filter(k=>+PLIM[k]>0);
  // counted on every day left, so a pickup can't arrive before the center it replaces is gone
  const posN=pl=>{const c={};days.forEach(sp=>{const d={},inc=n=>{const k=posMain(n);if(limK.includes(k))d[k]=(d[k]||0)+1;};
    act.forEach(r=>{if(pl.drops[r.n]==null||sp<pl.drops[r.n])inc(r.n);});pl.adds.forEach(a=>{if(sp>=a.from&&sp<=a.to)inc(a.x.n);});limK.forEach(k=>c[k]=Math.max(c[k]||0,d[k]||0));});return c;};
  const pos0=limK.length?posN({drops:{},adds:[]}):{},posOk=pl=>{if(!limK.length)return true;const c=posN(pl);return limK.every(k=>(c[k]||0)<=Math.max(+PLIM[k],pos0[k]||0));};
  let minG=.03,soft=false;
  const kids=st=>{const out=[],pl=st.pl;const push=(np,kind,bar)=>{if(!posOk(np))return;const r=evalPlan(np);const g=r.s-st.r.s;if(g>Math.max(minG,bar||0))out.push({pl:np,r,open:st.open-(kind==="open"?1:0)});};
    for(const x of fa){if(pl.adds.some(a=>a.x.n===x.n))continue;
      const ok=d=>d>=Math.max(TODAY+plLag(),x.w?x.wd:0)&&plays(x,d)&&pl.adds.filter(a=>a.from===d).length<perDay-(d===TODAY?usedDay:0);const d0=days.find(ok);if(d0==null)continue;
      if(st.open>0)push({drops:pl.drops,adds:[...pl.adds,{x,from:d0,to:end,spot:"open"+st.open}]},"open");
      for(const p of dropC){if(pl.drops[p.n]!=null||p.zs>=zs(x.n)+(x.sc?1.5:0))continue;const dd=(p.minD||0)>d0?days.find(d=>d>=p.minD&&ok(d)):d0;if(dd==null)continue;push({drops:{...pl.drops,[p.n]:dd},adds:[...pl.adds,{x,from:dd,to:end,spot:p.n}]},"drop",dropBar(p,dd));}
      pl.adds.forEach((a,i)=>days.forEach(d=>{if(a.to!==end||d<=a.from||!ok(d))return;push({drops:pl.drops,adds:[...pl.adds.map((b,j)=>j===i?{...b,to:d-1}:b),{x,from:d,to:end,spot:a.spot}]},"swap");}));}
    return out.sort((a,b)=>b.r.s-a.r.s).slice(0,4);};
  const sig=pl=>pl.adds.map(a=>a.x.n+"@"+a.from+"-"+a.to).sort().join("|");
  let beam,best;const search=()=>{beam=[{pl:{drops:{},adds:[]},r:b0,open:openN}];best=beam[0];
  for(let k=0;k<budget;k++){const pool=[],seen=new Set();beam.forEach(st=>kids(st).forEach(c=>{const s=sig(c.pl);if(!seen.has(s)){seen.add(s);pool.push(c);}}));
    if(!pool.length)break;pool.sort((a,b)=>b.r.s-a.r.s);beam=pool.slice(0,3);if(beam[0].r.s>best.r.s+1e-9)best=beam[0];}};
  search();
  // BUG-343 (Arp 2026-11-10: "there are no recommendations"): nothing clears the usual bar, so take any move that helps at all and say it's a small edge
  if(!best.pl.adds.length&&budget>0){minG=.0005;soft=true;search();if(!best.pl.adds.length)soft=false;}
  const plan=best.pl,cur=best.r;
  // the moves, with what each is worth on its own (plan without it)
  const without=a=>{const prev=plan.adds.find(b=>b!==a&&b.spot===a.spot&&b.to===a.from-1),next=plan.adds.find(b=>b!==a&&b.spot===a.spot&&b.from===a.to+1);
    const adds=plan.adds.filter(b=>b!==a&&b!==next).map(b=>b===prev?{...b,to:a.to}:b);if(next)adds.push(prev?{...next}:{...next});
    const drops={...plan.drops};if(!prev&&!next&&!String(a.spot).startsWith("open"))delete drops[a.spot];return evalPlan({drops,adds});};
  const moves=plan.adds.map(a=>{const g=days.filter(sp=>sp>=a.from&&sp<=a.to&&cur.use[sp].used.has(a.x.n));
    const prev=plan.adds.find(b=>b!==a&&b.spot===a.spot&&b.to===a.from-1),drop=prev?prev.x.n:String(a.spot).startsWith("open")?null:a.spot;
    let wo=null;try{wo=without(a);}catch(e){}const dc=wo?CATS.map(c=>({c,d:cur.pc[CATS.indexOf(c)]-wo.pc[CATS.indexOf(c)]})).filter(x=>x.d>=.04).sort((x,y)=>y.d-x.d):[];
    // BUG-337 (Arp 2026-11-10): the earliest day the move costs nothing: the player you drop doesn't start again before the pickup's first game
    let early=null;if(!a.x.w){let e=TODAY+plLag();if(drop){const ls=days.filter(sp=>sp<a.from&&cur.use[sp].used.has(drop)).pop();if(ls!=null)e=Math.max(e,ls+1);
      if(prev)e=Math.max(e,prev.from+1);const rg=regs.find(x=>x.n===drop);if(rg&&rg.minD)e=Math.max(e,rg.minD);}if(e<a.from)early=e;}
    return {a,x:a.x,from:a.from,to:a.to,games:g,drop,worth:wo?cur.exp-wo.exp:null,dc,early};}).filter(m=>m.games.length).sort((a,b)=>a.from-b.from||b.games.length-a.games.length);
  const pB=b0.pc,pA=cur.pc;
  const wp=tot=>{try{return winProb({now,fin:tot,done:false},{now:score(opp),fin:B,done:false});}catch(e){return null;}};
  // BUG-338 (Arp 2026-11-10: "build this information in so the manager can make the call"): for each move, the best other free agents
  // for the same spot and days, scored the same way (the rest of the plan unchanged), with the categories each one helps vs the pick
  const inPlan=new Set(plan.adds.map(a=>a.x.n));
  moves.forEach(m=>{const a=m.a,alts=[];
    // the spot opens on the move's earliest day (the player dropped has no start left before it), so an option can use those days too
    const lo=m.early!=null?m.early:a.from,pv=plan.adds.find(b=>b!==a&&b.spot===a.spot&&b.to===a.from-1);
    for(const y of fa){if(inPlan.has(y.n))continue;const f=days.find(d=>d>=lo&&d<=a.to&&d>=(y.w?y.wd:0)&&plays(y,d));if(f==null)continue;
      const fs=Math.min(f,a.from),dr=!pv&&plan.drops[a.spot]!=null&&fs<a.from?{...plan.drops,[a.spot]:fs}:plan.drops;
      const np={drops:dr,adds:plan.adds.map(b=>b===a?{...a,x:y,from:f}:pv&&b===pv&&f<a.from?{...b,to:f-1}:b)};if(!posOk(np))continue;
      const r=evalPlan(np),g=days.filter(sp=>sp>=f&&sp<=a.to&&r.use[sp].used.has(y.n));if(!g.length)continue;
      const dc=CATS.map((c,i)=>({c,d:r.pc[i]-pA[i]})).filter(x=>Math.abs(x.d)>=.03).sort((p,q)=>q.d-p.d);
      alts.push({x:y,from:f,games:g,d:r.exp-cur.exp,w:wp(r.tot),dc});}
    m.alts=alts.sort((p,q)=>q.d-p.d).slice(0,4);m.w=wp(cur.tot);});
  // BUG-414: a starter who might sit his next game, and what to do if he does: who comes off the bench, or the best free agent to add
  const risk=[];act.forEach(x=>{const d=days.find(sp=>plays(x,sp));if(d==null)return;const q=playInfo(x.n,d);if(q.p>=.85||(plan.drops[x.n]!=null&&d>=plan.drops[x.n])||!cur.use[d].used.has(x.n))return;
    const sit=evalPlan(plan,{n:x.n,d,f:0}),pl1=evalPlan(plan,{n:x.n,d,f:1}),cover=[...sit.use[d].used].filter(n=>!cur.use[d].used.has(n));let add=null,alt=null;
    if(!cover.length&&plan.adds.length<cap&&d>=TODAY+plLag()&&plan.adds.filter(a=>a.from===d).length<perDay-(d===TODAY?usedDay:0)){
      const openUsed=plan.adds.filter(a=>String(a.spot).startsWith("open")).length;let bs=.03;
      const spots=[...(openN>openUsed?[null]:[]),...dropC.filter(p=>p.n!==x.n&&plan.drops[p.n]==null&&(p.minD||0)<=d)];
      for(const y of fa){if(inPlan.has(y.n)||(y.w&&y.wd>d)||!plays(y,d)||playP(y.n,d)<.85)continue;
        for(const p of spots){if(p&&p.zs>=zs(y.n))continue;const np={drops:p?{...plan.drops,[p.n]:d}:plan.drops,adds:[...plan.adds,{x:y,from:d,to:end,spot:p?p.n:"open"+(openN-openUsed)}]};if(!posOk(np))continue;
          const g=evalPlan(np,{n:x.n,d,f:0}).s-sit.s;if(g>Math.max(bs,p?dropBar(p,d):0)){bs=g;add={x:y,drop:p?p.n:null,g};}}}}
    // nobody on the drop list fits: still name the best free agent with a game that day, the drop is the manager's call
    if(!cover.length&&!add&&plan.adds.length<cap&&d>=TODAY+plLag()){let bs=.03;for(const y of fa){if(inPlan.has(y.n)||(y.w&&y.wd>d)||!plays(y,d)||playP(y.n,d)<.85)continue;
      const g=evalPlan({drops:plan.drops,adds:[...plan.adds,{x:y,from:d,to:d,spot:"alt"}]},{n:x.n,d,f:0}).s-sit.s;if(g>bs){bs=g;alt={x:y,g};}}}
    risk.push({n:x.n,t:x.t,d,p:q.p,w:q.w,cost:Math.max(0,pl1.exp-sit.exp),cover,add,alt});});
  risk.sort((a,b)=>a.d-b.d||b.cost-a.cost);
  // BUG-419 (Arp 2026-12-30): what a drop costs next matchup: expected categories against that opponent with the roster this plan leaves,
  // compared with keeping the dropped player instead of whoever ends up in his spot
  const c0=WEEKS.findIndex(w=>days[0]>=w[1]&&days[0]<=w[2]),nw=c0>=0?WEEKS[c0+1]:null,O2=nw?opponentIn(T,nw[0]):0;
  if(nw&&O2&&TEAMS[O2]){const nd=[];for(let sp=nw[1];sp<=nw[2];sp++)nd.push(sp);const z0=new Array(K).fill(0);
    const wkLine=xs=>{const t=z0.slice();nd.forEach(sp=>dayLine(sp,xs.filter(x=>plays(x,sp))).tot.forEach((v,i)=>t[i]+=v));return {now:z0,fin:t};};
    const op=wkLine(dNowP(O2).filter(p=>slotOn(p,TODAY)!==13).map(p=>({n:p.n,t:p.t,el:(p.el&&p.el.length?p.el:(DIR[p.n]&&DIR[p.n].el)||[11]),pj:pjOf(p),z:zOfP(p)})));
    const eN=xs=>{const a=wkLine(xs);return sum(CATS.map(c=>typeof wpCat==="function"?wpCat(a,op,c):dLogit(val(a.fin,c),val(op.fin,c),c)));},gN=x=>nd.filter(sp=>plays(x,sp)).length;
    const F=[...act.filter(r=>plan.drops[r.n]==null),...plan.adds.filter(a=>a.to===end).map(a=>a.x)],e0=eN(F);
    moves.forEach(m=>{const p=act.find(r=>r.n===m.drop);if(!p)return;const y=plan.adds.find(a=>a.spot===p.n&&a.to===end);if(!y)return;
      m.nx={d:e0-eN([...F.filter(x=>x!==y.x),p]),p:p.n,y:y.x.n,gp:gN(p),gy:gN(y.x),opp:O2};});}
  // BUG-417 (Arp 2026-12-30): players coming off IR this matchup, and whose spot each one should take. Worked out on top of the plan, one after the other
  const irb=[];{let bp=plan,br=cur;const lag=TODAY+plLag(),open0=openN-plan.adds.filter(a=>String(a.spot).startsWith("open")).length;let openL=open0;const gone=new Set();
    irReturns(T).filter(q=>q.now||(q.first!=null&&q.first<=end)).forEach(q=>{const x=regs.find(r=>r.n===q.n);if(!x)return;const row={...q,p:null,f:null,best:null};irb.push(row);
      const f=days.find(d=>d>=Math.max(q.back,lag)&&plays(x,d));if(f==null)return;row.f=f;row.p=playP(x.n,f);row.g=days.filter(d=>d>=f&&plays(x,d)).length;
      const me={x,from:f,to:end,spot:"ir:"+x.n};let b=null;const tryO=(np,drop,own,kind)=>{if(!posOk(np))return;const r=evalPlan(np),g=r.s-br.s;if(!b||g>b.g)b={np,r,g,drop,own,kind,e:r.exp-br.exp};};
      if(openL>0)tryO({drops:bp.drops,adds:[...bp.adds,me]},null,true,"open");
      else{
        bp.adds.forEach(a=>{if(a.to===end&&a.from<f&&!String(a.spot).startsWith("ir:"))tryO({drops:bp.drops,adds:[...bp.adds.map(c=>c===a?{...c,to:f-1}:c),me]},a.x.n,true,"add");
          // or instead of a pickup planned for that day or later: the streamer before him leaves for this player
          if(a.to===end&&a.from>=f&&!String(a.spot).startsWith("ir:")){const pv=bp.adds.find(c=>c!==a&&c.spot===a.spot&&c.from<f&&c.to>=f-1);
            if(pv)tryO({drops:bp.drops,adds:[...bp.adds.filter(c=>c===pv||c.spot!==a.spot||c.to<pv.from).map(c=>c===pv?{...c,to:f-1}:c),me]},a.x.n,true,"skip");}});
        const take=p=>{if(gone.has(p.n)||f<(p.minD||0)||(bp.drops[p.n]!=null&&bp.drops[p.n]<f))return;const cut=bp.adds.filter(a=>a.spot===p.n);tryO({drops:{...bp.drops,[p.n]:f},adds:[...bp.adds.filter(a=>a.spot!==p.n),me]},p.n,dl.includes(p.n),cut.length?"instead":"drop");if(b&&b.drop===p.n)b.cut=cut.map(a=>a.x.n);};
        act.filter(p=>dl.includes(p.n)).forEach(take);
        // nobody you're willing to drop has a spot left, or it costs you: the weakest others too, never your best eight or a top-ranked star
        if(!b||b.g<-.05){const onL=b,oth=[];actZ.filter(p=>!dl.includes(p.n)&&!core.has(p.n)&&!(DIR[p.n]&&DIR[p.n].rk&&DIR[p.n].rk<=starRk)).forEach(p=>{b=null;take(p);if(b)oth.push({b,zs:p.zs});});
          // one week barely separates them, so take the weakest this season among those close to the best
          const top=Math.max(...oth.map(q=>q.b.g)),pk=oth.filter(q=>q.b.g>=top-.08).sort((p,q)=>p.zs-q.zs)[0];b=pk&&(!onL||pk.b.g>onL.g)?pk.b:onL;}}
      if(b){row.best={drop:b.drop,own:b.own,kind:b.kind,e:b.e,cut:b.cut||[]};
      // he has to come off IR, but nobody weaker can make room without costing you: he may be the one to drop
      if(q.now&&b.drop&&!(DIR[q.n]&&DIR[q.n].rk&&DIR[q.n].rk<=starRk)&&(b.e<=-.25||(b.e<=-.1&&zs(q.n)<zs(b.drop)))){row.self=true;return;}if(b.drop)gone.add(b.drop);bp=b.np;br=b.r;if(b.kind==="open")openL--;}});}
  return {irb,risk,B,opp,days,budget,cap,lim,mode,moves,b0,cur,pB,pA,strat,dl,dAuto,kept:dropC.filter(p=>p.rp&&!plan.drops[p.n]).map(p=>p.n),w0:wp(b0.tot),w1:wp(cur.tot),gain:cur.exp-b0.exp,games:moves.reduce((s,m)=>s+m.games.length,0),regs,plan,o,soft,
    // best free agents with games left, shown when no move helps at all
    top:fa.map(x=>({x,g:days.filter(sp=>sp>=Math.max(TODAY+plLag(),x.w?x.wd:0)&&plays(x,sp)).length})).filter(q=>q.g).slice(0,4)};}
// BUG-336 (Arp 2026-11-10): a player on waivers can't be added, only claimed. The claim clears at ESPN's 3 AM ET run
// after his waiver period, so he plays from that day (wvDay). Claim now to get him then; a later start means adding him once he clears.
const plActDay=m=>m.x.w?(m.from===m.x.wd?TODAY:Math.max(m.x.wd,plAddDay(m.from))):plAddDay(m.from);
const plWvTxt=m=>{const c=m.x.wc?fmtET(m.x.wc).replace(/^(\w+), \w+ \d+, /,"$1 "):"";return m.from===m.x.wd
  ?` · on waivers: claim now, it clears ${esc(c)} · plays from ${esc(m.from===TODAY?"today":dow(m.from))} if no team ahead of you in waiver order claims him`
  :` · on waivers until ${esc(c)}: add him once he clears · plays from ${esc(dow(m.from))}`;};
// earliest action day when it's earlier than the planned one (the move has to be in before that day's first tip-off)
const plEarly=m=>{if(m.early==null)return null;const e=plAddDay(m.early);return e<plActDay(m)?e:null;};
const plEarlyTxt=(m,ea,ad)=>` · make it ${ea===TODAY?"now":"from "+esc(dow(ea))} or any time up to ${esc(ad===TODAY?"today":dow(ad))} night: ${m.drop?`${esc(dashLast(m.drop))} doesn't start again before ${esc(dow(m.from))}`:"you lose nothing by adding him early"}, and nobody else can grab him first`;
// other options under a move (BUG-338): same spot, same days; the Add button pre-picks the same drop
const plAltHtml=(m,canAdd,dn)=>{if(!m.alts||!m.alts.length)return "";const why=m.dc.length?`${esc(dashLast(m.x.n))} is the pick because he helps ${m.dc.slice(0,3).map(x=>esc(x.c[0])).join(", ")} most.`:"";
  return `<details class="pl-alt"><summary>Other options <small class="muted">${m.alts.length} close behind</small></summary>${why?`<p class="dsm muted">${why} The difference is in expected categories won with the rest of the plan the same. Under 0.1 is close to a coin flip, so it's your call.</p>`:""}
    <table class="pl-at"><thead><tr><th>Player</th><th>Games</th><th>vs pick</th><th>Win</th><th>Categories vs pick</th><th></th></tr></thead><tbody>
    <tr class="pick"><td><b>${esc(dashLast(m.x.n))}</b> <small class="muted">${esc(m.x.t)} · pick</small></td><td class="num">${m.games.length} <small class="muted">${esc(m.games.map(sp=>dn(sp).slice(0,3)).join(" "))}</small></td><td class="num">–</td><td class="num">${m.w!=null?dPct(m.w)+"%":""}</td><td>${m.dc.slice(0,3).map(x=>`<i class="up">${esc(x.c[0])}</i>`).join("")}</td><td></td></tr>
    ${m.alts.map(a=>`<tr><td>${dashNm(a.x.n)} <small class="muted">${esc(a.x.t)}${a.x.w?" · waivers":""}</small></td><td class="num">${a.games.length} <small class="muted">${esc(a.games.map(sp=>dn(sp).slice(0,3)).join(" "))}</small></td><td class="num ${a.d>=0?"up":"dn"}">${a.d>=0?"+":"−"}${Math.abs(a.d).toFixed(2)}</td><td class="num">${a.w!=null?dPct(a.w)+"%":""}</td>
      <td>${a.dc.slice(0,3).map(x=>`<i class="${x.d>0?"up":"dn"}">${esc(x.c[0])} ${x.d>0?"+":"−"}${dPct(Math.abs(x.d))}</i>`).join("")}</td>
      <td>${canAdd&&!a.x.w?`<button class="btn sm" data-pladd="${esc(a.x.n)}"${m.drop?` data-pldrop="${esc(m.drop)}"`:""}>Add</button>`:""}</td></tr>`).join("")}</tbody></table></details>`;};
let DPL_BUSY=false;
dPlan=function(T,sync){const o=PLO(),k=T+":"+TODAY+":"+plLag()+":"+TXLOG.length+":"+(LIVE&&LIVE.at||0)+":"+(typeof REV!=="undefined"?REV:"")+":"+JSON.stringify(o);
  if(k===DPL_K)return DPL;if(!sync){if(!DPL_BUSY){DPL_BUSY=true;setTimeout(()=>{DPL_BUSY=false;try{DPL=dPlanBuild2(T,o);}catch(e){console.warn(e);DPL=null;}DPL_K=k;if(nav==="dash")dashDraw();},30);}return undefined;}
  DPL_K=k;try{DPL=dPlanBuild2(T,o);}catch(e){console.warn(e);DPL=null;}return DPL;};

DW.pl.desc="Plans every pickup for the rest of this matchup inside your pickup limit, looking several moves ahead: who to add, who to drop, when to swap streamers. Picks the categories to target or punt for you (you can change them), only drops players you say you're willing to drop, lets you skip players, and see who plays each day.";
// BUG-352 (Arp 2026-11-16: the card said 8-0-0 projected while the planner said 6.1, "explain the luck thing"): keep both numbers,
// and say why they differ: the record is who's ahead if everyone plays to projection, the planner's number counts each category
// by the chance of holding it, so close ones count less
function plWhy(r){try{if(!r.B)return "";const rec=h2h(r.b0.tot,r.B),cl=CATS.map((c,i)=>({c,p:r.pB[i]})).filter(x=>catLbl(x.p)[0]==="toss");
  return `<p class="dsm muted pl-why">ⓘ The matchup card's <b>${rec.join("-")} projected</b> counts who's ahead in each category if every player hits his projection. These numbers count each category by your chance of holding it, since players run hot and cold over a week${cl.length?`: ${cl.map(x=>`${esc(x.c[0])} ${dPct(x.p)}%`).join(", ")} ${cl.length>1?"are":"is"} close, so ${cl.length>1?"they count":"it counts"} for about half`:""}. Win % is the same on both.</p>`;}catch(e){return "";}}
DW.pl.view=function(w,T){const r=dPlan(T);if(r===undefined)return `<div class="pl-wait"><i></i><i></i><i></i><span>Planning your week…</span></div>`;
  if(!r)return dashEmpty("No matchup this week.");if(r.done)return dashEmpty("This matchup is over. The planner wakes up for the next one.");
  const o=r.o,ed=dCanEdit(T),on=dShort(r.opp),phone=PHONE(),dn=sp=>sp===TODAY?"Today":dow(sp),who=prefKey();
  const head=`<div class="pl-h"><div class="pl-ba"><span><small>No moves</small><b class="num">${dRound(r.pB.reduce((t,v)=>t+v,0)).toFixed(1)}</b><i>${r.w0!=null?dPct(r.w0)+"% win":""}</i></span><span class="pl-arr" aria-hidden="true">→</span><span class="pl-after"><small>With the plan</small><b class="num">${dRound(r.pA.reduce((t,v)=>t+v,0)).toFixed(1)}</b><i>${r.w1!=null?dPct(r.w1)+"% win":""}</i></span></div>
    <p class="pl-sum">${r.moves.length?`<b>${r.moves.length} pickup${r.moves.length>1?"s":""}, ${r.games} extra game${r.games>1?"s":""}</b> · expected categories won vs ${esc(on)} out of ${CATS.length}`:`Expected categories won vs ${esc(on)} out of ${CATS.length}`}</p></div>`;
  const headW=head;
  // 2.98 (BUG-399) folded the settings away; BUG-411 shows them open again. Only the how-it-works notes and who plays when fold
  const how=`<details class="pl-how"><summary>ⓘ How the planner works</summary><p class="dsm muted">A free agent plays the same day if you add him before the first tip-off. A player on waivers only counts from the day his claim clears. Each pickup only counts on days he has a game and fits an open spot. Looks several moves ahead.</p>${plWhy(r)}<p class="dsm muted">Tap a category: <b>★ target</b> counts it 1.5×, <b>✕ punt</b> ignores it. ✕ on a move skips that player and re-plans. The plan only drops players on your Willing to drop list; 🔒 on a move takes that player off it.${who?"":" Log in to keep your settings."}</p><p class="dsm muted">Day-to-day players count for part of a game, on both teams: probable 90%, questionable 50%, doubtful 20%, no word yet 60%, and more for the games after that. A player listed OUT counts from his expected return: 50% for the first game back, 75% after. These are rules of thumb. Next week compares your roster after the plan with keeping the player you drop, against next week's opponent.</p><p class="dsm muted">Plans from ESPN projections and today's roster. Make each move after that day's games so the player you drop still plays. Add opens the add sheet with the planned drop already picked.</p></details>`;
  // controls
  const sx=r.strat,nm=k=>sx.filter(x=>x.eff===k).map(x=>esc(x.c[0])),safe=sx.filter(x=>x.eff==="n"&&x.p>=.85).map(x=>esc(x.c[0]));
  const path=`<div class="pl-path"><b>Best path vs ${esc(on)}</b>${nm("t").length?`<span class="t">★ Target ${nm("t").join(", ")}</span>`:""}${safe.length?`<span class="s">✓ Safe ${safe.join(", ")}</span>`:""}${nm("p").length?`<span class="p">✕ Punt ${nm("p").join(", ")}</span>`:""}<small class="muted">${sx.some(x=>x.own)?"Your changes are marked; the rest is picked for you.":"Picked for you from where each category stands. Tap a category below to change it."}</small></div>`;
  const ctl=`<div class="pl-ctl"><div class="pl-row"><span class="pl-lab">Categories</span>${sx.map((x,i)=>`<button class="pl-cat ${x.eff==="n"?"":x.eff}${x.own?" own":""}" data-plc="${esc(x.c[0])}" title="${x.own?"Your choice":"Auto"} · tap: auto → target → punt → normal"><b>${esc(x.c[0])}</b><i class="num">${dPct(r.pA[i])}%</i>${x.eff==="t"?"<em>★</em>":x.eff==="p"?"<em>✕</em>":""}${x.own?"":`<u>auto</u>`}</button>`).join("")}</div>
    <div class="pl-row"><span class="pl-lab">Pickups</span><span class="pl-step"><button data-pln="-1" aria-label="Fewer pickups"${(o.n||r.cap)<=1?" disabled":""}>−</button><b class="num">${o.n?Math.min(o.n,r.cap):r.cap}</b><button data-pln="1" aria-label="More pickups"${(o.n||r.cap)>=r.cap?" disabled":""}>+</button></span><small class="muted">of ${r.cap} you can use</small>
      ${o.x.length||o.d||Object.keys(o.c).length||o.n?`<button class="pl-reset" data-plreset>Reset all</button>`:""}</div>
    ${(()=>{const dn2=new Set(r.dl),mine=r.regs.filter(x=>!x.ir&&!dn2.has(x.n)).sort((a,b)=>a.z-b.z);
      return `<div class="pl-row pl-keep"><span class="pl-lab">Willing to drop</span>${r.dl.map(n=>`<button class="pl-lock" data-plunk="${esc(n)}" title="Tap to keep him">${esc(dashLast(n))}${typeof plhList==="function"&&plhList().some(e=>e.dl&&e.a===n)?` <small class="pl-pk">planner pickup</small>`:""}${(()=>{const x=r.regs.find(q=>q.n===n);return x&&x.minD>TODAY+plLag()?` <small class="pl-pk">drop from ${esc(dow(plAddDay(x.minD)))}</small>`:"";})()} ✕</button>`).join("")||`<small class="muted">Nobody, so the plan only uses open spots.</small>`}${who&&mine.length?`<select class="pl-add" data-plk aria-label="Add a player you'd drop"><option value="">+ Add a player</option>${mine.map(x=>`<option value="${esc(x.n)}">${esc(x.n)}</option>`).join("")}</select>`:""}${r.dAuto&&r.dl.length?`<small class="muted pl-sg">suggested</small>`:""}</div>`;})()}
    ${o.x.length?`<div class="pl-row"><span class="pl-lab">Skipped</span>${o.x.map(n=>`<button class="pl-skip" data-plux="${esc(n)}" title="Bring back">${esc(dashLast(n))} ↺</button>`).join("")}</div>`:""}
</div>`;
  // BUG-417: who's coming off IR and the spot he needs
  const eTxt=e=>Math.abs(e)<.01?"about even this matchup":`${e>0?"adds":"costs"} ${Math.abs(e).toFixed(2)} of a category this matchup`;
  const irH=(r.irb||[]).length?`<div class="pl-risk pl-ir"><b>Coming off IR</b><ul>${r.irb.map(q=>{const b=q.best;
    const what=q.now?`no longer listed OUT, so he needs an active spot now${q.f!=null?` · first game ${esc(q.f===TODAY?"today":dow(q.f))}`:""}`:`due back ${esc(dow(q.back))}${q.f!=null?`, first game ${esc(dow(q.f))}`:""}`;
    const how2=q.f==null?"No game left this matchup, so any spot will do.":!b?"No spot fits. Every option breaks a roster rule or drops one of your best players.":q.self?`No swap helps: the best one (${esc(dashLast(b.drop))}) ${eTxt(b.e)}. He has to come off IR, so he may be the one to drop.`:!q.now&&b.e<=-.03?`Worth leaving on IR until next week: the best swap (${b.drop?esc(dashLast(b.drop)):"an open spot"}) ${eTxt(b.e)}.`:b.kind==="open"?`You have an open spot for him: ${eTxt(b.e)}.`
      :b.kind==="skip"?`Skip the ${esc(dashLast(b.drop))} pickup and give him that spot: ${eTxt(b.e)}.`:b.kind==="add"?`Give him the spot ${esc(dashLast(b.drop))} has by then: ${eTxt(b.e)}.`
      :`Drop ${dashNm(b.drop)}${b.cut.length?` and skip ${b.cut.map(n=>esc(dashLast(n))).join(", ")} in the plan`:""}: ${eTxt(b.e)}.${b.own?"":" He isn't on your Willing to drop list."}`;
    return `<li>${dFace(q.n,q.t,"sm")}<span><b>${dashNm(q.n)}</b> <small class="muted">${what}${q.p!=null&&q.p<.85?` · counted as ${dPct(q.p)}% of that game`:""}</small><small>${how2}</small></span></li>`;}).join("")}</ul>${r.irb.some(q=>q.now)?`<p class="dsm muted">ESPN can block your pickups while a player without OUT status sits in an IR slot.</p>`:""}</div>`:"";
  // BUG-414: starters who might sit, with the backup
  const riskH=(r.risk||[]).length?`<div class="pl-risk"><b>Might not play</b><ul>${r.risk.slice(0,5).map(q=>`<li>${dFace(q.n,q.t,"sm")}<span><b>${dashNm(q.n)}</b> <small class="muted">${esc(q.w)} ${esc(q.d===TODAY?"today":dow(q.d))} · counted as ${dPct(q.p)}% of a game</small><small>If he sits: ${q.cover.length?`${q.cover.map(n=>esc(dashLast(n))).join(", ")} can start from your bench`:q.add?`add ${dashNm(q.add.x.n)}${q.add.drop?` and drop ${esc(dashLast(q.add.drop))}`:""}${q.add.x.w?" (waiver claim)":""}${q.d===TODAY?" before the first tip-off":""}`:q.alt?`the best free agent playing ${q.d===TODAY?"today":esc(dow(q.d))} is ${dashNm(q.alt.x.n)}, but he'd need a spot from someone not on your Willing to drop list`:"no bench player or pickup clearly helps"}${q.cost>=.01?` <span class="muted">· playing or sitting is worth ${q.cost.toFixed(2)} of a category</span>`:""}</small></span></li>`).join("")}</ul></div>`:"";
  if(!r.moves.length)return headW+`<p class="dempty okc">✓ No pickup raises your expected categories with these settings${r.budget?"":", or you've used your pickups"}.</p>
    ${r.kept&&r.kept.length&&r.budget?`<p class="dsm muted">Keeps ${r.kept.map(n=>esc(dashLast(n))).join(", ")}: you picked ${r.kept.length>1?"them":"him"} up this matchup, and no swap is worth a clear gain (a quarter of a category or more).</p>`:""}
    ${r.budget&&r.top&&r.top.length?`<p class="dsm muted">Best free agents with games left, if you want one anyway. To let the planner use them, add more players to Willing to drop.</p><ol class="dqal">${r.top.map(q=>`<li>${dFace(q.x.n,q.x.t,"sm")}<span>${dashNm(q.x.n)}<small class="muted">${esc(q.x.t||"")} · ${q.g} game${q.g===1?"":"s"} left${q.x.w?` · on waivers${q.x.wc?", clears "+esc(fmtET(q.x.wc).replace(/^(\w+), \w+ \d+, /,"$1 ")):""}`:""}</small></span><span></span>${dAddBtn(q.x.n,T)}</li>`).join("")}</ol>`:""}`+irH+riskH+path+ctl+how;
  const flips=CATS.map((c,i)=>({c,a:r.pB[i],b:r.pA[i]})).filter(x=>Math.abs(x.b-x.a)>=.05);
  const cats=flips.length?`<div class="pl-cats">${flips.map(x=>`<span class="${x.a<.5&&x.b>=.5?"flip":""}"><b>${esc(x.c[0])}</b><i class="num">${dPct(x.a)}→${dPct(x.b)}%</i></span>`).join("")}</div>`:"";
  const softN=r.soft?`<p class="dsm muted">You're already in good shape this matchup, so these are small edges, not must-do moves.</p>`:"";
  const li=(m,i)=>{const ad=plActDay(m),ea=plEarly(m),today=ad===TODAY||ea===TODAY;
    const btn=ed&&today?(m.x.w?`<button class="btn sm" data-add="${esc(m.x.n)}">Claim</button>`:`<button class="btn sm" data-pladd="${esc(m.x.n)}"${m.drop?` data-pldrop="${esc(m.drop)}"`:""}>Add</button>`):today?"":`<small class="pl-when muted">${esc(dn(ad))}</small>`;
    return `<li style="--d:${i*80}ms"><span class="pl-day">${esc(m.x.w&&m.from===m.x.wd?"Claim now":ea!=null?(ea===TODAY?"Now":dn(ea))+"–"+dn(ad):dn(ad))}</span>${dFace(m.x.n,m.x.t,"sm")}<span class="pl-who"><b>${m.x.w&&m.from===m.x.wd?"Claim":"Add"} ${dashNm(m.x.n)}</b>${m.x.sc?` <i class="pl-sc" title="Found by searching for ${esc(m.x.sc)}, one of your target categories">for ${esc(m.x.sc)}</i>`:""}<small class="muted">${esc(m.x.t)}${m.drop?` · drop ${esc(dashLast(m.drop))}`:" · open roster spot"}${ea!=null?plEarlyTxt(m,ea,ad):""}${m.x.w?plWvTxt(m):m.from===TODAY?` · plays today if you add him before the first tip-off${plTipTxt()?` (${esc(plTipTxt())})`:""}`:` · plays from ${esc(dow(m.from))}`}${(()=>{const q=playInfo(m.x.n,m.games[0]);return q.p<.85?` · ${esc(q.w)}, counted as ${dPct(q.p)}% of a game`:"";})()}</small>
      ${m.dc.length||m.worth!=null?`<span class="pl-imp">${m.worth!=null?`<b class="num">+${Math.max(0,m.worth).toFixed(2)}</b>`:""}${m.dc.slice(0,4).map(x=>`<i>${esc(x.c[0])} +${dPct(x.d)}</i>`).join("")}</span>`:""}</span>
      <span class="pl-g" aria-label="${m.games.length} games">${r.days.map(sp=>`<i class="${m.games.includes(sp)?"on":sp>=m.from&&sp<=m.to&&gameOn(m.x.t,sp)?"no":""}" title="${esc(dn(sp))}"></i>`).join("")}<small>${m.games.length} g</small></span>
      ${btn}${m.nx?`<small class="pl-nx${m.nx.d<=-.1?" bad":""}">Next week: ${Math.abs(m.nx.d)<.03?"about even":`${m.nx.d>0?"+":"−"}${Math.abs(m.nx.d).toFixed(2)} of a category`} <span class="muted">· ${esc(dashLast(m.nx.p))} plays ${m.nx.gp}, ${esc(dashLast(m.nx.y))} plays ${m.nx.gy}, vs ${esc(dShort(m.nx.opp))}</span></small>`:""}${plAltHtml(m,ed&&today,dn)}<span class="pl-acts">${who&&m.drop&&r.regs.some(x=>x.n===m.drop)?`<button class="pl-x pl-kp" data-plk1="${esc(m.drop)}" aria-label="Keep ${esc(m.drop)}" title="Keep ${esc(dashLast(m.drop))}: take him off your drop list">🔒</button>`:""}${who?`<button class="pl-x" data-plx="${esc(m.x.n)}" aria-label="Skip ${esc(m.x.n)} and re-plan" title="Skip him">✕</button>`:""}</span></li>`;};
  // BUG-411 (Arp 2026-12-29: "i dont like how the settings are collapsed now and i gotta open them"): every move and the settings show open again
  const mv=`${softN}<ol class="pl-m">${r.moves.map(li).join("")}</ol>`;
  const rows=[...r.regs.map(x=>({x,k:"reg"})),...r.moves.map(m=>({x:m.x,k:"add",m}))];
  const cell=(row,sp)=>{const u=r.cur.use[sp];const n=row.x.n;
    if(row.k==="reg"){if(row.x.ir)return `<td class="ir" title="IR">IR</td>`;const gone=r.plan.drops[n]!=null&&sp>=r.plan.drops[n];if(gone)return `<td class="gone" title="Dropped">✕</td>`;
      if(!gameOn(row.x.t,sp))return `<td class="ng"></td>`;if(playP(n,sp)<=0)return `<td class="out" title="Out">OUT</td>`;return u.used.has(n)?(playP(n,sp)<.85?`<td class="st q" title="Might not play: counted as ${dPct(playP(n,sp))}% of a game">?</td>`:`<td class="st" title="Starts">●</td>`):`<td class="sit" title="Game, but no open spot">○</td>`;}
    const m=row.m;if(sp<m.from||sp>m.to)return `<td class="na"></td>`;if(!gameOn(row.x.t,sp))return `<td class="ng"></td>`;return u.used.has(n)?`<td class="st add" title="Starts">●</td>`:`<td class="sit" title="Game, but no open spot">○</td>`;};
  const filled=sp=>{const u=r.cur.use[sp];return `${LINEUP.length-u.free}/${LINEUP.length}`;};
  const grid=`<details class="pl-wg"><summary>Who plays when <small class="muted">● starts · ? might not play · ○ has a game but no open spot · ✕ dropped</small></summary><div class="pl-wgw"><table class="pl-tab"><thead><tr><th></th>${r.days.map(sp=>`<th class="${sp===TODAY?"tdy":""}">${esc(sp===TODAY?"Today":dow(sp).slice(0,3))}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(row=>`<tr class="${row.k}"><th>${row.k==="add"?'<i class="pl-new">+</i>':""}${row.k==="reg"&&r.dl.includes(row.x.n)?'<i class="pl-lk" title="Willing to drop">↓</i>':""}${esc(dashLast(row.x.n))}</th>${r.days.map(sp=>cell(row,sp)).join("")}</tr>`).join("")}</tbody>
    <tfoot><tr><th>Spots filled</th>${r.days.map(sp=>`<td class="num">${filled(sp)}</td>`).join("")}</tr></tfoot></table></div></details>`;
  return headW+cats+mv+irH+riskH+path+ctl+grid+how;};

// controls
document.addEventListener("click",e=>{if(nav!=="dash")return;let b;const o=PLO();
  if((b=e.target.closest("[data-plc]"))){e.stopPropagation();const c={...o.c},k=b.dataset.plc;c[k]=!c[k]?"t":c[k]==="t"?"p":c[k]==="p"?"n":undefined;if(!c[k])delete c[k];dPlanSave({...o,c});dashDraw();return;}
  if((b=e.target.closest("[data-pln]"))){e.stopPropagation();const cap=(DPL&&DPL.cap)||PL_MAX,n=Math.max(1,Math.min(cap,(o.n||cap)+(+b.dataset.pln)));dPlanSave({...o,n:n>=cap?0:n});dashDraw();return;}
  if((b=e.target.closest("[data-plx]"))){e.stopPropagation();dPlanSave({...o,x:[...new Set([...o.x,b.dataset.plx])]});dashDraw();return;}
  if((b=e.target.closest("[data-plux]"))){e.stopPropagation();dPlanSave({...o,x:o.x.filter(n=>n!==b.dataset.plux)});dashDraw();return;}
  if((b=e.target.closest("[data-plk1]"))){e.stopPropagation();dPlanSave({...o,d:((DPL&&DPL.dl)||[]).filter(n=>n!==b.dataset.plk1)});dashDraw();return;}
  if((b=e.target.closest("[data-plunk]"))){e.stopPropagation();dPlanSave({...o,d:((DPL&&DPL.dl)||[]).filter(n=>n!==b.dataset.plunk)});dashDraw();return;}
  if((b=e.target.closest("[data-plreset]"))){e.stopPropagation();dPlanSave(o.ad&&o.ad.length?{ad:o.ad}:{});dashDraw();return;}
  if((b=e.target.closest("[data-pladd]"))){e.stopPropagation();sheetAdd(b.dataset.pladd);const d=b.dataset.pldrop;if(d)setTimeout(()=>{const i=[...document.querySelectorAll('#sheetBody input[name="drop"]')].find(x=>x.value===d);if(i){i.checked=true;i.dispatchEvent(new Event("change",{bubbles:true}));i.closest("label")?.scrollIntoView({block:"nearest"});}},0);return;}
},true);
document.addEventListener("change",e=>{if(nav!=="dash")return;const k=e.target.closest("[data-plk]");if(k){if(k.value){const o=PLO();dPlanSave({...o,d:[...new Set([...((DPL&&DPL.dl)||[]),k.value])]});dashDraw();}return;}},true);

{const s=document.createElement("style");s.textContent=`
.pl-risk{margin:4px 0 14px;font-size:.86rem}.pl-risk ul{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:8px}.pl-risk li{display:flex;gap:10px;align-items:flex-start}.pl-risk li>span:last-child{min-width:0;line-height:1.4}.pl-risk li>span>small{font-size:.76rem}.pl-risk li>span>small:last-child{display:block}
.pl-tab td.st.q{color:#f59e0b;font-weight:800}
.pl-nx{grid-column:1/-1;font-size:.76rem}.pl-nx.bad{color:#d97706;font-weight:700}.pl-nx.bad .muted{font-weight:500}.pl-ir{padding:12px;border:1px solid var(--line);border-radius:14px}.pl-ir p{margin:8px 0 0}
.pl-who .or-tag,.pl-sc{align-self:flex-start;width:fit-content}.pl-sc{font-style:normal;font-size:.68rem;font-weight:700;padding:1px 7px;border-radius:99px;background:rgba(245,158,11,.16);color:#d97706}
.pl-pk{font-size:.65rem;opacity:.75;font-weight:600}
.pl-wait{display:flex;align-items:center;gap:6px;padding:24px 4px;color:var(--muted);font-size:.9rem}.pl-wait i{width:8px;height:8px;border-radius:50%;background:var(--accent);animation:plw 1s ease-in-out infinite}.pl-wait i:nth-child(2){animation-delay:.15s}.pl-wait i:nth-child(3){animation-delay:.3s}.pl-wait span{margin-left:6px}
@keyframes plw{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1)}}
.pl-ctl{margin:4px 0 14px;padding:12px;border-radius:14px;border:1px dashed var(--line);display:flex;flex-direction:column;gap:10px}
.pl-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.pl-lab{font-size:.66rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);min-width:78px}
.pl-cat{position:relative;display:inline-flex;gap:5px;align-items:center;font:inherit;font-size:.78rem;padding:5px 10px;border-radius:99px;border:1px solid var(--line);background:transparent;color:var(--ink);cursor:pointer}.pl-cat i{font-style:normal;color:var(--muted)}
.pl-cat.t{border-color:#f59e0b;background:rgba(245,158,11,.14)}.pl-cat.t em{color:#f59e0b}.pl-cat.p{opacity:.55;text-decoration:line-through}.pl-cat em{font-style:normal;font-weight:800}
.pl-step{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:99px;overflow:hidden}.pl-step button{font:inherit;width:30px;height:28px;border:0;background:transparent;color:var(--ink);cursor:pointer;font-size:1rem}.pl-step button:disabled{opacity:.3}.pl-step b{min-width:22px;text-align:center}
.pl-lock{font:inherit;font-size:.76rem;padding:4px 10px;border-radius:99px;border:1px solid color-mix(in srgb,var(--accent) 50%,var(--line));background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--ink);cursor:pointer}.pl-add{font:inherit;font-size:.76rem;padding:4px 8px;border-radius:99px;border:1px dashed var(--line);background:transparent;color:var(--muted);cursor:pointer;max-width:170px}.pl-add option{color:#111}.pl-path{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 12px;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--accent) 9%,transparent);border:1px solid color-mix(in srgb,var(--accent) 35%,var(--line));font-size:.84rem}.pl-path small{flex-basis:100%;font-size:.72rem}.pl-path span{font-weight:700}.pl-path .t{color:#f59e0b}.pl-path .s{color:#22c55e}.pl-path .p{color:#ef4444}
.pl-cat u{text-decoration:none;font-size:.56rem;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);opacity:.7}.pl-cat.own{box-shadow:inset 0 0 0 1px var(--ink)}.pl-sg{font-style:italic}
.pl-lk{font-style:normal;font-size:.7em;margin-right:3px}.pl-kp{font-size:.8rem}
.pl-tog{display:inline-flex;align-items:center;gap:6px;margin-left:10px;font-size:.84rem;cursor:pointer}.pl-reset,.pl-skip{font:inherit;font-size:.76rem;padding:4px 10px;border-radius:99px;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer}.pl-reset{margin-left:auto}
.pl-hint{margin:0}
.pl-imp{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.pl-imp b{font-size:.74rem;color:#22c55e;margin-right:2px}.pl-imp i{font-style:normal;font-size:.68rem;padding:1px 6px;border-radius:6px;background:rgba(34,197,94,.12);color:#22c55e;font-weight:700}
.pl-m li{grid-template-columns:62px 30px minmax(0,1fr) auto auto auto}
.pl-alt{grid-column:1/-1;margin-top:2px}.pl-alt summary{cursor:pointer;font-size:.78rem;font-weight:700;color:var(--accent)}.pl-alt summary small{font-weight:500;margin-left:6px}.pl-alt p{margin:6px 0}
.pl-at{width:100%;border-collapse:collapse;font-size:.78rem;margin-top:6px}.pl-at th{text-align:left;font-size:.62rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted);font-weight:800;padding:4px 6px}.pl-at td{padding:5px 6px;border-top:1px solid var(--line);vertical-align:middle}
.pl-at tr.pick td{background:color-mix(in srgb,#22c55e 8%,transparent)}.pl-at .up{color:#22c55e}.pl-at .dn{color:#ef4444}.pl-at td i{font-style:normal;font-size:.68rem;font-weight:700;margin-right:6px;white-space:nowrap}.pl-at td small{font-size:.66rem}
@media (max-width:760px){.pl-at th:nth-child(4),.pl-at td:nth-child(4){display:none}.pl-at td small.muted{display:block}}
.pl-acts{display:flex;gap:6px}.pl-acts:empty{display:none}.pl-x{font:inherit;width:28px;height:28px;border-radius:50%;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer}.pl-x:hover{color:#ef4444;border-color:#ef4444}
.pl-wg{margin:6px 0 10px;border:1px solid var(--line);border-radius:14px;padding:10px 12px}.pl-wg summary{cursor:pointer;font-weight:700;font-size:.9rem}.pl-wg summary small{font-weight:500;margin-left:8px}
.pl-wgw{overflow-x:auto;margin-top:10px}.pl-tab{border-collapse:separate;border-spacing:3px;width:100%;font-size:.8rem}
.pl-tab th{text-align:left;font-weight:600;white-space:nowrap;padding:2px 8px 2px 0;color:var(--ink)}.pl-tab thead th{text-align:center;font-size:.68rem;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}.pl-tab thead th.tdy{color:var(--accent)}
.pl-tab td{text-align:center;height:26px;min-width:34px;border-radius:7px;background:color-mix(in srgb,var(--muted) 8%,transparent);font-size:.8rem}
.pl-tab td.st{background:color-mix(in srgb,var(--accent) 26%,transparent);color:var(--accent)}.pl-tab td.st.add{background:rgba(34,197,94,.22);color:#22c55e;box-shadow:0 0 10px -3px #22c55e}
.pl-tab td.sit{color:#f59e0b;background:rgba(245,158,11,.10)}.pl-tab td.gone{color:#ef4444;background:rgba(239,68,68,.10)}.pl-tab td.ir,.pl-tab td.out{font-size:.6rem;font-weight:800;color:#ef4444}.pl-tab td.na{background:transparent}
.pl-tab tr.add th{color:#22c55e}.pl-new{font-style:normal;font-weight:800;margin-right:4px}.pl-tab tfoot th{font-size:.7rem;color:var(--muted);text-transform:uppercase}.pl-tab tfoot td{background:transparent;font-weight:800;font-size:.75rem}
@media (max-width:760px){.pl-m li{grid-template-columns:28px minmax(0,1fr) auto auto}.pl-day{grid-column:1/5}.pl-g{grid-column:2/3}.pl-m li .btn{grid-column:3;grid-row:2/4;align-self:center}.pl-acts{grid-column:4;grid-row:2/4;align-self:center;flex-direction:column}.pl-lab{min-width:100%}.pl-tog{margin-left:0}}
@media (prefers-reduced-motion:reduce){.pl-wait i{animation:none}}
`;document.head.appendChild(s);}
