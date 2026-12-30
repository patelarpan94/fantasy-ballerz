// Tests for Analytics › Accuracy (src/zzzzzzzzzzzzzzzzzz_acc.js): the replay and the grading.
// Run: node tools/test_acc.js
const fs=require("fs"),path=require("path"),assert=require("assert");
const src=fs.readFileSync(path.join(__dirname,"../src/zzzzzzzzzzzzzzzzzz_acc.js"),"utf8");
const code=src.slice(src.indexOf("/* ---- AC ENGINE ---- */"),src.indexOf("/* ---- END AC ENGINE ---- */"));
const E=new Function(code+";return {acSeasonPG,acProjPG,acOut,acTeamAt,acReplay,acSummary,acPlayers,acBucket,acBrier,acHit};")();
let ok=0;const t=(name,f)=>{f();ok++;console.log("ok -",name);};
const K={PTS:0,BLK:1,STL:2,AST:3,REB:4,TPM:5,FGM:6,FGA:7,FTM:8,FTA:9};
const CATS=[["FG%","pct",6,7],["FT%","pct",8,9],["3PM","cnt",5],["REB","cnt",4],["AST","cnt",3],["STL","cnt",2],["BLK","cnt",1],["PTS","cnt",0]];
const val=(a,c)=>c[1]==="pct"?(a[c[3]]?a[c[2]]/a[c[3]]:0):a[c[2]];
const h2h=(a,b)=>{let w=0,l=0,x=0;CATS.forEach(c=>{const p=val(a,c),q=val(b,c);Math.abs(p-q)<1e-9?x++:p>q?w++:l++;});return [w,l,x];};
// a line: pts reb ast; shooting fixed
const ln=(pts,reb=5,ast=3,min=30)=>[pts,1,1,ast,reb,2,pts/2.4,pts/1.1,3,4,min];
// two teams, one week of 3 days (1..3), everyone plays every day
const mkTeam=(name,ps)=>({name,P:ps});
const P=(n,t,lines,slot=0)=>({n,t,sl:{1:slot,2:slot,3:slot},d:lines});
const strong=[P("A1","X",{1:ln(30),2:ln(30),3:ln(30)}),P("A2","X",{1:ln(20),2:ln(20),3:ln(20)})];
const weak=[P("B1","Y",{1:ln(10,2,1),2:ln(10,2,1),3:ln(10,2,1)}),P("B2","Y",{1:ln(12,3,1),2:ln(12,3,1),3:ln(12,3,1)})];
const T={1:mkTeam("Strong",strong),2:mkTeam("Weak",weak)};
const proj={A1:ln(28),A2:ln(19),B1:ln(11,2,1),B2:ln(12,3,1)};
const X={cats:CATS,weeks:[[1,1,3],[2,4,6]],pairs:n=>n===1?[[1,2]]:[[1,2]],team:id=>T[id],game:(tm,sp)=>sp>=1&&sp<=6,pj:n=>proj[n]||null,
  lines:n=>{for(const id in T){const p=T[id].P.find(q=>q.n===n);if(p)return p.d;}return {};},hasDay:sp=>sp<=3,today:5,
  wp:(a,b)=>{const r=h2h(a.fin,b.fin);return r[0]>r[1]?.8:r[0]<r[1]?.2:.5;},cp:(a,b,c)=>val(a.fin,c)>val(b.fin,c)?.95:.05,val,h2h};
t("first morning: nothing played yet, projection = 3 games at ESPN's projection; act = real final",()=>{
  const s=E.acTeamAt(X,1,[1,2,3],1);assert.deepStrictEqual(s.now.slice(0,1),[0]);assert.strictEqual(s.fin[0],3*28+3*19);assert.strictEqual(s.act[0],150);});
t("halfway: box scores before the morning + what's left",()=>{const s=E.acTeamAt(X,1,[1,2,3],2);assert.strictEqual(s.now[0],50);assert.strictEqual(s.fin[0],50+2*47);});
t("bench players don't count for days left, and real totals only count starts",()=>{const b=P("A3","X",{1:ln(40),2:ln(40),3:ln(40)},12);T[1].P.push(b);proj.A3=ln(40);
  const s=E.acTeamAt(X,1,[1,2,3],1);assert.strictEqual(s.fin[0],141);assert.strictEqual(s.act[0],150);T[1].P.pop();});
t("a player who missed his team's last two games counts as out",()=>{const p=P("A4","X",{1:ln(20)});T[1].P.push(p);proj.A4=ln(20);
  assert.strictEqual(E.acOut(X,p,3),false);assert.strictEqual(E.acOut(X,p,4),true);T[1].P.pop();});
t("no ESPN projection: season so far before that day (3 games needed)",()=>{const L={1:ln(10),2:ln(20),3:ln(30),4:ln(100)};
  assert.strictEqual(E.acSeasonPG(L,3),null);assert.strictEqual(E.acSeasonPG(L,4)[0],20);});
t("replay grades only finished matchups and keeps every morning",()=>{const M=E.acReplay(X);assert.strictEqual(M.length,1);assert.strictEqual(M[0].pts.length,3);
  assert.strictEqual(M[0].res,1);assert.deepStrictEqual(M[0].fin.slice(0,2),[h2h(M[0].actA,M[0].actB)[0],h2h(M[0].actA,M[0].actB)[1]]);});
t("summary: favorite won, Brier, buckets, categories called right",()=>{const M=E.acReplay(X),S=E.acSummary(X,M);
  assert.strictEqual(S.n,1);assert.strictEqual(S.hit0,1);assert(Math.abs(S.brier-.04)<1e-9);
  const b=S.bk.find(x=>x.l==="80–90%");assert.strictEqual(b.n,3);assert.strictEqual(b.rate,1);
  const pts=S.cat.find(c=>c.c==="PTS");assert.strictEqual(pts.rate,1);assert(Math.abs(pts.miss-((150-141)/150+(66-69)/66*-1)/2)<1e-9);});
t("upset: the favorite lost -> wrong, Brier counts it",()=>{const rows=[{p:.8,o:0},{p:.3,o:0},{p:.5,o:1}];
  assert.strictEqual(E.acHit(rows),1.5);assert(Math.abs(E.acBrier(rows)-(.64+.09+.25)/3)<1e-12);});
t("player predictors are graded on the same games, best per category",()=>{
  // a player projected at 10 who scores 20 every game: season so far and last 14 days beat the projection
  const L={};for(let d=1;d<=20;d++)L[d]=ln(20);const X2={...X,pj:n=>n==="Z"?ln(10):null,lines:()=>L};
  const R=E.acPlayers(X2,["Z"]);assert(R.games>0);const pts=R.rows.find(r=>r.c==="PTS");assert.strictEqual(pts.pj,10);assert.strictEqual(pts.ss,0);assert.strictEqual(pts.best,"ss");
  assert.strictEqual(R.up[0].n,"Z");assert(R.up[0].dz>0);});
console.log(`${ok} tests passed`);
