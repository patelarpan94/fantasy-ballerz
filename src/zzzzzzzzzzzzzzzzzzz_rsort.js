/* ============================================================================
   3.07 (BUG-434) SORT THE ROSTER BY A STAT (2026-12-30, Hersh via Arp: "when
   viewing your team stats, can it be sortable ... if you tap AST it will sort
   highest assist on top, and then if you tap again, it goes to lowest").
   Tap a stat header on My Team (and Matchup › Players): highest first, tap
   again: lowest first, a third tap: back to lineup order. Players stay in
   their Starters / Bench / IR groups, so slots and moves still read right;
   players with no number for that view (no games, no projection) go last.
   Works for Today/a day, Week, Season and Proj, phone table and desktop table.
   ============================================================================ */
/* ---- RS ENGINE ---- */
let RSORT=null;   // {k:"AST", d:-1 highest first | 1 lowest first}
// k: "GP", "MIN" or a category label; s: an 11-number line (totals or per game), gp games
function rsVal(k,s,gp){
  if(!s||!gp)return null;
  if(k==="GP")return gp;
  if(k==="MIN")return s[K.MIN];
  const c=CATS.find(c=>String(c[0]).toUpperCase()===k);if(!c)return null;
  if(c[1]==="pct")return s[c[3]]?s[c[2]]/s[c[3]]:null;
  return s[c[2]];}
// what the table shows for player p: mode "day"/"week" (box scores on days), "season", "proj"
function rsLine(p,mode,days){
  if(mode==="season"||mode==="proj"){const g=perGameOf(mode==="proj"?p.pj:p.ss);return g?{s:g.t,gp:g.gp}:null;}
  const {t,gp}=totals([p],days);return {s:t,gp};}
function rsSort(list,mode,days){
  if(!RSORT||mode==="sched")return list;
  const {k,d}=RSORT,v=new Map(list.map(p=>{const l=rsLine(p,mode,days);return [p,l?rsVal(k,l.s,l.gp):null];}));
  return list.map((p,i)=>[p,i]).sort((a,b)=>{const x=v.get(a[0]),y=v.get(b[0]);
    if(x==null||y==null)return (x==null)-(y==null)||a[1]-b[1];
    return (x-y)*d||a[1]-b[1];}).map(a=>a[0]);}
function rsTap(k){RSORT=!RSORT||RSORT.k!==k?{k,d:-1}:RSORT.d===-1?{k,d:1}:null;return RSORT;}
/* ---- END RS ENGINE ---- */
// a sortable header cell; the arrow is stripped by the column picker's label reader
const rsTh=(lab,cls="",extra="")=>{const k=String(lab).toUpperCase(),on=RSORT&&RSORT.k===k;
  const tip=on?(RSORT.d===-1?`Sorted by ${lab}, highest first. Tap for lowest first`:`Sorted by ${lab}, lowest first. Tap for lineup order`):`Sort by ${lab}`;
  return `<th class="${cls}${cls?" ":""}rsth${on?" rson":""}" data-rsort="${esc(k)}" tabindex="0" title="${esc(tip)}" aria-sort="${on?(RSORT.d===-1?"descending":"ascending"):"none"}">${lab}${on?`<span class="rsar" aria-hidden="true">${RSORT.d===-1?"↓":"↑"}</span>`:""}${extra}</th>`;};
const rsNote=()=>RSORT?` · sorted by ${esc(RSORT.k)}, ${RSORT.d===-1?"highest":"lowest"} first`:" · tap a stat to sort";
document.addEventListener("click",e=>{const th=e.target.closest("th[data-rsort]");if(!th||e.target.closest(".colg"))return;
  rsTap(th.dataset.rsort);renderRosters();});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches&&e.target.matches("th[data-rsort]")){e.preventDefault();rsTap(e.target.dataset.rsort);renderRosters();}});
document.head.insertAdjacentHTML("beforeend",`<style>th.rsth{cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}th.rsth:hover{color:var(--ink)}th.rson{color:var(--accent)!important}th.rsth .rsar{display:inline-block;margin-left:2px;font-size:.95em;line-height:1}</style>`);
