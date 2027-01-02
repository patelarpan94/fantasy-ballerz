/* ============================================================================
   SCROLL MOTION (3.16, BUG-461, Arp 2027-01-01: "Animate the app so it looks
   like a world-class presentation ... when you scroll down a web page").
   - Panels below the screen rise into place as you reach them; their rows
     follow one after another, bars grow and big numbers count up.
   - The score card sinks back as you scroll past it, a thin line under the
     header shows how far down you are, and soft light behind the page drifts.
   Rules: only the first time you see something on a screen. A background data
   refresh never replays it, nothing on screen is ever hidden, and it's all off
   with Reduce Motion or Display > Motion > Calm (saved on this device).
   ============================================================================ */
let MOTION="full";try{MOTION=localStorage.getItem("dfMotion")==="calm"?"calm":"full";}catch(e){}
const moOn=()=>MOTION==="full"&&!NOMO();
const MO={key:"",seen:new Set(),io:null};
const moKey=()=>{try{return nav+"|"+(SUB[nav]||"")+"|"+cur+"|"+wk[0];}catch(e){return "";}};
function moItems(){const r=document.getElementById("rosters");if(!r||nav==="dash")return [];const o=[];[...r.children].forEach(c=>{if(c.matches(".weeks,.an-grid"))o.push(...c.children);else o.push(c);});return o;}
function moShow(el,delay){if(el._mo)return;el._mo=1;el.classList.remove("mo-pre");el.style.setProperty("--mod",(delay||0)+"ms");el.classList.add("mo-go");
  el.querySelectorAll('[data-mo="n"],.pw-big b.num').forEach(moCount);if(el.matches('[data-mo="n"]'))moCount(el);
  setTimeout(()=>{el.classList.remove("mo-go");el.style.removeProperty("--mod");},1500+(delay||0));}
function moCount(e){const t=e.textContent,m=t.match(/^(\D*)(\d+(?:\.(\d+))?)(.*)$/);if(!m||+m[2]===0)return;const end=+m[2],dp=(m[3]||"").length;let s=null;
  const step=ts=>{if(!e.isConnected)return;s=s||ts;const f=Math.min(1,(ts-s)/900),v=end*(1-Math.pow(1-f,3));e.textContent=f<1?m[1]+v.toFixed(dp)+m[4]:t;if(f<1)requestAnimationFrame(step);};requestAnimationFrame(step);
  setTimeout(()=>{if(e.isConnected)e.textContent=t;},1400);}
function moArm(){if(!moOn()||!("IntersectionObserver" in window))return;const k=moKey(),fresh=k!==MO.key;if(fresh){MO.key=k;MO.seen=new Set();}
  if(MO.io)MO.io.disconnect();
  MO.io=new IntersectionObserver(es=>{let n=0;es.forEach(x=>{if(!x.isIntersecting)return;MO.io.unobserve(x.target);MO.seen.add(x.target._moi);moShow(x.target,70*n++);});},{rootMargin:"0px 0px -7% 0px",threshold:0});
  const H=innerHeight;let n=0;moItems().forEach((el,i)=>{el._moi=i;if(MO.seen.has(i)||!el.offsetParent)return;const r=el.getBoundingClientRect();
    if(r.top>=H){el.classList.add("mo-pre");MO.io.observe(el);}      // only what's still below the screen waits
    else{MO.seen.add(i);if(fresh&&r.bottom>0)moShow(el,60*n++);}});}
// the open sub-tab is always in view on phones, however you got there
let moTabK="";function moTab(){const k=nav+"|"+(SUB[nav]||"");if(k===moTabK)return;moTabK=k;setTimeout(()=>{const s=document.querySelector('#subtabs [aria-selected="true"]'),b=s&&s.parentElement;if(!b||b.scrollWidth<=b.clientWidth+4)return;const r=s.getBoundingClientRect(),q=b.getBoundingClientRect();if(r.left<q.left||r.right>q.right)b.scrollLeft+=r.left-q.left-(q.width-r.width)/2;},60);}
{const _rr=renderRosters;renderRosters=function(){const r=_rr.apply(this,arguments);try{moTab();moArm();}catch(e){document.querySelectorAll(".mo-pre").forEach(x=>x.classList.remove("mo-pre"));}return r;};}
// the page end, printing, find in page: never leave anything waiting
const moAll=()=>document.querySelectorAll(".mo-pre").forEach(x=>{MO.seen.add(x._moi);moShow(x,0);});
addEventListener("beforeprint",moAll);

// scroll-linked parts: one frame per scroll, transforms only
{const sky=document.createElement("div");sky.className="mo-sky";sky.setAttribute("aria-hidden","true");sky.innerHTML="<i></i><i></i>";document.body.prepend(sky);
 const bar=document.querySelector("body>.bar"),line=document.createElement("div");line.className="mo-line";line.setAttribute("aria-hidden","true");if(bar)bar.appendChild(line);
 let q=false;const hero=document.getElementById("heroWrap");
 const frame=()=>{q=false;const on=moOn(),y=Math.max(0,scrollY),mx=Math.max(1,document.documentElement.scrollHeight-innerHeight),p=Math.min(1,y/mx);
   document.body.classList.toggle("mo-on",on);
   line.style.transform=`scaleX(${on&&mx>240?p.toFixed(4):0})`;
   if(on&&p>.985)moAll();
   if(!on){const h=hero&&hero.querySelector(".hero");if(h){h.style.transform="";h.style.opacity="";}return;}
   sky.children[0].style.transform=`translate3d(${(p*14).toFixed(2)}vw,${(-p*34).toFixed(2)}vh,0)`;sky.children[1].style.transform=`translate3d(${(-p*18).toFixed(2)}vw,${(p*26).toFixed(2)}vh,0)`;
   const h=hero&&!hero.hidden&&hero.parentElement&&hero.parentElement.tagName==="MAIN"?hero.querySelector(".hero"):null;
   if(h){const r=h.offsetHeight||1,top=h.getBoundingClientRect().top,edge=bar?Math.max(0,bar.getBoundingClientRect().bottom):0,hp=Math.min(1,Math.max(0,(edge-top)/r));
     h.style.transformOrigin="50% 100%";h.style.transform=hp>0?`scale(${(1-.08*hp).toFixed(4)})`:"";h.style.opacity=hp>0?(1-.5*hp).toFixed(3):"";}};
 const ask=()=>{if(!q){q=true;requestAnimationFrame(frame);}};addEventListener("scroll",ask,{passive:true});addEventListener("resize",ask);frame();window.moFrame=ask;}

// Display > Motion
{const _ds=displaySheet;displaySheet=function(){_ds.apply(this,arguments);const b=document.getElementById("sheetBody"),h=b&&[...b.querySelectorAll("h3")].find(x=>x.textContent==="Layout");if(!h)return;
   const d=document.createElement("div");d.innerHTML=`<h3>Motion</h3><div class="tabs sm dsrow" role="group" aria-label="Motion">${[["full","Full"],["calm","Calm"]].map(([k,l])=>`<button data-moset="${k}" aria-selected="${MOTION===k}">${l}</button>`).join("")}</div><p class="muted dsnote"><b>Full</b> brings each section in as you scroll. <b>Calm</b> keeps pages still. Saved on this device.${NOMO()?" Your device has Reduce Motion on, so pages stay still.":""}</p>`;h.before(...d.childNodes);};
 $("#themeBtn").onclick=displaySheet;}
document.addEventListener("click",e=>{const b=e.target.closest("[data-moset]");if(!b)return;MOTION=b.dataset.moset;try{localStorage.setItem("dfMotion",MOTION);}catch(x){}
  b.parentElement.querySelectorAll("button").forEach(x=>x.setAttribute("aria-selected",x===b));if(MOTION==="calm")document.querySelectorAll(".mo-pre").forEach(x=>x.classList.remove("mo-pre"));window.moFrame();});

document.head.insertAdjacentHTML("beforeend",`<style>
.mo-pre{opacity:0}
@keyframes moUp{from{opacity:0;transform:translate3d(0,52px,0) scale(.965)}to{opacity:1;transform:none}}
@keyframes moRow{from{opacity:0;transform:translate3d(0,16px,0)}to{opacity:1;transform:none}}
@keyframes moGrow{from{transform:scaleX(0)}to{transform:none}}
.mo-go{animation:moUp .78s cubic-bezier(.16,.84,.28,1) var(--mod,0ms) backwards}
.mo-go tbody tr:nth-child(-n+16),.mo-go ol>li:nth-child(-n+12),.mo-go .rc-chip,.mo-go .bm{animation:moRow .55s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--mod,0ms) + 160ms)}
${[...Array(16)].map((_,i)=>`.mo-go tbody tr:nth-child(${i+1}),.mo-go ol>li:nth-child(${i+1}),.mo-go .rc-chip:nth-child(${i+1}){animation-delay:calc(var(--mod,0ms) + ${160+i*36}ms)}`).join("")}
.mo-go .rc-lb i,.mo-go .rc-ask i,.mo-go .pw-bar i{animation:moGrow .9s cubic-bezier(.2,.8,.2,1) 480ms backwards;transform-origin:left}.mo-go .rc-lb i.n{transform-origin:right}
.mo-line{position:absolute;left:0;right:0;bottom:-2px;height:3px;background:linear-gradient(90deg,var(--accent),var(--nba2,var(--win)));transform:scaleX(0);transform-origin:left;pointer-events:none;z-index:2}
body>.bar{--moz:1}.mo-sky{display:none;position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}body.mo-on:not(.nepon) .mo-sky{display:block}
.mo-sky i{position:absolute;width:90vmax;height:90vmax;border-radius:50%;will-change:transform;opacity:.5}.mo-sky i:first-child{left:-40vmax;top:12vh;background:radial-gradient(closest-side,color-mix(in srgb,var(--accent) 26%,transparent),transparent)}.mo-sky i:last-child{right:-46vmax;top:-34vh;background:radial-gradient(closest-side,color-mix(in srgb,var(--nba2,var(--win)) 20%,transparent),transparent)}
@media (prefers-reduced-motion:reduce){.mo-pre{opacity:1}.mo-go,.mo-go *{animation:none!important}}
@media print{.mo-pre{opacity:1}}
</style>`);
