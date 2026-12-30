// Tests for roster sort by stat (src/zzzzzzzzzzzzzzzzzzz_rsort.js). Run: node tools/test_rsort.js
const fs=require("fs"),path=require("path"),assert=require("assert");
const src=fs.readFileSync(path.join(__dirname,"../src/zzzzzzzzzzzzzzzzzzz_rsort.js"),"utf8");
const code=src.slice(src.indexOf("/* ---- RS ENGINE ---- */"),src.indexOf("/* ---- END RS ENGINE ---- */"));
const K={PTS:0,BLK:1,STL:2,AST:3,REB:4,TPM:5,FGM:6,FGA:7,FTM:8,FTA:9,MIN:10};
const CATS=[["FG%","pct",6,7],["FT%","pct",8,9],["3PM","cnt",5],["REB","cnt",4],["AST","cnt",3],["STL","cnt",2],["BLK","cnt",1],["PTS","cnt",0]];
const perGameOf=s=>{if(!s||!s[11])return null;const g=s[11];const t=s.slice(0,11).map((v,i)=>i>=6&&i<=9?v:v/g);return {t,gp:g,tot:s};};
const startedOn=()=>true;
function totals(players,days){const t=new Array(11).fill(0);let gp=0;players.forEach(p=>days.forEach(sp=>{const d=p.d[sp];if(d&&startedOn(p,sp)){gp++;d.forEach((v,i)=>t[i]+=v);}}));return {t,gp};}
const E=new Function("K","CATS","perGameOf","totals",code+";return {rsSort,rsTap,get:()=>RSORT,set:v=>RSORT=v};")(K,CATS,perGameOf,totals);
// season line: pts blk stl ast reb 3pm fgm fga ftm fta min gp
const ss=(ast,fgm,fga,gp=10)=>[200,5,10,ast*gp,50,20,fgm,fga,30,40,300,gp];
const P=[{n:"A",ss:ss(3,50,100),d:{1:[10,0,0,2,0,0,4,8,0,0,30]}},{n:"B",ss:ss(7,40,100),d:{1:[10,0,0,9,0,0,5,8,0,0,30]}},{n:"C",ss:null,d:{}},{n:"D",ss:ss(5,60,100),d:{1:[10,0,0,5,0,0,0,0,0,0,30]}}];
let ok=0;const t=(name,f)=>{f();ok++;console.log("ok -",name);};
t("no sort keeps lineup order",()=>assert.deepStrictEqual(E.rsSort(P,"season",[1]).map(p=>p.n),["A","B","C","D"]));
t("tap cycles highest -> lowest -> off",()=>{assert.deepStrictEqual(E.rsTap("AST"),{k:"AST",d:-1});assert.deepStrictEqual(E.rsTap("AST"),{k:"AST",d:1});assert.strictEqual(E.rsTap("AST"),null);
  E.rsTap("AST");assert.deepStrictEqual(E.rsTap("PTS"),{k:"PTS",d:-1});});
t("season AST highest first, no-stat player last",()=>{E.set({k:"AST",d:-1});assert.deepStrictEqual(E.rsSort(P,"season",[1]).map(p=>p.n),["B","D","A","C"]);});
t("season AST lowest first, no-stat player still last",()=>{E.set({k:"AST",d:1});assert.deepStrictEqual(E.rsSort(P,"season",[1]).map(p=>p.n),["A","D","B","C"]);});
t("FG% uses makes/attempts",()=>{E.set({k:"FG%",d:-1});assert.deepStrictEqual(E.rsSort(P,"season",[1]).map(p=>p.n),["D","A","B","C"]);});
t("day view: FG% with no attempts goes last, ties keep lineup order",()=>{E.set({k:"FG%",d:-1});assert.deepStrictEqual(E.rsSort(P,"day",[1]).map(p=>p.n),["B","A","C","D"]);});
t("sched view never sorts",()=>{E.set({k:"AST",d:-1});assert.deepStrictEqual(E.rsSort(P,"sched",[1]).map(p=>p.n),["A","B","C","D"]);});
console.log(ok,"tests passed");
