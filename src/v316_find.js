/* ============================================================================
   FIND ANYTHING (3.16, BUG-460, Arp 2027-01-01). One search for the whole app:
   players (opens the card), teams, every page and sub-page, the tiles on your
   dashboard, and a few actions. Open it with the magnifier in the header, More
   on phones, or K (also Ctrl/Cmd K).
   ============================================================================ */
// words people type that aren't in the page's own name
const FD_WORDS={"analytics:pow":"odds make playoffs clinch","analytics:luck":"unlucky all play everyone schedule fair","analytics:hist":"history past seasons box scores","analytics:pkg":"trade packages multi player deal","analytics:tgt":"trade targets who to trade for","analytics:pick":"pickup impact adds worth","analytics:acc":"accuracy right wrong projections","analytics:cmp":"compare teams head to head","analytics:main":"insights power radar","league:stand":"standings record magic numbers clinch espn check bracket","league:tx":"transactions adds drops moves stat corrections","league:trades":"trades offers vote","league:sched":"season schedule matchups opponents","league:nba":"nba schedule games back to back tonight","league:setup":"settings commissioner codes passwords","matchup:track":"tracker","team:charts":"season charts graphs","news:inj":"injury report out hurt","news:latest":"headlines","pickem:trash":"trash talk lines","pickem:wrapped":"season recap","pickem:records":"record book best ever"};
const fdTxt=e=>{const c=e.cloneNode(true);c.querySelectorAll(".dot,.dnb,svg,[aria-hidden]").forEach(x=>x.remove());return c.textContent.replace(/\s+/g," ").trim();};
function fdItems(){const o=[];
  Object.keys(DIR).forEach(n=>{const D=DIR[n],T=ownerNow(n);o.push({g:"Players",t:n,s:`${D.t||"FA"} · ${T?teamName(T):"Free agent"}`,k:"",w:(T?6:0)+Math.max(0,5-(D.srk||D.rk||400)/80),go:()=>playerCard(n)});});
  L.teams.forEach(t=>{const T=tnum(t.id);if(TEAMS[T])o.push({g:"Teams",t:t.name,s:`${STAND[T]?STAND[T].rec.join("-"):""} · roster`,k:"team roster",w:8,go:()=>{cur=T;try{localStorage.setItem("dfTeam",cur);}catch(e){}load();setNav("team");}});});
  const navs=[...document.querySelectorAll("#mainnav [data-nav]")].filter(b=>!b.hidden);
  navs.forEach(b=>{const n=b.dataset.nav,l=fdTxt(b);o.push({g:"Pages",t:l,s:"Tab",k:"",w:9,go:()=>setNav(n)});
    (SUBTABS[n]||[]).forEach(([k,sl])=>{if(k==="setup"&&!isCommish()||k==="draft"&&!PICKS.length||n==="matchup"&&k!=="track")return;o.push({g:"Pages",t:sl,s:l,k:FD_WORDS[n+":"+k]||"",w:9,go:()=>setNav(n,k)});});});
  try{dashW().forEach(w=>{const d=DW[w.k];if(!d||w.k==="hd"||w.k==="jc")return;o.push({g:"Dashboard tiles",t:d.name,s:"On your dashboard",k:d.desc||"",w:4,go:()=>dashSee(w.k)});});}catch(e){}
  [["Matchup story","Scroll through this matchup","play presentation recap",()=>storyOpen()],["Display settings","Theme, layout, motion","dark light theme animation",()=>displaySheet()],["Help","How this app works","rules faq",()=>$("#helpBtn").click()],["Release notes","What's new","versions changes new",()=>$("#relBtn").click()]].forEach(([t,s,k,go])=>o.push({g:"Actions",t,s,k,w:5,go}));
  return o;}
// every typed word has to start a word in the name (best) or show up in the name, its line or its keywords
function fdRank(items,q){const ws=norm(q).split(/\s+/).filter(Boolean);if(!ws.length)return [];
  const r=[];items.forEach(x=>{const t=norm(x.t),all=t+" "+norm(x.s)+" "+norm(x.k),tw=t.split(/[\s\-'’]+/);let sc=x.w||0;
    for(const w of ws){if(tw.some(z=>z.startsWith(w)))sc+=40;else if(t.includes(w))sc+=18;else if(all.split(/\s+/).some(z=>z.startsWith(w)))sc+=6;else return;}
    if(t.startsWith(norm(q).trim()))sc+=25;if(t===norm(q).trim())sc+=40;r.push({x,sc});});
  return r.sort((a,b)=>b.sc-a.sc||a.x.t.length-b.x.t.length||a.x.t.localeCompare(b.x.t)).slice(0,24).map(r=>r.x);}
// BUG-463: bring one dashboard tile on screen: its tab is picked, a folded section opens, and it scrolls into view
function dashSee(k){const tab={ow:["ox","mv"],of:["ox","fc"],op:["ox","sc"],fw:["pa","in"],rc:["pa","rc"],or:["pa","op"],rg:["pr","tn"],cl:["pr","co"]}[k];if(nav!=="dash")setNav("dash");
  let ws=[];try{ws=dashW();}catch(e){}let w=ws.find(x=>x.k===k);if(!w&&tab&&(w=ws.find(x=>x.k===tab[0]))){ORG_TAB={...ORG_TAB,[tab[0]]:tab[1]};orgSaveTab();dashDraw();}
  if(!w)return toast(`Add the ${DW[k]?DW[k].name:"tile"} tile to this board to see it: + Add widget.`);
  let n=0;const f=()=>{const e=document.querySelector(`#dgrid>[data-dw="${CSS.escape(String(w.id))}"]`);if(e&&!e.offsetParent){let h=e.previousElementSibling;while(h&&!h.classList.contains("dk-hd"))h=h.previousElementSibling;if(h&&h.classList.contains("folded")&&!n)h.querySelector(".dfoldb")?.click();}
    if(e&&e.offsetParent){e.classList.add("in");const top=()=>{const bar=document.querySelector("#dgrid>.dk-jc");return Math.max(0,e.getBoundingClientRect().top+scrollY-(bar?bar.offsetHeight:0)-90);};
      // jump most of the way, glide the rest; tiles above can still grow, so line it up once more at the end
      const y=top();if(moOn()){if(Math.abs(y-scrollY)>900)scrollTo({top:y-Math.sign(y-scrollY)*600,behavior:"instant"});scrollTo({top:top(),behavior:"smooth"});setTimeout(()=>{if(e.isConnected&&Math.abs(top()-scrollY)>24&&nav==="dash")scrollTo({top:top(),behavior:"smooth"});},650);}else scrollTo({top:y,behavior:"instant"});
      e.classList.remove("fd-hit");void e.offsetWidth;e.classList.add("fd-hit");setTimeout(()=>e.classList.remove("fd-hit"),1800);}else if(n++<20)setTimeout(f,120);else toast("That tile isn't showing for this matchup.");};setTimeout(f,120);}
document.addEventListener("click",e=>{const b=e.target.closest('[data-dgo^="dash:"]');if(!b||DASH_EDIT)return;e.preventDefault();e.stopPropagation();dashSee(b.dataset.dgo.slice(5));},true);
let FD=null;
const fdRecent=()=>{try{const a=JSON.parse(localStorage.getItem("dfFind")||"[]");return Array.isArray(a)?a:[];}catch(e){return [];}};
function findOpen(){if(!L||!gate.hidden)return;
  let d=document.getElementById("findDlg");if(!d){d=document.createElement("dialog");d.id="findDlg";d.setAttribute("aria-label","Find anything");
    d.innerHTML=`<div class="fd-top"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg><input id="fdQ" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Player, team, page or tool" aria-label="Find anything" aria-controls="fdList"><button class="fd-x" aria-label="Close">✕</button></div><div id="fdList" role="listbox"></div>`;
    document.body.appendChild(d);const q=d.querySelector("#fdQ");q.addEventListener("input",()=>{FD.i=0;fdDraw();});
    d.addEventListener("click",e=>{if(e.target===d||e.target.closest(".fd-x"))return d.close();const b=e.target.closest("[data-fd]");if(b)fdGo(+b.dataset.fd);});
    d.addEventListener("keydown",e=>{if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!FD.r.length)return;FD.i=(FD.i+(e.key==="ArrowDown"?1:-1)+FD.r.length)%FD.r.length;fdDraw(true);}else if(e.key==="Enter"){e.preventDefault();fdGo(FD.i);}});}
  FD={items:fdItems(),r:[],i:0};d.querySelector("#fdQ").value="";fdDraw();d.showModal();d.querySelector("#fdQ").focus();}
function fdGo(i){const x=FD.r[i];if(!x)return;document.getElementById("findDlg").close();try{localStorage.setItem("dfFind",JSON.stringify([x.g+"|"+x.t,...fdRecent().filter(k=>k!==x.g+"|"+x.t)].slice(0,6)));}catch(e){}x.go();}
function fdDraw(keep){const q=document.getElementById("fdQ").value,el=document.getElementById("fdList");
  if(!keep){if(norm(q).trim())FD.r=fdRank(FD.items,q);else{const by={};FD.items.forEach(x=>by[x.g+"|"+x.t]=by[x.g+"|"+x.t]||x);const rec=fdRecent().map(k=>by[k]).filter(Boolean);
    FD.r=rec.concat(["Actions|Matchup story","Pages|Playoff chances","Pages|Schedule luck","Pages|Standings","Pages|Injury report","Pages|Trade targets"].map(k=>by[k]).filter(x=>x&&!rec.includes(x))).slice(0,8);FD.rec=rec.length;}}
  const mark=t=>{const w=q.trim().split(/\s+/)[0]||"",k=w?t.toLowerCase().indexOf(w.toLowerCase()):-1;return k<0?esc(t):`${esc(t.slice(0,k))}<mark>${esc(t.slice(k,k+w.length))}</mark>${esc(t.slice(k+w.length))}`;};
  el.innerHTML=FD.r.length?FD.r.map((x,i)=>`<button role="option" aria-selected="${i===FD.i}" data-fd="${i}" tabindex="-1"><span class="fd-t">${mark(x.t)}</span><span class="fd-s">${esc(x.s)}</span><span class="fd-g">${esc(x.g.replace(/s$/,""))}</span></button>`).join(""):`<p class="empty">Nothing matches "${esc(q)}". Try a last name or a page like "trades".</p>`;
  if(keep){const s=el.querySelector('[aria-selected="true"]');if(s)s.scrollIntoView({block:"nearest"});}else el.scrollTop=0;}
document.addEventListener("keydown",e=>{if((e.key==="k"||e.key==="K")&&!e.altKey&&!document.querySelector("dialog[open]")&&!document.getElementById("story")){const t=e.target,ty=t&&/INPUT|SELECT|TEXTAREA/.test(t.tagName);if(ty&&!(e.metaKey||e.ctrlKey))return;e.preventDefault();findOpen();}});
const FD_ICON=`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg>`;
{const r=document.getElementById("refreshBtn");if(r){const b=document.createElement("button");b.className="hbtn fd-btn";b.id="findBtn";b.title="Find anything (K)";b.setAttribute("aria-label","Find anything");b.innerHTML=FD_ICON;r.after(b);b.onclick=()=>findOpen();}}
// phones: first row of the More menu
{const _m=critMoreSheet;critMoreSheet=function(){_m.apply(this,arguments);const p=document.getElementById("critMorePop");if(p)p.insertAdjacentHTML("afterbegin",`<button role="menuitem" data-findgo="1">${FD_ICON}<span>Find anything</span></button>`);};}
document.addEventListener("click",e=>{if(!e.target.closest("[data-findgo]"))return;document.getElementById("critMorePop")?.remove();findOpen();});
document.head.insertAdjacentHTML("beforeend",`<style>
@keyframes fdHit{0%,60%{box-shadow:0 0 0 3px var(--accent)}}.fd-hit{animation:fdHit 1.7s}
.fd-btn svg,.fd-top svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
#findDlg{width:min(600px,calc(100vw - 24px));max-width:none;margin:max(7vh,calc(env(safe-area-inset-top,0px) + 12px)) auto auto;padding:0;border:1px solid var(--line);border-radius:18px;background:var(--surface);color:var(--ink);box-shadow:0 30px 80px -20px rgba(0,0,0,.6);overflow:hidden}
#findDlg::backdrop{background:rgba(5,9,18,.55);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.fd-top{display:flex;align-items:center;gap:10px;padding:6px 8px 6px 16px;border-bottom:1px solid var(--line);color:var(--muted)}.fd-top input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:17px;padding:12px 0}.fd-top input::-webkit-search-cancel-button{display:none}.fd-x{all:unset;cursor:pointer;width:44px;height:44px;text-align:center;border-radius:10px}.fd-x:focus-visible{outline:2px solid var(--accent)}
#fdList{max-height:min(60vh,520px);overflow:auto;padding:6px;overscroll-behavior:contain}#fdList button{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:1fr auto;gap:1px 12px;width:100%;padding:9px 12px;border-radius:11px}#fdList button[aria-selected="true"],#fdList button:hover{background:color-mix(in srgb,var(--accent) 13%,transparent)}
.fd-t{font-weight:700}.fd-t mark{background:none;color:var(--accent)}.fd-s{grid-column:1;font-size:.8rem;color:var(--muted)}.fd-g{grid-row:1/3;grid-column:2;align-self:center;font-size:.74rem;color:var(--muted)}
</style>`);
