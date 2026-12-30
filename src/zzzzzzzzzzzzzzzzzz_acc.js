/* ============================================================================
   3.05 (BUG-426..429) Analytics › Accuracy (Arp 2026-12-30: "to see how accurate the projections for the app
   has been vs what actually happens" + "anything that helps gauge the tools in the app").
   Past projections were never saved, so every finished matchup is replayed: for each morning of the matchup it
   rebuilds what the app would have said with only what was known that morning (the box scores so far, each
   team's roster and lineup that day, the same per-game projections the app uses, and the same win-chance math),
   then checks it against how the matchup really ended. Graded:
     - win chance (does 70% win about 70% of the time? by day of the matchup; every matchup)
     - category chances and the projected record (each category called right or wrong)
     - projected totals (too high or too low, per category)
     - player projections (ESPN's projection the app uses vs season so far vs last 14 days, game by game)
     - pickups and the planner's picks (from Pickup impact's box-score scoring)
   The engine (AC ENGINE block) has no DOM and is tested on its own (tools/test_acc.js).
   ============================================================================ */

/* ---- AC ENGINE ---- */
// X is the data the engine reads, so tests can hand it a made-up league:
//   cats, weeks [[n,first,last]], pairs(n) [[A,B]], team(T) {name,P:[{n,t,sl:{sp:slot},d:{sp:line}}]},
//   game(t,sp), pj(n) per-game line or null, lines(n) {sp:line}, hasDay(sp), today, wp(A,B), cp(A,B,c), val, h2h
const AC_NS=10;   // stats 0..9 (PTS BLK STL AST REB 3PM FGM FGA FTM FTA); 10 = minutes
const acZ=()=>new Array(AC_NS).fill(0);
const acPlayed=l=>!!l&&(l[10]==null||l[10]>0);
// per-game line from season totals before day d (needs 3 games)
function acSeasonPG(lines,d,from=1,minG=3){const t=acZ();let g=0;for(const k in lines){const sp=+k;if(sp<from||sp>=d)continue;const l=lines[k];if(!acPlayed(l))continue;g++;for(let i=0;i<AC_NS;i++)t[i]+=+l[i]||0;}
  return g>=minG?t.map(v=>v/g):null;}
// what the app would have used that morning: ESPN's projection, else his season so far (same order as pjOf)
// 3.10 (BUG-440): blended like pjOf, ESPN weight 10/(10+games before that day)
function acProjPG(X,n,d){const pj=X.pj(n),ln=X.lines(n),ss=acSeasonPG(ln,d);if(!pj||!ss)return pj||ss;
  let g=0;for(const k in ln)if(+k<d&&acPlayed(ln[k]))g++;const w=10/(10+g);return pj.map((v,i)=>w*v+(1-w)*(ss[i]||0));}
// injuries weren't saved day by day, so a player who missed his NBA team's last two games (with box scores in) counts as out
function acOut(X,p,d){let seen=0;for(let x=d-1;x>=Math.max(1,d-14)&&seen<2;x--){if(!X.game(p.t,x)||!X.hasDay(x))continue;if(acPlayed((p.d||{})[x]))return false;seen++;}return seen>=2;}
const acStart=(p,sp)=>{const s=p.sl?p.sl[sp]:null;return s!=null&&s<12;};
// one team's matchup as of the morning of day d: now = started box scores before d, fin = now + what's left with
// that morning's roster and lineup; act = how it really ended
function acTeamAt(X,T,days,d){const P=X.team(T).P,now=acZ(),rem=acZ(),act=acZ();
  P.forEach(p=>{days.forEach(sp=>{const l=(p.d||{})[sp];if(l&&acStart(p,sp)){for(let i=0;i<AC_NS;i++){act[i]+=+l[i]||0;if(sp<d)now[i]+=+l[i]||0;}}});
    if(!acStart(p,d)||acOut(X,p,d))return;const pg=acProjPG(X,p.n,d);if(!pg)return;
    days.forEach(sp=>{if(sp>=d&&X.game(p.t,sp))for(let i=0;i<AC_NS;i++)rem[i]+=+pg[i]||0;});});
  return {now,fin:now.map((v,i)=>v+rem[i]),act};}
const acRes=r=>r[0]>r[1]?1:r[0]<r[1]?0:.5;
// every finished matchup, replayed each morning
function acReplay(X){const out=[];
  X.weeks.forEach(([n,a,b])=>{if(b>=X.today)return;const days=[];for(let sp=a;sp<=b;sp++)days.push(sp);
    (X.pairs(n)||[]).forEach(([A,B])=>{if(!X.team(A)||!X.team(B))return;let fA=null,fB=null;const pts=[];
      days.forEach((d,di)=>{if(!X.hasDay(d))return;const sa=acTeamAt(X,A,days,d),sb=acTeamAt(X,B,days,d);fA=sa.act;fB=sb.act;
        const As={now:sa.now,fin:sa.fin,done:false},Bs={now:sb.now,fin:sb.fin,done:false};
        pts.push({d,di,p:X.wp(As,Bs),pr:X.h2h(sa.fin,sb.fin),cp:X.cats.map(c=>X.cp(As,Bs,c)),fa:sa.fin,fb:sb.fin});});
      if(!pts.length)return;const fin=X.h2h(fA,fB);
      out.push({n,A,B,days:days.length,pts,actA:fA,actB:fB,fin,res:acRes(fin),
        cw:X.cats.map(c=>{const x=X.val(fA,c),y=X.val(fB,c);return Math.abs(x-y)<1e-9?.5:x>y?1:0;})});});});
  return out;}
// favorite buckets: how sure the app was of the team it favored
const AC_BK=[[.5,.6,"50–60%"],[.6,.7,"60–70%"],[.7,.8,"70–80%"],[.8,.9,"80–90%"],[.9,1.01,"90%+"]];
function acBucket(rows){return AC_BK.map(([lo,hi,l])=>{const r=rows.filter(x=>{const f=Math.max(x.p,1-x.p);return f>=lo&&f<hi;});
  const won=r.reduce((s,x)=>s+(x.p>=.5?x.o:1-x.o),0),said=r.reduce((s,x)=>s+Math.max(x.p,1-x.p),0);
  return {l,n:r.length,won,rate:r.length?won/r.length:null,said:r.length?said/r.length:null};});}
const acBrier=rows=>rows.length?rows.reduce((s,x)=>s+(x.p-x.o)**2,0)/rows.length:null;
// the favorite won (a tie counts half); a 50/50 call counts half
const acHit=rows=>rows.reduce((s,x)=>s+(Math.abs(x.p-.5)<1e-9?.5:x.p>.5?x.o:1-x.o),0);
// the morning a point stands for: first day, the middle, the last day
const acAt=(m,w)=>w==="start"?m.pts[0]:w==="last"?m.pts[m.pts.length-1]:m.pts[Math.min(m.pts.length-1,Math.floor((m.days-1)/2))];
function acSummary(X,M){const all=[],start=[],byDay={};
  M.forEach(m=>m.pts.forEach(pt=>{const r={p:pt.p,o:m.res};all.push(r);if(pt===m.pts[0])start.push(r);(byDay[pt.di]=byDay[pt.di]||[]).push(r);}));
  const days=Object.keys(byDay).map(Number).sort((a,b)=>a-b).map(di=>({di,n:byDay[di].length,brier:acBrier(byDay[di]),hit:acHit(byDay[di])/byDay[di].length}));
  // categories: chance labels over every morning, calls at the start and the middle
  const lab=[[.9,"Safe (90%+)"],[.6,"Leaning (60–90%)"],[.5,"Toss-up (50–60%)"]].map(([lo,l])=>({lo,l,n:0,won:0}));
  const cat=X.cats.map(c=>({c:c[0],n:0,hit:0,mid:0,nm:0,miss:0,bias:0,nb:0}));
  const toss=[];
  M.forEach(m=>{m.pts.forEach(pt=>pt.cp.forEach((p,i)=>{const o=m.cw[i];if(o===.5)return;const f=Math.max(p,1-p),won=p>=.5?o:1-o;
      if(Math.abs(p-.5)<1e-9)return;const b=lab.find(x=>f>=x.lo);b.n++;b.won+=won;}));
    const s=m.pts[0],md=acAt(m,"mid");
    X.cats.forEach((c,i)=>{const o=m.cw[i],C=cat[i];
      if(o!==.5){const call=X.val(s.fa,c)-X.val(s.fb,c);C.n++;C.hit+=Math.abs(call)<1e-9?.5:(call>0)===(o===1)?1:0;
        const cm=X.val(md.fa,c)-X.val(md.fb,c);C.nm++;C.mid+=Math.abs(cm)<1e-9?.5:(cm>0)===(o===1)?1:0;}
      // projected total vs real total, both teams (counts as a share of the real total, FG%/FT% in points)
      [[s.fa,m.actA],[s.fb,m.actB]].forEach(([pr,ac])=>{const a=X.val(ac,c),p=X.val(pr,c);if(c[1]==="pct"){if(!ac[c[3]])return;C.miss+=Math.abs(p-a);C.bias+=p-a;C.nb++;}
        else{if(!(a>0))return;C.miss+=Math.abs(p-a)/a;C.bias+=(p-a)/a;C.nb++;}});});
    toss.push(Math.abs(s.p-.5));});
  const rec=M.reduce((s,m)=>{const pr=m.pts[0].pr;return {n:s.n+1,exact:s.exact+(pr[0]===m.fin[0]&&pr[1]===m.fin[1]?1:0),off:s.off+Math.abs(pr[0]-m.fin[0])};},{n:0,exact:0,off:0});
  return {n:M.length,brier:acBrier(all),brier0:acBrier(start),hit0:start.length?acHit(start)/start.length:null,n0:start.length,won0:acHit(start),
    bk:acBucket(all),bk0:acBucket(start),days,lab,cat:cat.map(C=>({...C,rate:C.n?C.hit/C.n:null,rateM:C.nm?C.mid/C.nm:null,miss:C.nb?C.miss/C.nb:null,bias:C.nb?C.bias/C.nb:null})),rec};}

// player projections, game by game: ESPN's projection (what the app uses) vs his season so far vs his last 14 days,
// each as known the morning of the game. Only games where all three exist, so they're graded on the same games.
const AC_PRED=[["pj","ESPN projection"],["ss","Season so far"],["l14","Last 14 days"]];
function acPlayers(X,names,{minG=5,recent=14}={}){
  const err={},avg=acZ(),cnt={n:0};AC_PRED.forEach(([k])=>err[k]=X.cats.map(()=>({e:0,w:0,b:0})));
  const pv=[];   // season per game vs projection, for the beat/fell-short lists
  names.forEach(n=>{const pj=X.pj(n);if(!pj)return;const L=X.lines(n),ds=Object.keys(L).map(Number).filter(sp=>acPlayed(L[sp])).sort((a,b)=>a-b);if(!ds.length)return;
    const cum=acZ();let g=0;
    ds.forEach((d,k)=>{const l=L[d];
      if(g>=minG){const ss=cum.map(v=>v/g),rs=ds.slice(0,k).filter(x=>x>=d-recent);
        if(rs.length>=3){const r=acZ();rs.forEach(x=>{for(let i=0;i<AC_NS;i++)r[i]+=+L[x][i]||0;});const l14=r.map(v=>v/rs.length),P={pj,ss,l14};cnt.n++;
          for(let i=0;i<AC_NS;i++)avg[i]+=+l[i]||0;
          X.cats.forEach((c,ci)=>{AC_PRED.forEach(([key])=>{const q=P[key],E=err[key][ci];
            if(c[1]==="pct"){const A=+l[c[3]]||0;if(!A||!q[c[3]])return;const pp=q[c[2]]/q[c[3]],ap=(+l[c[2]]||0)/A;E.e+=Math.abs(pp-ap)*A;E.b+=(pp-ap)*A;E.w+=A;}
            else{const v=+q[c[2]]||0,a=+l[c[2]]||0;E.e+=Math.abs(v-a);E.b+=v-a;E.w++;}});});}}
      for(let i=0;i<AC_NS;i++)cum[i]+=+l[i]||0;g++;});
    if(g>=10)pv.push({n,g,pg:cum.map(v=>v/g),pj});});
  const rows=X.cats.map((c,ci)=>{const r={c:c[0],pct:c[1]==="pct",avg:cnt.n?(c[1]==="pct"?(avg[c[3]]?avg[c[2]]/avg[c[3]]:0):avg[c[2]]/cnt.n):0};
    AC_PRED.forEach(([k])=>{const E=err[k][ci];r[k]=E.w?E.e/E.w:null;r[k+"b"]=E.w?E.b/E.w:null;});
    r.best=AC_PRED.map(([k])=>k).filter(k=>r[k]!=null).sort((a,b)=>r[a]-r[b])[0]||null;return r;});
  // overall: the guess that's closest in the most categories
  const tot={};AC_PRED.forEach(([k])=>tot[k]=rows.filter(r=>r.best===k).length);
  // season vs projection in z-score terms (how many league standard deviations per game, summed over the categories)
  const sd=X.cats.map(c=>{const v=pv.map(p=>c[1]==="pct"?(p.pj[c[3]]?p.pj[c[2]]/p.pj[c[3]]:null):p.pj[c[2]]).filter(x=>x!=null&&isFinite(x));if(v.length<2)return 1;
    const m=v.reduce((s,x)=>s+x,0)/v.length;return Math.sqrt(v.reduce((s,x)=>s+(x-m)**2,0)/v.length)||1;});
  pv.forEach(p=>{p.dc=X.cats.map((c,ci)=>{if(c[1]==="pct"){const a=p.pg[c[3]]?p.pg[c[2]]/p.pg[c[3]]:null,b=p.pj[c[3]]?p.pj[c[2]]/p.pj[c[3]]:null;if(a==null||b==null)return 0;
      return (a-b)/sd[ci]*Math.min(1,p.pg[c[3]]/(p.pj[c[3]]||1));}return ((p.pg[c[2]]||0)-(p.pj[c[2]]||0))/sd[ci];});p.dz=p.dc.reduce((s,x)=>s+x,0);});
  pv.sort((a,b)=>b.dz-a.dz);
  return {games:cnt.n,rows,tot,best:Object.keys(tot).sort((a,b)=>tot[b]-tot[a])[0]||null,up:pv.slice(0,8),down:pv.slice(-8).reverse()};}
/* ---- END AC ENGINE ---- */

// the app's data for the engine
function acCtx(){const ids=new Set(Object.keys(TEAMS).map(Number));
  return {cats:CATS,weeks:WEEKS.filter(w=>(W[w[0]]||[]).length),pairs:n=>(W[n]||[]).filter(([a,b])=>ids.has(+a)&&ids.has(+b)),team:T=>TEAMS[T],
    game:(t,sp)=>!!gameOn(t,sp),pj:n=>{const D=DIR[n];return D&&D.pj?pgLine(D.pj):null;},lines:n=>DAYLINES[n]||{},hasDay:sp=>!!STATS[sp],
    today:TODAY,wp:(a,b)=>winProb(a,b),cp:(a,b,c)=>typeof catP==="function"?catP(a,b,c):.5,val,h2h};}
let AC_C=null;const AC_START_TXT0="December 30, 2026";const AC={f:"all",w:"start"};
try{Object.assign(AC,JSON.parse(localStorage.getItem("dfAcc")||"{}"));}catch(e){}
const saveAC=()=>{try{localStorage.setItem("dfAcc",JSON.stringify({f:AC.f,w:AC.w}));}catch(e){}};
// the replay is worked out once per data change
function acData(){const key=[TODAY,Object.keys(STATS).length,UPDATED,Object.keys(TEAMS).length,L&&L.season].join("|");
  if(AC_C&&AC_C.key===key)return AC_C;const X=acCtx(),M=acReplay(X),S=acSummary(X,M);
  let P=null;try{P=acPlayers(X,Object.keys(DAYLINES));}catch(e){console.warn(e);}
  let K=null;try{K=acPicks();}catch(e){console.warn(e);}
  return AC_C={key,X,M,S,P,K};}
// pickups and the planner's picks, scored by Pickup impact over every finished matchup
function acPicks(){if(typeof piAll!=="function")return null;const all=[];
  WEEKS.forEach(w=>{if(w[2]>=TODAY||w[1]>TODAY)return;try{piAll(w).forEach(r=>all.push(r));}catch(e){}});
  const sum=rs=>({n:rs.length,won:rs.reduce((s,r)=>s+r.won.length,0),cost:rs.reduce((s,r)=>s+r.cost.length,0),flip:rs.filter(r=>r.res).length,
    flipW:rs.filter(r=>r.res&&(r.res.to==="win"||(r.res.to==="tie"&&r.res.from==="loss"))).length,pw:rs.reduce((s,r)=>s+((r.plan&&r.plan.pw)||0),0)});
  const pl=all.filter(r=>r.plan);
  return {all:sum(all),plan:sum(pl),other:sum(all.filter(r=>!r.plan)),planRows:pl.sort((a,b)=>b.from-a.from),tracked:typeof plhList==="function"&&plhList().length>0};}

// ---- formatting ----
const acP=v=>v==null?"–":Math.round(v*100)+"%";
const acF=(r,k)=>r[k]==null?"–":r.pct?(r[k]*100).toFixed(1):r[k].toFixed(2);
const acTone=(rate,said)=>rate==null?"":rate>=said-.08?"ok":rate>=said-.18?"":"bad";
function acCalTable(bk,{what="Favorite won"}={}){const any=bk.some(b=>b.n);if(!any)return `<p class="muted">Nothing to grade yet.</p>`;
  return `<table class="ac-tb"><thead><tr><th>App said</th><th>Times</th><th>${esc(what)}</th><th class="ac-barh">Said vs really</th></tr></thead><tbody>${bk.filter(b=>b.n).map(b=>`<tr><td>${esc(b.l)}</td><td class="num">${b.n}</td><td class="num ${acTone(b.rate,b.said)}">${acP(b.rate)}</td>
    <td><span class="ac-bar"><i class="said" style="width:${(b.said*100).toFixed(1)}%"></i><i class="real ${acTone(b.rate,b.said)}" style="width:${(b.rate*100).toFixed(1)}%"></i></span></td></tr>`).join("")}</tbody></table>
    <p class="ac-key"><span><i class="said"></i>what the app said</span><span><i class="real"></i>what really happened</span></p>`;}
const acMine=()=>myTeamNum()||(typeof cur!=="undefined"?cur:0);
function acMatchRows(M,w){const me=acMine(),f=AC.f==="mine"&&me?M.filter(m=>m.A===me||m.B===me):M;
  if(!f.length)return `<p class="muted">No finished matchups${AC.f==="mine"?" for your team":""} yet.</p>`;
  const byW={};f.forEach(m=>(byW[m.n]=byW[m.n]||[]).push(m));
  return Object.keys(byW).map(Number).sort((a,b)=>b-a).map(n=>`<details class="ac-wk"${n===Math.max(...Object.keys(byW).map(Number))?" open":""}><summary><b>${esc(weekName(n))}</b> <small class="muted">${(()=>{const r=byW[n],h=r.filter(m=>{const p=acAt(m,w).p;return Math.abs(p-.5)>1e-9&&(p>.5?m.res===1:m.res===0);}).length;return `${h} of ${r.length} called right`;})()}</small></summary>
    <ol class="ac-ml">${byW[n].map(m=>{let A=m.A,B=m.B,p=acAt(m,w).p,res=m.res,fin=m.fin,pr=acAt(m,w).pr;if(B===me){[A,B]=[B,A];p=1-p;res=1-res;fin=[fin[1],fin[0],fin[2]];pr=[pr[1],pr[0],pr[2]];}
      const fav=p>=.5?A:B,fp=Math.max(p,1-p),right=Math.abs(p-.5)<1e-9?null:(p>.5)===(res===1)&&res!==.5,up=right===false&&fp>=.7;
      return `<li class="ac-m${A===me?" me":""}"><span class="ac-mt"><b>${esc(TEAMS[A].name)}</b> <span class="muted">vs</span> <b>${esc(TEAMS[B].name)}</b>
        <small class="muted">${(()=>{const f=fav===A,r=x=>(f?x:[x[1],x[0],x[2]]).join("-");return `App: ${esc(tmInit(fav))} ${acP(fp)} to win, projected ${r(pr)} · ${esc(tmInit(fav))} finished ${r(fin)}`;})()}</small></span>
        <span class="ac-v ${right==null?"":right?"ok":"bad"}">${right==null?"Even":right?"✓ Right":up?"✗ Upset":"✗ Wrong"}</span>
        <span class="ac-sp" aria-hidden="true">${typeof DCH!=="undefined"?DCH.spark(m.pts.map(x=>A===m.A?x.p:1-x.p),{cls:res===1?"me":"op"}):""}</span></li>`;}).join("")}</ol></details>`).join("");}
function acDaysChart(days){if(!days.length||typeof DCH==="undefined")return "";
  return `<div class="ac-ch">${DCH.line([{v:days.map(d=>Math.round(d.hit*100)),cls:"me",area:true}],{ymin:40,ymax:100,ref:50,labels:days.map(d=>"Day "+(d.di+1)),fmt:v=>v+"%"})}</div>
    <p class="muted ac-sm">Share of matchups where the team the app favored that morning won, by day of the matchup.${days.length>7?" Only the 2-week matchup has days 8 and up.":""}</p>`;}
function acPlayersHtml(P){if(!P||!P.games)return `<p class="muted">Not enough games yet. Each player needs ${5} games before one is graded.</p>`;
  const lab=Object.fromEntries(AC_PRED);
  return `<p>${P.best?`Best guess for a player's next game this season: <b>${esc(lab[P.best])}</b>.`:""} The app's projections use <b>ESPN projection</b> (from before the season), then season so far for players ESPN didn't project.</p>
    <div class="ac-tw"><table class="ac-tb"><thead><tr><th>Category</th><th>Typical game</th>${AC_PRED.map(([k,l])=>`<th class="num">${esc(l)}</th>`).join("")}</tr></thead><tbody>
    ${P.rows.map(r=>`<tr><td>${esc(r.c)}</td><td class="num muted">${r.pct?(r.avg*100).toFixed(1)+"%":r.avg.toFixed(1)}</td>${AC_PRED.map(([k])=>`<td class="num${r.best===k?" ac-best":""}">${acF(r,k)}${r[k+"b"]!=null&&Math.abs(r[k+"b"])>=(r.pct?.004:Math.max(.05,r.avg*.04))?`<small class="muted"> ${r[k+"b"]>0?"high":"low"}</small>`:""}</td>`).join("")}</tr>`).join("")}
    </tbody></table></div>
    <p class="muted ac-sm">Average miss per game (FG% and FT% in percentage points, weighted by shots), over ${P.games.toLocaleString()} player games where all three were known that morning. Lowest in each row is marked. "high" or "low" means that guess runs high or low on average.</p>
    <div class="ac-pv"><div><h4>Beat their ESPN projection</h4>${acPvList(P.up,1)}</div><div><h4>Fell short of it</h4>${acPvList(P.down,-1)}</div></div>`;}
function acPvList(l,s){if(!l.length)return `<p class="muted">–</p>`;const ix=CATS.map((c,i)=>i);
  return `<ol class="ac-pl">${l.map(p=>{const top=ix.filter(i=>p.dc[i]*s>.25).sort((a,b)=>p.dc[b]*s-p.dc[a]*s).slice(0,3);
    return `<li><span class="nmb" role="button" tabindex="0" data-pcard="${esc(p.n)}">${esc(p.n)}</span><small class="muted">${p.g} games${top.length?" · "+top.map(i=>{const c=CATS[i];
      if(c[1]==="pct"){const a=p.pg[c[3]]?p.pg[c[2]]/p.pg[c[3]]:0,b=p.pj[c[3]]?p.pj[c[2]]/p.pj[c[3]]:0;return `${esc(c[0])} ${(a*100).toFixed(1)} vs ${(b*100).toFixed(1)}`;}
      return `${esc(c[0])} ${p.pg[c[2]].toFixed(1)} vs ${p.pj[c[2]].toFixed(1)}`;}).join(", "):""}</small></li>`;}).join("")}</ol>`;}
function acPicksHtml(K){if(!K)return `<p class="muted">Pickup impact isn't available.</p>`;
  const line=(s,l)=>`<tr><td>${l}</td><td class="num">${s.n}</td><td class="num ok">${s.won}</td><td class="num bad">${s.cost}</td><td class="num">${s.n?((s.won-s.cost)/s.n).toFixed(2):"–"}</td><td class="num">${s.flip?`${s.flipW} of ${s.flip}`:"–"}</td></tr>`;
  const pl=K.plan;
  return `<p>Every free agent and waiver pickup in a finished matchup, scored by Pickup impact: the pickup's real starts against what the player he replaced did on the same days.</p>
    <div class="ac-tw"><table class="ac-tb"><thead><tr><th></th><th class="num">Pickups</th><th class="num">Won a cat</th><th class="num">Cost a cat</th><th class="num">Net per pickup</th><th class="num">Changed the result (for the better)</th></tr></thead><tbody>
    ${K.tracked?line(pl,"Planner's picks")+line(K.other,"Other pickups"):""}${line(K.all,"All pickups")}</tbody></table></div>
    ${K.tracked?(pl.n?`<p class="muted ac-sm">Planner's picks are the planner's suggestions this login added (the move tracker keeps them on this login only). The planner expected ${pl.pw>0?`+${Math.round(pl.pw*100)} points of win chance in all`:"them to help"}; they really won ${pl.won} categor${pl.won===1?"y":"ies"} and cost ${pl.cost}.</p>
      <ol class="ac-ml">${K.planRows.slice(0,8).map(r=>`<li class="ac-m"><span class="ac-mt"><b>+${esc(r.add)}</b>${r.drop?` <span class="muted">for ${esc(r.drop)}</span>`:""}<small class="muted">${esc(weekName(r.w[0]))} · ${r.days.length} start${r.days.length===1?"":"s"}${r.plan.pw?` · planner said +${Math.round(r.plan.pw*100)}% win chance`:""}${r.plan.pc&&r.plan.pc.length?` for ${esc(r.plan.pc.join(", "))}`:""}</small></span>
        <span class="ac-v ${r.won.length>r.cost.length?"ok":r.cost.length>r.won.length?"bad":""}">${r.won.length?`+${esc(r.won.join(", "))}`:""}${r.cost.length?` −${esc(r.cost.join(", "))}`:""}${!r.won.length&&!r.cost.length?"No change":""}</span></li>`).join("")}</ol>`
      :`<p class="muted ac-sm">None of the planner's suggestions on this login were added in a finished matchup yet.</p>`)
      :`<p class="muted ac-sm">Log in and turn on the planner's move tracker to see how the planner's own picks did.</p>`}`;}

function accView(){
  if(!L||!Object.keys(TEAMS).length)return `<section class="panel emptyst"><h2>No data yet</h2><p>App accuracy fills in once a matchup is finished.</p></section>`;
  let D;try{D=acData();}catch(e){console.warn(e);return `<section class="panel"><h2>App accuracy</h2><p class="muted">Couldn't work this out: ${esc(e.message||e)}</p></section>`;}
  const {S,M,P,K}=D,w=AC.w,wl={start:"First morning",mid:"Halfway",last:"Last morning"}[w];
  const head=`<section class="panel ac-hd"><h2>App accuracy</h2><p class="muted">How right the app has been. From ${AC_START_TXT0} the app saves what it shows each morning (Saved each morning, just below). For every finished matchup, before and after, there's also a replay: each morning of the matchup is rebuilt from what was known then (box scores so far, that day's rosters and lineups, the same player projections and the same win-chance math) and checked against the final result.</p></section>`;
  if(!M.length)return head+`<section class="panel"><p class="muted">No finished matchups yet.</p></section>`;
  const W0=M.map(m=>{const pt=acAt(m,w);return {p:pt.p,o:m.res};}),hit=acHit(W0),me=acMine();
  const cats=S.cat.filter(c=>c.rate!=null),catAll=cats.reduce((s,c)=>s+c.hit,0)/Math.max(1,cats.reduce((s,c)=>s+c.n,0));
  const lab=Object.fromEntries(AC_PRED),bias=S.cat.filter(c=>c.bias!=null);
  const cards=`<div class="ac-aws">
    <div class="ac-aw"><small>Win chance</small><b>${Math.round(hit)} of ${W0.length}</b><span>favorites won (${acP(hit/W0.length)}), ${esc(wl.toLowerCase())}</span></div>
    <div class="ac-aw"><small>Categories</small><b>${acP(catAll)}</b><span>of categories called right on the first morning</span></div>
    <div class="ac-aw"><small>Projected record</small><b>${S.rec.n?(S.rec.off/S.rec.n).toFixed(1):"–"}</b><span>categories off on average on the first morning (${S.rec.exact} of ${S.rec.n} exactly right)</span></div>
    ${P&&P.best?`<div class="ac-aw"><small>Player projections</small><b>${esc(lab[P.best])}</b><span>was the best guess game to game</span></div>`:""}
    ${K&&K.all.n?`<div class="ac-aw"><small>Pickups</small><b>${K.all.won} won · ${K.all.cost} cost</b><span>categories from ${K.all.n} pickups</span></div>`:""}</div>`;
  const seg=(k,opts)=>`<div class="tabs sm" role="group">${opts.map(([v,l])=>`<button data-ac="${k}:${v}" aria-selected="${AC[k]===v}">${l}</button>`).join("")}</div>`;
  const win=`<section class="panel"><h3>Win chance</h3>
    <p>${S.n} finished matchups. On the first morning the app's favorite won ${Math.round(S.won0)} of ${S.n0} (${acP(S.hit0)}). A score that rewards being sure and right (lower is better): <b>${S.brier0!=null?S.brier0.toFixed(3):"–"}</b> on the first morning, <b>${S.brier!=null?S.brier.toFixed(3):"–"}</b> over every morning. Always saying 50% scores 0.250.</p>
    <h4>When the app said…</h4>${acCalTable(S.bk)}<p class="muted ac-sm">Every morning of every finished matchup, grouped by how sure the app was of the team it favored. Close to the "said" bar = honest numbers. Far below = too sure.</p>
    <h4>As the matchup goes on</h4>${acDaysChart(S.days)}</section>`;
  const list=`<section class="panel"><h3>Every matchup</h3><div class="ac-nav">${seg("w",[["start","First morning"],["mid","Halfway"],["last","Last morning"]])}${me?seg("f",[["all","All teams"],["mine","My team"]]):""}</div>${acMatchRows(M,w)}</section>`;
  const catH=`<section class="panel"><h3>Categories</h3>
    <div class="ac-tw"><table class="ac-tb"><thead><tr><th>Category</th><th class="num">Called right, first morning</th><th class="num">Halfway</th><th class="num">Projected total vs real</th></tr></thead><tbody>
    ${S.cat.map(c=>{const pc=CATS.find(x=>x[0]===c.c),isP=pc&&pc[1]==="pct";return `<tr><td>${esc(c.c)}</td><td class="num">${acP(c.rate)}</td><td class="num">${acP(c.rateM)}</td>
      <td class="num">${c.miss==null?"–":isP?`±${(c.miss*100).toFixed(1)} pts`:`±${Math.round(c.miss*100)}%`}${c.bias!=null&&Math.abs(c.bias)>(isP?.003:.03)?`<small class="${c.bias>0?"bad":"ok"}"> ${isP?`${(Math.abs(c.bias)*100).toFixed(1)} pts`:`${Math.round(Math.abs(c.bias)*100)}%`} ${c.bias>0?"too high":"too low"}</small>`:""}</td></tr>`;}).join("")}</tbody></table></div>
    <p class="muted ac-sm">A category is called right when the team projected to win it on that morning won it. Ties are left out. The last column compares each team's projected final on the first morning with its real final.${bias.some(c=>c.bias>.03)?" Projections running too high usually means injuries and benched players the morning didn't know about; too low, pickups made later in the week.":""}</p>
    <h4>Category chances</h4>${acCalTable(S.lab.map(b=>({l:b.l,n:b.n,won:b.won,rate:b.n?b.won/b.n:null,said:b.l.startsWith("Safe")?.95:b.l.startsWith("Lean")?.75:.55})),{what:"Won"})}
    <p class="muted ac-sm">The labels on the matchup card, every morning. "Said" is the middle of each label's range.</p></section>`;
  const pl=`<section class="panel"><h3>Player projections</h3>${acPlayersHtml(P)}</section>`;
  const pk=`<section class="panel"><h3>Pickups and the planner</h3>${acPicksHtml(K)}</section>`;
  return head+cards+win+list+catH+pl+pk+`<p class="anote">How the replay works: each morning, every player in a starting spot that day counts for every game his NBA team has left in the matchup, at his projection (ESPN's, else his season so far before that day). Lineup changes and pickups after that morning aren't known, just like on the real card. Past injury reports weren't saved, so a player who missed his team's last two games counts as out. Day-to-day chances can't be replayed for the same reason. The win-chance and category math is the app's current math, so this grades the app as it works today.</p>`;}
{const _av=analyticsView;analyticsView=function(){return SUB.analytics==="acc"?accView():_av.apply(this,arguments);};}
document.addEventListener("click",e=>{const b=e.target.closest("[data-ac]");if(!b)return;e.preventDefault();e.stopPropagation();const [k,v]=b.dataset.ac.split(":");
  if(k==="w"||k==="f"){AC[k]=v;saveAC();renderRosters();}},true);
{const s=document.createElement("style");s.textContent=`
.ac-aws{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:0 0 12px}
.ac-aw{display:flex;flex-direction:column;gap:3px;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--card,transparent)}
.ac-aw>small{font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-size:.68rem;color:var(--muted)}
.ac-aw>b{font-size:1.25rem}.ac-aw>span{font-size:.78rem;color:var(--muted)}
.ac-tw{overflow-x:auto;max-width:100%}
.ac-tb{border-collapse:collapse;font-size:.8rem;margin:4px 0;min-width:100%}.ac-tb th,.ac-tb td{padding:5px 8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
.ac-tb th{font-size:.7rem;color:var(--muted);font-weight:700}.ac-tb .num{text-align:right}.ac-tb .ok,.ac-v.ok{color:var(--win)}.ac-tb .bad,.ac-v.bad{color:var(--loss)}
.ac-tb small.ok{color:var(--win)}.ac-tb small.bad{color:var(--loss)}.ac-tb td.ac-best{font-weight:800;color:var(--accent)}
.ac-barh{min-width:120px}.ac-bar{position:relative;display:block;height:14px;width:100%;min-width:110px;border-radius:7px;background:color-mix(in srgb,var(--ink) 6%,transparent);overflow:hidden}
.ac-bar i{position:absolute;left:0;border-radius:7px}.ac-bar i.said{top:0;height:6px;background:color-mix(in srgb,var(--ink) 35%,transparent)}
.ac-bar i.real{bottom:0;height:7px;background:var(--accent)}.ac-bar i.real.ok{background:var(--win)}.ac-bar i.real.bad{background:var(--loss)}
.ac-key{display:flex;gap:14px;font-size:.72rem;color:var(--muted);margin:2px 0 0}.ac-key i{display:inline-block;width:14px;height:6px;border-radius:3px;margin-right:5px;vertical-align:middle}
.ac-key i.said{background:color-mix(in srgb,var(--ink) 35%,transparent)}.ac-key i.real{background:var(--accent)}
.ac-sm{font-size:.74rem}.ac-ch{max-width:560px}
.ac-nav{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px}
.ac-wk{margin:6px 0}.ac-wk>summary{cursor:pointer;padding:4px 0}
.ac-ml{list-style:none;margin:6px 0;padding:0;display:flex;flex-direction:column;gap:6px}
.ac-m{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;border:1px solid var(--line);background:color-mix(in srgb,var(--ink) 3%,transparent)}
.ac-m.me{border-color:color-mix(in srgb,var(--accent) 45%,transparent)}
.ac-mt{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0;font-size:.82rem;line-height:1.3}
.ac-v{font-weight:800;font-size:.78rem;white-space:nowrap}.ac-sp{flex:0 0 auto}
.ac-pv{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:10px}.ac-pv h4{margin:4px 0}
.ac-pl{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:4px;font-size:.82rem}.ac-pl small{display:block}
`;document.head.appendChild(s);}
