/* ============================================================================
   3.04 HONEST TRADE CARDS (2026-12-30, BUG-420..425). Arp: "make the number
   honest", then "help me decide", then "context on each player", and "improve
   the rest of the tools that have trades involved".
   One trade engine and one card for every trade tool: Trade targets, Trade
   radar, Trade finder, Trade packages, and the Compare / trade check sheet that
   opens from offers, counters and the propose sheet.
   - The roster each team really fields: active players plus IR players due
     back within a week (irReturns from 3.03). When that is more than the active
     spots, the lowest-value players are the likely drops, before and after the
     trade alike. Players OUT for a while count for the share of the season left
     after their return date (they used to count as nothing).
   - Every trade is scored by itself first. A free agent pickup is a second,
     separate number, and only when the trade really opens an active spot.
   - Filler players, the other team's likely drop, a Do it / Wait / Don't
     verdict, close rivals, playoff weeks, injury risk, and per-player context
     (season, last 14, projection, last season, draft, buy-low / sell-high,
     news that may not last) under Compare.
   ============================================================================ */
const TQ_SOON=7;                         // IR players back within a week need an active spot
const TQ_HS="2025-26";                    // last NBA season, from the History tab's file
let TQ_LS=null,TQ_LSB=false;
// ---- small helpers
const tqNm=(x,me)=>x===me?"You":esc(teamName(x));
const tqSgn=v=>(v>=0?"+":"−")+Math.abs(v).toFixed(2);
const tqEnd=()=>{const c=CAL[CAL.length-1];return Math.min(SEASON_END,c?c[2]:SEASON_END);};
const tqPoWeeks=()=>{const rw=regWeeks(),o=[];for(let n=rw+1;n<=Math.min(rw+playoffRounds(),CAL.length);n++)o.push(n);return o;};
const tqWkDays=n=>{const w=CAL[n-1];if(!w)return [];const o=[];for(let sp=w[1];sp<=w[2];sp++)o.push(sp);return o;};
const tqBack=n=>INJ[n]!=="OUT"?TODAY:(typeof outBack==="function"?outBack(n):null);
// share of the days left this season he is expected to be available
function tqAvail(n){if(INJ[n]!=="OUT")return 1;if(typeof outKind==="function"&&outKind(n)==="ofs")return 0;
  const b=tqBack(n);if(b==null)return 0;const e=tqEnd(),t=Math.max(TODAY,1);return Math.max(0,Math.min(1,(e-b+1)/(e-t+1)));}
// per-game line used by the math, and which stats it came from
function tqLine(n,mode){const D=DIR[n];if(!D)return null;const ss=D.ss&&D.ss[11]?pgLine(D.ss):null;
  if(mode==="season"&&ss)return {l:ss,src:"season"};const p=pgLine(D.pj);if(p)return {l:p,src:"proj"};
  if(ss)return {l:ss,src:"season"};const r=typeof recentPG==="function"?recentPG(n,30):null;return r?{l:r.pg,src:"l30"}:null;}
const TQ_SRC={proj:"ESPN projection",season:"season per game",l30:"last 30 days"};
// IR players due back soon (3.03's irReturns, the planner's own rule)
function tqIR(x){try{return (typeof irReturns==="function"?irReturns(x):[]);}catch(e){return [];}}

// ---- the league as each team will really field it
let _tqG={k:"",v:null};
function tqKey(){return [TT.mode,TODAY,ROSTER_MAX,TXLOG.length,Object.keys(INJ).length,L.teams.map(t=>rosterNow(tnum(t.id)).join(".")).join("|")].join("~");}
ttLeague=function(){const k=tqKey();if(_tqG.k===k&&_tqG.v)return _tqG.v;
  const mode=TT.mode,ids=L.teams.map(t=>tnum(t.id)).filter(x=>TEAMS[x]&&TEAMS[x].P.length),cap=typeof activeMax==="function"?activeMax():13;
  const LN={},L0={},SRC={},V={},AV={};
  const ln=n=>{if(!(n in LN)){const r=tqLine(n,mode),w=tqAvail(n);L0[n]=r?r.l:null;SRC[n]=r?r.src:"";AV[n]=w;LN[n]=r&&w>0?r.l.map(v=>v*w):null;V[n]=LN[n]?zOf(LN[n]):-99;}return LN[n];};
  const pool={},act={},drops={},free={},ret={},S={};
  ids.forEach(x=>{const a=activeNames(x),r=tqIR(x).filter(i=>i.back!=null&&i.back<=TODAY+TQ_SOON&&!a.includes(i.n));
    ret[x]=r;pool[x]=a.concat(r.map(i=>i.n));pool[x].forEach(ln);
    const s=tqFit({cap,V},pool[x],[]);act[x]=s.names;drops[x]=s.drops;free[x]=s.free;S[x]=lineSum(s.names.map(n=>LN[n]));});
  const sd={};CATS.forEach(c=>{const xs=ids.map(x=>val(S[x],c)),m=xs.reduce((a,b)=>a+b,0)/(xs.length||1);sd[c[0]]=Math.sqrt(xs.reduce((a,b)=>a+(b-m)**2,0)/(xs.length||1))||(c[1]==="pct"?.01:1);});
  const rank=(x,c,SS=S)=>1+ids.filter(y=>val(SS[y],c)>val(SS[x],c)+1e-9).length;
  // the best healthy free agents, for spots a trade really opens
  const fa=Object.values(DIR).filter(D=>!ownerNow(D.n)&&INJ[D.n]!=="OUT"&&(D.ss&&D.ss[11]||D.pj)).map(D=>{ln(D.n);return D.n;}).filter(n=>LN[n]).sort((a,b)=>V[b]-V[a]).slice(0,6);
  const G={ids,act,S,LN,L0,SRC,V,AV,sd,rank,pool,drops,free,ret,cap,fa,ln,mode};_tqG={k,v:G};return G;};
// keep the best `cap` players; the rest are the likely drops (never someone just traded for)
function tqFit(G,names,inn){names=[...new Set(names)];if(names.length<=G.cap)return {names,drops:[],free:G.cap-names.length};
  const cut=names.filter(n=>!inn.includes(n)).sort((a,b)=>G.V[a]-G.V[b]).slice(0,names.length-G.cap);return {names:names.filter(n=>!cut.includes(n)),drops:cut,free:0};}
function tqSide(G,x,out,inn){inn.forEach(G.ln);return tqFit(G,G.pool[x].filter(n=>!out.includes(n)).concat(inn),inn);}
// expected categories a week against an average team, for one team or per category
function tqCatWins(G,x,SS,c){const o=G.ids.filter(y=>y!==x);return o.length?o.reduce((s,y)=>s+ttPhi((val(SS[x],c)-val(SS[y],c))/G.sd[c[0]]),0)/o.length:0;}
// score a trade: by itself, then with free agents in the spots it opens
function tqScore(G,T,O,give,get,baseT,baseO,dropT){
  const sT=tqSide(G,T,give.concat(dropT||[]),get),sO=tqSide(G,O,get,give),sum=ns=>lineSum(ns.map(n=>G.LN[n]));
  const nT=sum(sT.names),nO=sum(sO.names),SS={...G.S,[T]:nT,[O]:nO};
  if(baseT==null)baseT=ttWins(G,T,G.S);if(baseO==null)baseO=ttWins(G,O,G.S);
  const a=ttWins(G,T,SS)-baseT,b=ttWins(G,O,SS)-baseO;
  // spots the trade opens beyond what the team already had open
  const openT=Math.max(0,sT.free-Math.max(0,G.free[T])),openO=Math.max(0,sO.free-Math.max(0,G.free[O]));
  const faT=G.fa.filter(n=>!give.includes(n)&&!get.includes(n)).slice(0,openT),faO=G.fa.filter(n=>!faT.includes(n)).slice(0,openO);
  let af=a,bf=b,nTf=nT,nOf=nO;
  if(faT.length||faO.length){nTf=sum(sT.names.concat(faT));nOf=sum(sO.names.concat(faO));const S2={...G.S,[T]:nTf,[O]:nOf};af=ttWins(G,T,S2)-baseT;bf=ttWins(G,O,S2)-baseO;}
  // drops the trade adds on top of the ones each team faces anyway
  const dT=sT.drops.filter(n=>!G.drops[T].includes(n)),dO=sO.drops.filter(n=>!G.drops[O].includes(n));
  return {give,get,a,b,af,bf,nT,nO,nTf,nOf,faT,faO,dT,dO,sT,sO,fa:faT[0]||faO[0]||null};}
// Trade targets / Trade radar list, scored by the trade itself
ttTrades=function(T,O){
  const G=ttLeague();if(!G.S[T]||!G.S[O])return {G,list:[]};
  const baseT=ttWins(G,T,G.S),baseO=ttWins(G,O,G.S),mine=G.act[T].filter(n=>G.LN[n]),theirs=G.act[O].filter(n=>G.LN[n]),out=[];
  const sizes=[[1,1],[2,1],[1,2],[2,2]].filter(([g,r])=>TT.size==="all"||TT.size===`${g}${r}`);
  sizes.forEach(([ng,nr])=>{const gs=ttCombos(mine,ng),rs=ttCombos(theirs,nr);
    gs.forEach(give=>rs.forEach(get=>{const x=tqScore(G,T,O,give,get,baseT,baseO);
      if(!((x.a>.05||x.af>.05)&&(x.b>.02||x.bf>.02)))return;out.push(x);}));});
  // ranked on the trade by itself; a pickup only breaks ties
  const sa=x=>x.a+.25*Math.max(0,x.af-x.a),sb=x=>x.b+.25*Math.max(0,x.bf-x.b);
  const key=TT.sort==="me"?(x=>sa(x)+.25*sb(x)):(x=>Math.min(sa(x),sb(x))+.2*(sa(x)+sb(x)));
  const seen={},pick=xs=>xs.filter(x=>{const ns=[...x.give,...x.get];if(ns.some(n=>(seen[n]||0)>=2))return false;ns.forEach(n=>seen[n]=(seen[n]||0)+1);return true;});
  out.sort((x,y)=>key(y)-key(x));
  const one=TT.size==="all"?pick(out.filter(x=>x.give.length===1&&x.get.length===1)).slice(0,3):[];
  const list=one.concat(pick(out.filter(x=>!one.includes(x)))).sort((x,y)=>key(y)-key(x)).slice(0,10);
  return {G,list,baseT,baseO};};

// ---- playoff weeks: each team's starts with the games scheduled (10 starters a day, best first)
function tqPoTot(G,names,days){const t=new Array(11).fill(0),cap=LINEUP.length;
  days.forEach(sp=>{names.filter(n=>{const D=DIR[n];if(!D||!gameOn(D.t,sp)||!G.L0[n])return false;if(INJ[n]==="OUT"){const b=tqBack(n);return b!=null&&b<=sp;}return true;})
    .sort((a,b)=>G.V[b]-G.V[a]).slice(0,cap).forEach(n=>G.L0[n].forEach((v,i)=>t[i]+=v));});return t;}
let _tqP={k:"",v:null};
function tqPO(G){const k=_tqG.k;if(_tqP.k===k&&_tqP.v)return _tqP.v;const wk=tqPoWeeks(),days=wk.flatMap(tqWkDays),nw=wk.length||1;
  const S={};G.ids.forEach(x=>{S[x]=tqPoTot(G,G.act[x],days).map(v=>v/nw);});
  const sd={};CATS.forEach(c=>{const xs=G.ids.map(x=>val(S[x],c)),m=xs.reduce((a,b)=>a+b,0)/(xs.length||1);sd[c[0]]=Math.sqrt(xs.reduce((a,b)=>a+(b-m)**2,0)/(xs.length||1))||(c[1]==="pct"?.01:1);});
  _tqP={k,v:{wk,days,nw,S,sd}};return _tqP.v;}
const tqPoWins=(P,G,x,SS)=>ttWins({ids:G.ids,sd:P.sd},x,SS);
const tqGames=(n,days)=>{const t=(DIR[n]||{}).t;return t?days.filter(sp=>gameOn(t,sp)).length:0;};
const tqB2B=(n,days)=>{const t=(DIR[n]||{}).t;return t?days.filter(sp=>gameOn(t,sp)&&gameOn(t,sp+1)&&days.includes(sp+1)).length:0;};

// ---- last NBA season (games played and per-game line), loaded once
function tqLastLoad(){if(TQ_LS||TQ_LSB||typeof histLoad!=="function")return;TQ_LSB=true;
  histLoad(TQ_HS).then(d=>{const sum={},G2=d.G||[];(d.l||[]).forEach(r=>{const g=G2[r[0]];if(g&&g.ty!=null&&String(g.ty)!=="2")return;const nm=(d.p[r[1]]||[])[1];if(!nm||!(r[4]>0))return;
      const t=sum[nm]||(sum[nm]=new Array(12).fill(0));t[11]++;[r[5],r[17],r[16],r[15],r[14],r[8],r[6],r[7],r[10],r[11],r[4]].forEach((v,i)=>t[i]+=+v||0);});
    TQ_LS={};Object.entries(sum).forEach(([n,t])=>TQ_LS[n]={gp:t[11],l:t.slice(0,11).map(v=>v/t[11])});
    try{if(document.querySelector(".tq-card,.tq-det"))tqRefresh();}catch(e){}}).catch(()=>{TQ_LSB=false;});}
function tqRefresh(){try{if($("#sheetBody .tq-det")&&tqRefresh.last)tqRefresh.last();else if(typeof renderRosters==="function")renderRosters();if(nav==="dash"&&typeof dashDraw==="function")dashDraw();}catch(e){}}

// ---- injury risk: now, this season, last season, back-to-backs
function tqRisk(n,G){const D=DIR[n]||{},st=INJ[n]||"",ij=injOf(n)||{},t=D.t,gp=D.ss?+D.ss[11]||0:0;
  const tg=(()=>{let k=0;if(t)for(let sp=1;sp<Math.min(TODAY,SEASON_END+1);sp++)if(gameOn(t,sp))k++;return k;})(),miss=Math.max(0,tg-gp),mr=tg?miss/tg:0;
  const ls=TQ_LS&&TQ_LS[n]?TQ_LS[n].gp:null,P=tqPO(G),rest=[];for(let sp=Math.max(TODAY,1);sp<=regEndSp();sp++)rest.push(sp);
  const b2b=tqB2B(n,rest),b2bP=tqB2B(n,P.days),back=st==="OUT"?tqBack(n):null;
  let lv=0;const why=[];
  if(st==="OUT"){lv=back==null||back>TODAY+TQ_SOON?2:Math.max(lv,1);why.push(back?`out, back about ${md(back)}`:"out, no return date");}
  else if(st){lv=Math.max(lv,1);why.push(st.toLowerCase()==="dtd"?"day-to-day":st.toLowerCase());}
  if(tg>=10&&mr>=.3){lv=2;why.push(`missed ${miss} of ${tg} games`);}else if(tg>=10&&mr>=.15){lv=Math.max(lv,1);why.push(`missed ${miss} of ${tg} games`);}
  if(ls!=null&&ls<45){lv=2;why.push(`${ls} games last season`);}else if(ls!=null&&ls<62){lv=Math.max(lv,1);why.push(`${ls} games last season`);}
  return {n,st,ij,tg,gp,miss,ls,b2b,b2bP,back,lv,why};}
function regEndSp(){const w=CAL[regWeeks()-1];return w?w[2]:SEASON_END;}

// ---- player context: draft, buy-low / sell-high, news that may not last
function tqDraft(n){const p=(PICKS||[]).find(x=>x.player===n);if(!p)return "Undrafted";const N=L.teams.length||10,rd=Math.ceil(p.n/N);return `Pick ${p.n} · round ${rd}`;}
function tqForm(n){const D=DIR[n]||{},z=l=>l?zOf(l):null,zs=z(D.ss&&D.ss[11]>=5?pgLine(D.ss):null),h=typeof recentPG==="function"?recentPG(n,14):null,zh=h&&h.g>=4?z(h.pg):null,zp=z(pgLine(D.pj)),zl=TQ_LS&&TQ_LS[n]&&TQ_LS[n].gp>=20?z(TQ_LS[n].l):null;
  const ref=[zp,zl].filter(v=>v!=null),hi=ref.length?Math.max(...ref):null;let k="",t="";
  if(zh!=null&&zs!=null&&zh-zs>=1.5&&(hi==null||zh>=hi+.5)){k="sell";t="Sell-high: running hot";}
  else if(zs!=null&&hi!=null&&hi-zs>=1.5&&(zh==null||hi-zh>=1)){k="buy";t="Buy-low: below his usual";}
  return {zs,zh,zp,zl,k,t};}
// a player producing more while a teammate is out: his games since that teammate's last game vs the 30 days before
function tqBoost(n){const t=(DIR[n]||{}).t,dl=DAYLINES[n]||{};if(!t)return [];
  return Object.keys(INJ).filter(m=>m!==n&&INJ[m]==="OUT"&&(DIR[m]||{}).t===t).map(m=>{const D=DIR[m],g=D.ss?+D.ss[11]||0:0;if(g<5||D.ss[10]/g<22)return null;
    const last=Math.max(0,...Object.keys(DAYLINES[m]||{}).map(Number));if(!last)return null;
    const aft=Object.entries(dl).filter(([sp])=>+sp>last).map(e=>e[1]),bef=Object.entries(dl).filter(([sp])=>+sp<=last&&+sp>last-30).map(e=>e[1]);
    if(aft.length<2||bef.length<3)return null;const pg=ls=>lineSum(ls).map(v=>v/ls.length),za=zOf(pg(aft)),zb=zOf(pg(bef)),ma=pg(aft)[K.MIN],mb=pg(bef)[K.MIN];
    if(za-zb<1)return null;return {m,since:last+1,za,zb,ma,mb,g:aft.length,at:(injOf(m)||{}).at};}).filter(Boolean);}
const TQ_TEMP=/\b(in place of|in the absence|absence of|filling in|fill(s|ed)? in|with .{2,30} (out|sidelined)|while .{2,30} (out|sidelined|recovers)|starting for|replac(e|es|ing) the injured|bigger role)\b/i;
function tqNews(n){const last=n.split(" ").slice(-1)[0],cut=Date.now()-21*864e5;
  return newsAll().filter(a=>a.at>=cut&&((a.p||[]).includes(n)||(a.h||"").includes(n))).sort((a,b)=>b.at-a.at).slice(0,2).map(a=>({a,temp:TQ_TEMP.test((a.h||"")+" "+(a.d||"")),last}));}

// ---- everything a card and Compare need about one trade, from T's side
function tqEval(T,O,give,get,x){
  T=tnum(T);O=tnum(O);const G=ttLeague();if(!G.S[T]||!G.S[O])return null;tqLastLoad();
  x=x&&x.sT?x:tqScore(G,T,O,give,get);const me=myTeamNum(),SS={...G.S,[T]:x.nT,[O]:x.nO};
  // which categories move for each side (expected weekly wins)
  const mv=(y,SA)=>CATS.map(c=>({c:c[0],d:tqCatWins(G,y,SA,c)-tqCatWins(G,y,G.S,c)})).filter(z=>Math.abs(z.d)>=.04).sort((a,b)=>b.d-a.d);
  const cT=mv(T,SS),cO=mv(O,SS);
  // filler: on the bigger side, the extra low-value players. For the team sending them, trading one is the same
  // as offering the rest and dropping him; what matters is whether the other team gains anything from him.
  const filler=[],xtra=(ns,k)=>ns.slice().sort((a,b)=>(G.V[a]??-99)-(G.V[b]??-99)).slice(0,k);
  if(give.length>get.length)xtra(give,give.length-get.length).forEach(g=>{const rest=give.filter(n=>n!==g),d=tqScore(G,T,O,rest,get,null,null,[g]),k=tqScore(G,T,O,rest,get);
    filler.push({n:g,side:"give",same:Math.abs(x.a-d.a)<.05,drop:d,keep:k,add:x.b-d.b,anyway:G.drops[T].includes(g)});});
  if(get.length>give.length)xtra(get,get.length-give.length).forEach(g=>{if(x.sT.drops.includes(g)||(G.V[g]??-99)<=Math.min(...x.sT.names.filter(n=>n!==g).map(n=>G.V[n])))filler.push({n:g,side:"get",anyway:true,add:0});});
  // rival: standings and what the trade fixes for them
  const ord=standOrder(),rT=ord.indexOf(T)+1,rO=ord.indexOf(O)+1,P=Math.min(+L.playoffTeams||6,ord.length);
  const close=Math.abs(rT-rO)<=2||(rT<=P+1&&rO<=P+1&&Math.abs(rT-rO)<=3);
  const fix=CATS.map(c=>({c:c[0],b:G.rank(O,c,G.S),a:G.rank(O,c,SS)})).filter(z=>z.b-z.a>=2||(z.b>G.ids.length/2&&z.a<=G.ids.length/2));
  const rec=t=>(STAND[t]&&STAND[t].rec||[0,0,0]).join("-");
  const rival={rT,rO,P,close,fix,recT:rec(T),recO:rec(O)};
  // playoff weeks with the games scheduled
  const PP=tqPO(G),PS={...PP.S,[T]:tqPoTot(G,x.sT.names,PP.days).map(v=>v/PP.nw),[O]:tqPoTot(G,x.sO.names,PP.days).map(v=>v/PP.nw)};
  const po={wk:PP.wk,a:tqPoWins(PP,G,T,PS)-tqPoWins(PP,G,T,PP.S),b:tqPoWins(PP,G,O,PS)-tqPoWins(PP,G,O,PP.S),
    g:Object.fromEntries([...give,...get].map(n=>[n,PP.wk.map(w=>tqGames(n,tqWkDays(w)))])),
    gT:give.reduce((s,n)=>s+tqGames(n,PP.days),0),gG:get.reduce((s,n)=>s+tqGames(n,PP.days),0)};
  const risk=[...get,...give].map(n=>tqRisk(n,G));
  const irT=G.ret[T]||[],irO=G.ret[O]||[];
  const e={T,O,me,give,get,x,G,cT,cO,filler,rival,po,risk,irT,irO};e.v=tqVerdict(e);return e;}
function tqVerdict(e){const {x,po,rival,risk,filler}=e,a=x.a,af=x.af,O=e.O,nO=esc(teamName(O));
  const hot=risk.filter(r=>e.get.includes(r.n)&&r.lv>=2);
  if(a<=.02&&af<=.05)return {k:"no",l:"Don't",why:`It doesn't help ${e.T===e.me?"you":esc(teamName(e.T))}: ${tqSgn(a)} categories a week.`};
  if(po.a<=-.3&&a<.4)return {k:"no",l:"Don't",why:`It costs ${tqSgn(po.a)} categories a week in playoff weeks ${po.wk[0]}-${po.wk[po.wk.length-1]}, more than it adds now.`};
  if(a<=.05)return {k:"wait",l:"Wait",why:`The gain comes from the pickup (${esc(x.fa||"a free agent")}), not the trade: by itself it's ${tqSgn(a)}.`};
  if(hot.length)return {k:"wait",l:"Wait",why:`${esc(hot[0].n)} is an injury risk: ${hot[0].why.join(", ")}.`};
  if(rival.close&&x.b>a+.1)return {k:"wait",l:"Wait",why:`It helps ${nO}, a close rival (${ord(rival.rO)}), more than you: ${tqSgn(x.b)} for them vs ${tqSgn(a)} for you.`};
  if(po.a<-.1)return {k:"wait",l:"Wait",why:`Good now (${tqSgn(a)}) but ${tqSgn(po.a)} in the playoff weeks, with ${po.gG} games coming in for ${po.gT} going out.`};
  if(a>=.25)return {k:"do",l:"Do it",why:`Adds ${tqSgn(a)} categories a week by itself${po.a>.1?` and ${tqSgn(po.a)} in the playoff weeks`:""}${filler.some(f=>f.side==="give")?", though one player in it is filler":""}.`};
  return {k:"wait",l:"Wait",why:`A small gain (${tqSgn(a)} a week). Fine to offer, but not one to chase.`};}
// warnings shown on the card
function tqWarn(e){const w=[],nT=e.T===e.me?"you":esc(teamName(e.T)),x=e.x,O=e.O,nO=esc(teamName(O));
  if(e.give.length>e.get.length&&!x.faT.length&&e.irT.length)w.push(["ir",`No open spot for a pickup: ${e.irT.map(i=>`${esc(dashLast(i.n))} ${i.now?"is off IR now":"is back "+(i.back<=TODAY?"today":dow(i.back))}`).join(" and ")}, so ${e.irT.length>1?"they need":"he needs"} the active ${e.irT.length>1?"spots":"spot"}.`]);
  if(x.dT.length)w.push(["dr",`${e.T===e.me?"You'd":esc(teamName(e.T))+" would"} have to drop ${x.dT.map(esc).join(", ")}.`]);
  e.filler.filter(f=>f.side==="give"&&f.same).forEach(f=>{const rest=e.give.filter(n=>n!==f.n).map(n=>esc(dashLast(n))).join(" + ");
    w.push(["fl",`${esc(f.n)} is filler: ${rest} for ${e.get.map(n=>esc(dashLast(n))).join(" + ")} plus dropping him gives ${nT==="you"?"you":"them"} about the same (${tqSgn(f.drop.a)} vs ${tqSgn(e.x.a)})${f.anyway?` (${nT==="you"?"you'd":"they'd"} drop him anyway when IR players return)`:""}. ${f.add>=.05?`${nO} gains ${tqSgn(f.add)} from him, so he may be what gets them to yes.`:f.add<=-.05?`${nO} is worse off with him (${tqSgn(f.add)}), so leave him out.`:`${nO} gains almost nothing from him (${tqSgn(f.add)}).`}`]);});
  e.filler.filter(f=>f.side==="get").forEach(f=>w.push(["fl",`${esc(f.n)} is filler for ${nT}: he'd be your first drop.`]));
  if(x.dO.length)w.push(["dr",`${nO}'s roster is full: they'd likely drop ${x.dO.map(esc).join(", ")}.`]);
  if(e.rival.close&&(e.rival.fix.length||x.b>.15))w.push(["rv",`Helps ${nO}, ${ord(e.rival.rO)} (${e.rival.recO}) to your ${ord(e.rival.rT)}${e.rival.fix.length?`: fixes ${e.rival.fix.map(z=>`${z.c} ${ord(z.b)}→${ord(z.a)}`).join(", ")}`:""}.`]);
  if(Math.abs(e.po.a)>=.1||e.po.gG!==e.po.gT)w.push(["po",`Playoff weeks ${e.po.wk[0]}-${e.po.wk[e.po.wk.length-1]}: ${tqSgn(e.po.a)} a week, ${e.po.gG} games in for ${e.po.gT} out.`]);
  e.risk.filter(r=>r.lv>=1&&e.get.includes(r.n)).forEach(r=>w.push([r.lv>=2?"ih":"im",`${esc(r.n)}: ${r.why.join(", ")}.`]));
  return w;}
// ---- the card: verdict, both numbers, category changes, warnings
function tqCardHtml(e,acts,full){if(!e)return "";const x=e.x,me=e.me,T=e.T,O=e.O,you=T===me;
  const cats=z=>z.length?z.slice(0,4).map(q=>`<span class="tq-c ${q.d>0?"up":"dn"}">${q.d>0?"▲":"▼"} ${esc(q.c)}</span>`).join(""):"";
  const pk=x.faT.length||x.faO.length?`<div class="tq-n tq-fa"><span class="tq-l">With pickup${x.faT.length?` (${x.faT.map(n=>esc(dashLast(n))).join(", ")}, FA, ${you?"you":"them"})`:""}${x.faO.length?` (${nmO(O)} add ${x.faO.map(n=>esc(dashLast(n))).join(", ")})`:""}</span><b class="num">${tqSgn(x.af)}</b><small>them ${tqSgn(x.bf)}</small></div>`:"";
  function nmO(o){return esc(teamName(o));}
  const warn=tqWarn(e);
  return `<div class="tq-card"><div class="tq-v ${e.v.k}"><b>${e.v.l}</b><span>${e.v.why}</span></div>
    <div class="tq-nums"><div class="tq-n"><span class="tq-l">Trade by itself</span><b class="num ${x.a>.05?"okc":x.a<-.05?"badc":""}">${tqSgn(x.a)}</b><small>${you?"you":esc(teamName(T))} · them ${tqSgn(x.b)}</small></div>${pk}</div>
    <div class="tq-cats"><span class="muted">${you?"You":esc(teamName(T))}</span>${cats(e.cT)||`<span class="muted">no category moves much</span>`}<span class="muted tq-sp">${esc(teamName(O))}</span>${cats(e.cO)||`<span class="muted">none</span>`}</div>
    ${warn.length?`<ul class="tq-w">${(full?warn:warn.slice(0,4)).map(([k,t])=>`<li class="w-${k}">${t}</li>`).join("")}${!full&&warn.length>4?`<li class="w-more muted">${warn.length-4} more in Compare</li>`:""}</ul>`:""}
    ${acts||""}</div>`;}
// ---- the detail under Compare
function tqDetHtml(e){if(!e)return "";const G=e.G,mode=G.mode,ns=[...e.give,...e.get],x=e.x;
  const f=(v,c)=>v==null?"–":c[1]==="pct"?pct(v):v.toFixed(1);
  const rows=n=>{const D=DIR[n]||{},src=G.SRC[n],h=recentPG(n,14),ls=TQ_LS&&TQ_LS[n];
    const R=[["Season",D.ss&&D.ss[11]?pgLine(D.ss):null,D.ss?D.ss[11]:0,"season"],["Last 14 days",h?h.pg:null,h?h.g:0,"l14"],["Projection",pgLine(D.pj),D.pj?Math.round(D.pj[11]):0,"proj"],[`${TQ_HS}`,ls?ls.l:null,ls?ls.gp:(TQ_LS?0:"…"),"last"]];
    if(src==="l30"){const r=recentPG(n,30);R.splice(2,0,["Last 30 days",r?r.pg:null,r?r.g:0,"l30"]);}
    return R.map(([lab,l,g,k])=>`<tr class="${k===src?"used":""}"><td class="pl">${lab}${k===src?` <span class="tq-used">used</span>`:""}</td><td class="num">${g||"–"}</td><td class="num">${l?l[K.MIN].toFixed(0):"–"}</td>${CATS.map(c=>`<td class="num">${l?f(val(l,c),c):"–"}</td>`).join("")}</tr>`).join("");};
  const P=e.po,risk=Object.fromEntries(e.risk.map(r=>[r.n,r]));
  const card=n=>{const fm=tqForm(n),r=risk[n],nw=tqNews(n),bo=tqBoost(n),mine=e.give.includes(n),D=DIR[n]||{};
    const tag=fm.k?`<span class="tq-tag ${fm.k}">${fm.t}${mine?(fm.k==="sell"?" · good time to trade him":" · you'd sell low"):(fm.k==="buy"?" · good time to get him":" · you'd buy high")}</span>`:"";
    const zz=v=>v==null?"–":(v>=0?"+":"")+v.toFixed(1);
    return `<div class="tq-p"><div class="tq-ph"><span class="nmb" role="button" tabindex="0" data-pcard="${esc(n)}"><b>${esc(n)}</b></span><small>${esc(D.t||"")} · ${mine?"you send":"you get"} · ${esc(tqDraft(n))}</small>${tag}</div>
      <div class="scroll"><table class="tcmpt tq-t"><thead><tr><th class="pl">Per game</th><th class="num">GP</th><th class="num">MIN</th>${CATS.map(c=>`<th class="num">${c[0]}</th>`).join("")}</tr></thead><tbody>${rows(n)}</tbody></table></div>
      <p class="tq-s">Value per game (z): season ${zz(fm.zs)} · last 14 ${zz(fm.zh)} · projection ${zz(fm.zp)} · ${TQ_HS} ${zz(fm.zl)}${G.AV[n]!=null&&G.AV[n]<1?` · counted at ${Math.round(G.AV[n]*100)}% for the time he's out`:""}</p>
      <p class="tq-s"><b>Health:</b> ${r.st?esc(r.st==="OUT"?"OUT":r.st):"healthy"}${r.ij&&r.ij.t?` (${esc(r.ij.t)})`:""}${r.back?` · back about ${md(r.back)}`:""} · this season ${r.gp} of ${r.tg} team games${r.miss?` (missed ${r.miss})`:""} · ${TQ_HS}: ${r.ls!=null?r.ls+" games":TQ_LS?"no games":"loading…"} · back-to-backs left ${r.b2b}, in the playoffs ${r.b2bP}</p>
      <p class="tq-s"><b>Playoff games</b> (weeks ${P.wk.join(", ")}): ${(P.g[n]||[]).join(" / ")||"–"}</p>
      ${bo.map(b=>`<p class="tq-s tq-tmp">⚠ Up while ${esc(b.m)} is out (since ${md(b.since)}): value ${zz(b.zb)} → ${zz(b.za)} over ${b.g} games, ${b.mb.toFixed(0)} → ${b.ma.toFixed(0)} minutes. May not last when he's back. <span class="muted">Source: ESPN injury report${b.at?`, ${new Date(b.at).toLocaleDateString("en-US",{month:"short",day:"numeric"})}`:""}</span></p>`).join("")}
      ${nw.map(q=>`<p class="tq-s${q.temp?" tq-tmp":""}">${q.temp?"⚠ May not last: ":""}<a href="${esc(q.a.u||"#")}" target="_blank" rel="noopener noreferrer">${esc(q.a.h)}</a> <span class="muted">${esc(newsSrc(q.a)==="CBS"?"CBS Sports":newsSrc(q.a))}, ${new Date(q.a.at).toLocaleDateString("en-US",{month:"short",day:"numeric"})}</span></p>`).join("")}</div>`;};
  const nT=esc(teamName(e.T)),nO=esc(teamName(e.O));
  const roster=(y,s,name)=>`${name}: ${s.names.length} of ${G.cap} active spots after the trade${(G.ret[y]||[]).length?`, counting ${G.ret[y].map(i=>`${esc(i.n)} back from IR ${i.now?"now":"about "+md(i.back)}`).join(", ")}`:""}${G.drops[y].length?`. Before any trade they'd already drop ${G.drops[y].map(esc).join(", ")}`:""}${s.drops.length?`. After it: ${s.drops.map(esc).join(", ")}`:""}${s.free>0?`. ${s.free} open spot${s.free>1?"s":""}`:""}.`;
  return `<div class="tq-det"><p class="flabel">The math</p>
    <p class="anote">Categories a week = how many more categories the team would expect to win against an average team in this league, from per-game totals of the players it would really field. Stats used: <b>${TQ_SRC[mode==="season"?"season":"proj"]}</b> (the row marked <span class="tq-used">used</span>${mode==="season"?"; a player with no games yet uses his projection":"; a player with no projection uses his season or last 30 days"}). Players OUT count for the part of the season after their return date. The trade is scored by itself first; the pickup number adds the best free agent only in an active spot the trade really opens.</p>
    <p class="anote">${roster(e.T,x.sT,nT)} ${roster(e.O,x.sO,nO)}</p>
    <p class="anote"><b>Standings:</b> ${nT} ${ord(e.rival.rT)} (${e.rival.recT}), ${nO} ${ord(e.rival.rO)} (${e.rival.recO}), top ${e.rival.P} make the playoffs.${e.rival.close?` ${nO} is a close rival.`:""} Their category ranks after the trade: ${CATS.map(c=>{const b=G.rank(e.O,c,G.S),a=G.rank(e.O,c,{...G.S,[e.T]:x.nT,[e.O]:x.nO});return `${c[0]} ${ord(b)}${a!==b?`→${ord(a)}`:""}`;}).join(", ")}.</p>
    <p class="anote"><b>Playoff weeks ${P.wk.join(", ")}:</b> ${nT} ${tqSgn(P.a)}, ${nO} ${tqSgn(P.b)} categories a week, from each team's best 10 starters on each day with a game (games in: ${P.gG}, out: ${P.gT}).</p>
    ${ns.map(card).join("")}</div>`;}

// ---- every trade tool uses the card
// 1. Trade targets: the ideas list
{const _tv=targetView;targetView=function(){const h=_tv.apply(this,arguments),list=targetView.list||[],T=targetView.T,O=targetView.O;if(!list.length)return h;
  const can=!mirror()&&!WRITE_BLOCKED&&actTeam()===T&&!(pastDeadline()&&!isCommish());
  const pl=n=>`<span class="nmb" role="button" tabindex="0" data-pcard="${esc(n)}"><b>${esc(n)}</b></span>`;
  const ol=`<ol class="tflist tq-list">${list.map((x,i)=>{const e=tqEval(T,O,x.give,x.get,x);return `<li><div class="tfdeal"><span><span class="muted">You send</span>${x.give.map(pl).join("")}</span><span class="tfar" aria-hidden="true">⇄</span><span><span class="muted">${esc(teamName(O))} sends</span>${x.get.map(pl).join("")}</span></div>
    ${tqCardHtml(e,`<div class="tfacts"><button class="mini-b" data-ttcmp="${i}">Compare</button>${can?`<button class="btn sm" data-ttoffer="${i}">Offer this trade</button>`:""}</div>`)}</li>`;}).join("")}</ol>`;
  const a=h.indexOf('<ol class="tflist">'),b=a<0?-1:h.indexOf("</ol>",a);if(a<0||b<0)return h;
  return (h.slice(0,a)+ol+h.slice(b+5)).replace(/"Cats a week" is how many more categories[^<]*/,`"Trade by itself" is how many more categories each team would expect to win a week against an average team, with the players it would really field: IR players due back within a week take active spots, and when a roster is over the limit its lowest-value players are the likely drops. "With pickup" adds the best free agent only in a spot the trade really opens. Ranked on the trade by itself. Compare has the full breakdown.`)
    .replace("IR players are left out, and so are OUT players' stats.","Counts IR players due back within a week; OUT players count after their return date.");};}
// 2. Trade radar on the dashboard
DW.tg.view=function(w,T){if(tgrDeadline())return `<p class="dempty">The trade deadline has passed. Pickups are your only moves now: see the Win-the-week planner.</p>`;
  const r=dTradeRadar(T);if(!r)return `<p class="dempty tg-busy">Checking every team's roster for deals that work for both sides…</p>`;
  if(!r.list.length)return `<p class="dempty">No trade found that clearly helps both you and the other team right now. Rosters change every day, so check back after the next injury or pickup.</p>`;
  TGR_LIST=r.list;const ed=dCanEdit(T),phone=PHONE()||w.s==="s";
  const nm=ns=>ns.map(n=>`<span class="tg-p">${dFace(n,(DIR[n]||{}).t,"sm")}<b>${dashNm(n)}</b></span>`).join("");
  return `<p class="tg-sum">Your roster wins about <b class="num">${r.base.toFixed(1)}</b> of ${CATS.length} categories a week against an average team, counting IR players due back this week. Each deal is scored by itself first; a pickup is shown apart.</p>
    <ol class="tg-l">${r.list.slice(0,phone?3:6).map((x,i)=>{const e=tqEval(T,x.O,x.give,x.get,x);
      return `<li><div class="tg-top"><span class="hav op xs">${esc(tmInit(x.O))}</span><b>${esc(TEAMS[x.O].name)}</b></div>
      <div class="tg-sw"><div><small>You give</small>${nm(x.give)}</div><span class="tg-ar" aria-hidden="true">⇄</span><div><small>You get</small>${nm(x.get)}</div></div>
      ${tqCardHtml(e,`<div class="tg-act"><button class="btn sm ghost" data-tqcmp="${i}">Compare</button><button class="btn sm ghost" data-tgpkg="${i}">Tweak in Trade packages</button>${ed?`<button class="btn sm" data-tgoffer="${i}">Offer trade</button>`:""}</div>`)}</li>`;}).join("")}</ol>
    <p class="dsm muted">ESPN projections; OUT players count after their return date. Only deals where the other manager also comes out ahead are shown.</p>`;};
document.addEventListener("click",e=>{const b=e.target.closest("[data-tqcmp]");if(!b)return;e.preventDefault();e.stopPropagation();const x=TGR_LIST[+b.dataset.tqcmp];if(!x)return;TCMODE="proj";openCmp(dashT(),x.O,x.give,x.get);},true);
// 3. Trade finder (Analytics › Insights and League › Trades › Find trades)
{const _tf=tradeFinderView;tradeFinderView=function(T){const h=_tf.apply(this,arguments),list=tradeFinderView.list||[];if(!list.length)return h;
  const can=!mirror()&&!WRITE_BLOCKED&&actTeam()===T,keep=TT.mode;TT.mode="proj";
  const pl=n=>`<span class="nmb" role="button" tabindex="0" data-pcard="${esc(n)}"><b>${esc(n)}</b></span>`;
  let ol="";try{ol=`<ol class="tflist tq-list">${list.map((x,i)=>`<li><div class="tfdeal"><span><span class="muted">You send</span> ${pl(x.give[0])}</span><span class="tfar" aria-hidden="true">⇄</span><span><span class="muted">${esc(teamName(x.O))} sends</span> ${pl(x.get[0])}</span></div>
    ${tqCardHtml(tqEval(T,x.O,x.give,x.get),`<div class="tfacts"><button class="mini-b" data-tfcmp="${i}">Compare</button>${can?`<button class="btn sm" data-tfoffer="${i}">Offer this trade</button>`:""}</div>`)}</li>`).join("")}</ol>`;}finally{TT.mode=keep;}
  const a=h.indexOf('<ol class="tflist">'),b=a<0?-1:h.indexOf("</ol>",a);return a<0||b<0?h:h.slice(0,a)+ol+h.slice(b+5);};}
// 4. Compare / trade check sheet (offers, counters, the propose sheet, every Compare button)
{const _ti=tradeImpactHtml;tradeImpactHtml=function(T,O,give,get){const h=_ti.apply(this,arguments);if(!O||!T||(!give.length&&!get.length))return h;
  const keep=TT.mode,m=typeof TCMODE!=="undefined"&&TCMODE==="season"?"season":"proj";TT.mode=m;
  try{const me=myTeamNum(),flip=me&&tnum(O)===me,e=flip?tqEval(O,T,get,give):tqEval(T,O,give,get);if(!e)return h;
    tqRefresh.last=()=>{const box=$("#sheetBody .tq-wrap");if(box){const k2=TT.mode;TT.mode=m;try{const e2=flip?tqEval(O,T,get,give):tqEval(T,O,give,get);box.innerHTML=tqCardHtml(e2,"",1)+tqDetHtml(e2);}finally{TT.mode=k2;}}};
    return `<div class="tq-wrap">${tqCardHtml(e,"",1)}${tqDetHtml(e)}</div><p class="flabel">Category totals</p>${h}`;}catch(err){console.warn("trade card",err);return h;}finally{TT.mode=keep;}};}
// 5. Trade packages: the card above Team impact when both sides have a team
{const _pt=pkTeamsSec;pkTeamsSec=function(R){const h=_pt.apply(this,arguments);try{const A=+PK.a.t,B=+PK.b.t;if(!A||!B||A===B)return h;
  const give=PK.a.ns.filter(n=>ownerNow(n)===A),get=PK.b.ns.filter(n=>ownerNow(n)===B);if(!give.length&&!get.length)return h;
  const keep=TT.mode;TT.mode=PK.mode==="season"?"season":"proj";let e;try{e=tqEval(A,B,give,get);}finally{TT.mode=keep;}
  return sec("Verdict",`${esc(teamName(A))}'s side · scored by itself, then with a pickup`,tqCardHtml(e,`<div class="tfacts"><button class="mini-b" data-tqpk="1">Compare: full breakdown</button></div>`))+h;}catch(err){console.warn("pkg card",err);return h;}};}
document.addEventListener("click",e=>{const b=e.target.closest("[data-tqpk]");if(!b)return;e.preventDefault();e.stopPropagation();const A=+PK.a.t,B=+PK.b.t;
  TCMODE=PK.mode==="season"?"season":"proj";openCmp(A,B,PK.a.ns.filter(n=>ownerNow(n)===A),PK.b.ns.filter(n=>ownerNow(n)===B));},true);

{const s=document.createElement("style");s.textContent=`
.tq-card{display:flex;flex-direction:column;gap:6px;margin-top:6px}
.tq-v{display:flex;gap:8px;align-items:baseline;padding:6px 10px;border-radius:10px;border:1px solid var(--line);font-size:.84rem;line-height:1.35}
.tq-v b{flex:none;font-size:.78rem;letter-spacing:.04em;text-transform:uppercase;padding:2px 8px;border-radius:999px;color:#fff}
.tq-v.do{border-color:#22c55e;background:color-mix(in srgb,#22c55e 9%,transparent)}.tq-v.do b{background:#16a34a}
.tq-v.wait{border-color:#f59e0b;background:color-mix(in srgb,#f59e0b 9%,transparent)}.tq-v.wait b{background:#d97706}
.tq-v.no{border-color:#ef4444;background:color-mix(in srgb,#ef4444 8%,transparent)}.tq-v.no b{background:#dc2626}
.tq-nums{display:flex;flex-wrap:wrap;gap:8px}.tq-n{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;font-size:.8rem}.tq-n b{font-size:1rem}.tq-n small{color:var(--muted)}
.tq-n .tq-l{color:var(--muted);font-size:.72rem;text-transform:uppercase;letter-spacing:.05em}.tq-fa{padding-left:8px;border-left:1px dashed var(--line)}
.tq-cats{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:.74rem}.tq-sp{margin-left:6px}
.tq-c{padding:1px 7px;border-radius:999px;border:1px solid var(--line)}.tq-c.up{color:#16a34a;border-color:#86efac}.tq-c.dn{color:#dc2626;border-color:#fca5a5}
.tq-w{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px;font-size:.76rem;line-height:1.35}
.tq-card .tq-w>li{padding:0 0 0 18px;position:relative;border:0;margin:0;background:none;display:block;box-shadow:none;min-height:0}.tq-w li::before{position:absolute;left:0;content:"⚠";color:#d97706}
.tq-w li.w-more::before{content:"…"}.tq-w li.w-ih::before{content:"✚";color:#dc2626}.tq-w li.w-im::before{content:"✚";color:#d97706}.tq-w li.w-po::before{content:"🏆"}.tq-w li.w-rv::before{content:"⚔"}
.tq-det{margin-top:10px}.tq-p{border-top:1px dashed var(--line);padding:8px 0}.tq-ph{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}.tq-ph small{color:var(--muted)}
.tq-t tr.used td{font-weight:700}.tq-used{font-size:.62rem;padding:0 5px;border-radius:999px;background:var(--accent,#2f6fed);color:#fff;font-weight:700;vertical-align:middle}
.tq-s{margin:4px 0;font-size:.78rem;line-height:1.4}.tq-tmp{color:#b45309}
.tq-tag{font-size:.7rem;padding:1px 8px;border-radius:999px;border:1px solid var(--line)}.tq-tag.sell{color:#d97706;border-color:#fcd34d}.tq-tag.buy{color:#16a34a;border-color:#86efac}
.tq-list>li{gap:4px}.dash.dnep .tq-v{background:rgba(255,255,255,.04)}
`;document.head.appendChild(s);}
