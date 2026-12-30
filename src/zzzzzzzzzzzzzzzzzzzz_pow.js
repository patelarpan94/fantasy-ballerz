/* ============================================================================
   3.09 (BUG-436..438) Analytics › Playoff chances: why a team's playoff chances went up or down
   (Arp 2026-12-30: "can we make a tool that would show why someones playoffs chances decreased?").
   Each week's starting point is played out the same way as the Playoff chances tile: the rest of the
   regular season 2,000 times, category by category, from the standings and each roster's strength that
   morning. Every point uses the same coin flips (one seeded random block for the whole season), so the
   only things that move a team's chance between two points are what really changed:
     - each matchup's result that week (or, during the week, how it's going so far)
     - each team's roster strength (pickups, drops, trades, injuries, players coming back)
   Each change gets its share of the move by switching it on by itself, once going forward from the
   start of the week and once going back from the end, and averaging the two. The shares add up to the
   whole move. The tile now uses this engine too, so its number is the "now" number here.
   The engine (PW ENGINE block) has no DOM and is tested on its own (tools/test_pow.js).
   ============================================================================ */

/* ---- PW ENGINE ---- */
// X is the data the engine reads, so tests can hand it a made-up league:
//   ids, P (playoff spots), NC (categories), reg (regular-season weeks), most (one win per matchup),
//   pairs(n) [[A,B]], done(n), res(n,A,B) [w,l,t] from A's side, wrec([w,l,t]) record it adds,
//   day(k) the morning point k stands for (day(0) = now), tot(T,n,day) a roster's projected totals for week n
//   as known that morning, cp(totA,totB,i) chance A wins category i, live(A,B) category chances for the matchup
//   in progress (or null), cw the week in progress (0 when none), over (season done), tau (see PW_TAU)
// PW_TAU: how far off a team's projection can be for the rest of the season, in log-odds per category
// (1.0 is about 8% of a team's weekly totals). Each run gives every team its own luck for the whole season
// (injuries, slumps, pickups that hit: Accuracy found about 10 player-games a week come from players added
// after the first morning), so a team projected a bit weaker isn't beaten in every simulated week. Tried on the
// real league Dec 30: 0.4 still swung AK' from 92% to 14% in week 2 on early-season form; 1.0 gives 76% to 35%.
const PW_TAU=1;
function pwRng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
const pwLg=p=>{const q=Math.min(1-1e-9,Math.max(1e-9,p));return Math.log(q/(1-q));};
// one block of coin flips for every category of every matchup of the season (kept as log-odds, so a flip is
// won when it's under the category's log-odds), each team's season luck per run, and a tie-break draw per team
function pwDice(X,N,seed){const r=pwRng(seed||20261230),slot={};let G=0;
  for(let n=1;n<=X.reg;n++)(X.pairs(n)||[]).forEach((p,j)=>{slot[n+":"+j]=G++;});
  const K=X.ids.length,U=new Float32Array(N*G*X.NC);for(let i=0;i<U.length;i++)U[i]=pwLg(r());
  const Z=new Float32Array(N*K);for(let i=0;i<Z.length;i++){const u=Math.max(1e-12,r()),v=r();Z[i]=Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
  const TB=new Float32Array(N*K);for(let i=0;i<TB.length;i++)TB[i]=r();
  return {N,G,U,Z,TB,slot};}
// chance to win the matchup from category chances (a tie counts half)
function pwWin(ps){let d={0:1};ps.forEach(p=>{const n={};for(const k in d){n[+k+1]=(n[+k+1]||0)+d[k]*p;n[+k-1]=(n[+k-1]||0)+d[k]*(1-p);}d=n;});
  let w=0;for(const k in d)w+=+k>0?d[k]:+k===0?d[k]/2:0;return w;}
const pwPs=(X,A,B)=>{const o=[];for(let i=0;i<X.NC;i++)o.push(X.cp(A,B,i));return o;};
// records before week k
function pwRec(X,k){const rec={};X.ids.forEach(x=>rec[x]=[0,0,0]);
  for(let n=1;n<k&&n<=X.reg;n++){if(!X.done(n))break;(X.pairs(n)||[]).forEach(([a,b])=>{const r=X.wrec(X.res(n,a,b));for(let i=0;i<3;i++){rec[a][i]+=r[i];rec[b][i]+=r[i===2?2:1-i];}});}
  return rec;}
// the season from the morning of week k, with some of week k's changes switched on:
//   M = matchups of week k that use their end state (result, or how it's going), S = teams whose later weeks
//   use what was known at the end. e0/e1 = the two ends: {day, live (week k in progress at e1)}
function pwBuild(X,k,e0,e1,M,S){const rec=pwRec(X,k),games=[];
  for(let n=k;n<=X.reg;n++)(X.pairs(n)||[]).forEach(([a,b],j)=>{const g={s:n+":"+j,a,b};
    if(n===k&&M.has(j)){const lv=e1.live?X.live(a,b):null;
      if(lv){g.L=lv.map(pwLg);g.sh=false;}else if(e1.live){g.L=pwPs(X,X.tot(a,n,e1.day),X.tot(b,n,e1.day)).map(pwLg);g.sh=true;}else g.fix=X.wrec(X.res(n,a,b));}
    else{const da=n===k||!S.has(a)?e0.day:e1.day,db=n===k||!S.has(b)?e0.day:e1.day;g.L=pwPs(X,X.tot(a,n,da),X.tot(b,n,db)).map(pwLg);g.sh=true;}
    games.push(g);});
  return {rec,games};}
// play it out N times: each team's chance to make it, to finish 1st, and of each finishing spot
function pwSim(X,D,st){const ids=X.ids,K=ids.length,ix={};ids.forEach((x,i)=>ix[x]=i);const NC=X.NC,N=D.N,P=Math.min(X.P,K),tau=X.tau==null?PW_TAU:X.tau;
  const made=new Float64Array(K),top=new Float64Array(K),seed=ids.map(()=>new Float64Array(K));
  const b0=ids.map(x=>(st.rec[x]||[0,0,0]).slice());
  const rnd=[];st.games.forEach(g=>{const a=ix[g.a],b=ix[g.b];if(a==null||b==null)return;
    if(g.fix){const r=g.fix;b0[a][0]+=r[0];b0[a][1]+=r[1];b0[a][2]+=r[2];b0[b][0]+=r[1];b0[b][1]+=r[0];b0[b][2]+=r[2];}
    else rnd.push({a,b,o:D.slot[g.s]*NC,L:g.L,sh:g.sh});});
  const w=new Float64Array(K),l=new Float64Array(K),t=new Float64Array(K),o=ids.map((x,i)=>i),key=new Float64Array(K),tb=new Float64Array(K),z=new Float64Array(K);
  for(let s=0;s<N;s++){for(let i=0;i<K;i++){w[i]=b0[i][0];l[i]=b0[i][1];t[i]=b0[i][2];tb[i]=D.TB[s*K+i];z[i]=D.Z[s*K+i]*tau;}
    const off=s*D.G*NC;
    for(const g of rnd){let wi=0,lo=0;const sh=g.sh?z[g.a]-z[g.b]:0;for(let c=0;c<NC;c++){if(D.U[off+g.o+c]<g.L[c]+sh)wi++;else lo++;}
      if(X.most){if(wi>lo){w[g.a]++;l[g.b]++;}else if(wi<lo){l[g.a]++;w[g.b]++;}else{t[g.a]++;t[g.b]++;}}
      else{w[g.a]+=wi;l[g.a]+=lo;w[g.b]+=lo;l[g.b]+=wi;}}
    for(let i=0;i<K;i++){const gp=w[i]+l[i]+t[i];key[i]=gp?(w[i]+t[i]/2)/gp:0;}
    o.sort((x,y)=>key[y]-key[x]||w[y]-w[x]||tb[y]-tb[x]);
    for(let r=0;r<K;r++){const i=o[r];seed[i][r]++;if(r<P)made[i]++;if(!r)top[i]++;}}
  const p={},t1={},sd={};ids.forEach((x,i)=>{p[x]=made[i]/N;t1[x]=top[i]/N;sd[x]=Array.from(seed[i],v=>v/N);});
  return {p,t:t1,seed:sd};}
// the points of the season: the morning each week started, plus now when a week is in progress
function pwPoints(X){const out=[];const last=X.over?X.reg+1:X.cw||1;
  for(let k=1;k<=last;k++){if(k>1&&!X.done(k-1))break;out.push({k,day:X.day(k),now:false});}
  if(!X.over&&X.cw&&out.length&&out[out.length-1].k===X.cw)out.push({k:X.cw,day:X.day(0),now:true});
  return out;}
const pwEnds=(X,k)=>{const live=!X.done(k);return {live,e0:{day:X.day(k)},e1:live?{day:X.day(0),live:true}:{day:X.day(k+1<=X.reg?k+1:0)}};};
// one point's chances: the morning of week k with nothing from week k switched on, or now (all of week k so far)
function pwAt(X,D,pt){const pr=X.pairs(pt.k)||[];
  if(pt.now){const E=pwEnds(X,pt.k);return pwSim(X,D,pwBuild(X,pt.k,E.e0,E.e1,new Set(pr.map((x,j)=>j)),new Set(X.ids)));}
  return pwSim(X,D,pwBuild(X,pt.k,{day:pt.day},{day:pt.day},new Set(),new Set()));}
// does anything this team's later weeks use differ between the two mornings?
function pwMoved(X,t,k,d0,d1){for(let n=k+1;n<=X.reg;n++){const a=X.tot(t,n,d0),b=X.tot(t,n,d1);for(let i=0;i<a.length;i++)if(Math.abs((+a[i]||0)-(+b[i]||0))>1e-6)return true;}return false;}
// why chances moved over week k: from its first morning to the next week's (or to now)
function pwWhy(X,D,k){const pr=X.pairs(k)||[],{live,e0,e1}=pwEnds(X,k);
  const fs=pr.map(([a,b],j)=>({kind:"m",j,a,b}));
  X.ids.forEach(t=>{if(pwMoved(X,t,k,e0.day,e1.day))fs.push({kind:"s",t});});
  const M=new Set(),S=new Set(),ev=()=>pwSim(X,D,pwBuild(X,k,e0,e1,M,S)).p,on=f=>f.kind==="m"?M.add(f.j):S.add(f.t),off=f=>f.kind==="m"?M.delete(f.j):S.delete(f.t);
  const d=fs.map(()=>({}));const add=(i,a,b)=>X.ids.forEach(x=>d[i][x]=(d[i][x]||0)+(a[x]-b[x])/2);
  const p0=ev();let prev=p0;fs.forEach((f,i)=>{on(f);const c=ev();add(i,c,prev);prev=c;});const p1=prev;
  fs.forEach((f,i)=>{off(f);const c=ev();add(i,prev,c);prev=c;});
  return {k,live,e0,e1,p0,p1,rec0:pwRec(X,k),rec1:live?pwRec(X,k):pwRec(X,k+1),fs:fs.map((f,i)=>({...f,d:d[i]}))};}
/* ---- END PW ENGINE ---- */

/* ---- the league as the engine sees it ---- */
// A player's per-game line as known the morning of day d: ESPN's projection blended with his season so far
// before that day (season counts more as games pile up; Accuracy found season-so-far the better predictor).
// Today the injury report says who's out and until when; earlier days don't have one saved, so a player who
// missed his NBA team's last two games counts as out for that week (same rule as Accuracy).
const PW_OUTX={game:(t,sp)=>!!gameOn(t,sp),hasDay:sp=>!!STATS[sp]};
const PW_BLEND=10;   // pj weight 10/(10+games), as the Accuracy backtest found best
function pwPG(p,d){const pj=pgLine(p.pj);let ss=null,g=0;const ls=DAYLINES[p.n]||{};for(const k in ls){if(+k<d&&acPlayed(ls[k]))g++;}
  if(g>=3)ss=acSeasonPG(ls,d);if(pj&&ss){const w=g/(g+PW_BLEND);return pj.map((v,i)=>v*(1-w)+(+ss[i]||0)*w);}
  return ss||pj||(()=>{const r=Object.entries(ls).filter(([sp])=>+sp<d&&+sp>=d-30).map(([,l])=>l);if(!r.length)return null;const t=lineSum(r);return t.map(v=>v/r.length);})();}
let PW_SC={},PW_TC={},PW_NS=10;
function pwRoster(T,d){const kk=T+":"+d;if(PW_SC[kk])return PW_SC[kk];const now=d>=TODAY,own=now?new Set(rosterNow(T)):null,rows=[];
  (TEAMS[T]?TEAMS[T].P:[]).forEach(p=>{const on=now?own.has(p.n):p.sl&&p.sl[d]!=null;if(!on)return;
    let back=null,src="";try{if(now){if(INJ[p.n]==="OUT"){const ij=injOf(p.n)||{};back=(ij.r&&typeof spOf==="function"?spOf(ij.r):null)||Infinity;}}
      else{const sv=pwInjOn(d);if(sv){src="saved";if(p.n in sv)back=sv[p.n]||Infinity;}else if(acOut(PW_OUTX,p,d))back=d+7;}}catch(e){}
    const pg=pwPG(p,d);rows.push({p,n:p.n,t:p.t,pg,z:pg?zOf(pg):-3,back,src,out:back!=null&&back>d});});
  rows.sort((a,b)=>b.z-a.z);const ok=rows.filter(r=>!r.out&&r.pg),top=new Set(ok.slice(0,PW_NS).map(r=>r.n));rows.forEach(r=>r.top=top.has(r.n));
  return PW_SC[kk]=rows;}
// a roster's category totals for week n as known on day d: each day, the best healthy players with a game fill
// the starting spots (the Season win plan's way)
// 3.11: plus the pickups a team usually makes. Each week it streams about pkuRate(T) games (its own habit this
// season mixed with the league's, from 3.10) into starting spots its roster leaves open that week, at the
// line of a typical free agent (PW_REPL). Only weeks after the one the point stands in, and never more games than
// it has open spots.
let PW_REPL=null;
function pwRepl(){if(PW_REPL)return PW_REPL;const xs=[];try{Object.values(DIR).forEach(D=>{if(ownerNow(D.n))return;const pg=pwPG({n:D.n,pj:D.pj},TODAY);if(pg)xs.push({pg,z:zOf(pg)});});}catch(e){}
  xs.sort((a,b)=>b.z-a.z);const top=xs.slice(5,35),t=new Array(11).fill(0);top.forEach(x=>x.pg.forEach((v,i)=>{if(i<11)t[i]+=(+v||0)/top.length;}));
  return PW_REPL=top.length?t:null;}
const pwRate=T=>{try{return typeof pkuRate==="function"?Math.max(0,+pkuRate(T)||0):0;}catch(e){return 0;}};
function pwTot(T,n,d){const kk=T+":"+n+":"+d;if(PW_TC[kk])return PW_TC[kk];const rs=pwRoster(T,d).filter(r=>r.pg),tot=new Array(11).fill(0);let open=0;
  weekDaysAll(n).forEach(sp=>{if(sp<d)return;let k=0;for(const x of rs){if(k>=PW_NS)break;if(!gameOn(x.t,sp))continue;const f=pwPlay(x,sp,d);if(!(f>0))continue;k++;for(let i=0;i<11;i++)tot[i]+=(+x.pg[i]||0)*f;}open+=Math.max(0,PW_NS-k);});
  const rp=pwRepl(),c=CAL[n-1];if(rp&&c&&c[1]>d){const g=Math.min(pwRate(T),open);for(let i=0;i<11;i++)tot[i]+=rp[i]*g;}
  return PW_TC[kk]=tot;}
// chance he plays on day sp, as known on day d. Today: the matchup card's own rule (playP: OUT players from their
// return date, 50% the first game back and 75% that week; day-to-day players by ESPN's note). Earlier days: the same
// return rule from that morning's saved injury report, else the two-missed-games guess.
function pwPlay(x,sp,d){if(d>=TODAY){try{return playP(x.n,sp);}catch(e){return x.back!=null&&sp<x.back?0:1;}}
  if(x.back==null)return 1;if(sp<x.back)return 0;if(!isFinite(x.back))return 0;let f=x.back;while(f<sp&&!gameOn(x.t,f))f++;return sp<=f?.5:sp<=d+6?.75:1;}
// ---- each morning's injury report, saved so later points know who was out and until when (3.11) ----
// pwinj/<season>_d<day> {sp, at, o:{name: return day or 0 (no date)}} for every rostered player listed OUT.
// Any logged-in app saves it once a day; new collections pass the server's default rule, no server change.
const PWI={u:null,season:null,d:{}};
function pwInjOn(d){const x=PWI.d[d];return x&&x.o?x.o:null;}
// (a season reload empties UNSUB, so watch again whenever ours is gone from it)
function pwInjWatch(){if(!SEASON||(PWI.u&&PWI.season===SEASON&&UNSUB.includes(PWI.u)))return;PWI.season=SEASON;if(PWI.u)PWI.d={};
  try{PWI.u=Store.watch("pwinj",SEASON,docs=>{const m={};(docs||[]).forEach(x=>{if(x&&x.sp!=null)m[x.sp]=x;});PWI.d=m;PW_C=null;
    if(nav==="analytics"&&SUB.analytics==="pow")renderRosters();});UNSUB.push(PWI.u);}catch(e){PWI.u=null;}}
function pwInjDoc(){const o={};Object.keys(TEAMS).forEach(T=>rosterNow(+T).forEach(n=>{if(INJ[n]!=="OUT")return;let b=0;try{b=outBack(n)||0;}catch(e){}o[n]=b;}));
  return {season:SEASON,sp:TODAY,at:Date.now(),o};}
async function pwInjSave(){try{if(!L||!SEASON||!SESSION||!(SESSION.s||SESSION.h)||Store.local||!Object.keys(TEAMS).length||!NBA||!NBA.injd)return;
  const id=`${SEASON}_d${TODAY}`,k="dfPwInj_"+id;if(localStorage.getItem(k))return;localStorage.setItem(k,"1");
  const old=await Store.get("pwinj",id);if(old)return;await Store.set("pwinj",id,pwInjDoc());}catch(e){console.warn("injury save",e);}}
{const _rb=rebuild;let t=null;rebuild=function(){const r=_rb.apply(this,arguments);try{pwInjWatch();clearTimeout(t);t=setTimeout(pwInjSave,25e3);}catch(e){}return r;};}
// the category chances the matchup card shows for the week in progress
function pwLiveOf(n){const sv=DAYS;let out={};const c=CAL[n-1];if(!c)return out;
  try{DAYS=[];for(let sp=c[1];sp<=c[2];sp++)DAYS.push(sp);
    (W[n]||[]).forEach(([a,b])=>{try{const A=fcProj(a),B=fcProj(b);out[a+":"+b]={ps:CATS.map(x=>catP(A,B,x)),A,B};}catch(e){}});}
  finally{DAYS=sv;}return out;}
function pwCtx(){const ids=Object.keys(TEAMS).map(Number).filter(x=>TEAMS[x].P.length),set=new Set(ids),reg=regWeeks(),cw=dCurWk(),over=weekDone(reg);
  const cwk=cw&&cw<=reg&&!weekDone(cw)?cw:0,LV=cwk?pwLiveOf(cwk):{};try{PW_NS=dSlots();}catch(e){PW_NS=10;}
  return {ids,P:Math.min(+L.playoffTeams||4,ids.length),NC:CATS.length,reg,most:L.format==="most",cw:cwk,over,
    pairs:n=>(W[n]||[]).filter(([a,b])=>set.has(+a)&&set.has(+b)),done:n=>weekDone(n),res:(n,a,b)=>h2h(wt(a,n),wt(b,n)),wrec:r=>weekRec(r),
    // day 0 = now; a week that hasn't started yet stands for now too
    day:k=>{if(!k)return TODAY;const c=CAL[k-1];return c?Math.min(c[1],TODAY):TODAY;},
    tot:pwTot,cp:(A,B,i)=>{const c=CATS[i];return dLogit(val(A,c),val(B,c),c);},live:(a,b)=>(LV[a+":"+b]||{}).ps||null,LV};}
let PW_C=null;
function pwData(){const key=[TODAY,TXLOG.length,Object.keys(STATS||{}).length,Object.keys(TEAMS).length,L&&L.season,(NBA&&NBA.at)||0,Object.keys(PWI.d).length].join("|");
  if(PW_C&&PW_C.key===key)return PW_C;PW_SC={};PW_TC={};PW_REPL=null;
  const X=pwCtx();if(X.ids.length<2||!X.reg){PW_C={key,X:null};return PW_C;}
  const D=pwDice(X,2000),pts=pwPoints(X),at=pts.map(pt=>pwAt(X,D,pt));
  return PW_C={key,X,D,pts,at,why:{}};}
function pwWhyOf(k){const C=pwData();if(!C.X)return null;if(!C.why[k])C.why[k]=pwWhy(C.X,C.D,k);return C.why[k];}

// the Playoff chances tile, the Season win plan, the Claude feed and the morning save read this: the "now" point
dPlayoffOdds=function(){const C=pwData();if(!C.X||!C.at.length)return null;const X=C.X,r=C.at[C.at.length-1];
  const rows=X.ids.map(x=>({id:x,p:r.p[x],t:r.t[x],seed:r.seed[x],avg:r.seed[x].reduce((s,v,i)=>s+v*(i+1),0)})).sort((a,b)=>b.p-a.p||a.avg-b.avg);
  let left=0;for(let n=1;n<=X.reg;n++)if(!weekDone(n))left++;return {rows,P:X.P,left,reg:X.reg,cw:dCurWk()};};
// the Season win plan keeps its week-by-week must-win math but shows the same playoff chance as the tile
{const _sp=dSeasonPlan;dSeasonPlan=function(T){const r=_sp.apply(this,arguments);try{const o=dPlayoffOdds(),m=o&&o.rows.find(x=>x.id===T);
  if(r&&m){r.odds=m.p;r.best=m.seed.indexOf(Math.max(...m.seed))+1;}}catch(e){}return r;};}

/* ---- the screen ---- */
const POWS={t:0,k:0};try{Object.assign(POWS,JSON.parse(localStorage.getItem("dfPow")||"{}"));}catch(e){}
const savePW=()=>{try{localStorage.setItem("dfPow",JSON.stringify({t:POWS.t,k:POWS.k}));}catch(e){}};
const pwPct=v=>v==null?"–":v>=.995&&v<1?">99":v<=.005&&v>0?"<1":String(Math.round(v*100));
const pwPts=v=>{const r=Math.round(v*100);return r===0?(v>0?"+<1":v<0?"−<1":"0"):(r>0?"+":"−")+Math.abs(r);};
const pwNm=(id,me)=>id===me?"You":esc(TEAMS[id]?TEAMS[id].name:"Team "+id);
function pwRange(k){const c=CAL[k-1];if(!c)return "";try{return `${fmtDay(c[1])} – ${fmtDay(c[2])}`;}catch(e){return "";}}
// what changed on a roster between two mornings, biggest first
function pwRosterDiff(T,d0,d1){const A={},B={};pwRoster(T,d0).forEach(r=>A[r.n]=r);pwRoster(T,d1).forEach(r=>B[r.n]=r);
  const out=[],cnt=r=>r&&r.top&&!r.out?r.z:0;new Set([...Object.keys(A),...Object.keys(B)]).forEach(n=>{const x=A[n],y=B[n],dv=cnt(y)-cnt(x);
    let w;if(!x)w="added";else if(!y)w=x.out?"dropped (was out)":"dropped";else if(x.out&&y.out&&x.back!==y.back&&(x.src||d0>=TODAY)&&(y.src||d1>=TODAY))w=(y.back>x.back?"return pushed back":"return moved up")+(isFinite(y.back)&&y.back<=SEASON_END?` to ${fmtDay(y.back)}`:" (no date now)");
    else if(y.out&&!x.out)w="now out"+(isFinite(y.back)&&y.back<=SEASON_END&&d1>=TODAY?`, back ${fmtDay(y.back)}`:d1>=TODAY?", no return date":"");else if(x.out&&!y.out)w="back from injury";
    else if(Math.abs(dv)<.05)return;else w=y.top&&!x.top?"into the top 10":x.top&&!y.top?"out of the top 10":dv>0?"playing better":"playing worse";
    if(Math.abs(dv)<.05&&(w==="added"||w==="dropped"))w+=", bench";out.push({n,w,dv});});
  return out.sort((p,q)=>Math.abs(q.dv)-Math.abs(p.dv));}
function pwFactorText(f,W0,T){const C=pwData(),X=C.X,k=W0.k,me=myTeamNum();
  if(f.kind==="m"){const {a,b}=f,w0=pwWin(pwPs(X,X.tot(a,k,W0.e0.day),X.tot(b,k,W0.e0.day)));
    if(!W0.live){const r=X.res(k,a,b),win=r[0]>r[1]?a:r[1]>r[0]?b:null,los=win===a?b:a,sc=win===a?r:[r[1],r[0],r[2]],s=`${sc[0]}-${sc[1]}${sc[2]?`-${sc[2]}`:""}`;
      const fav=w0>=.5?a:b,up=win&&win!==fav&&Math.abs(w0-.5)>.08;
      const t=win?`${pwNm(win,me)} beat ${pwNm(los,me)===("You")?"you":pwNm(los,me)} ${s}`:`${pwNm(a,me)} and ${pwNm(b,me)===("You")?"you":pwNm(b,me)} tied ${s}`;
      const pv=a===T||b===T?T:win||a,pw=pv===a?w0:1-w0;
      return {t,sub:`${pv===me?"You were":esc(TEAMS[pv].name)+" was"} given ${Math.round(pw*100)}% to win it at the start of the week${up?" (an upset)":""}`};}
    const lv=X.LV[a+":"+b],w1=lv?pwWin(lv.ps):w0,me1=a===T?a:b===T?b:a,o=me1===a?b:a,p1=me1===a?w1:1-w1,p0=me1===a?w0:1-w0;
    let nowS="";try{if(lv){const r=h2h(lv.A.now,lv.B.now);if(r[0]+r[1]>0){const s=me1===a?r:[r[1],r[0],r[2]];const f2=h2h(lv.A.fin,lv.B.fin),q=me1===a?f2:[f2[1],f2[0],f2[2]];nowS=`: ${s[0]}-${s[1]}${s[2]?`-${s[2]}`:""} right now, projected ${q[0]}-${q[1]}${q[2]?`-${q[2]}`:""}`;}}}catch(e){}
    return {t:`${pwNm(me1,me)} vs ${pwNm(o,me)===("You")?"you":pwNm(o,me)} this week${nowS}`,sub:`${pwNm(me1,me)===("You")?"Your":esc(TEAMS[me1].name)+"’s"} chance to win it: ${Math.round(p0*100)}% at the start, ${Math.round(p1*100)}% now`};}
  const dv=f.d[f.t]||0,ev=pwRosterDiff(f.t,W0.e0.day,W0.e1.day);
  const lost=ev.filter(x=>/^(dropped|now out|out of the top|return pushed)/.test(x.w)).slice(0,3),got=ev.filter(x=>/^(added|back from|into the top|return moved up)/.test(x.w)).slice(0,3),form=ev.filter(x=>/^playing/.test(x.w)).slice(0,2);
  const nm2=x=>`${esc(x.n)} <small class="muted">(${x.w})</small>`,parts=[];
  if(lost.length)parts.push(`Lost ${lost.map(nm2).join(", ")}`);if(got.length)parts.push(`Gained ${got.map(nm2).join(", ")}`);
  if(!lost.length&&!got.length&&form.length)parts.push(form.map(nm2).join(", "));
  const cc=pwCatShift(f.t,k,W0.e0.day,W0.e1.day);
  return {t:`${f.t===me?"Your":esc(TEAMS[f.t].name)+"’s"} roster ${dv>0?"looks stronger":"looks weaker"} for the weeks left`,
    sub:(parts.length?parts.join(" · "):"recent form")+(cc?`<br>Projected a week from here on: ${cc}`:"")};}
// how a team's projected weekly categories moved between two mornings (the weeks after week k), biggest first
function pwCatShift(T,k,d0,d1){const X=pwData().X,ns=[];for(let n=k+1;n<=X.reg;n++)ns.push(n);if(!ns.length)return "";
  const sum=d=>{const t=new Array(11).fill(0);ns.forEach(n=>pwTot(T,n,d).forEach((v,i)=>t[i]+=v/ns.length));return t;},a=sum(d0),b=sum(d1);
  const xs=CATS.map(c=>{const x=val(a,c),y=val(b,c);if(c[1]==="pct")return {c:c[0],d:y-x,r:(y-x)/.01,s:`${y-x>=0?"+":"−"}${Math.abs((y-x)*100).toFixed(1)} pts`};
    return {c:c[0],d:y-x,r:x?(y-x)/x/.04:0,s:`${y-x>=0?"+":"−"}${Math.abs(Math.round(y-x))}`};}).filter(x=>Math.abs(x.r)>=.25).sort((p,q)=>Math.abs(q.r)-Math.abs(p.r)).slice(0,4);
  return xs.map(x=>`<span class="${x.d>0?"ok":"bad"}">${x.c} ${x.s}</span>`).join(", ");}
// line of one team's chances at every point of the season
function pwChart(C,T,sel){const pts=C.pts,v=C.at.map(r=>r.p[T]);if(v.length<2)return "";
  const Wd=Math.max(280,Math.min(640,pts.length*44)),H=130,pl=28,pr=10,pt=10,pb=22,x=i=>pl+i*(Wd-pl-pr)/(pts.length-1),y=p=>pt+(1-p)*(H-pt-pb);
  const line=v.map((p,i)=>`${i?"L":"M"}${x(i).toFixed(1)},${y(p).toFixed(1)}`).join("");
  const grid=[0,.5,1].map(g=>`<line x1="${pl}" x2="${Wd-pr}" y1="${y(g)}" y2="${y(g)}" class="pw-g"/><text x="${pl-4}" y="${y(g)+3}" text-anchor="end">${g*100}%</text>`).join("");
  const dots=v.map((p,i)=>{const P0=pts[i],k=P0.now?P0.k:P0.k-1,on=k>=1&&k===sel&&(P0.now||!pts[i+1]||!pts[i+1].now||P0.k-1!==sel);
    return `<g class="pw-pt${on?" on":""}"${k>=1?` data-pw="k:${k}" role="button" tabindex="0" aria-label="${P0.now?"Now":`Start of week ${P0.k}`}: ${pwPct(p)}%"`:""}><circle cx="${x(i).toFixed(1)}" cy="${y(p).toFixed(1)}" r="${on?5.5:4}"/><text x="${x(i).toFixed(1)}" y="${H-6}" text-anchor="middle">${P0.now?"now":P0.k>C.X.reg?"end":"W"+P0.k}</text></g>`;}).join("");
  return `<svg class="pw-ch" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Playoff chances by week">${grid}<path d="${line}" class="pw-l"/>${dots}</svg>`;}
function powView(){
  if(!L||!Object.keys(TEAMS).length)return `<section class="panel emptyst"><h2>No data yet</h2><p>Playoff chances start once the league has a schedule.</p></section>`;
  let C;try{C=pwData();}catch(e){console.warn(e);return `<section class="panel"><h2>Why playoff chances changed</h2><p class="muted">Couldn't work this out: ${esc(e.message||e)}</p></section>`;}
  if(!C.X||C.pts.length<2)return `<section class="panel"><h2>Why playoff chances changed</h2><p class="muted">Nothing to compare yet. Come back once the first matchup has started.</p></section>`;
  const X=C.X,me=myTeamNum(),T=X.ids.includes(+cur)?+cur:X.ids.includes(me)?me:X.ids[0];   // the team picked at the top (BUG-445)
  // weeks that can be explained: every week from its first morning to the next (or to now)
  const ks=[];C.pts.forEach((p,i)=>{if(i===0)return;const k=p.now?p.k:p.k-1;if(k>=1&&!ks.includes(k))ks.push(k);});
  const k=ks.includes(+POWS.k)?+POWS.k:ks[ks.length-1];
  let Y;try{Y=pwWhyOf(k);}catch(e){console.warn(e);return `<section class="panel"><p class="muted">Couldn't work this out: ${esc(e.message||e)}</p></section>`;}
  const p0=Y.p0[T],p1=Y.p1[T],dd=p1-p0,nm=TEAMS[T].name;
  const items=Y.fs.map(f=>({f,d:f.d[T]||0})).filter(x=>Math.abs(x.d)>=.005).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
  const small=Y.fs.reduce((s,f)=>s+(f.d[T]||0),0)-items.reduce((s,x)=>s+x.d,0);
  const mx=Math.max(.01,...items.map(x=>Math.abs(x.d)));
  const row=x=>{const tx=pwFactorText(x.f,Y,T);return `<li class="${x.d<0?"dn":"up"}"><span class="pw-t"><b>${tx.t}</b><small class="muted">${tx.sub}</small></span><span class="pw-bar"><i style="--w:${(Math.abs(x.d)/mx*100).toFixed(1)}%"></i></span><b class="num pw-v">${pwPts(x.d)}</b></li>`;};
  const big=items.filter(x=>Math.abs(x.d)>=.01).slice(0,2),why=big.length?`Mostly ${big.map(x=>{const tx=pwFactorText(x.f,Y,T);return `${tx.t.replace(/^You /,"you ").replace(/^Your /,"your ")} (${pwPts(x.d)})`;}).join(" and ")}.`:"Nothing big changed for this team.";
  const sel=`<label class="pw-sel"><span>Team</span><select data-pwsel="t">${X.ids.map(x=>`<option value="${x}"${x===T?" selected":""}>${esc(TEAMS[x].name)}${x===me?" (you)":""}</option>`).join("")}</select></label>
    <label class="pw-sel"><span>Week</span><select data-pwsel="k">${ks.slice().reverse().map(x=>{return `<option value="${x}"${x===k?" selected":""}>Week ${x}${x===X.cw?" (so far)":""}${pwRange(x)?` · ${pwRange(x)}`:""}</option>`;}).join("")}</select></label>`;
  // the standings around the playoff line, before and after
  const rec=(r)=>r?`${r[0]}-${r[1]}${r[2]?`-${r[2]}`:""}`:"–";
  const ord1=X.ids.slice().sort((a,b)=>Y.p1[b]-Y.p1[a]);
  const tbl=`<div class="ac-tw"><table class="ac-tb pw-tb"><thead><tr><th>Team</th><th class="num">Record before</th><th class="num">${Y.live?"Record (week so far not counted)":"Record after"}</th><th class="num">Chance before</th><th class="num">${Y.live?"Now":"After"}</th></tr></thead><tbody>
    ${ord1.map((x,i)=>`${i===X.P?`<tr class="pw-cut"><td colspan="5">playoff line (top ${X.P})</td></tr>`:""}<tr class="${x===T?"me":""}"><td>${esc(TEAMS[x].name)}</td><td class="num">${rec(Y.rec0[x])}</td><td class="num">${rec(Y.rec1[x])}</td><td class="num">${pwPct(Y.p0[x])}%</td><td class="num">${pwPct(Y.p1[x])}% <small class="${Y.p1[x]-Y.p0[x]<-.005?"bad":Y.p1[x]-Y.p0[x]>.005?"ok":"muted"}">${pwPts(Y.p1[x]-Y.p0[x])}</small></td></tr>`).join("")}</tbody></table></div>`;
  const head=`<section class="panel pw-hd"><h2>Why playoff chances changed</h2><p class="muted">Pick a team and a week to see what moved its chance to make the playoffs, and by how much.</p><div class="pw-sels">${sel}</div>
    <div class="pw-ch-w">${pwChart(C,T,k)}</div><p class="muted ac-sm">${esc(nm)}'s chance at the start of each week${C.pts[C.pts.length-1].now?" and now":""}. Tap a week to explain it.</p></section>`;
  const sum=`<section class="panel"><h3>Week ${k}${Y.live?" so far":""}: ${esc(nm)}</h3>
    <div class="pw-big"><b class="num">${pwPct(p0)}%</b><span aria-hidden="true">→</span><b class="num">${pwPct(p1)}%</b><span class="pw-dd ${dd<-.005?"dn":dd>.005?"up":""}">${Math.abs(dd)<.005?"no change":`${dd<0?"▼":"▲"} ${Math.abs(Math.round(dd*100))||"<1"} pts`}</span></div>
    <p>${why}</p>
    ${items.length?`<ol class="pw-l">${items.map(row).join("")}${Math.abs(small)>=.005?`<li class="${small<0?"dn":"up"}"><span class="pw-t"><b>Small changes</b><small class="muted">everything under half a point, added up</small></span><span class="pw-bar"><i style="--w:${(Math.abs(small)/mx*100).toFixed(1)}%"></i></span><b class="num pw-v">${pwPts(small)}</b></li>`:""}</ol>`:`<p class="muted">No result or roster change moved ${esc(nm)} by half a point or more.</p>`}
    <p class="muted ac-sm">Points are percentage points of playoff chance and add up to the whole change. Other teams' results count too: a rival winning pushes you down, a rival losing helps.</p></section>`;
  const st=`<section class="panel"><h3>Around the playoff line</h3>${tbl}</section>`;
  return head+sum+st+`<p class="anote">How this works: each point plays the rest of the regular season 2,000 times, category by category, from the standings that morning and each roster's projected week as known that morning: each day, its best healthy players with a game fill the starting spots, each at ESPN's projection blended with his season so far. Every simulated season also gives each team its own luck, since rosters change a lot over a season. ${Y.live?"The week in progress uses the matchup card's category chances. ":""}Every point uses the same coin flips, so only real changes move the number. Each change's share is worked out by switching it on by itself, going forward from the start of the week and going back from the end, and averaging the two. From December 30, 2026 the app saves each morning's injury report, so those mornings know who was out and when they were due back. Before that, a player who missed his NBA team's last two games counts as out for about a week. The Playoff chances tile uses this same math.</p>`;}
{const _av=analyticsView;analyticsView=function(){return SUB.analytics==="pow"?powView():_av.apply(this,arguments);};}
document.addEventListener("click",e=>{const b=e.target.closest("[data-pw]");if(!b)return;e.preventDefault();e.stopPropagation();const [k,v]=b.dataset.pw.split(":");
  if(k==="k"){POWS.k=+v;savePW();renderRosters();}
  else if(k==="go"){POWS.k=0;savePW();if(+v!==+cur&&TEAMS[+v]){cur=+v;try{localStorage.setItem("dfTeam",cur);}catch(e){}const pk=document.getElementById("teamPick");if(pk)pk.value=String(cur);}setNav("analytics","pow");}},true);
document.addEventListener("keydown",e=>{if(e.key!=="Enter"&&e.key!==" ")return;const b=e.target.closest&&e.target.closest("g[data-pw]");if(!b)return;e.preventDefault();b.dispatchEvent(new MouseEvent("click",{bubbles:true}));},true);
const pwSetTeam=v=>{const pk=document.getElementById("teamPick");if(pk&&[...pk.options].some(o=>+o.value===v)){pk.value=String(v);pk.onchange&&pk.onchange();}else{cur=v;try{localStorage.setItem("dfTeam",cur);}catch(e){}renderRosters();}};
document.addEventListener("change",e=>{const s=e.target.closest&&e.target.closest("[data-pwsel]");if(!s)return;const k=s.dataset.pwsel,v=+s.value;
  if(k==="t"){pwSetTeam(v);return;}POWS[k]=v;savePW();renderRosters();},true);

// Arp 2026-12-30 "put in clarity to the two differences": each tile says what it answers, and that the
// playoff chance is the same number in both
DW.po.desc="The whole league's race: every team's chance to finish in the playoff spots and its likely seed, from 2,000 played-out seasons. Same simulation and same number as the Season win plan.";
DW.sv.desc="Your own team, week by week: every matchup you have left rated must-win, swing, favored or long shot, and how much winning each one moves your playoff chance (the same number as Playoff chances).";
const PW_WHAT={po:"<b>Chances</b> = the whole league. Every team's chance to make the top {P}, and where you're likely to finish. Your % is the same as on the Win plan.",
  sv:"<b>Win plan</b> = your weeks. Which matchups left matter most for you and how to play each one. Your playoff % is the same as on Chances."};
const pwWhat=(k,P)=>`<p class="dsm pw-what">${PW_WHAT[k].replace("{P}",P||"")}</p>`;
// BUG-447: Win plan follows the team picked at the top, like Chances (BUG-445); words fit another team; "–%" explained
{const _v=DW.sv.view;DW.sv.view=function(w,T0){const T=TEAMS[cur]?+cur:T0;let h=_v.call(this,w,T);
  try{h=h.replace(/(\d+)% \/ –%/g,'$1% / <abbr class="pw-na" title="Almost no runs lose this week, so there is no number for a loss">n/a</abbr>').replace(/–% \/ (\d+)%/g,'<abbr class="pw-na" title="Almost no runs win this week, so there is no number for a win">n/a</abbr> / $1%');
    if(T!==myTeamNum()&&TEAMS[T]){const n=esc(TEAMS[T].name);
      h=h.replace("You're all but in. Use the weeks left to set up your playoff roster.",`${n} is all but in.`).replace("The playoffs are a long shot. Win now and you climb back in.",`The playoffs are a long shot for ${n}. Wins now are the way back in.`)
        .replace(" Your biggest is "," The biggest is ").replace("Your playoff schedule looks fine. Nothing urgent.","The playoff schedule looks fine. Nothing urgent.");
      h=`<p class="dsm muted pw-who">Showing <b>${n}</b>, the team picked at the top.</p>`+h;}}catch(e){}
  return wpSvWhat(h);};}
function wpSvWhat(h){let P="";try{P=Math.min(+L.playoffTeams||4,Object.keys(TEAMS).length);}catch(e){}return pwWhat("sv",P)+h;}
// the tile: what it is, how much it moved this week, and a way to see why
{const _v=DW.po.view;DW.po.view=function(w,T0){const T=TEAMS[cur]?+cur:T0;let h=_v.call(this,w,T);/* BUG-445: the team picked at the top */try{h=h.replace(/Each simulation plays every remaining matchup category by category: this week from current projections, later weeks from each roster's strength\. Ties are split at random\./,
    "Each simulated season plays every matchup left category by category: this week from the matchup card, later weeks from each roster's projected week (NBA games that week, injury returns), with every team given its own luck for the season. Ties are split at random.");
    const P=Math.min(+L.playoffTeams||4,Object.keys(TEAMS).length);h=pwWhat("po",P)+h;}catch(e){}
  try{const C=pwData();if(C.X&&C.pts.length>=2&&C.X.ids.includes(T)){
    const a=C.at[C.at.length-2].p[T],b=C.at[C.at.length-1].p[T],d=b-a,cur=C.pts[C.pts.length-1],lab=cur.now?"since this week started":"over the last week";
    h+=`<p class="dsm pw-tl"><span class="${d<-.005?"bad":d>.005?"ok":"muted"}">${Math.abs(d)<.005?"No change":`${d<0?"▼":"▲"} ${Math.abs(Math.round(d*100))||"<1"} pts`}</span> ${lab}. <button class="btn ghost sm" data-pw="go:${T}">Why ›</button></p>`;}}catch(e){}
  return h;};}
{const s=document.createElement("style");s.textContent=`
.pw-sels{display:flex;gap:10px;flex-wrap:wrap;margin:6px 0 10px}.pw-sel{display:flex;flex-direction:column;gap:3px;font-size:.72rem;color:var(--muted);font-weight:700}
.pw-sel select{font:inherit;font-size:.85rem;font-weight:600;color:var(--ink);padding:6px 8px;border-radius:10px;border:1px solid var(--line);background:var(--card,transparent);max-width:78vw}
.pw-ch-w{overflow-x:auto}.pw-ch{display:block;width:100%;max-width:640px;height:auto}.pw-ch text{font-size:9px;fill:var(--muted)}
.pw-ch .pw-g{stroke:var(--line);stroke-width:1}.pw-ch .pw-l{fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round}
.pw-ch .pw-pt circle{fill:var(--card,#fff);stroke:var(--accent);stroke-width:2}.pw-ch .pw-pt[data-pw]{cursor:pointer}.pw-ch .pw-pt.on circle{fill:var(--accent)}.pw-ch .pw-pt.on text{fill:var(--ink);font-weight:800}
.pw-big{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:4px 0 6px}.pw-big b{font-size:1.9rem}.pw-big>span{color:var(--muted);font-size:1.2rem}
.pw-dd{font-weight:800;font-size:.95rem!important}.pw-dd.dn{color:var(--loss)!important}.pw-dd.up{color:var(--win)!important}
.pw-l{list-style:none;margin:8px 0;padding:0;display:flex;flex-direction:column;gap:6px}
.pw-l li{display:grid;grid-template-columns:minmax(0,1fr) 90px 44px;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;border:1px solid var(--line);background:color-mix(in srgb,var(--ink) 3%,transparent)}
.pw-t{display:flex;flex-direction:column;gap:2px;font-size:.84rem;line-height:1.3;min-width:0}.pw-t small{font-size:.74rem}
.pw-bar{display:block;height:10px;border-radius:5px;background:color-mix(in srgb,var(--ink) 6%,transparent);overflow:hidden}.pw-bar i{display:block;height:100%;width:var(--w);border-radius:5px}
.pw-l li.dn .pw-bar i{background:var(--loss)}.pw-l li.up .pw-bar i{background:var(--win)}.pw-v{text-align:right;font-weight:800}.pw-l li.dn .pw-v{color:var(--loss)}.pw-l li.up .pw-v{color:var(--win)}
@media (max-width:520px){.pw-l li{grid-template-columns:minmax(0,1fr) 40px}.pw-l li .pw-bar{grid-column:1/-1;grid-row:2}}
.pw-tb tr.me td{font-weight:800}.pw-tb tr.pw-cut td{font-size:.66rem;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);text-align:center;border-bottom:2px dashed var(--line)}
.pw-tb small.ok{color:var(--win)}.pw-tb small.bad{color:var(--loss)}
.pw-what{margin:0 0 8px;padding:6px 10px;border-radius:10px;background:color-mix(in srgb,var(--accent) 9%,transparent);line-height:1.35}
.pw-t small .ok{color:var(--win)}.pw-t small .bad{color:var(--loss)}
.pw-tl{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px}.pw-tl .bad{color:var(--loss);font-weight:800}.pw-tl .ok{color:var(--win);font-weight:800}
`;document.head.appendChild(s);}
// BUG-446/448: quick link (bigger since 3.13) from every Dashboard board to Analytics › Playoff chances (team = the one picked at the top)
{const _dv=dashView;dashView=function(){let h=_dv.apply(this,arguments);try{if(!L||DASH_EDIT)return h;const T=TEAMS[cur]?+cur:dashT(),i=h.indexOf('<div class="dgrid"');if(!TEAMS[T]||i<0)return h;
  let pct="";try{const o=dPlayoffOdds(),m=o&&o.rows.find(x=>x.id===T);if(m)pct=` <b>${m.p>=.995?">99":m.p<=.005&&m.p>0?"<1":Math.round(m.p*100)}%</b>`;}catch(e){}
  h=h.slice(0,i)+`<div class="pw-ql"><button class="btn ghost sm" data-pw="go:${T}" aria-label="Open Playoff chances for ${esc(TEAMS[T].name)}">🏆 Playoff chances${pct} · why it moved ›</button></div>`+h.slice(i);}catch(e){}return h;};}
{const s=document.createElement("style");s.textContent=`.pw-ql{display:flex;margin:4px 0 14px}.pw-ql .btn{font-size:.95rem;font-weight:600;padding:9px 16px;border-radius:999px;border:1.5px solid var(--accent,#6aa0ff)!important}.pw-ql .btn b{margin-left:2px}.pw-na{text-decoration:none;cursor:help}`;document.head.appendChild(s);}
