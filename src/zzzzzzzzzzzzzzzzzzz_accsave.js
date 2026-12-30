/* ============================================================================
   3.06 (BUG-430..433) Accuracy › Saved each morning (Arp 2026-12-30: "lets do that and do it from 1st of 2027.
   Also make a note of when it started grading for future reference in the app").
   From Dec 30, 2026 (day AC_START; first planned for Jan 1, 2027) the app saves what it really showed each morning, so those numbers can be
   graded exactly instead of replayed:
     acc/<season>_d<day>          every matchup's win chance, category chances and projected totals, the
                                  day-to-day chances of rostered players with a game that day, playoff chances
                                  and the power ranking order
     accp/<season>_d<day>_t<team> the Win-the-week planner's plan for a team (win chance with and without it,
                                  the moves), saved when a logged-in app works it out
   Any logged-in app writes them, before the first tip-off (the last write before tip-off wins; after tip-off
   only a day with nothing saved yet gets one, marked late). New collections, no server change.
   The grading block (ACS ENGINE) has no DOM and is tested in tools/test_acc.js.
   ============================================================================ */
const AC_START=72;   // Wed Dec 30, 2026 (day 1 = Tue Oct 20, 2026); Arp moved it up from Jan 1 ("i dont mind extra data")
const AC_START_TXT="December 30, 2026";

/* ---- ACS ENGINE ---- */
const acsR=(v,d=1)=>Math.round(v*10**d)/10**d;
// grade saved win chances: docs [{sp,m:[[A,B,p,cp[],finA,finB]]}], res(n,A,B) -> 1/0/.5 for A, or null while unfinished
function acsWins(docs,weekOf,res){const rows=[],cats=[];
  docs.forEach(D=>{const n=weekOf(D.sp);(D.m||[]).forEach(x=>{const o=res(n,x[0],x[1]);if(o==null)return;rows.push({p:x[2],o,sp:D.sp,n,late:!D.pre});
    (x[3]||[]).forEach((p,i)=>{const w=res.cat?res.cat(n,x[0],x[1],i):null;if(w==null||w===.5)return;cats.push({p,o:w,i});});});});
  return {rows,cats};}
// day-to-day chances: docs [{sp,dtd:{name:[p,word]}}], played(name,sp) -> true/false/null (null = no box scores yet)
const ACS_DB=[[0,.35,"Under 35%"],[.35,.65,"35–65%"],[.65,.95,"65–95%"],[.95,1.01,"95%+"]];
function acsDtd(docs,played){const r=[];docs.forEach(D=>{Object.entries(D.dtd||{}).forEach(([n,v])=>{const pl=played(n,D.sp);if(pl==null)return;r.push({n,sp:D.sp,p:v[0],w:v[1],o:pl?1:0});});});
  const bk=ACS_DB.map(([lo,hi,l])=>{const x=r.filter(q=>q.p>=lo&&q.p<hi),said=x.reduce((s,q)=>s+q.p,0);return {l,n:x.length,won:x.reduce((s,q)=>s+q.o,0),rate:x.length?x.reduce((s,q)=>s+q.o,0)/x.length:null,said:x.length?said/x.length:null};});
  const words={};r.forEach(q=>{const k=q.w||"other";const w=words[k]||(words[k]={w:k,n:0,pl:0,said:0});w.n++;w.pl+=q.o;w.said+=q.p;});
  return {n:r.length,bk,words:Object.values(words).sort((a,b)=>b.n-a.n).map(w=>({...w,rate:w.pl/w.n,said:w.said/w.n})),brier:r.length?r.reduce((s,q)=>s+(q.p-q.o)**2,0)/r.length:null};}
// planner: plans [{T,sp,w0,w1,mv:[[add,drop,from]]}], made(T,add,sp) -> pickup row {won[],cost[]} or null, res(n,T) -> 1/0/.5 or null
function acsPlans(plans,weekOf,made,res){const byTW={};
  plans.forEach(P=>{const n=weekOf(P.sp),k=P.T+"|"+n;(byTW[k]=byTW[k]||[]).push({...P,n});});
  let sugg=0,done=0,won=0,cost=0;const seen=new Set(),wk=[];
  Object.values(byTW).forEach(list=>{list.sort((a,b)=>a.sp-b.sp);const first=list[0],o=res(first.n,first.T);if(o==null)return;let mv=0;
    list.forEach(P=>(P.mv||[]).forEach(([a])=>{const key=P.T+"|"+P.n+"|"+a;if(seen.has(key))return;seen.add(key);sugg++;const r=made(P.T,a,P.sp);if(r){done++;mv++;won+=r.won.length;cost+=r.cost.length;}}));
    wk.push({T:first.T,n:first.n,w0:first.w0,w1:first.w1,o,made:mv});});
  const fol=wk.filter(x=>x.made),not=wk.filter(x=>!x.made),avg=(l,f)=>l.length?l.reduce((s,x)=>s+f(x),0)/l.length:null;
  return {sugg,done,won,cost,weeks:wk.length,fol:{n:fol.length,said:avg(fol,x=>x.w1),won:avg(fol,x=>x.o)},not:{n:not.length,said:avg(not,x=>x.w0),won:avg(not,x=>x.o)}};}
// playoff chances, once the regular season is over: Brier and buckets on made / missed
function acsPlayoffs(docs,inPO){const r=[];docs.forEach(D=>Object.entries(D.po||{}).forEach(([T,p])=>r.push({p,o:inPO(+T)?1:0})));
  return {n:r.length,brier:r.length?r.reduce((s,q)=>s+(q.p-q.o)**2,0)/r.length:null};}
// power rankings: on each matchup's first saved morning, did the higher-ranked team win?
function acsPower(docs,weekOf,pairs,res){const firstOf={};docs.forEach(D=>{if(!D.pr)return;const n=weekOf(D.sp);if(!firstOf[n]||D.sp<firstOf[n].sp)firstOf[n]=D;});
  let n=0,hit=0;Object.entries(firstOf).forEach(([w,D])=>{(pairs(+w)||[]).forEach(([A,B])=>{const o=res(+w,A,B);if(o==null)return;const ra=D.pr.indexOf(A),rb=D.pr.indexOf(B);if(ra<0||rb<0)return;n++;hit+=o===.5?.5:(ra<rb)===(o===1)?1:0;});});
  return {n,hit,rate:n?hit/n:null};}
/* ---- END ACS ENGINE ---- */

// ---------------------------------------------------------------- saving
const acsId=sp=>`${SEASON}_d${sp}`;
// minutes ET of the first tip-off on day sp, or null when no games
function acsFirstTip(sp){let m=null;for(const t in SCHED){const g=SCHED[t][sp];if(g&&g[2]!=null&&(m==null||g[2]<m))m=g[2];}return m;}
const acsPre=()=>{const m=acsFirstTip(TODAY);if(m==null)return false;const now=typeof etMinutes==="function"?etMinutes():0;return now<m&&!(LIVE&&LIVE.day===TODAY&&Object.values(LIVE.g||{}).some(g=>g.s!=="pre"));};
const acsLogged=()=>!!(SESSION&&(SESSION.s||SESSION.h))&&!Store.local;
function acsCan(kind){try{if(!L||!SEASON||!acsLogged()||TODAY<AC_START||TODAY>SEASON_END||!Object.keys(TEAMS).length)return false;
  if(acsFirstTip(TODAY)==null)return false;const k="dfAccW_"+kind+"_"+acsId(TODAY),last=+localStorage.getItem(k)||0,pre=acsPre();
  // before tip-off: refresh every 45 min; after tip-off: only if this device saved nothing today (the server copy is checked too)
  if(pre)return Date.now()-last>45*6e4;return !last;}catch(e){return false;}}
const acsMark=kind=>{try{localStorage.setItem("dfAccW_"+kind+"_"+acsId(TODAY),String(Date.now()));}catch(e){}};
function acsDoc(){const n=weekOf(TODAY)[0],ds=weekDaysAll(n),sv=DAYS;let m=[];
  // fcProj reads the shown week's DAYS: work on this matchup's days
  DAYS=ds;try{m=(W[n]||[]).filter(([a,b])=>TEAMS[a]&&TEAMS[b]).map(([a,b])=>{const A=fcProj(a),B=fcProj(b);
    return [a,b,acsR(winProb(A,B),4),CATS.map(c=>acsR(typeof catP==="function"?catP(A,B,c):.5,3)),A.fin.slice(0,10).map(v=>acsR(v)),B.fin.slice(0,10).map(v=>acsR(v))];});}finally{DAYS=sv;}
  const dtd={};Object.values(TEAMS).forEach(T=>T.P.forEach(p=>{if(p.sl[TODAY]==null||!gameOn(p.t,TODAY))return;const st=INJ[p.n];if(st!=="DAY_TO_DAY"&&st!=="OUT")return;
    const i=playInfo(p.n,TODAY);if(!(i.p>0&&i.p<1))return;dtd[p.n]=[acsR(i.p,2),i.w||st];}));
  let po=null;try{const o=typeof dPlayoffOdds==="function"&&n<=regWeeks()?dPlayoffOdds():null;if(o&&o.rows)po=Object.fromEntries(o.rows.map(r=>[r.id,acsR(r.p,3)]));}catch(e){}
  let pr=null;try{pr=typeof powerRows==="function"?powerRows().map(r=>r.x):null;}catch(e){}
  return {season:SEASON,sp:TODAY,n,at:Date.now(),pre:acsPre(),m,dtd,po,pr};}
async function acsSave(){if(!acsCan("d"))return;acsMark("d");
  try{if(!acsPre()){const old=await Store.get("acc",acsId(TODAY));if(old)return;}await Store.set("acc",acsId(TODAY),acsDoc());}catch(e){console.warn("accuracy save",e);}}
// the planner's plan for a team, when this app works it out
function acsPlanSave(T,r){if(!r||r.done||r.w0==null||!acsCan("p"+T))return;acsMark("p"+T);
  const id=`${acsId(TODAY)}_t${T}`,doc={season:SEASON,sp:TODAY,T,at:Date.now(),pre:acsPre(),w0:acsR(r.w0,4),w1:acsR(r.w1,4),
    mv:(r.moves||[]).filter(x=>x&&x.x).map(x=>[x.x.n,x.drop||null,x.from])};
  (async()=>{try{if(!doc.pre){const old=await Store.get("accp",id);if(old)return;}await Store.set("accp",id,doc);}catch(e){console.warn("planner save",e);}})();}
if(typeof dPlan==="function"){const _dp=dPlan;dPlan=function(T){const r=_dp.apply(this,arguments);try{if(r&&!r.done&&TODAY===todaySp())acsPlanSave(T,r);}catch(e){}return r;};}
// try a little after the data loads, then every 15 minutes while the app is open
let ACS_T=null;function acsKick(){clearTimeout(ACS_T);ACS_T=setTimeout(()=>{acsSave();},20e3);}
{const _rb=rebuild;rebuild=function(){const r=_rb.apply(this,arguments);try{if(TODAY>=AC_START)acsKick();}catch(e){}return r;};}
setInterval(()=>{try{if(!document.hidden&&TODAY>=AC_START)acsSave();}catch(e){}},15*6e4);

// ---------------------------------------------------------------- reading + grading
let ACS={d:[],p:[],on:false,key:null,g:null};
function acsWatch(){if(ACS.on||!SEASON)return;ACS.on=true;
  try{UNSUB.push(Store.watch("acc",SEASON,d=>{ACS.d=d;ACS.key=null;if(nav==="analytics"&&SUB.analytics==="acc")renderRosters();}));
    UNSUB.push(Store.watch("accp",SEASON,d=>{ACS.p=d;ACS.key=null;if(nav==="analytics"&&SUB.analytics==="acc")renderRosters();}));}catch(e){ACS.on=false;}}
function acsGrade(){const key=[ACS.d.length,ACS.p.length,TODAY,Object.keys(STATS).length,UPDATED].join("|");if(ACS.key===key&&ACS.g)return ACS.g;
  const D=ACS.d.filter(x=>x.sp>=AC_START),wk=sp=>weekOf(sp)[0],done=n=>weekDone(n)&&(W[n]||[]).length;
  const wt2=(T,n)=>dayTotals(T,weekDaysAll(n))||ZERO();
  const res=(n,A,B)=>{if(!done(n)||!TEAMS[A]||!TEAMS[B])return null;const r=h2h(wt2(A,n),wt2(B,n));return r[0]>r[1]?1:r[0]<r[1]?0:.5;};
  res.cat=(n,A,B,i)=>{if(!done(n)||!TEAMS[A]||!TEAMS[B])return null;const c=CATS[i];if(!c)return null;const x=val(wt2(A,n),c),y=val(wt2(B,n),c);return Math.abs(x-y)<1e-9?.5:x>y?1:0;};
  const played=(n,sp)=>{if(sp>=TODAY||!STATS[sp])return null;const l=(DAYLINES[n]||{})[sp];return !!(l&&(l[10]==null||l[10]>0));};
  const resT=(n,T)=>{const O=opponentIn(T,n);return O?res(n,T,O):null;};
  const all=[];try{WEEKS.forEach(w=>{if(w[2]>=TODAY||w[2]<AC_START)return;piAll(w).forEach(r=>all.push(r));});}catch(e){}
  const made=(T,a,sp)=>all.find(r=>r.T===T&&r.add===a&&r.from>=sp&&r.from<=weekOf(sp)[2])||null;
  const reg=regWeeks(),poDone=weekDone(reg),seeds=poDone?new Set(standOrder().slice(0,Math.min(+L.playoffTeams||4,Object.keys(TEAMS).length))):null;
  const g={days:D.length,first:D.length?Math.min(...D.map(x=>x.sp)):null,late:D.filter(x=>!x.pre).length,
    win:acsWins(D,wk,res),dtd:acsDtd(D,played),plan:acsPlans(ACS.p.filter(x=>x.sp>=AC_START),wk,made,resT),
    po:poDone?acsPlayoffs(D.filter(x=>x.po&&wk(x.sp)<=reg),T=>seeds.has(T)):null,pw:acsPower(D,wk,n=>W[n],res)};
  ACS.key=key;ACS.g=g;return g;}
function acsHtml(){acsWatch();
  const note=`<p class="ac-start">Saving started <b>${AC_START_TXT}</b>. Every morning since, the app saves what it really showed, so these grades are exact, not a replay.</p>`;
  if(TODAY<AC_START)return `<section class="panel ac-saved"><h3>Saved each morning</h3>${note.replace("Saving started","Saving starts").replace("Every morning since, the app saves","From then on, every morning the app saves")}
    <p class="muted ac-sm">What gets saved: every matchup's win chance, category chances and projected totals, the chances given to day-to-day players, playoff chances, the power ranking order, and the Win-the-week planner's plans. Grades show up here as matchups finish.</p></section>`;
  let G;try{G=acsGrade();}catch(e){console.warn(e);return `<section class="panel ac-saved"><h3>Saved each morning</h3>${note}<p class="muted">Couldn't grade the saved numbers: ${esc(e.message||e)}</p></section>`;}
  const W0=G.win.rows,hit=typeof acHit==="function"?acHit(W0):0,br=typeof acBrier==="function"?acBrier(W0):null;
  const lab=[[.9,"Safe (90%+)",.95],[.6,"Leaning (60–90%)",.75],[.5,"Toss-up (50–60%)",.55]].map(([lo,l,s])=>({lo,l,said:s,n:0,won:0}));
  G.win.cats.forEach(q=>{const f=Math.max(q.p,1-q.p);if(Math.abs(q.p-.5)<1e-9)return;const b=lab.find(x=>f>=x.lo);b.n++;b.won+=q.p>=.5?q.o:1-q.o;});
  const P=G.plan,pc=v=>v==null?"–":Math.round(v*100)+"%";
  const body=!W0.length&&!G.dtd.n?`<p class="muted">${G.days?`${G.days} morning${G.days===1?"":"s"} saved so far.`:"Nothing saved yet."} Grades show up once a matchup with saved mornings is finished and box scores are in.</p>`:`
    <p>${G.days} morning${G.days===1?"":"s"} saved${G.late?` (${G.late} saved after tip-off, when no one had the app open earlier)`:""}.</p>
    ${W0.length?`<h4>Win chance, as shown</h4><p>The favorite won <b>${Math.round(hit)} of ${W0.length}</b> (${pc(hit/W0.length)}). Score ${br!=null?br.toFixed(3):"–"} (always saying 50% scores 0.250, lower is better).</p>${acCalTable(acBucket(W0))}
      <h4>Category chances, as shown</h4>${acCalTable(lab.map(b=>({...b,rate:b.n?b.won/b.n:null})),{what:"Won"})}`:""}
    ${G.dtd.n?`<h4>Day-to-day players</h4><p>${G.dtd.n} times the app gave a rostered player less than a sure chance to play. Did he play?</p>${acCalTable(G.dtd.bk.map(b=>({...b})),{what:"Played"})}
      <div class="ac-tw"><table class="ac-tb"><thead><tr><th>Injury note</th><th class="num">Times</th><th class="num">App said</th><th class="num">Played</th></tr></thead><tbody>${G.dtd.words.map(w=>`<tr><td>${esc(w.w)}</td><td class="num">${w.n}</td><td class="num">${pc(w.said)}</td><td class="num">${pc(w.rate)}</td></tr>`).join("")}</tbody></table></div>
      <p class="muted ac-sm">These chances are rule-of-thumb numbers (probable 90%, questionable 50%, doubtful 20%, no word 60%). This is how to check them and tune them.</p>`:""}
    <h4>Win-the-week planner</h4>${P.sugg?`<p>The planner suggested ${P.sugg} pickup${P.sugg===1?"":"s"} in finished matchups and managers made ${P.done}. Those won ${P.won} categor${P.won===1?"y":"ies"} and cost ${P.cost}.</p>
      <div class="ac-tw"><table class="ac-tb"><thead><tr><th></th><th class="num">Team-weeks</th><th class="num">Planner said</th><th class="num">Really won</th></tr></thead><tbody>
      <tr><td>Made a planned move</td><td class="num">${P.fol.n}</td><td class="num">${pc(P.fol.said)}</td><td class="num">${pc(P.fol.won)}</td></tr>
      <tr><td>Made none</td><td class="num">${P.not.n}</td><td class="num">${pc(P.not.said)}</td><td class="num">${pc(P.not.won)}</td></tr></tbody></table></div>
      <p class="muted ac-sm">"Planner said" is its win chance on the first saved morning: with its moves for teams that made one, without them for teams that didn't. Plans are saved when someone logged in opens the planner.</p>`
      :`<p class="muted">No saved plans in a finished matchup yet. Plans are saved when someone logged in opens the planner.</p>`}
    <h4>Power rankings and playoff chances</h4><p>${G.pw.n?`The higher-ranked team on the power rankings won ${Math.round(G.pw.hit)} of ${G.pw.n} matchups (${pc(G.pw.rate)}).`:"Power rankings are graded once a matchup with a saved morning finishes."} ${G.po?`Playoff chances score ${G.po.brier!=null?G.po.brier.toFixed(3):"–"} over ${G.po.n} saved team-mornings (lower is better).`:"Playoff chances are graded when the regular season ends."}</p>`;
  return `<section class="panel ac-saved"><h3>Saved each morning</h3>${note}${body}</section>`;}
// the saved section leads the Accuracy tab, the replay follows
{const _v=accView;accView=function(){const h=_v.apply(this,arguments);let s="";try{s=acsHtml();}catch(e){console.warn(e);}
  const i=h.indexOf('<div class="ac-aws">');return i>=0?h.slice(0,i)+s+h.slice(i):h+s;};}
{const s=document.createElement("style");s.textContent=`
.ac-start{margin:0 0 8px;padding:8px 11px;border-radius:10px;background:var(--accent-wash);font-size:.84rem}
.ac-saved h4{margin:14px 0 4px}
`;document.head.appendChild(s);}
