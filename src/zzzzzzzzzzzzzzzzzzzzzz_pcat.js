/* ============================================================================
   3.14 (2026-12-30). Arp: "do we have a area for project states per cat for the
   week? which categories and how much a team is going to win by" + "add it to
   the default dashboard" + "if you need to organize the page please do so".
   - BUG-450: Projected categories tile (pc). For the team picked at the top:
     every category's projected total for both teams, who is projected to win it,
     by how much, and the chance (same catP/catLbl numbers as the matchup card).
     An "Every matchup" tab shows the same for every matchup in the league.
     Follows the matchup picker (past weeks show the final margins).
     New Era + gets a "Categories" section right after Tonight; boards already
     set up get it once (flag pc1) without touching the rest of their layout.
   - BUG-451: Projected final score tile (pf) uses the card's category chances
     for its safe / toss-up counts (was the old curve).
   ============================================================================ */
const PC_LS="dfPcTab";
const pcTab=()=>{try{return localStorage.getItem(PC_LS)==="all"?"all":"me";}catch(e){return "me";}};
// one matchup: per category the projected totals, leader, margin and chance (from a's side)
function pcRows(a,b){const A=fcProj(a),B=fcProj(b),done=!!(A.done&&B.done),rec=h2h(A.fin,B.fin);let wp=null;try{wp=winProb(A,B);}catch(e){}
  const rows=CATS.map(c=>{const x=val(A.fin,c),y=val(B.fin,c),d=x-y,p=done?(Math.abs(d)<1e-9?.5:d>0?1:0):catP(A,B,c);
    return {c,x,y,d,p,nx:val(A.now,c),ny:val(B.now,c)};});
  return {a,b,A,B,done,rec,wp,rows};}
const pcMargin=(c,d)=>{const v=Math.abs(d);if(c[1]==="pct")return v<.0005?"even":dPctTxt(v);const r=Math.round(v);return r?String(r):v<1e-9?"even":"<1";};
const pcPct=p=>{const v=Math.round(p*100);return v>=100&&p<1?">99":v<=0&&p>0?"<1":String(v);};
const pcNm=id=>esc(PHONE()?dShort(id):TEAMS[id].name);
function pcOne(m,T){const me=m.a===T&&T===myTeamNum(),started=m.rows.some(r=>r.nx||r.ny);
  const head=`<div class="pc-top"><span class="pc-vs"><b>${pcNm(m.a)}</b> <span class="muted">vs</span> <b>${pcNm(m.b)}</b></span>
    <span class="pc-rec"><b class="num">${m.rec.join("-")}</b> <small class="muted">${m.done?"final":"projected"}</small></span>
    ${m.wp!=null&&!m.done?`<span class="pc-wp ${m.wp>=.5?"w":"l"}"><b class="num">${pcPct(m.wp)}%</b> <small class="muted">to win</small></span>`:""}</div>`;
  const hd=`<li class="pc-h" aria-hidden="true"><span>Cat</span><span>${esc(tmInit(m.a))}</span><span>${esc(tmInit(m.b))}</span><span>${m.done?"Winner":"Projected winner"}</span><span>${m.done?"":"Chance"}</span></li>`;
  const li=m.rows.map(r=>{const lead=Math.abs(r.d)<1e-9?0:r.d>0?1:-1,w=lead>0?m.a:lead<0?m.b:0,pw=lead>=0?r.p:1-r.p;
    const [lc,lt]=m.done?["",""]:catLbl(r.p),cls=lead>0?"w":lead<0?"l":"t";
    const who=!w?`<span class="pc-who t">Even</span>`:`<span class="pc-who ${cls}"><b>${w===T&&me?"You":pcNm(w)}</b> by <b class="num">${pcMargin(r.c,r.d)}</b></span>`;
    const now=!m.done&&started?`<small class="pc-now">now ${fmtC(r.c,r.nx)}</small>`:"",now2=!m.done&&started?`<small class="pc-now">now ${fmtC(r.c,r.ny)}</small>`:"";
    const ch=m.done?`<span class="pc-ch"><small class="muted">${lead?"won":"tied"}</small></span>`
      :`<span class="pc-ch ${lc}" title="${esc(lt)}"><b class="num">${pcPct(pw)}%</b><small>${esc(lt)}</small><i style="--w:${Math.round(r.p*100)}%"></i></span>`;
    return `<li class="${cls}"><b class="pc-c">${esc(r.c[0])}</b><span class="num pc-v${lead>0?" lead":""}">${fmtC(r.c,r.x)}${now}</span><span class="num pc-v${lead<0?" lead":""}">${fmtC(r.c,r.y)}${now2}</span>${who}${ch}</li>`;}).join("");
  return `${head}<ol class="pc-l">${hd}${li}</ol>`;}
function pcAll(T){const n=wk[0],pairs=(W[n]||[]).filter(([a,b])=>TEAMS[a]&&TEAMS[b]);if(!pairs.length)return dashEmpty("No matchups this week.");
  const ms=pairs.map(([a,b])=>b===T?pcRows(b,a):pcRows(a,b)).sort((x,y)=>(y.a===T)-(x.a===T));
  return `<div class="pc-all">${ms.map(m=>{const top=m.a===T;
    return `<div class="pc-m${top?" me":""}"><div class="pc-mh"><b>${pcNm(m.a)}</b><span class="num pc-mr">${m.rec.join("-")}${m.wp!=null&&!m.done?` <small class="muted">· ${pcPct(m.wp)}%</small>`:m.done?` <small class="muted">· final</small>`:""}</span><b>${pcNm(m.b)}</b></div>
      <div class="pc-g">${m.rows.map(r=>{const lead=Math.abs(r.d)<1e-9?0:r.d>0?1:-1,pw=lead>=0?r.p:1-r.p,s=m.done?1:Math.min(1,Math.max(0,(pw-.5)*2));
        return `<span class="pc-cell ${lead>0?"a":lead<0?"b":"t"}" style="--s:${s.toFixed(2)}" title="${esc(r.c[0])}: ${fmtC(r.c,r.x)} vs ${fmtC(r.c,r.y)}${m.done?"":" · "+pcPct(pw)+"%"}"><small>${esc(r.c[0])}</small><b>${lead?esc(tmInit(lead>0?m.a:m.b)):"="}</b><em class="num">${lead?"+"+pcMargin(r.c,r.d):"even"}</em></span>`;}).join("")}</div></div>`;}).join("")}</div>
    <p class="dsm muted">Each square: the category, who is projected to win it and by how much. Stronger color = surer. The matchup of the team picked at the top is first.</p>`;}
DW.pc={name:"Projected categories",desc:"Every category for the week: both teams' projected totals, who is projected to win it, by how much, and the chance. Another tab shows every matchup in the league.",s:"f",
  view(w,T0){const T=TEAMS[cur]?+cur:T0;if(!TEAMS[T])return dashEmpty("Pick a team at the top.");const tab=pcTab(),opp=dOpp(T);
    const tabs=`<div class="og-tabs" role="tablist" aria-label="Projected categories"><button role="tab" data-pcattab="me" aria-selected="${tab==="me"}">${T===myTeamNum()?"Your matchup":"This matchup"}</button><button role="tab" data-pcattab="all" aria-selected="${tab==="all"}">Every matchup</button></div>`;
    let body;try{body=tab==="all"?pcAll(T):!opp?dashEmpty("No matchup this week."):pcOne(pcRows(T,opp),T)+`<p class="dsm muted">Projected = what each team has now plus what its lineups are projected to add in the games left. Chance and words are the same as on the matchup card (Safe 90%+, Leaning 60%+, Toss-up 40-60%).</p>`;}
    catch(e){body=dashEmpty("This couldn't load right now.");}
    return tabs+body;}};
// BUG-456: its own attribute; sharing data-pctab with the player card made this capture listener swallow every player card tab tap (News, Game log, Shots)
document.addEventListener("click",e=>{const b=e.target.closest("[data-pcattab]");if(!b)return;e.preventDefault();e.stopPropagation();try{localStorage.setItem(PC_LS,b.dataset.pcattab);}catch(x){}dashDraw();},true);

// BUG-451: Projected final score (zi_dash3 DW.pf) now counts safe / toss-up with catP, like the card

// New Era +: a "Categories" section right after Tonight (before Pickups)
ORG_SEC.pc="Categories";
const PC_HD=OH("pc","Categories","Who wins each category and by how much");
{if(!NEP_DEF.some(x=>x[0]==="pc")){const i=NEP_DEF.findIndex(x=>x[0]==="hd"&&x[2]&&x[2].sec==="pk");NEP_DEF.splice(i>=0?i:NEP_DEF.length,0,PC_HD,["pc","f"]);}}
function pcOnce(){if(!prefKey()||!UI.dash||UI.dash.pc1)return;const bs=dashBoards(),b=bs.find(x=>x.id===NEP_ID);
  if(!b||!Array.isArray(b.w)){if(UI.dash.nep)dashBoardSet({pc1:1});return;}
  if(b.w.some(x=>x.k==="pc")){dashBoardSet({pc1:1});return;}
  const w=b.w.slice(),t=Date.now().toString(36);let i=w.findIndex(x=>x.k==="hd"&&x.o&&x.o.sec==="pk");
  if(i<0){i=w.findIndex(x=>x.k==="jc");i=i>=0?i+1:w.length;}
  w.splice(i,0,{id:"hd"+t,k:"hd",s:"f",o:{...PC_HD[2]}},{id:"pc"+t,k:"pc",s:"f",o:{}});
  dashBoardSet({boards:bs.map(x=>x.id===NEP_ID?{...x,w}:x),pc1:1});}
{const _rr=renderRosters;renderRosters=function(){if(nav==="dash"&&!DASH_DRAG&&!DASH_EDIT)try{pcOnce();}catch(e){}return _rr.apply(this,arguments);};}

{const s=document.createElement("style");s.textContent=`
.pc-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 18px;margin:0 0 10px}
.pc-vs{font-size:.95rem}.pc-rec b{font-size:1.5rem;font-weight:800;letter-spacing:-.02em}.pc-wp b{font-size:1.1rem;font-weight:800}
.pc-wp.w b{color:var(--win,#16a34a)}.pc-wp.l b{color:var(--loss,#dc2626)}
.pc-l{list-style:none;margin:0 0 8px;padding:0;display:flex;flex-direction:column;gap:3px}
.pc-l li{display:grid;grid-template-columns:44px 72px 72px minmax(0,1fr) 120px;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;font-size:.9rem;background:color-mix(in srgb,var(--ink) 4%,transparent)}
.pc-l li.pc-h{background:none;font-size:.68rem;text-transform:uppercase;letter-spacing:.05em;color:var(--muted);font-weight:700;padding-top:0;padding-bottom:0}
.pc-l li.w{box-shadow:inset 3px 0 0 var(--win,#16a34a)}.pc-l li.l{box-shadow:inset 3px 0 0 var(--loss,#dc2626)}
.pc-c{font-weight:800}.pc-v{display:flex;flex-direction:column;line-height:1.15;color:var(--muted)}.pc-v.lead{color:var(--ink);font-weight:800}
.pc-now{font-size:.68rem;font-weight:400;color:var(--muted)}
.pc-who{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pc-who.w b:first-child{color:var(--win,#16a34a)}.pc-who.l b:first-child{color:var(--loss,#dc2626)}.pc-who.t{color:var(--muted)}
.pc-ch{position:relative;display:flex;align-items:baseline;gap:6px;padding-bottom:6px}.pc-ch b{font-size:.9rem}.pc-ch small{font-size:.7rem;color:var(--muted);white-space:nowrap}
.pc-ch i{position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:2px;background:color-mix(in srgb,var(--loss,#dc2626) 55%,transparent)}
.pc-ch i::before{content:"";position:absolute;left:0;top:0;bottom:0;width:var(--w);border-radius:2px;background:var(--win,#16a34a)}
.pc-ch.toss b{color:#f59e0b}
.pc-all{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;margin:0 0 8px}
.pc-m{padding:8px 10px;border-radius:12px;border:1px solid var(--line);background:color-mix(in srgb,var(--ink) 3%,transparent)}
.pc-m.me{border-color:color-mix(in srgb,var(--accent) 55%,transparent)}
.pc-mh{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:baseline;margin:0 0 6px;font-size:.84rem}
.pc-mh b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pc-mh b:last-child{text-align:right}.pc-mr{font-weight:800}
.pc-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
.pc-cell{display:flex;flex-direction:column;align-items:center;padding:4px 2px;border-radius:8px;line-height:1.15;font-size:.8rem;
  --c:var(--muted);background:color-mix(in srgb,var(--c) calc(8% + var(--s) * 30%),transparent)}
.pc-cell.a{--c:var(--nB,var(--accent,#3b82f6))}.pc-cell.b{--c:#f59e0b}
.pc-cell small{font-size:.64rem;color:var(--muted);font-weight:700}.pc-cell em{font-style:normal;font-size:.7rem;color:var(--muted)}
@media (max-width:640px){.pc-l li{grid-template-columns:40px 58px 58px minmax(0,1fr);gap:6px;font-size:.86rem}
  .pc-l li .pc-ch{grid-column:2/-1}.pc-l li.pc-h span:last-child{display:none}.pc-all{grid-template-columns:1fr}}
`;document.head.appendChild(s);}
