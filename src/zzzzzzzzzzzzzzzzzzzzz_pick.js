/* ============================================================================
   3.10 (BUG-441, Arp 2026-12-30 picked it from the accuracy review): the games race.
   Replaying every finished matchup, the team that started more games won most of
   the time, and by 4 or more games almost always; most upsets were the underdog
   starting more games. Pickups alone mattered less than total games started
   (daily lineups, IR returns and pickups together). The matchup card and the
   Matchup arena now show games started so far + games left for both teams, the
   pickups each has used, and how often starting more games has won this season.
   pkuGames / pkuRate are shared (the season sim reads pkuRate for expected pickups).
   ============================================================================ */
const PKU_K=3;    // weeks of league average mixed into a team's own pickup rate
const PKU_BIG=4;  // "clearly more games"
// a started player played that day (no minutes saved = played)
const pkuPlayed=l=>!!l&&(l[10]==null||l[10]>0);
const pkuStarted=(p,sp)=>{const s=(p.sl||{})[sp];return s!=null&&s<12&&pkuPlayed((p.d||{})[sp]);};
// games started (and played) by a team on days a..b
function pkuStarts(T,a,b){if(!TEAMS[T])return 0;let g=0;TEAMS[T].P.forEach(p=>{for(let sp=a;sp<=b;sp++)if(pkuStarted(p,sp))g++;});return g;}
// games a team got that week from players who weren't on its roster on the week's first day
function pkuGames(T,n){const w=WEEKS.find(x=>x[0]===n);if(!w||!TEAMS[T])return 0;const a=w[1],b=Math.min(w[2],TODAY-1);let g=0;
  TEAMS[T].P.forEach(p=>{if((p.sl||{})[a]!=null)return;for(let sp=a;sp<=b;sp++)if(pkuStarted(p,sp))g++;});return g;}
const pkuWeeks=()=>WEEKS.filter(w=>w[2]<TODAY&&(W[w[0]]||[]).length);
let PKU_C=null;
function pkuData(){const k=[TODAY,Object.keys(STATS).length,Object.keys(TEAMS).length,typeof OWN==="object"?Object.keys(OWN).length:0].join("|");
  if(PKU_C&&PKU_C.k===k)return PKU_C;
  const g={};let sum=0,cnt=0;
  pkuWeeks().forEach(w=>(W[w[0]]||[]).forEach(pr=>pr.forEach(T=>{if(!TEAMS[T])return;const x=pkuGames(+T,w[0]);(g[T]=g[T]||[]).push(x);sum+=x;cnt++;})));
  const lg=cnt?sum/cnt:0,rate={};
  Object.keys(TEAMS).forEach(T=>{const a=g[T]||[];rate[T]=(a.reduce((s,x)=>s+x,0)+PKU_K*lg)/(a.length+PKU_K);});
  // how often the team that started more games won (ties skipped)
  let won=0,n=0,wonB=0,nB=0;try{const M=typeof acData==="function"?acData().M:[];
    M.forEach(m=>{if(m.res===.5)return;const w=WEEKS.find(x=>x[0]===m.n);if(!w)return;const d=pkuStarts(+m.A,w[1],w[2])-pkuStarts(+m.B,w[1],w[2]);
      if(d){n++;if((d>0)===(m.res===1))won++;}if(Math.abs(d)>=PKU_BIG){nB++;if((d>0)===(m.res===1))wonB++;}});}catch(e){}
  PKU_C={k,g,lg,rate,won,n,wonB,nB};return PKU_C;}
// player-games a week a team usually gets from pickups (its own weeks mixed with the league's)
function pkuRate(T){try{return pkuData().rate[T]||0;}catch(e){return 0;}}
// the card line: games started + left for both teams, pickups used, what more games has meant
function pkuLine(me,opp){try{
  if(!TEAMS[me]||!TEAMS[opp]||!DAYS||!DAYS.includes(TODAY))return "";
  const a=DAYS[0],y=TODAY-1,s1=pkuStarts(me,a,y),s2=pkuStarts(opp,a,y),l1=gamesLeft(me),l2=gamesLeft(opp),t1=s1+l1,t2=s2+l2;
  const nm=esc(typeof PHONE==="function"&&PHONE()&&typeof dShort==="function"?dShort(opp):TEAMS[opp].name);
  const lim=addLimitFor(TODAY),u=T=>typeof plUsedWk==="function"?plUsedWk(T):0;
  const pk=lim?` · pickups used <b class="num">${u(me)}</b> of ${lim} for you, <b class="num">${u(opp)}</b> for them`:"";
  const D=pkuData(),gap=t1-t2;
  const why=D.nB>=8?`<small>This season, starting ${PKU_BIG} or more games more than the other team won ${D.wonB} of ${D.nB} matchups${gap<=-PKU_BIG?". A pickup who plays on their light days closes the gap":""}.</small>`:"";
  return `<p class="pk-line">Games: you <b class="num">${s1}</b> played + <b class="num">${l1}</b> left = <b class="num">${t1}</b> · ${nm} <b class="num">${s2}</b> + <b class="num">${l2}</b> = <b class="num">${t2}</b>${pk}.${why?" ":""}${why}</p>`;}catch(e){return "";}}
// on the matchup card
if(typeof matchupHero==="function"){const pkuHero0=matchupHero;
  matchupHero=function(){const h=pkuHero0.apply(this,arguments);const opp=M&&M.opp;if(!h||!opp)return h;const ln=pkuLine(cur,opp);if(!ln)return h;
    const i=h.lastIndexOf("</section>");return i<0?h:h.slice(0,i)+ln+h.slice(i);};}
// on the Matchup arena (New Era + boards), under its games-left bar
if(typeof DW==="object"&&DW.xa&&DW.xa.view){const pkuXa0=DW.xa.view;
  DW.xa.view=function(w,T){const h=pkuXa0.apply(this,arguments);let opp=null;try{opp=dOpp(T);}catch(e){}if(!opp||typeof h!=="string")return h;const ln=pkuLine(T,opp);if(!ln)return h;
    const i=h.lastIndexOf("</div>");return i<0?h:h.slice(0,i)+ln+h.slice(i);};}
(function(){try{const st=document.createElement("style");st.textContent=`.pk-line{margin:8px 2px 0;font-size:12.5px;line-height:1.45;color:var(--muted,#8a93a6)}.pk-line b{color:var(--ink,inherit)}.pk-line small{display:block;font-size:11.5px;opacity:.85}.xa .pk-line{text-align:center;color:#aab4d4}.xa .pk-line b{color:#fff}`;document.head.appendChild(st);}catch(e){}})();
