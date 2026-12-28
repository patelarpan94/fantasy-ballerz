// Tests for Analytics › Venn (src/zzzzzzzzzzzzzzzz_venn.js): formulas, regions, rigging, chart layout.
// Run: node tools/test_venn.js
const fs=require("fs"),path=require("path"),assert=require("assert");
const src=fs.readFileSync(path.join(__dirname,"../src/zzzzzzzzzzzzzzzz_venn.js"),"utf8");
const cut=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const code=cut("/* ---- VN ENGINE ---- */","/* ---- END VN ENGINE ---- */")+cut("// ---------------------------------------------------------------- chart layout","// how wide the chart can be");
const E=new Function(code+";return {VN_ST,vnRaw,vnZv,vnCtx,vnZ,vnScore,vnRd,vnFmt,vnCircle,vnRegions,vnReal,vnRig,vnRigOk,vnIs,vnKobe,vnCondLbl,VN_G,vnSize,vnBitsAt};")();
let ok=0;const t=(name,f)=>{f();ok++;console.log("ok -",name);};
// fixed sample data: a seeded league of 139 rostered players + 40 free agents
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const mk=(n,o)=>Object.assign({n,t:"BOS",T:1,g:30,pts:10,reb:4,ast:2,stl:.8,blk:.5,tpm:1.2,fgm:4,fga:9,ftm:1.5,fta:2,to:1.2,pm:0},o);
const rows=[];for(let i=0;i<179;i++){const pts=4+rnd()*20,fta=rnd()*pts/4,fga=(pts/(1.06+rnd()*.24))-.44*fta;
  rows.push(mk("Player "+i,{T:i<139?1+(i%10):0,pts:+pts.toFixed(2),reb:+(1+rnd()*8).toFixed(2),ast:+(.5+rnd()*5).toFixed(2),stl:+(.2+rnd()*1.2).toFixed(2),blk:+(rnd()*1.4).toFixed(2),
    tpm:+(rnd()*3).toFixed(2),fga:+fga.toFixed(2),fgm:+(fga*(.4+rnd()*.15)).toFixed(2),fta:+fta.toFixed(2),ftm:+(fta*(.6+rnd()*.3)).toFixed(2),srk:i+30}));}
// the Dec 28 picture, rebuilt on purpose: three in the middle, three in scoring + playmaking only
const star=(n,o)=>rows.push(mk(n,Object.assign({T:2},o)));
star("Nikola Jokic",{pts:29,reb:12.5,ast:10.2,stl:1.6,blk:.8,fgm:11,fga:18,ftm:5,fta:6,srk:1});
star("Luka Doncic",{pts:33,reb:8.9,ast:8.8,stl:1.7,blk:.6,fgm:11,fga:22,ftm:8,fta:10,srk:2});
star("Cooper Flagg",{pts:24,reb:9.5,ast:5.9,stl:1.6,blk:1.3,fgm:9,fga:17,ftm:5,fta:6,srk:3});
star("Jayson Tatum",{pts:27,reb:6,ast:6,stl:1,blk:.5,fgm:9.5,fga:19,ftm:5,fta:6,srk:4});
star("Alperen Sengun",{pts:25,reb:7,ast:6.5,stl:1,blk:.6,fgm:10,fga:17,ftm:4,fta:5.4,srk:5});
star("James Harden",{pts:27,reb:5.2,ast:8.5,stl:1.1,blk:.4,fgm:8,fga:17,ftm:8,fta:9,srk:6});
star("Draymond Green",{pts:8.6,reb:6.9,ast:5.7,stl:.9,blk:.7,fgm:3.2,fga:7.3,ftm:.8,fta:1.4,tpm:1.4,srk:90});
star("Jayson Lowstat",{pts:6,reb:2,ast:1,stl:.3,blk:.1,fgm:2,fga:5,ftm:1,fta:1.3,srk:170});
const base=rows.filter(r=>r.T>0);

t("TS and points above average efficiency match the hand formula",()=>{const cx=E.vnCtx(base);
  const P=base.reduce((a,r)=>a+r.pts,0),A=base.reduce((a,r)=>a+r.fga+.44*r.fta,0);assert(Math.abs(cx.ts-P/(2*A))<1e-12);
  const j=rows.find(r=>r.n==="Nikola Jokic");assert(Math.abs(E.vnZv(j,"ts",cx)-(29-2*cx.ts*(18+.44*6)))<1e-12);
  assert(Math.abs(E.vnRaw(j,"ts")-29/(2*(18+.44*6)))<1e-12);});
t("z-scores: mean 0, sd 1 over the base; combined circles add z-scores",()=>{const cx=E.vnCtx(base),z=base.map(r=>E.vnZ(r,"reb",cx)),m=z.reduce((a,x)=>a+x,0)/z.length,sd=Math.sqrt(z.reduce((a,x)=>a+(x-m)**2,0)/z.length);
  assert(Math.abs(m)<1e-9&&Math.abs(sd-1)<1e-9);const j=rows[3];assert(Math.abs(E.vnScore(j,{s:["reb","stl","blk"]},cx)-(E.vnZ(j,"reb",cx)+E.vnZ(j,"stl",cx)+E.vnZ(j,"blk",cx)))<1e-12);});
t("FG% and FT% are weighted by attempts (2-for-2 doesn't beat 9-for-15)",()=>{const cx=E.vnCtx(base),a=mk("A",{fgm:2,fga:2}),b=mk("B",{fgm:9,fga:15});assert(E.vnZ(b,"fgp",cx)>E.vnZ(a,"fgp",cx));});
t("z base stays all rostered even when a smaller pool is shown",()=>{const pool=base.filter(r=>r.T===2),X=E.vnReal(pool,base,[{s:["pts"],cut:{m:"top",v:3}}]);
  assert.strictEqual(X.cx.n,base.length);});
t("Dec 28 check on sample data: middle = Jokic, Doncic, Flagg; Tatum, Sengun, Harden in scoring + playmaking only",()=>{
  const C=[{s:["pts","ts"],cut:{m:"top",v:25}},{s:["ast"],cut:{m:"top",v:25}},{s:["reb","stl","blk"],cut:{m:"top",v:25}}];const X=E.vnReal(base,base,C);
  assert.deepStrictEqual(X.R[7].map(r=>r.n).sort(),["Cooper Flagg","Luka Doncic","Nikola Jokic"]);
  ["Jayson Tatum","Alperen Sengun","James Harden"].forEach(n=>assert(X.R[3].some(r=>r.n===n),n));
  assert.strictEqual(Object.values(X.R).reduce((a,L)=>a+L.length,0),new Set(X.C.flatMap(c=>[...c.inn])).size);
  X.C.forEach(c=>assert.strictEqual(c.inn.size,25));});
t("regions sort best first (average rank in their circles)",()=>{const C=[{s:["pts"],cut:{m:"top",v:40}},{s:["ast"],cut:{m:"top",v:40}},{s:["reb"],cut:{m:"top",v:40}}],X=E.vnReal(base,base,C);
  for(let b=1;b<8;b++){const ix=[0,1,2].filter(i=>b>>i&1),m=r=>ix.reduce((a,i)=>a+X.C[i].rank.get(r.n),0)/ix.length;const v=X.R[b].map(m);for(let i=1;i<v.length;i++)assert(v[i]>=v[i-1]);}});
t("minimum / maximum cutoffs, with percentages typed as 60 or 0.6",()=>{const cx=E.vnCtx(base);
  const a=E.vnCircle(base,{s:["pts"],cut:{m:"min",v:25}},cx);assert([...a.inn].every(n=>E.vnRd("pts",rows.find(r=>r.n===n).pts)>=25));assert(a.inn.has("Nikola Jokic"));
  const b=E.vnCircle(base,{s:["ftp"],cut:{m:"max",v:60}},cx),c=E.vnCircle(base,{s:["ftp"],cut:{m:"max",v:.6}},cx);assert.deepStrictEqual([...b.inn].sort(),[...c.inn].sort());
  assert([...b.inn].every(n=>{const r=rows.find(x=>x.n===n);return r.ftm/r.fta<=.6005;}));});
t("rigging: every result leaves only the target in the middle, at the rounded numbers",()=>{let found=0;
  for(const r of base.slice(0,60).concat(base.filter(x=>x.T===2))){const R=E.vnRig(base,r.n,{});if(!R)continue;found++;
    assert(E.vnRigOk(base,r.n,R),r.n);const reg=E.vnRegions(base,R.circles.map(c=>c.inn));assert.deepStrictEqual(reg[7].map(x=>x.n),[r.n]);
    R.circles.forEach(c=>assert(c.inn.size>=2,"circle has others"));}
  assert(found>40,"most players can be rigged: "+found);});
t("rigging Draymond: labels use his own numbers; Rig it again gives a different true set",()=>{const R=E.vnRig(base,"Draymond Green",{});assert(R);
  const all=R.circles.map(c=>c.name).join(" | ");console.log("   ",all);
  R.circles.forEach(c=>c.conds.forEach(cd=>assert.strictEqual(cd.v,E.vnRd(cd.k,E.vnRaw(rows.find(x=>x.n==="Draymond Green"),cd.k)))));
  let s=3;const rng=()=>(s=(s*48271)%2147483647)/2147483647;const R2=E.vnRig(base,"Draymond Green",{ex:[R.key],again:1,rng});assert(R2&&R2.key!==R.key&&E.vnRigOk(base,"Draymond Green",R2));
  assert.strictEqual(E.vnRig(base,"Draymond Green",{want:R2.key}).key,R2.key);});
t("labels: 5.7+ APG, 57.1% FT or worse, two stats in one circle",()=>{assert.strictEqual(E.vnCondLbl("ast","ge",5.7),"5.7+ APG");assert.strictEqual(E.vnCondLbl("ftp","le",.571),"57.1% FT or worse");
  assert.strictEqual(E.vnCondLbl("fgp","ge",.482),"48.2%+ FG");});
t("Is [player]: own PPG when under 25, first-name circle is real",()=>{const I=E.vnIs(base,"Draymond Green");assert.strictEqual(I.circles[0].name,"8.6+ PPG");
  assert.strictEqual(I.circles[1].name,"Named Draymond");const reg=E.vnRegions(base,I.circles.map(c=>c.inn));assert.deepStrictEqual(reg[7].map(r=>r.n),["Draymond Green"]);
  const J=E.vnIs(base,"Jayson Tatum");assert.strictEqual(J.circles[0].name,"25+ PPG");assert(J.circles[1].inn.has("Jayson Lowstat"));});
t("Thinks he's Kobe: Tatum in first two, Kobe in PPG + Is Kobe, nobody in all 3",()=>{const K=E.vnKobe(base,"Jayson Tatum","Kobe Bryant");
  assert(K.circles[0].inn.has("Jayson Tatum")&&K.circles[1].inn.has("Jayson Tatum")&&!K.circles[2].inn.has("Jayson Tatum"));
  assert(K.circles[1].inn.has("Kobe Bryant")&&K.circles[2].inn.has("Kobe Bryant"));assert.strictEqual(K.cut,25);
  const low=E.vnKobe(base,"Draymond Green","Kobe Bryant");assert.strictEqual(low.cut,8.6);});
t("chart layout at phone, tablet and computer sizes: every chip spot is inside its region and no two chips overlap",()=>{const {vnSize,VN_G:G,vnBitsAt}=E;
  for(const W of [320,370,460,560,700,860,1000]){const Z=vnSize(W),S=Z.S,cw=Z.w/W*100,ch=Z.h/W*100,pw=30/W*100,ph=20/W*100,all=[];
    for(let b=1;b<8;b++){assert(S[b].length>=(b===7?3:1),W+": room in region "+b+": "+S[b].length);S[b].forEach(([x,y])=>{assert.strictEqual(vnBitsAt(x,y),b);all.push([x,y]);});}
    for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)assert(Math.abs(all[i][0]-all[j][0])>=cw-1e-9||Math.abs(all[i][1]-all[j][1])>=ch-1e-9,W+" overlap "+all[i]+" "+all[j]);
    for(let b=1;b<8;b++){if(!S[b].m)continue;const [x,y]=S[b].m;assert.strictEqual(vnBitsAt(x,y),b,"+N in region "+b);all.forEach(([a,c])=>assert(Math.abs(x-a)>=(cw+pw)/2-1e-9||Math.abs(y-c)>=(ch+ph)/2-1e-9,"+N overlaps a chip in "+b));}
    console.log("    "+W+"px spots:",[1,2,4,3,5,6,7].map(b=>b+":"+S[b].length+(S[b].m?"+N":"")).join(" "),"total",all.length);}});
console.log(`\n${ok} tests passed`);
