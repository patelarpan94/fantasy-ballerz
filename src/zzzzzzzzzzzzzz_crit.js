/* ============================================================================
   2.98 (2026-12-12). Arp: "make all the fixes" from the Dashboard design
   critique (https://claude.ai/artifact/SkfsyEk4jmGZq7QPXHty8M). Every fact
   keeps one home; nothing is deleted, it moves, merges or folds.
   - D1/D2 (BUG-397/398): card, Season win plan, Protect your ratios and the
     close count use the same category chances and the same words
     (zz_wire, zn_nep, zs_tools, zzzzzz_wp catP/catLbl).
   - D6/D14 (BUG-399): planner opens as a summary (zr_plan2); notes fold.
   - D7/D9 (BUG-400): Playoff race tile (Win plan | Chances tabs), Pulse
     without the playoff card, Pickups pairs, full-width Trades tiles.
   - D10 (BUG-401): Next move line under the score card.
   - D8/D13 (BUG-402): one matchup picker; league scoreboard from your side.
   - D3/D4/D5/D11/D12 (BUG-403): phone record, ratios, chips, tap sizes, text.
   - D15 (BUG-404): phone tab bar shows 4 tabs + More when there are more than 5.
   ============================================================================ */

// ---- Playoff race: Season win plan and Playoff chances as one tabbed tile ----
DW.px={name:"Playoff race",desc:"Your season in one tile: the win plan for every matchup left (must-wins, swing weeks) and every team's playoff chances.",s:"f",
  view(w,T){return orgTabs("px",w,T,[{id:"pl",l:"Win plan",k:"sv"},{id:"ch",l:"Chances",k:"po"}],"pl");}};

// ---- the layout (NEP_VER 11) ----
NEP_DEF.splice(0,NEP_DEF.length,
  ["xa","f"],["kp","f"],["jc","f"],
  OH("tn","Tonight","Set the lineup before tip-off"),["tl","w"],["otl","w"],["pr","f"],
  OH("pk","Pickups","Decide adds and drops"),["pl","f"],["pa","w"],["pi","w"],["is","f"],
  OH("op","Your opponent","What they did and what they'll do"),["ox","f"],
  OH("nw","Next week","Line up Monday's pickups"),["nx","f"],
  OH("tr","Trades","Make the roster better for the season"),["tg","f"],["sb","f"],["id","f"],
  OH("sn","The season","Track the playoff race"),["px","f"],["ps","f"],["ls","f"]);
NEP_VER=11;
ORG_PAIRS.splice(0,ORG_PAIRS.length,["pa","pi"]);
// IR stash tucks under Pickup impact in the right column on computers (masonry keeps the order)
{const _np=nepPack;nepPack=function(){const r=_np.apply(this,arguments);const g=$("#dgrid");if(!g||!g.classList.contains("npack")||g.classList.contains("dduo"))return r;
  const nc=+g.style.getPropertyValue("--nc")||0,is=g.querySelector(":scope>.dtile.dk-is"),pi=g.querySelector(":scope>.dtile.dk-pi.ogh");if(!is)return r;
  if(nc>=4&&pi&&!is.classList.contains("dfolded")){is.classList.add("ogh");is.style.gridColumn=`span ${nc/2}`;}return r;};}

// ---- Next move: the planner's first move right under the score card ----
function critNext(T){if(typeof DPL==="undefined"||!DPL||DPL.done||!Array.isArray(DPL.moves)||!DPL.moves.length)return "";
  if(String(DPL_K).split(":")[0]!==String(T))return "";
  const m=DPL.moves[0],ad=plActDay(m),ea=plEarly(m),today=ad===TODAY||ea===TODAY,claim=m.x.w&&m.from===m.x.wd;
  const when=today?(m.from===TODAY&&!m.x.w&&plTipTxt()?`today before ${plTipTxt()}`:"today"):`on ${dow(ad)}`;
  return `<p class="crit-nm"><span class="crit-nl">Next move</span><span><b>${claim?"Claim":"Add"} ${esc(dashLast(m.x.n))}</b>${m.drop?`, drop ${esc(dashLast(m.drop))}`:""} <small class="muted">${esc(when)}</small></span><button class="btn sm ghost" data-critplan>See plan</button></p>`;}
{const _v=DW.xa.view;DW.xa.view=function(w,T){const h=_v.apply(this,arguments);if(!nepOn()||!orgNow())return h;let x="";try{x=critNext(T);}catch(e){}return h+x;};}
document.addEventListener("click",e=>{const b=e.target.closest("[data-critplan]");if(!b)return;e.preventDefault();e.stopPropagation();
  const t=document.querySelector("#dgrid>.dtile.dk-pl");if(!t)return;t.classList.add("in");const bar=document.querySelector("#dgrid>.dtile.dk-jc");
  scrollTo({top:Math.max(0,t.getBoundingClientRect().top+scrollY-(bar?bar.getBoundingClientRect().height:0)-16),behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});},true);

// ---- one matchup picker: the dashboard's own ‹ › strip steps aside while the header's picker is on screen ----
function critHp(){const s=document.getElementById("weekPick");const on=!!(s&&s.offsetParent);document.body.classList.toggle("crit-hp",on);}

// ---- phone: text under 12px gets 12px (labels, sub-lines); avatars, slot pills and tiny marks keep their size ----
const CRIT_SKIP=".hav,.slot,svg,u,.pl-g,.kp-mini,.kp-pips,.og-n,.pl-tab,.ps-g";
function critText(){const g=document.getElementById("dgrid");if(!g||!PHONE()||!document.body.classList.contains("nepon"))return;
  g.querySelectorAll(".dtile *").forEach(e=>{if(e.closest(CRIT_SKIP))return;let own=false;for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim()){own=true;break;}if(!own)return;
    if(e.style.fontSize==="12px")return;if(parseFloat(getComputedStyle(e).fontSize)<11.95)e.style.fontSize="12px";});}

// ---- phone tab bar: 4 tabs + More when more than 5 are showing ----
const CRIT_MORE_ICON=`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>`;
function critTabs(){const nv=document.getElementById("mainnav");if(!nv)return;let mb=nv.querySelector(".crit-more");
  const phone=matchMedia("(max-width:640px)").matches&&!document.body.classList.contains("duow");
  nv.querySelectorAll(".crit-ov").forEach(b=>b.classList.remove("crit-ov"));
  const vis=[...nv.querySelectorAll("[data-nav]")].filter(b=>!b.hidden&&!b.classList.contains("uihide")&&getComputedStyle(b).display!=="none");
  if(!phone||vis.length<=5){if(mb)mb.hidden=true;return;}
  const over=vis.slice(4);over.forEach(b=>b.classList.add("crit-ov"));
  if(!mb){mb=document.createElement("button");mb.type="button";mb.className="crit-more";mb.setAttribute("aria-haspopup","true");nv.appendChild(mb);}
  mb.hidden=false;nv.appendChild(mb);const act=over.find(b=>b.dataset.nav===nav);
  mb.setAttribute("aria-selected",act?"true":"false");mb.innerHTML=`${CRIT_MORE_ICON}<span>${act?esc(critLab(act)):"More"}</span>`;mb.setAttribute("aria-label",`More sections${act?", now on "+critLab(act):""}`);}
const critLab=b=>{const c=b.cloneNode(true);c.querySelectorAll(".dot,.dnb,svg,[aria-hidden]").forEach(x=>x.remove());return c.textContent.replace(/\s+/g," ").trim();};
function critMoreSheet(){const nv=document.getElementById("mainnav");let pop=document.getElementById("critMorePop");
  if(pop){pop.remove();return;}const over=[...nv.querySelectorAll(".crit-ov")];if(!over.length)return;
  pop=document.createElement("div");pop.id="critMorePop";pop.setAttribute("role","menu");
  pop.innerHTML=over.map(b=>`<button role="menuitem" data-critgo="${esc(b.dataset.nav)}" class="${b.dataset.nav===nav?"on":""}">${b.querySelector("svg")?b.querySelector("svg").outerHTML:""}<span>${esc(critLab(b))}</span></button>`).join("");
  document.body.appendChild(pop);setTimeout(()=>{const f=pop.querySelector("button");if(f)f.focus();},0);}
document.addEventListener("click",e=>{const m=e.target.closest(".crit-more");if(m){e.preventDefault();e.stopPropagation();critMoreSheet();return;}
  const g=e.target.closest("[data-critgo]");const pop=document.getElementById("critMorePop");
  if(g){e.preventDefault();e.stopPropagation();const b=document.querySelector(`#mainnav [data-nav="${CSS.escape(g.dataset.critgo)}"]`);if(pop)pop.remove();if(b)b.click();return;}
  if(pop&&!e.target.closest("#critMorePop"))pop.remove();},true);
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const pop=document.getElementById("critMorePop");if(pop)pop.remove();}});
{const _t=uiTabs;uiTabs=function(){const r=_t.apply(this,arguments);try{critTabs();}catch(e){}return r;};}
addEventListener("resize",()=>{try{critTabs();critHp();}catch(e){}});

{const _rr=renderRosters;renderRosters=function(){const r=_rr.apply(this,arguments);try{critHp();critTabs();if(nav==="dash")critText();}catch(e){}return r;};}
{const _dp=dashPaint;dashPaint=function(){const r=_dp.apply(this,arguments);try{critHp();critText();}catch(e){}return r;};}

{const s=document.createElement("style");s.textContent=`
/* Pulse has three cards now: no hole on either screen */
.kp{grid-template-columns:repeat(3,minmax(0,1fr))}
@media (max-width:640px){.kp{grid-template-columns:1fr 1fr}.kp>.kp-c:last-child:nth-child(odd){grid-column:1/-1}}
/* record on one line (D4) */
.xa-score b.num{white-space:nowrap}
@media (max-width:640px){.xa-score b.num{font-size:clamp(1.3rem,7vw,1.9rem)}.xa-score{flex-wrap:wrap}}
/* Protect your ratios on phones: label under the category, no fifth column (D5); desktop keeps the table compact */
.cl-chip.cl-m{display:none}
@media (max-width:640px){.cl-t th .cl-chip.cl-m{display:block;width:max-content;margin-top:3px}.cl-t td:last-child,.cl-t thead th:last-child{display:none}}
@media (min-width:641px){.cl-t{max-width:760px}}
/* jump chips: fade on the edge that has more (D3) */
.og-jc{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);padding-right:24px}
/* one matchup picker (D8) */
body.crit-hp .dash .dwk{display:none}
/* league scoreboard names (D13) */
.ls-t{min-width:0}.ls-n{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* next move (D10) */
.crit-nm{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:10px 0 0;padding:10px 12px;border-radius:12px;border:1px solid var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);font-size:.92rem}
.crit-nm .crit-nl{font-size:.75rem;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--accent)}
.crit-nm>span:nth-child(2){flex:1 1 auto;min-width:0}.crit-nm button{margin-left:auto}
/* planner folds (D6/D14) */
.pl-full,.pl-how,.dhow{margin-top:12px;border-top:1px solid var(--line);padding-top:8px}
.pl-full>summary,.pl-how>summary,.dhow>summary{cursor:pointer;font-weight:700;font-size:.85rem;color:var(--accent);padding:10px 0;min-height:24px;list-style-position:inside}
.pl-how>summary,.dhow>summary{color:var(--muted);font-weight:600}
.pl-full[open]>summary{margin-bottom:6px}
/* phone touch sizes (D11) */
@media (max-width:640px){
  #dgrid :is(.og-jc button,.og-tabs button,.dfoldb,.btn.sm,.pl-cat,.pl-lock,[data-pln],.dtlmore){min-height:44px;box-sizing:border-box}
  #dgrid :is(.btn.sm,.dfoldb,.dtlmore){display:inline-flex;align-items:center;justify-content:center}
  body.nepon .dash.dnep{--muted:color-mix(in srgb,var(--ink) 72%,transparent)}
}
/* phone tab bar More (D15) */
.crit-more{display:none}
@media (max-width:640px){
  body:not(.duow) #mainnav .crit-ov{display:none!important}
  body:not(.duow) #mainnav .crit-more:not([hidden]){all:unset;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:7px 4px 6px;font-family:var(--f-display);font-weight:700;font-size:.66rem;letter-spacing:.02em;text-transform:uppercase;color:var(--muted);border-top:3px solid transparent;flex:1 1 0;min-width:0;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  body:not(.duow) #mainnav .crit-more[aria-selected="true"]{border-top-color:var(--accent);color:var(--accent)}
  #mainnav .crit-more svg{width:22px;height:22px;fill:currentColor;stroke:none}
  #mainnav .crit-more span{max-width:100%;overflow:hidden;text-overflow:ellipsis}
}
#critMorePop{position:fixed;right:8px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:30;display:grid;min-width:200px;padding:6px;border-radius:14px;background:var(--surface);border:1px solid var(--line);box-shadow:0 14px 40px -12px rgba(0,0,0,.55)}
#critMorePop button{all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;min-height:44px;padding:0 14px;border-radius:10px;font-weight:700;color:var(--ink)}
#critMorePop button svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#critMorePop button.on{color:var(--accent)}#critMorePop button:focus-visible{outline:2px solid var(--accent)}
#critMorePop button:hover{background:color-mix(in srgb,var(--accent) 10%,transparent)}
`;document.head.appendChild(s);}
