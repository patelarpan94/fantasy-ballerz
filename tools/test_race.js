// node tools/test_race.js : the pure math of src/v316_race.js (schedule luck, magic numbers, stat corrections)
const fs=require("fs"),path=require("path"),A=require("assert");
const s=fs.readFileSync(path.join(__dirname,"../src/v316_race.js"),"utf8"),a=s.indexOf("/* ---- RACE ENGINE"),b=s.indexOf("/* ---- END RACE ENGINE");
const {rcLuck,rcMagic,rcDiff,rcDelta}=new Function(s.slice(a,b)+"return {rcLuck,rcMagic,rcDiff,rcDelta};")();
const h=(x,y)=>x.reduce((r,v,i)=>{r[v>y[i]?0:v<y[i]?1:2]++;return r;},[0,0,0]);
// luck: 4 teams, 2 categories. Team 2 is second best but met the best team; team 3 met the worst.
{const t={1:[9,9],2:[7,7],3:[5,5],4:[1,1]},R=rcLuck([1,2,3,4],[{n:1,pairs:[[1,2],[3,4]],t}],h),g=i=>R.find(x=>x.id===i);
 A.deepStrictEqual(g(2).all,[2,1,0]);A.strictEqual(g(2).act,0);A(Math.abs(g(2).fair-4/3)<1e-9);A(g(2).luck<0&&g(3).luck>0);A.strictEqual(g(1).weeks[0].beat,3);
 A(Math.abs(R.reduce((s,x)=>s+x.luck,0))<1e-9,"luck sums to zero");}
// magic numbers against brute force: every split of the remaining matchups, category by category
{const P=2,pairs=[[0,1],[2,3]],per=3,rnd=(()=>{let x=7;return()=>(x=x*16807%2147483647)/2147483647;})();
 for(let k=0;k<400;k++){const pts=[0,1,2,3].map(()=>Math.floor(rnd()*9)),T=pts.map((p,id)=>({id,pts:p,left:per})),M=rcMagic(T,P);
  const out=[];for(let i=0;i<=per;i++)for(let j=0;j<=per;j++){const f=pts.slice();f[0]+=i;f[1]+=per-i;f[2]+=j;f[3]+=per-j;out.push({f,w:[i,per-i,j,per-j]});}
  M.forEach((m,id)=>{const safe=o=>o.f.filter((v,x)=>x!==id&&v>=o.f[id]).length<P,dead=o=>o.f.filter((v,x)=>x!==id&&v>o.f[id]).length>=P;
   if(m.in)A(out.every(safe),"clinched must always hold");if(m.out)A(out.every(dead),"out must always hold");
   if(m.need<=m.left)A(out.filter(o=>o.w[id]>=m.need).every(safe),"need wins must lock a spot");});}}
A.deepStrictEqual(rcMagic([{id:1,pts:10,left:0},{id:2,pts:5,left:0},{id:3,pts:4,left:0}],1).map(m=>[m.in,m.out,m.gap]),[[true,false,5],[false,true,-5],[false,true,-6]]);
// corrections
{const a={A:[10,1,2,3,4,1,4,9,1,2,30],B:[5,0,0,0,0,0,2,3,1,1,9],C:[1,0,0,0,0,0,0,0,1,2,3]},b={A:[10,2,2,3,4,1,4,9,1,2,31],C:a.C,D:[7,0,0,0,0,0,3,4,1,1,8]},d=rcDiff(a,b);
 A.deepStrictEqual(d.map(x=>x.n).sort(),["A","B","D"]);A.deepStrictEqual(d.find(x=>x.n==="A").c,[[1,1,2]]);
 A.strictEqual(rcDelta(d.find(x=>x.n==="A"))[1],1);A.strictEqual(rcDelta(d.find(x=>x.n==="B"))[0],-5);A.strictEqual(rcDelta(d.find(x=>x.n==="D"))[0],7);A.deepStrictEqual(rcDiff(a,a),[]);}
console.log("race tests passed");
