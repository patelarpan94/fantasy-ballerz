// Tests for the playoff-chance explainer engine (src/zzzzzzzzzzzzzzzzzzzz_pow.js). Run: node tools/test_pow.js
const fs=require("fs"),path=require("path"),assert=require("assert");
const src=fs.readFileSync(path.join(__dirname,"../src/zzzzzzzzzzzzzzzzzzzz_pow.js"),"utf8");
const code=src.slice(src.indexOf("/* ---- PW ENGINE ---- */"),src.indexOf("/* ---- END PW ENGINE ---- */"));
const E=new Function(code+";return {pwDice,pwSim,pwBuild,pwPoints,pwAt,pwWhy,pwWin,pwRec};")();
// 6 teams, 2 cats, 5 weeks, round robin, top 2 make it; team strength s[t] by day; results fixed per week
const ids=[1,2,3,4,5,6],RR=[[[1,2],[3,4],[5,6]],[[1,3],[2,5],[4,6]],[[1,4],[2,6],[3,5]],[[1,5],[2,4],[3,6]],[[1,6],[2,3],[4,5]]];
function mk(o){const str=o.str||((t,d)=>t),res=o.res||{};return {ids,P:2,NC:2,reg:5,most:false,tau:o.tau==null?0:o.tau,cw:o.cw||0,over:false,
  pairs:n=>RR[n-1],done:n=>n<(o.doneTo||1),res:(n,a,b)=>res[n+":"+a+":"+b]||[1,1,0],wrec:r=>r,day:k=>k?k*7:o.now||99,
  tot:(t,n,d)=>[str(t,d)],cp:(A,B)=>1/(1+Math.exp(-(A[0]-B[0])/2)),live:o.live||(()=>null)};}
let ok=0;const t=(name,f)=>{f();ok++;console.log("ok -",name);};
t("win chance from category chances",()=>{assert.ok(Math.abs(E.pwWin([.5,.5])-.5)<1e-9);assert.ok(Math.abs(E.pwWin([1,1])-1)<1e-9);assert.ok(Math.abs(E.pwWin([1,0])-.5)<1e-9);});
t("records before week k",()=>{const X=mk({doneTo:3,res:{"1:1:2":[2,0,0]}});const r=E.pwRec(X,3);assert.deepStrictEqual(r[1],[3,1,0]);assert.deepStrictEqual(r[2],[1,3,0]);});
t("stronger teams make it more often, chances add to playoff spots",()=>{const X=mk({}),D=E.pwDice(X,2000),r=E.pwAt(X,D,{k:1,day:7,now:false});
  assert.ok(r.p[6]>r.p[3]&&r.p[3]>r.p[1]);assert.ok(Math.abs(ids.reduce((s,x)=>s+r.p[x],0)-2)<1e-9);});
t("same dice, same answer",()=>{const X=mk({});const a=E.pwAt(X,E.pwDice(X,500),{k:1,day:7}),b=E.pwAt(X,E.pwDice(X,500),{k:1,day:7});assert.deepStrictEqual(a.p,b.p);});
t("season luck (tau) pulls long shots back toward the middle",()=>{const a=mk({}),b=mk({tau:1.5});const ra=E.pwAt(a,E.pwDice(a,3000),{k:1,day:7}),rb=E.pwAt(b,E.pwDice(b,3000),{k:1,day:7});
  assert.ok(rb.p[1]>ra.p[1]&&rb.p[6]<ra.p[6]);});
t("shares add up to the whole change (finished week)",()=>{const X=mk({doneTo:2,res:{"1:1:2":[0,2,0],"1:3:4":[2,0,0],"1:5:6":[2,0,0]},str:(t,d)=>t===6&&d>=14?1:t});
  const D=E.pwDice(X,1500),Y=E.pwWhy(X,D,1);ids.forEach(x=>{const s=Y.fs.reduce((a,f)=>a+f.d[x],0);assert.ok(Math.abs(s-(Y.p1[x]-Y.p0[x]))<1e-9,"team "+x);});
  // the end matches the next week's own point
  const r2=E.pwAt(X,D,{k:2,day:14});ids.forEach(x=>assert.ok(Math.abs(r2.p[x]-Y.p1[x])<1e-9));
  // 6 losing to 5 hurts 6; 6's roster getting weaker hurts 6
  const m=Y.fs.find(f=>f.kind==="m"&&f.a===5),s6=Y.fs.find(f=>f.kind==="s"&&f.t===6);assert.ok(m.d[6]<0&&m.d[5]>0);assert.ok(s6&&s6.d[6]<0);
  assert.ok(!Y.fs.some(f=>f.kind==="s"&&f.t!==6),"unchanged rosters aren't listed");});
t("week in progress uses the live chances, start of week doesn't",()=>{const X=mk({cw:1,now:10,live:(a,b)=>a===1?[.05,.05]:null});const D=E.pwDice(X,1500);
  const P=E.pwPoints(X);assert.deepStrictEqual(P.map(p=>[p.k,p.now]),[[1,false],[1,true]]);
  const Y=E.pwWhy(X,D,1);assert.ok(Y.live&&Y.p1[1]<Y.p0[1]);const m=Y.fs.find(f=>f.kind==="m"&&f.a===1);assert.ok(m.d[1]<0);
  const now=E.pwAt(X,D,P[1]);ids.forEach(x=>assert.ok(Math.abs(now.p[x]-Y.p1[x])<1e-9));});
console.log(ok,"tests passed");
