/* ============================================================================
   SCHEDULE LUCK, MAGIC NUMBERS, STAT CORRECTIONS (3.16, Arp 2027-01-01: "More
   features take your time"). BUG-457..459.
   ============================================================================ */
/* ---- RACE ENGINE ---- (no page access, tests in tools/test_race.js) */
// Schedule luck. weeks = [{n, pairs:[[a,b]], t:{id:totals}}], h = (x,y) => [w,l,t]. For every finished matchup, each team
// plays every other team's totals; "fair" = its average result against the whole league, luck = what it got minus that.
function rcLuck(ids,weeks,h){
  const pts=r=>r[0]+r[2]/2,o={};ids.forEach(i=>o[i]={id:i,act:0,fair:0,all:[0,0,0],weeks:[]});
  weeks.forEach(w=>w.pairs.forEach(([a,b])=>[[a,b],[b,a]].forEach(([x,y])=>{if(!o[x]||!w.t[x]||!w.t[y])return;
    const vs=ids.filter(z=>z!==x&&w.t[z]).map(z=>({id:z,r:h(w.t[x],w.t[z])}));if(!vs.length)return;
    const r=h(w.t[x],w.t[y]),fair=vs.reduce((s,v)=>s+pts(v.r),0)/vs.length,beat=vs.filter(v=>v.r[0]>v.r[1]).length;
    vs.forEach(v=>{o[x].all[v.r[0]>v.r[1]?0:v.r[0]<v.r[1]?1:2]++;});
    o[x].act+=pts(r);o[x].fair+=fair;o[x].weeks.push({n:w.n,opp:y,r,fair,d:pts(r)-fair,beat,of:vs.length});})));
  return ids.map(i=>({...o[i],luck:o[i].act-o[i].fair}));}
// Magic numbers. T = [{id, pts, left}] in standings points (a category win 1, a tie half), P = playoff spots.
// Safe on purpose: ties in the standings count against the team, and rivals are assumed to win everything they have left.
//   in:  at most P-1 others can still reach this team.   out: at least P others are already past this team's best finish.
//   need: category wins that lock a spot no matter what anyone else does (more than `left` = needs help).
function rcMagic(T,P){return T.map(t=>{const ot=T.filter(x=>x.id!==t.id),mx=ot.map(x=>x.pts+x.left).sort((a,b)=>b-a),now=ot.map(x=>x.pts).sort((a,b)=>b-a),best=t.pts+t.left;
  if(ot.length<P)return {...t,best,in:true,out:false,need:0,gap:null};
  const bar=mx[P-1],need=bar<t.pts?0:Math.floor(bar-t.pts)+1,out=now[P-1]>best,isIn=need===0;
  // gap to the cut line: in a spot, the lead over the best team outside; outside, how far behind the last team in
  const rank=now.filter(x=>x>t.pts).length,gap=rank<P?t.pts-now[P-1]:t.pts-now[P-1];
  return {...t,best,in:isIn,out,need,gap};});}
// Stat corrections: what changed between two reads of the same finished day. [{n, c:[[index, before, after]]}], or {n, rm:1} for a
// line that no longer counts (the NBA Cup final), {n, add:1} for one that was missing.
function rcDiff(a,b){const o=[];a=a||{};b=b||{};
  for(const n of new Set([...Object.keys(a),...Object.keys(b)])){if(!b[n]){o.push({n,rm:1,l:a[n]});continue;}if(!a[n]){o.push({n,add:1,l:b[n]});continue;}
    const c=[];for(let i=0;i<10;i++)if((+a[n][i]||0)!==(+b[n][i]||0))c.push([i,+a[n][i]||0,+b[n][i]||0]);if(c.length)o.push({n,c});}
  return o;}
// how much each correction moved a stat line (new minus old), 10 numbers
const rcDelta=x=>{const d=new Array(10).fill(0);if(x.rm)(x.l||[]).forEach((v,i)=>{if(i<10)d[i]-=+v||0;});else if(x.add)(x.l||[]).forEach((v,i)=>{if(i<10)d[i]+=+v||0;});else (x.c||[]).forEach(([i,a,b])=>{d[i]+=b-a;});return d;};
/* ---- END RACE ENGINE ---- */

const rcIds=()=>L.teams.map(t=>tnum(t.id)).filter(T=>TEAMS[T]);
const rcN=(v,d=1)=>(Math.round(v*10**d)/10**d).toFixed(d).replace(/\.0$/,"");
const rcSg=v=>`${v>.049?"+":v<-.049?"−":""}${Math.abs(v).toFixed(1)}`;
const rcTone=(v,e=.05)=>v>e?"ok":v<-e?"bad":"muted";

/* ---- BUG-457: Analytics › Schedule luck ---- */
function rcLuckData(){const ids=rcIds(),weeks=[];for(let n=Math.max(1,+L.startWeek||1);n<=regWeeks();n++){if(!weekDone(n))break;const t={};ids.forEach(i=>t[i]=wt(i,n));weeks.push({n,pairs:W[n]||[],t});}return {ids,weeks,R:rcLuck(ids,weeks,h2h)};}
function luckView(){
  if(!L||!Object.keys(TEAMS).length)return `<section class="panel emptyst"><h2>No data yet</h2><p>Schedule luck fills in once matchups are played.</p></section>`;
  const {ids,weeks,R}=rcLuckData();
  if(!weeks.length)return `<section class="panel emptyst"><h2>No finished matchups yet</h2><p>Schedule luck starts after the first matchup ends.</p></section>`;
  const T=TEAMS[cur]?+cur:ids[0],me=R.find(x=>x.id===T),nm=esc(TEAMS[T].name),seat=standOrder(),N=ids.length;
  const fair=R.slice().sort((a,b)=>b.fair-a.fair),fr=id=>fair.findIndex(x=>x.id===id)+1,ar=id=>seat.indexOf(id)+1,mx=Math.max(1,...R.map(x=>Math.abs(x.luck)));
  const lucky=R.slice().sort((a,b)=>b.luck-a.luck),hi=lucky[0],lo=lucky[lucky.length-1],dr=fr(T)-ar(T);
  const say=Math.abs(me.luck)<.75?`The schedule has been fair to <b>${nm}</b>.`:me.luck>0?`<b>${nm}</b> has won about <b>${rcN(me.luck)}</b> more categories than it would have against an average schedule.`:`<b>${nm}</b> has won about <b>${rcN(-me.luck)}</b> fewer categories than it would have against an average schedule.`;
  const rk=dr===0?`Played against everyone, it would sit ${ord(fr(T))}, right where it is.`:`Played against everyone, it would sit <b>${ord(fr(T))}</b> instead of ${ord(ar(T))}.`;
  const rows=fair.map((x,i)=>{const d=ar(x.id)-(i+1);return `<tr class="${x.id===T?"me":""}"><td class="num">${i+1}</td><td class="nm">${tlink(x.id)}</td><td class="num">${STAND[x.id].rec.join("-")}<small>${ord(ar(x.id))}</small></td><td class="num">${x.all.join("-")}</td><td class="num">${rcN(x.fair/x.weeks.length)}</td><td class="num rc-l"><span class="rc-lb" aria-hidden="true"><i class="${x.luck<0?"n":"p"}" style="--w:${(Math.abs(x.luck)/mx*50).toFixed(1)}%"></i></span><b class="${rcTone(x.luck)}">${rcSg(x.luck)}</b></td></tr>`;}).join("");
  const wkr=me.weeks.slice().reverse().map(w=>`<li class="${w.d<-.05?"dn":w.d>.05?"up":""}"><span class="rc-w">Matchup ${w.n}</span><span class="rc-o"><b class="num">${w.r.join("-")}</b> vs ${esc(TEAMS[w.opp]?.name||"?")}<small class="muted">${rcN(w.fair)} of ${CATS.length} on average · would have beaten ${w.beat} of ${w.of} teams</small></span><b class="num ${rcTone(w.d)}">${rcSg(w.d)}</b></li>`).join("");
  // this matchup so far, against everybody
  const n=weekOf(Math.min(TODAY,SEASON_END))[0];let nowH="";
  if(!weekDone(n)&&!isPlayoff(n)&&CAL[n-1][1]<=TODAY){const t={};ids.forEach(i=>t[i]=dayTotals(i,weekDaysAll(n).filter(sp=>sp<=TODAY)));
    if(t[T]){const vs=ids.filter(i=>i!==T&&t[i]).map(i=>({i,r:h2h(t[T],t[i])})).sort((a,b)=>(b.r[0]-b.r[1])-(a.r[0]-a.r[1])),op=((W[n]||[]).find(x=>x.includes(T))||[]).find(x=>x!==T),win=vs.filter(v=>v.r[0]>v.r[1]).length;
      if(vs.length)nowH=sec(`Matchup ${n} so far, against everyone`,`${nm} would be beating ${win} of ${vs.length} teams right now`,`<div class="rc-chips">${vs.map(v=>`<span class="rc-chip ${v.r[0]>v.r[1]?"w":v.r[0]<v.r[1]?"l":"t"}${v.i===op?" op":""}"><b class="num">${v.r.join("-")}</b>${esc(TEAMS[v.i].name)}${v.i===op?"<em>your opponent</em>":""}</span>`).join("")}</div>`);}}
  return `<section class="panel rc-hd"><h2>Schedule luck</h2><p class="muted">Your record depends on who you happen to play. This replays every finished matchup against all ${N-1} teams, so you can see who is really good and who got a kind schedule.</p>
    <div class="rc-big"><b class="num ${rcTone(me.luck)}" data-mo="n">${rcSg(me.luck)}</b><span>${say} ${rk}</span></div>
    <p class="muted ac-sm">Luckiest: ${esc(TEAMS[hi.id].name)} (${rcSg(hi.luck)}). Unluckiest: ${esc(TEAMS[lo.id].name)} (${rcSg(lo.luck)}). Pick another team at the top.</p></section>`
   +sec("The fair standings",`Ranked by how each team does against the whole league, ${weeks.length} matchups`,`<div class="scroll"><table class="lg rc-tb"><thead><tr><th>#</th><th class="nm">Team</th><th>Real record</th><th title="Matchup wins, losses and ties if every team played every other team every week">Vs everyone</th><th title="Average categories won per matchup against the whole league">Cats a week</th><th>Luck</th></tr></thead><tbody>${rows}</tbody></table></div><p class="foot-note">Vs everyone = matchups won, lost and tied if all ${N} teams played each other every week. Luck = category points won (a tie is half) minus the average against the whole league.</p>`)
   +nowH+sec(`${nm}, week by week`,"Green = a kinder opponent than average, red = a tougher one",`<ol class="rc-wl">${wkr}</ol>`);}
{const _av=analyticsView;analyticsView=function(){return SUB.analytics==="luck"?luckView():_av.apply(this,arguments);};}

/* ---- BUG-458: League › Standings › Magic numbers ---- */
function rcMagicData(){const ids=rcIds(),P=Math.min(+L.playoffTeams||4,ids.length),per=L.format==="most"?1:CATS.length,left={};ids.forEach(i=>left[i]=0);const games=[];
  for(let n=Math.max(1,+L.startWeek||1);n<=regWeeks();n++){if(weekDone(n))continue;(W[n]||[]).forEach(([a,b])=>{if(left[a]==null||left[b]==null)return;left[a]+=per;left[b]+=per;games.push([n,a,b]);});}
  const M=rcMagic(ids.map(i=>({id:i,pts:STAND[i].rec[0]+STAND[i].rec[2]/2,left:left[i]})),P);return {ids,P,M,games,wks:new Set(games.map(g=>g[0])).size};}
function magicView(){
  if(!L||!Object.keys(TEAMS).length)return "";const {ids,P,M,games,wks}=rcMagicData();if(!games.length||P>=ids.length||!weekDone(Math.max(1,+L.startWeek||1)))return "";
  const by={};M.forEach(m=>by[m.id]=m);const ord1=standOrder().filter(i=>by[i]),unit=L.format==="most"?"matchup":"category";
  const st=m=>m.in?`<span class="rc-pill in">Clinched</span>`:m.out?`<span class="rc-pill out">Out</span>`:m.need<=m.left?`<b class="num">${m.need}</b> <small class="muted">of ${m.left} left</small>`:`<span class="muted">Needs help</span>`;
  const row=(i,k)=>{const m=by[i],pace=pctW(STAND[i].rec),ask=m.in||m.out||m.need>m.left?null:m.need/m.left;
    return `${k===P?`<tr class="rc-cut"><td colspan="5">playoff line (top ${P})</td></tr>`:""}<tr class="${i===cur?"me":""}"><td class="num">${k+1}</td><td class="nm">${tlink(i)}</td><td class="num ${k<P?"ok":"bad"}">${m.gap>0?"+":m.gap<0?"−":""}${rcN(Math.abs(m.gap))}</td><td class="num">${st(m)}</td><td class="num">${ask==null?"–":`<span class="rc-ask" title="Has won ${Math.round(pace*100)}% so far"><i style="--w:${Math.min(100,pace*100).toFixed(0)}%"></i><u style="--x:${Math.min(100,ask*100).toFixed(0)}%"></u></span>${Math.round(ask*100)}%`}</td></tr>`;};
  const T=TEAMS[cur]?+cur:ids[0],m=by[T],nm=esc(TEAMS[T].name);
  const say=!m?"":m.in?`<b>${nm}</b> has clinched a playoff spot.`:m.out?`<b>${nm}</b> can't reach the top ${P} anymore.`:m.need<=m.left?`<b>${nm}</b> is in for sure with <b>${m.need}</b> more ${unit} wins out of the ${m.left} left, whatever anyone else does.`:`<b>${nm}</b> can't lock a spot alone yet: even winning all ${m.left} left, other teams would have to drop some too.`;
  // matchups left between teams near the line
  const near=new Set(ids.filter(i=>by[i].gap!=null&&!by[i].in&&!by[i].out&&Math.abs(by[i].gap)<=5)),big=games.filter(([,a,b])=>near.has(a)&&near.has(b)).slice(0,8);
  return sec("Magic numbers",`${wks} matchup${wks===1?"":"s"} left in the regular season, this one included · top ${P} make the playoffs`,`<p class="rc-say">${say}</p>
   <div class="scroll"><table class="lg rc-tb rc-mg"><thead><tr><th>#</th><th class="nm">Team</th><th title="${unit} wins ahead of (or behind) the playoff line">Vs the line</th><th title="Wins that guarantee a playoff spot no matter what everyone else does">Wins to clinch</th><th title="Share of what's left the team must win; the bar is what it has won so far">Must win</th></tr></thead><tbody>${ord1.map(row).join("")}</tbody></table></div>
   ${big.length?`<div class="rc-bigs"><h3>Matchups left between teams near the line</h3><ul>${big.map(([n,a,b])=>`<li class="${a===cur||b===cur?"me":""}"><span>Matchup ${n}</span>${esc(TEAMS[a].name)} <i>vs</i> ${esc(TEAMS[b].name)}</li>`).join("")}</ul></div>`:""}
   <p class="foot-note">This is the safe count, not a projection: it assumes every rival wins everything it has left, so real spots get decided sooner. For the likely finish, see <button class="hlink" data-sub-go="analytics:pow">Playoff chances</button>. In Must win, the bar is the share won so far and the mark is the share needed.</p>`);}

/* ---- BUG-459: League › Transactions › Stat corrections (saved on the stats doc as cor when a finished day is read again) ---- */
const RC_LAB=["PTS","BLK","STL","AST","REB","3PM","FGM","FGA","FTM","FTA"];
function rcCors(){const o=[];for(const sp in STATS){const S=STATS[sp];if(!S||!Array.isArray(S.cor)||!S.cor.length)continue;S.cor.forEach(x=>{if(!x||!x.n)return;const T=ownerOn(x.n,+sp)||0,p=T&&TEAMS[T]?TEAMS[T].P.find(q=>q.n===x.n):null;o.push({sp:+sp,x,T,st:!!(p&&startedOn(p,+sp)),d:rcDelta(x)});});}
  return o.sort((a,b)=>b.sp-a.sp||b.st-a.st||a.x.n.localeCompare(b.x.n));}
// categories whose winner changed because of corrections
function rcFlips(C){const wk={};C.filter(c=>c.st).forEach(c=>{const n=weekOf(c.sp)[0];(wk[n]=wk[n]||{});const a=wk[n][c.T]=wk[n][c.T]||new Array(10).fill(0);c.d.forEach((v,i)=>a[i]+=v);});
  const o=[];for(const n in wk){if(!weekDone(+n))continue;(W[n]||[]).forEach(([a,b])=>{const da=wk[n][a],db=wk[n][b];if(!da&&!db)return;const A=wt(a,+n),B=wt(b,+n),A0=A.map((v,i)=>v-(da?da[i]||0:0)),B0=B.map((v,i)=>v-(db?db[i]||0:0));
    CATS.forEach(c=>{const s=(x,y)=>{const d=val(x,c)-val(y,c);return Math.abs(d)<1e-9?0:d>0?1:-1;},o0=s(A0,B0),o1=s(A,B);if(o0!==o1)o.push({n:+n,a,b,c,o0,o1,x:val(A,c),y:val(B,c)});});});}
  return o.sort((x,y)=>y.n-x.n);}
function corrView(){const C=rcCors(),used=C.filter(c=>c.T);const any=Object.values(STATS||{}).some(s=>s&&s.fix);
  if(!used.length)return any?sec("Stat corrections","Box scores the NBA changed after the game",`<p class="empty">No corrections to any rostered player so far.</p>`):"";
  const F=rcFlips(C),res=(f,o)=>o===0?"a tie":`a ${esc(TEAMS[o>0?f.a:f.b].name)} win`,fm=(v,c)=>c[1]==="pct"?pct(v):v;
  const txt=x=>x.rm?`doesn't count anymore (${(x.l||[])[0]||0} PTS)`:x.add?`was missing, now counts (${(x.l||[])[0]||0} PTS)`:x.c.map(([i,a,b])=>`${RC_LAB[i]} ${a} → <b>${b}</b>`).join(" · ");
  const li=c=>`<li><span class="rc-d">${md(c.sp)}</span><span class="rc-o"><b data-pcard="${esc(c.x.n)}" role="button" tabindex="0" class="rc-pn">${esc(c.x.n)}</b> ${txt(c.x)}<small class="muted">${esc(teamName(c.T))}${c.st?"":" · on the bench, no effect"}</small></span></li>`;
  return sec("Stat corrections",`${used.length} change${used.length===1?"":"s"} to rostered players after the final buzzer`,`${F.length?`<div class="rc-fl"><h3>Results that changed</h3><ul>${F.map(f=>`<li><b>Matchup ${f.n}, ${esc(f.c[0])}</b>: ${esc(TEAMS[f.a].name)} ${fm(f.x,f.c)}, ${esc(TEAMS[f.b].name)} ${fm(f.y,f.c)}. Was ${res(f,f.o0)}, now ${res(f,f.o1)}.</li>`).join("")}</ul></div>`:`<p class="rc-say">None of these changed who won a category.</p>`}
   <ol class="rc-wl rc-cl">${used.slice(0,20).map(li).join("")}</ol>${used.length>20?`<details class="rc-more"><summary>Show ${used.length-20} more</summary><ol class="rc-wl rc-cl">${used.slice(20).map(li).join("")}</ol></details>`:""}<p class="foot-note">The NBA reviews box scores and sometimes changes them a day or two later. ESPN counts the change, so the app reads each finished day once more and lists what moved.</p>`);}
{const _tx=txView;txView=function(){const h=_tx.apply(this,arguments);try{return h+corrView();}catch(e){return h;}};}

document.head.insertAdjacentHTML("beforeend",`<style>
.rc-hd h2{margin:0 0 4px}.rc-hd{padding:16px}.rc-big{display:flex;align-items:center;gap:16px;margin:12px 0 6px}.rc-big>b{font-size:2.6rem;line-height:1;font-weight:800;flex:0 0 auto;white-space:nowrap}.rc-big>span{line-height:1.45}
.rc-tb{width:100%}.rc-tb td,.rc-tb th{padding:9px 10px;text-align:center;white-space:nowrap}.rc-tb .nm{text-align:left}.rc-tb td small{margin-left:5px;color:var(--muted)}.rc-tb tr.me td{background:color-mix(in srgb,var(--accent) 10%,transparent)}
.rc-tb .ok,.rc-big .ok,.rc-wl .ok{color:var(--win)}.rc-tb .bad,.rc-big .bad,.rc-wl .bad{color:var(--loss)}
.rc-l b{display:inline-block;min-width:4ch;text-align:right}.rc-lb{display:inline-block;position:relative;width:84px;height:8px;border-radius:4px;background:color-mix(in srgb,var(--ink) 8%,transparent);margin-right:8px;vertical-align:middle}.rc-lb::after{content:"";position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--faint)}
.rc-lb i{position:absolute;top:0;bottom:0;width:var(--w);border-radius:4px}.rc-lb i.p{left:50%;background:var(--win);transform-origin:left}.rc-lb i.n{right:50%;background:var(--loss);transform-origin:right}
.rc-wl{list-style:none;margin:0;padding:4px 14px 12px}.rc-wl li{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line)}.rc-wl li:first-child{border-top:0}.rc-w,.rc-d{flex:0 0 auto;width:84px;font-size:.8rem;font-weight:700;color:var(--muted)}.rc-cl .rc-d{width:52px}.rc-o{flex:1;min-width:0;line-height:1.4}.rc-o small{display:block}.rc-pn{cursor:pointer}
.rc-chips{display:flex;flex-wrap:wrap;gap:8px;padding:12px 14px 16px}.rc-chip{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;font-size:.84rem;border:1px solid var(--line)}.rc-chip.w b{color:var(--win)}.rc-chip.l b{color:var(--loss)}.rc-chip.op{border-color:var(--accent)}.rc-chip em{font-style:normal;font-size:.72rem;color:var(--accent);font-weight:700}
.rc-say{margin:0;padding:10px 14px 12px;line-height:1.45}.rc-pill{display:inline-block;padding:3px 9px;border-radius:999px;font-size:.76rem;font-weight:700}.rc-pill.in{background:var(--win);color:#fff}.rc-pill.out{background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--muted)}
.rc-cut td{padding:3px 10px!important;text-align:left!important;font-size:.72rem;font-weight:700;color:var(--muted);border-top:2px dashed var(--faint)}
.rc-ask{display:inline-block;position:relative;width:70px;height:8px;border-radius:4px;background:color-mix(in srgb,var(--ink) 8%,transparent);margin-right:8px;vertical-align:middle}.rc-ask i{position:absolute;left:0;top:0;bottom:0;width:var(--w);border-radius:4px;background:var(--accent);transform-origin:left}.rc-ask u{position:absolute;left:var(--x);top:-3px;bottom:-3px;width:3px;margin-left:-1px;border-radius:2px;background:var(--ink)}
.rc-bigs,.rc-fl{padding:6px 14px 4px}.rc-bigs h3,.rc-fl h3{margin:8px 0 6px;font-size:.92rem}.rc-bigs ul,.rc-fl ul{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:.86rem}.rc-bigs li span{display:inline-block;width:88px;color:var(--muted);font-weight:700}.rc-bigs li i{font-style:normal;color:var(--muted)}.rc-bigs li.me{font-weight:700}
.rc-fl{margin:10px 14px;padding:4px 12px 12px;border-radius:12px;background:color-mix(in srgb,var(--accent) 9%,transparent)}.rc-more{padding:0 14px 8px}.rc-more summary{cursor:pointer;font-weight:700;color:var(--accent);min-height:36px;display:flex;align-items:center}
@media (max-width:640px){.rc-tb td,.rc-tb th{padding:9px 7px;font-size:.82rem}.rc-tb .nm .tlink{max-width:128px;overflow:hidden;text-overflow:ellipsis;display:inline-block;vertical-align:bottom}.rc-lb{display:none}.rc-tb tr:not(.rc-cut) :is(td,th):nth-child(5){display:none}.rc-tb td small{display:block;margin:0}.rc-big{align-items:flex-start;gap:12px}.rc-big>b{font-size:2.1rem}}
</style>`);
