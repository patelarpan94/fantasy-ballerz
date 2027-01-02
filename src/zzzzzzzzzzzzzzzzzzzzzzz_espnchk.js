/* ============================================================================
   ESPN CHECK (3.15, audit 2027-01-01, BUG-455). Mirroring ESPN, League ›
   Standings says whether every team's category record matches ESPN's, and
   names the teams that don't (ESPN's own record rides along with each roster
   pull). The audit found two causes of mismatches, both fixed in 3.15: the NBA
   Cup final counted (BUG-452) and NBA stat corrections were never read
   again (BUG-453).
   ============================================================================ */
function espnRecCheck(){if(!mirror()||!L)return null;let bd=-1;for(const k in ESPNDAYS)if(ESPNDAYS[k]?.rec&&Object.keys(ESPNDAYS[k].rec).length&&+k>bd)bd=+k;if(bd<0)return null;
  const E=ESPNDAYS[bd].rec,diff=[];let n=0;
  Object.keys(TEAMS).forEach(id=>{const e=E["t"+id],a=STAND[id]?.rec;if(!e||!a)return;n++;if(e[0]!==a[0]||e[1]!==a[1]||e[2]!==a[2])diff.push({id:+id,e,a});});
  if(!n)return null;
  // ESPN adds a finished matchup to its records the morning after; until then the app is a week ahead
  const ga=Object.values(STAND).reduce((s,x)=>s+x.rec[0]+x.rec[1]+x.rec[2],0),ge=Object.values(E).reduce((s,x)=>s+x[0]+x[1]+x[2],0);
  return {diff,n,at:ESPNDAYS[bd].at||0,ahead:ga>ge};}
function espnRecHtml(){const c=espnRecCheck();if(!c)return "";const f=r=>r.join("-");
  if(!c.diff.length)return `<p class="note ok espnchk" role="status">✓ Every team's record matches ESPN (checked ${esc(fmtAgo(c.at))}).</p>`;
  if(c.ahead)return `<p class="note info espnchk" role="status">ESPN hasn't added the last finished matchup to its records yet, so the records here are one matchup ahead of ESPN's for now.</p>`;
  return `<div class="note warn espnchk" role="status"><b>${c.diff.length} of ${c.n} records differ from ESPN.</b> Usually an NBA stat correction the app hasn't re-read yet; finished days are read again about a day later.<ul>${c.diff.map(d=>`<li>${esc(teamName(d.id))}: here ${f(d.a)} · ESPN ${f(d.e)}</li>`).join("")}</ul></div>`;}
const fmtAgo=t=>{if(!t)return "recently";const m=Math.round((Date.now()-t)/6e4);return m<2?"just now":m<60?m+" min ago":m<1440?Math.round(m/60)+" h ago":Math.round(m/1440)+" days ago";};
{const _sv=standView;standView=function(){const h=_sv.apply(this,arguments);try{return STV.mode==="week"?h:h+espnRecHtml();}catch(e){return h;}};}
document.head.insertAdjacentHTML("beforeend",`<style>.espnchk{margin:12px 0 0;font-size:13px}.espnchk ul{margin:6px 0 0 18px;padding:0}.note.ok{background:color-mix(in srgb,var(--good,#1a8a4a) 10%,transparent);color:var(--good,#1a8a4a);border-radius:10px;padding:8px 12px}</style>`);
