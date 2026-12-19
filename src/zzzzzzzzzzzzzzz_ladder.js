/* ============================================================================
   2.99 (2026-12-19). Arp: "Can we build a projected ladder. Based on the current
   weeks results? It would show ladder position based on the current week. It may
   be a widget we can add to the dashboards page. Also make a custom one for the
   new era dashboard".
   - BUG-405: Projected ladder widget (lp) for any board: the standings with this
     matchup's result added, either as projected to finish or as it stands right
     now, with each team's move up or down and the playoff line.
   - BUG-406: New Era + version (lx): the same ladder as a now -> projected slope
     chart, your projected spot, and 2,000 runs of this week's categories that give
     every team's range of spots and your chance to be in the playoff spots after
     this week. Added once to the New Era + board in The season.
   Past matchups show how that week's result moved the ladder.
   ============================================================================ */

// the standings before matchup n (only finished regular-season weeks before it)
function lpBase(n){const S={};Object.keys(TEAMS).forEach(id=>S[id]=[0,0,0]);
  for(let k=1;k<n&&k<=regWeeks();k++){if(!weekDone(k))break;
    (W[k]||[]).forEach(([a,b])=>{if(S[a]&&S[b])lpAdd(S,a,b,weekRec(h2h(wt(a,k),wt(b,k))));});}
  return S;}
function lpAdd(S,a,b,r){[0,1,2].forEach(i=>{S[a][i]+=r[i];S[b][i]+=r[i===2?2:1-i];});}
const lpCopy=S=>{const o={};for(const k in S)o[k]=S[k].slice();return o;};
// same order as the Standings page: win %, then wins, then name (the league has no category tiebreakers)
const lpOrder=S=>Object.keys(S).map(Number).filter(x=>TEAMS[x]).sort((x,y)=>pctW(S[y])-pctW(S[x])||S[y][0]-S[x][0]||TEAMS[x].name.localeCompare(TEAMS[y].name));
const LP_LS="dfLadder";
const lpMode=()=>{try{return localStorage.getItem(LP_LS)==="now"?"now":"proj";}catch(e){return "proj";}};

// everything both tiles need for the matchup on screen
function lpData(){const n=wk[0];if(!L||!n)return {err:"No league yet."};
  if(n>regWeeks())return {err:"The ladder is final. It's playoff time."};
  const cn=typeof dwkNow==="function"?dwkNow()[0]:weekOf(Math.min(TODAY,SEASON_END))[0];
  const done=weekDone(n);if(!done&&n!==cn)return {err:"The projected ladder works on the matchup being played. Go back to this week to see it."};
  const base=lpBase(n),mode=done?"done":lpMode(),pairs=[];const res={};
  (W[n]||[]).forEach(([a,b])=>{if(!TEAMS[a]||!TEAMS[b]||!base[a]||!base[b])return;let A=null,B=null,p=null,r;
    if(done)r=h2h(wt(a,n),wt(b,n));else{A=fcProj(a);B=fcProj(b);p=winProb(A,B);r=mode==="now"?h2h(A.now,B.now):h2h(A.fin,B.fin);}
    pairs.push({a,b,A,B,p,r});res[a]={r,p,o:b};res[b]={r:[r[1],r[0],r[2]],p:p==null?null:1-p,o:a};});
  if(!pairs.length)return {err:"No matchups this week."};
  const after=lpCopy(base);pairs.forEach(x=>lpAdd(after,x.a,x.b,weekRec(x.r)));
  const o0=lpOrder(base),o1=lpOrder(after),P=Math.min(+L.playoffTeams||4,o1.length);
  const rows=o1.map((id,i)=>({id,r:i+1,r0:o0.indexOf(id)+1,rec0:base[id],rec:after[id],wkr:res[id]||null}));
  const played=Object.values(base).some(r=>r[0]+r[1]+r[2]>0);
  return {n,done,mode,pairs,rows,P,base,after,played,started:done||started()};}

const lpMv=(d,big)=>`<span class="lp-mv ${d>0?"up":d<0?"dn":""}" title="${d?`${d>0?"Up":"Down"} ${Math.abs(d)} from now`:"Same spot as now"}">${d>0?"▲":d<0?"▼":"–"}${d&&big?`<small>${Math.abs(d)}</small>`:""}</span>`;
const lpWk=x=>{if(!x)return `<span class="lp-wk muted">bye</span>`;const [w,l]=x.r,c=w>l?"w":w<l?"l":"t";return `<span class="lp-wk ${c}"><b class="num">${x.r.join("-")}</b>${x.p!=null?`<small class="num">${dPct(x.p)}%</small>`:""}</span>`;};
const lpShort=id=>{const n=String(TEAMS[id]&&TEAMS[id].name||"?"),f=n.split(/\s+/)[0];return n.length<=12?n:f.length>=3?f.slice(0,12):n.slice(0,11)+"…";};
const lpGB=(lead,x)=>{const v=((lead[0]-x[0])+(x[1]-lead[1]))/2;return v>0?String(v):"–";};
function lpSwitch(d){if(d.done)return `<p class="lp-mode muted">Final · how matchup ${d.n} moved the ladder</p>`;
  return `<div class="tabs sm lp-tabs" role="group" aria-label="Ladder basis"><button data-lpm="proj" aria-selected="${d.mode==="proj"}">Projected finish</button><button data-lpm="now" aria-selected="${d.mode==="now"}">If it ended now</button></div>`;}
document.addEventListener("click",e=>{const b=e.target.closest("[data-lpm]");if(!b)return;e.preventDefault();e.stopPropagation();
  try{localStorage.setItem(LP_LS,b.dataset.lpm);}catch(x){}dashDraw();},true);
const lpNote=d=>d.done?`Standings after matchup ${d.n}, against where everyone stood before it.`:
  d.mode==="now"?`This matchup's category score right now is added to the standings. Arrows compare with the standings today.`:
  `Each matchup's projected final category score (same as the score cards) is added to the standings. Small % = chance to win the matchup.`;

/* ---- BUG-405: Projected ladder (any board) ---- */
DW.lp={name:"Projected ladder",desc:"The standings with this matchup's result added: where every team lands if the week finishes as projected (or ends right now), with moves up and down and the playoff line.",s:"w",
  view(w,T){let d;try{d=lpData();}catch(e){return dashEmpty("The ladder couldn't load right now.");}if(d.err)return dashEmpty(d.err);
    const phone=PHONE(),lead=d.after[d.rows[0].id],me=d.rows.find(r=>r.id===T);
    const head=me?`<p class="lp-me">${d.done?"You finished matchup":"You'd be"} <b>${ord(me.r)}</b>${me.r!==me.r0?` <span class="muted">(${d.done?"from":"now"} ${ord(me.r0)})</span>`:` <span class="muted">(same as ${d.done?"before":"now"})</span>`}${me.r<=d.P?` · <span class="okc">in the playoff spots</span>`:` · <span class="badc">outside the top ${d.P}</span>`}</p>`:"";
    return `${lpSwitch(d)}${head}<ol class="lp-l"><li class="lp-h" aria-hidden="true"><span>#</span><span></span><span>Team</span><span>${d.done?"Result":"This wk"}</span><span>W-L-T</span>${phone?"":"<span>GB</span>"}</li>
      ${d.rows.map((r,i)=>`${i===d.P?`<li class="lp-cut" aria-hidden="true"><span>playoff line</span></li>`:""}<li class="${r.id===T?"me":""}"><span class="num lp-r">${r.r}</span>${lpMv(r.r0-r.r)}<span class="lp-n">${esc(phone?lpShort(r.id):TEAMS[r.id].name)}</span>${lpWk(r.wkr)}<b class="num">${r.rec.join("-")}</b>${phone?"":`<span class="num muted">${lpGB(lead,r.rec)}</span>`}</li>`).join("")}</ol>
      <p class="dsm muted">${lpNote(d)}${!d.played?" First matchup: everyone starts at 0-0-0.":""}</p>${dashGo("league","stand","Standings")}`;}};

/* ---- BUG-406: New Era + ladder ---- */
// 2,000 runs of this week's categories from the same category chances as the score card (catP), seeded so it doesn't jump on refresh
let LX_K="",LX=null;
function lxSim(d){const k=d.n+":"+d.pairs.map(x=>CATS.map(c=>catP(x.A,x.B,c).toFixed(3)).join(",")).join("|");if(k===LX_K&&LX)return LX;
  const ids=Object.keys(d.base).map(Number).filter(x=>TEAMS[x]),N=ids.length,R=2000,cnt={},P=d.P;ids.forEach(x=>cnt[x]=new Array(N).fill(0));
  const ps=d.pairs.map(x=>CATS.map(c=>catP(x.A,x.B,c)));let s=0;for(const ch of k)s=(s*31+ch.charCodeAt(0))>>>0;
  const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};
  for(let i=0;i<R;i++){const S=lpCopy(d.base);d.pairs.forEach((x,j)=>{let w=0;ps[j].forEach(p=>{if(rnd()<p)w++;});lpAdd(S,x.a,x.b,weekRec([w,CATS.length-w,0]));});
    lpOrder(S).forEach((x,r)=>cnt[x][r]++);}
  const out={};ids.forEach(x=>{const c=cnt[x].map(v=>v/R);let lo=0,hi=N-1,a=0;while(lo<N-1&&a+c[lo]<.1){a+=c[lo];lo++;}a=0;while(hi>0&&a+c[hi]<.1){a+=c[hi];hi--;}
    const r0=d.rows.find(r=>r.id===x).r0;out[x]={c,lo:lo+1,hi:hi+1,po:c.slice(0,P).reduce((u,v)=>u+v,0),up:c.slice(0,r0-1).reduce((u,v)=>u+v,0),dn:c.slice(r0).reduce((u,v)=>u+v,0)};});
  LX_K=k;LX=out;return out;}
// now -> projected slope chart; your line glows, your opponent's is red, the playoff spots are shaded
function lxSlope(d,T){const N=d.rows.length,u=++NEP_U,Wd=360,top=26,gap=26,H=top+N*gap+6,x0=118,x1=Wd-118,y=r=>top+(r-.5)*gap,opp=d.rows.find(r=>r.id===T)&&d.rows.find(r=>r.id===T).wkr?d.rows.find(r=>r.id===T).wkr.o:null;
  const nm=id=>esc(lpShort(id)),cls=r=>r.id===T?"me":r.id===opp?"op":r.r<r.r0?"up":r.r>r.r0?"dn":"eq";
  const lines=d.rows.slice().sort((a,b)=>(a.id===T)-(b.id===T)||(a.id===opp)-(b.id===opp)).map(r=>`<path class="lx-ln ${cls(r)}" d="M${x0} ${y(r.r0)} C${(x0+x1)/2} ${y(r.r0)} ${(x0+x1)/2} ${y(r.r)} ${x1} ${y(r.r)}"${r.id===T?` filter="url(#lxg${u})"`:""}/><circle class="lx-dt ${cls(r)}" cx="${x0}" cy="${y(r.r0)}" r="3.5"/><circle class="lx-dt ${cls(r)}" cx="${x1}" cy="${y(r.r)}" r="${r.id===T?5:3.5}"/>`).join("");
  const lab=(r,side)=>`<text class="lx-tx ${r.id===T?"me":r.id===opp?"op":""}" x="${side?x1+10:x0-10}" y="${y(side?r.r:r.r0)+4}" text-anchor="${side?"start":"end"}"><tspan class="lx-rk">${side?r.r:r.r0}</tspan> ${nm(r.id)}</text>`;
  const band=`<rect class="lx-band" x="0" y="${top}" width="${Wd}" height="${d.P*gap}" rx="8"/><line class="lx-cut" x1="0" x2="${Wd}" y1="${top+d.P*gap}" y2="${top+d.P*gap}"/><text class="lx-cutt" x="${Wd/2}" y="${top+d.P*gap-5}" text-anchor="middle">playoff line</text>`;
  return `<svg class="lx-svg" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="Standings now and projected after this matchup"><defs><filter id="lxg${u}" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    ${band}<text class="lx-hd" x="${x0-10}" y="14" text-anchor="end">${d.done?"BEFORE":"NOW"}</text><text class="lx-hd" x="${x1+10}" y="14">${d.done?"AFTER":d.mode==="now"?"IF IT ENDED NOW":"PROJECTED"}</text>
    ${lines}${d.rows.map(r=>lab(r,0)+lab(r,1)).join("")}</svg>`;}
DW.lx={name:"Projected ladder · New Era",desc:"New Era + ladder: a now-to-projected chart of every team's spot after this matchup, your projected spot, and 2,000 runs of this week's categories for each team's range of spots and your playoff-spot chances after this week.",s:"f",
  view(w,T){let d;try{d=lpData();}catch(e){return dashEmpty("The ladder couldn't load right now.");}if(d.err)return dashEmpty(d.err);
    let sim=null;if(!d.done&&d.mode==="proj")try{sim=lxSim(d);}catch(e){sim=null;}
    const me=d.rows.find(r=>r.id===T),N=d.rows.length,phone=PHONE(),ms=me&&sim?sim[T]:null;
    const big=me?`<div class="lx-big"><span class="lx-from num">${ord(me.r0)}</span><span class="lx-arr ${me.r<me.r0?"up":me.r>me.r0?"dn":""}" aria-hidden="true">${me.r<me.r0?"↗":me.r>me.r0?"↘":"→"}</span><b class="lx-to num">${ord(me.r)}</b>
      <span class="lx-sub">${d.done?`after matchup ${d.n}`:d.mode==="now"?"if the matchup ended now":"if the matchup finishes as projected"}<br><small class="muted">${me.r<=d.P?`inside the top ${d.P}`:`${me.r-d.P} spot${me.r-d.P>1?"s":""} below the playoff line`}${me.wkr?` · ${d.done?"that":"this"} week ${me.wkr.r.join("-")} vs ${esc(dShort(me.wkr.o))}`:""}</small></span></div>`:"";
    const kp=ms?`<div class="lx-kp"><span><b class="num">${dPct(ms.po)}%</b><small>in the top ${d.P} after this week</small></span><span class="up"><b class="num">${dPct(ms.up)}%</b><small>chance to climb</small></span><span class="dn"><b class="num">${dPct(ms.dn)}%</b><small>chance to drop</small></span><span><b class="num">${ms.lo===ms.hi?ord(ms.lo):`${ord(ms.lo)}–${ord(ms.hi)}`}</b><small>likely range</small></span></div>`:"";
    const strip=r=>{if(!sim)return "";const s=sim[r.id],mx=Math.max(...s.c);return `<span class="lx-st" role="img" aria-label="Chance of each spot">${s.c.map((v,i)=>`<i class="${i<d.P?"in":""}${i+1===r.r?" pk":""}" style="--a:${mx?(v/mx).toFixed(2):0}" title="${ord(i+1)}: ${dPct(v)}%"></i>`).join("")}</span>`;};
    const rows=`<ol class="lx-l${sim?"":" nosim"}">${d.rows.map((r,i)=>`${i===d.P?`<li class="lx-cutl" aria-hidden="true"><span>playoff line</span></li>`:""}<li class="${r.id===T?"me":""}" style="--d:${i*45}ms"><span class="num lx-r">${r.r}</span>${lpMv(r.r0-r.r,1)}<span class="lx-n"><span class="hav xs ${r.id===T?"me":"nt"}">${esc(tmInit(r.id))}</span>${esc(phone?lpShort(r.id):TEAMS[r.id].name)}</span>${lpWk(r.wkr)}<b class="num lx-rec">${r.rec.join("-")}</b>${strip(r)}${sim&&!phone?`<small class="num muted lx-po">${dPct(sim[r.id].po)}%</small>`:""}</li>`).join("")}</ol>`;
    const key=sim?`<p class="dsm muted">Bars = chance of each spot after this week (brighter = likelier, gold edge = playoff spots); % = chance to be in the top ${d.P} after this week. 2,000 runs of every matchup, category by category, from the same chances as the score card. `:`<p class="dsm muted">`;
    return `${lpSwitch(d)}<div class="lx-top">${big}${kp}</div><div class="lx-grid"><div class="lx-ch">${lxSlope(d,T)}</div>${rows}</div>${key}${lpNote(d)}</p>`;}};

// New Era +: in The season after the Playoff race; added once to New Era + boards already set up
{const i=NEP_DEF.findIndex(x=>x[0]==="px");if(!NEP_DEF.some(x=>x[0]==="lx"))NEP_DEF.splice(i>=0?i+1:NEP_DEF.length,0,["lx","f"]);}
{const _rr=renderRosters;renderRosters=function(){if(nav==="dash"&&!DASH_DRAG&&!DASH_EDIT)try{nepOnce("lx1","lx","f","px");}catch(e){}return _rr.apply(this,arguments);};}

{const s=document.createElement("style");s.textContent=`
.lp-tabs{margin:0 0 10px}.lp-mode{margin:0 0 8px;font-size:.8rem}
.lp-me{margin:0 0 10px;font-size:.92rem}
.lp-l{list-style:none;margin:0 0 8px;padding:0;display:flex;flex-direction:column;gap:2px}
.lp-l li{display:grid;grid-template-columns:22px 26px minmax(0,1fr) 74px 64px 34px;align-items:center;gap:6px;font-size:.86rem;padding:5px 6px;border-radius:8px}
.lp-l li.lp-h{font-size:.68rem;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700;padding-top:0;padding-bottom:2px}
.lp-l li.me{background:color-mix(in srgb,var(--accent) 13%,transparent);font-weight:700}
.lp-l li>b,.lp-l li>span:last-child{text-align:right}.lp-l li.lp-h>span:nth-child(n+4){text-align:right}
.lp-r{color:var(--muted);text-align:right}.lp-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lp-mv{font-size:.72rem;color:var(--muted);text-align:center;white-space:nowrap}.lp-mv.up{color:var(--win,#16a34a)}.lp-mv.dn{color:var(--loss,#dc2626)}.lp-mv small{font-size:.66rem;margin-left:1px}
.lp-wk{display:flex;gap:5px;justify-content:flex-end;align-items:baseline;white-space:nowrap}.lp-wk b{font-size:.82rem}.lp-wk small{font-size:.68rem;color:var(--muted)}
.lp-wk.w b{color:var(--win,#16a34a)}.lp-wk.l b{color:var(--loss,#dc2626)}
.lp-l li.lp-cut,.lx-l li.lx-cutl{display:flex;padding:0;gap:8px;align-items:center;color:#f59e0b;font-size:.64rem;font-weight:800;text-transform:uppercase;letter-spacing:.08em}
.lp-cut::before,.lp-cut::after,.lx-cutl::before,.lx-cutl::after{content:"";flex:1;border-top:1px dashed currentColor;opacity:.6}
@media (max-width:640px){.lp-l li{grid-template-columns:20px 22px minmax(0,1fr) auto auto;gap:5px}.lp-l li>b,.lp-wk{white-space:nowrap}}
body.fold .lp-l li{grid-template-columns:20px 22px minmax(0,1fr) 70px 58px;gap:5px}
/* New Era + */
.lx-top{display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px;margin:0 0 12px}
.lx-big{display:flex;align-items:center;gap:10px}.lx-from{font-size:1.3rem;color:var(--muted);font-weight:700}
.lx-arr{font-size:1.6rem;color:var(--muted)}.lx-arr.up{color:var(--win,#22c55e)}.lx-arr.dn{color:var(--loss,#ef4444)}
.lx-to{font-size:2.6rem;line-height:1;font-weight:800;letter-spacing:-.03em;background:linear-gradient(90deg,var(--nB,var(--accent)),var(--nB2,#8b5cf6));-webkit-background-clip:text;background-clip:text;color:transparent}
.lx-sub{font-size:.86rem;line-height:1.35}
.lx-kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;flex:1;min-width:280px}
.lx-kp span{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:12px;background:color-mix(in srgb,var(--ink) 5%,transparent);border:1px solid var(--line)}
.lx-kp b{font-size:1.2rem;font-weight:800}.lx-kp small{font-size:.7rem;color:var(--muted);line-height:1.2}.lx-kp .up b{color:var(--win,#22c55e)}.lx-kp .dn b{color:var(--loss,#ef4444)}
.lx-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:18px;align-items:start}
.lx-svg{width:100%;height:auto;display:block;overflow:visible}
.lx-band{fill:color-mix(in srgb,#f59e0b 7%,transparent)}.lx-cut{stroke:#f59e0b;stroke-dasharray:4 4;opacity:.7}.lx-cutt{fill:#f59e0b;font-size:8px;font-weight:800;letter-spacing:.08em;text-transform:uppercase}
.lx-hd{fill:var(--muted);font-size:8.5px;font-weight:800;letter-spacing:.1em}
.lx-ln{fill:none;stroke-width:1.6;stroke:color-mix(in srgb,var(--muted) 45%,transparent)}.lx-ln.up{stroke:color-mix(in srgb,var(--win,#22c55e) 65%,transparent)}.lx-ln.dn{stroke:color-mix(in srgb,var(--loss,#ef4444) 55%,transparent)}
.lx-ln.op{stroke:var(--nE,#ef4444);stroke-width:2.2}.lx-ln.me{stroke:var(--nB,var(--accent));stroke-width:3.4}
.lx-dt{fill:color-mix(in srgb,var(--muted) 70%,transparent)}.lx-dt.up{fill:var(--win,#22c55e)}.lx-dt.dn{fill:var(--loss,#ef4444)}.lx-dt.op{fill:var(--nE,#ef4444)}.lx-dt.me{fill:var(--nB,var(--accent))}
.lx-tx{fill:var(--ink);font-size:10.5px}.lx-tx.me{font-weight:800;fill:var(--nB,var(--accent))}.lx-tx.op{fill:var(--nE,#ef4444)}.lx-rk{fill:var(--muted);font-weight:700}
.dfirst .lx-ln{stroke-dasharray:400;animation:lxdraw 1.1s cubic-bezier(.3,.7,.2,1) both}@keyframes lxdraw{from{stroke-dashoffset:400}to{stroke-dashoffset:0}}
.lx-l{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}
.lx-l li{display:grid;grid-template-columns:20px 30px minmax(0,1fr) 74px 62px 96px 34px;align-items:center;gap:6px;font-size:.84rem;padding:5px 6px;border-radius:9px}
.lx-l.nosim li{grid-template-columns:20px 30px minmax(0,1fr) 74px 62px}
.lx-l li.me{background:color-mix(in srgb,var(--nB,var(--accent)) 16%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--nB,var(--accent)) 45%,transparent);font-weight:700}
.dfirst .lx-l li{animation:lxin .5s var(--d,0ms) cubic-bezier(.3,.7,.2,1) both}@keyframes lxin{from{opacity:0;transform:translateY(6px)}}
.lx-r{color:var(--muted);text-align:right}.lx-n{display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.lx-rec{text-align:right}.lx-po{text-align:right}
.lx-st{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:2px;height:14px}
.lx-st i{border-radius:3px;background:color-mix(in srgb,var(--nB,var(--accent)) calc(var(--a)*100%),color-mix(in srgb,var(--ink) 7%,transparent))}
.lx-st i.in{box-shadow:inset 0 -2px 0 #f59e0b}.lx-st i.pk{outline:1.5px solid var(--ink);outline-offset:-1.5px}
@media (max-width:900px){.lx-grid{grid-template-columns:1fr}}
@media (max-width:640px){.lx-kp{grid-template-columns:repeat(2,minmax(0,1fr));min-width:0}.lx-to{font-size:2.2rem}
  .lx-l li{grid-template-columns:18px 26px minmax(0,1fr) auto auto;row-gap:3px}.lx-l li .lx-st{grid-column:3/-1}.lx-l li .lx-rec,.lx-l li .lp-wk{white-space:nowrap}.lx-l.nosim li{grid-template-columns:18px 26px minmax(0,1fr) auto auto}.lx-l li .hav{display:none}}
body.fold .lx-grid{grid-template-columns:1fr}
@media (prefers-reduced-motion:reduce){.dfirst .lx-ln,.dfirst .lx-l li{animation:none!important}}`;document.head.appendChild(s);}
