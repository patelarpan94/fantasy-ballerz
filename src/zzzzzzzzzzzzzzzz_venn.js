
/* ============================================================================
   3.0 (BUG-407..409) Analytics › Venn
   Three overlapping circles of players, built from the live season per-game stats.
   Real mode ("Who wins you games?"): each circle is the top N in the pool on 1–4 stats (z-scores added)
   or a minimum/maximum value. Parody mode ("Cherrypicked"): rigged-but-true cutoffs that leave one player
   alone in the middle, "Is [player]", and "Thinks he's Kobe".
   The engine (VN ENGINE block) has no DOM and is tested on its own.
   ============================================================================ */

/* ---- VN ENGINE ---- */
// stats a circle can use. p = a percentage, lo = lower is better, u = the unit in labels
const VN_ST={pts:{l:"PTS",u:"PPG"},reb:{l:"REB",u:"RPG"},ast:{l:"AST",u:"APG"},stl:{l:"STL",u:"SPG"},blk:{l:"BLK",u:"BPG"},tpm:{l:"3PM",u:"3PM"},
  fgp:{l:"FG%",p:1,s:"FG"},ftp:{l:"FT%",p:1,s:"FT"},ts:{l:"TS%",p:1,s:"TS"},to:{l:"TO",u:"TOPG",lo:1},ato:{l:"AST/TO",u:"AST/TO",r:2},pm:{l:"+/-",u:"+/- a game"}};
const VN_KEYS=Object.keys(VN_ST);
const vnTsa=r=>r.fga+.44*r.fta;
// the number people see (and the number every cutoff compares)
function vnRaw(r,k){switch(k){
  case "fgp":return r.fga?r.fgm/r.fga:null;case "ftp":return r.fta?r.ftm/r.fta:null;
  case "ts":{const a=vnTsa(r);return a?r.pts/(2*a):null;}
  case "ato":return r.to==null?null:r.to>0?r.ast/r.to:null;
  default:return r[k]==null?null:r[k];}}
// the number that goes into a z-score: FG%, FT% and TS% are weighted by attempts (makes above the base's average)
function vnZv(r,k,cx){switch(k){
  case "fgp":return r.fgm-cx.fg*r.fga;case "ftp":return r.ftm-cx.ft*r.fta;
  case "ts":return r.pts-2*cx.ts*vnTsa(r);case "to":return r.to==null?null:-r.to;
  default:return vnRaw(r,k);}}
// z-score base: averages and spreads over the base rows (all rostered players who meet the minimum games)
function vnCtx(base){const s=(f)=>base.reduce((a,r)=>a+f(r),0);
  const cx={fg:s(r=>r.fgm)/(s(r=>r.fga)||1),ft:s(r=>r.ftm)/(s(r=>r.fta)||1),ts:s(r=>r.pts)/(2*(s(vnTsa)||1)),n:base.length,m:{},sd:{}};
  VN_KEYS.forEach(k=>{const v=base.map(r=>vnZv(r,k,cx)).filter(x=>x!=null&&isFinite(x));if(!v.length)return;
    const m=v.reduce((a,x)=>a+x,0)/v.length,sd=Math.sqrt(v.reduce((a,x)=>a+(x-m)**2,0)/v.length)||1;cx.m[k]=m;cx.sd[k]=sd;});
  return cx;}
const vnZ=(r,k,cx)=>{const v=vnZv(r,k,cx);return v==null||cx.m[k]==null?null:(v-cx.m[k])/cx.sd[k];};
// a circle's score for a row: one stat = its z (same order as the raw number); more stats = their z-scores added
function vnScore(r,c,cx){let t=0;for(const k of c.s){const z=vnZ(r,k,cx);if(z==null)return null;t+=z;}return t;}
const vnRd=(k,v)=>v==null?null:VN_ST[k]&&VN_ST[k].p?Math.round(v*1000)/1000:VN_ST[k]&&VN_ST[k].r?Math.round(v*100)/100:Math.round(v*10)/10;
const vnFmt=(k,v)=>v==null?"–":VN_ST[k].p?(v*100).toFixed(1)+"%":VN_ST[k].r?v.toFixed(2):(k==="pm"&&v>0?"+":"")+v.toFixed(1);
// a typed cutoff for a percentage can be 60 or 0.6
const vnCutV=(k,v)=>VN_ST[k]&&VN_ST[k].p&&+v>1?+v/100:+v;
// one circle against the pool: who is in, and everyone's score and rank
function vnCircle(pool,c,cx){
  const sc=new Map();pool.forEach(r=>{const v=vnScore(r,c,cx);if(v!=null&&isFinite(v))sc.set(r.n,v);});
  const order=pool.filter(r=>sc.has(r.n)).sort((a,b)=>sc.get(b.n)-sc.get(a.n)||(a.n<b.n?-1:1)),rank=new Map(order.map((r,i)=>[r.n,i+1]));
  let inn;const cut=c.cut||{m:"top",v:25};
  if(cut.m==="top")inn=new Set(order.slice(0,Math.max(1,Math.round(cut.v))).map(r=>r.n));
  else{const one=c.s.length===1,k=c.s[0],val=r=>one?vnRd(k,vnRaw(r,k)):sc.get(r.n),lim=one?vnRd(k,vnCutV(k,cut.v)):+cut.v;
    inn=new Set(order.filter(r=>{const v=val(r);return v!=null&&(cut.m==="max"?v<=lim:v>=lim);}).map(r=>r.n));}
  return {inn,sc,rank,of:order.length};}
// every row's circles as bits (1 = first, 2 = second, 4 = third), and the seven regions sorted best first
function vnRegions(pool,sets,rankOf){const R={};for(let b=1;b<8;b++)R[b]=[];
  pool.forEach(r=>{let b=0;sets.forEach((s,i)=>{if(s.has(r.n))b|=1<<i;});if(b)R[b].push(r);});
  for(let b=1;b<8;b++){const ix=[0,1,2].filter(i=>b>>i&1),m=r=>ix.reduce((a,i)=>a+(rankOf?rankOf(r,i):0),0)/ix.length;
    R[b].sort((x,y)=>m(x)-m(y)||(x.n<y.n?-1:1));}
  return R;}
function vnReal(pool,base,circles){const cx=vnCtx(base),C=circles.map(c=>vnCircle(pool,c,cx));
  const R=vnRegions(pool,C.map(x=>x.inn),(r,i)=>C[i].rank.get(r.n)||9999);return {cx,C,R};}

// ---- parody: rig it for anyone ----
// one condition = a stat at the player's own (rounded) number, "or more" (ge) or "or worse" (le)
function vnCondLbl(k,d,v){const S=VN_ST[k],x=vnFmt(k,v);
  if(S.p)return d==="ge"?`${x} ${S.s}+`.replace(`% ${S.s}+`,`%+ ${S.s}`):`${x} ${S.s} or worse`;
  if(k==="to")return d==="ge"?`${x}+ TOPG`:`${x} TOPG or fewer`;
  if(k==="pm")return d==="ge"?`${x}+ +/-`:`${x} +/- or worse`;
  return d==="ge"?`${x}+ ${S.u}`:`${x} ${S.u} or fewer`;}
const VN_RIGK=["pts","reb","ast","stl","blk","tpm","fgp","ftp","ts","to"];
function vnBits(n){return new Uint32Array((n+31)>>5);}
function vnRig(pool,target,o){o=o||{};const rng=o.rng||Math.random,N=pool.length,ti=pool.findIndex(r=>r.n===target);if(ti<0||N<4)return null;
  const T=pool[ti],W=(N+31)>>5,max=Math.max(3,Math.floor(N*.6));
  const conds=[];VN_RIGK.forEach(k=>{const tv=vnRd(k,vnRaw(T,k));if(tv==null)return;
    if(!VN_ST[k].p&&k!=="to"&&tv<=0)return; // "0.0+ BPG" is everyone
    ["ge","le"].forEach(d=>{const b=vnBits(N);let n=0;pool.forEach((r,i)=>{const v=vnRd(k,vnRaw(r,k));if(v!=null&&(d==="ge"?v>=tv:v<=tv)){b[i>>5]|=1<<(i&31);n++;}});
      conds.push({k,d,v:tv,b,n,bad:(d==="le")!==!!VN_ST[k].lo});});});
  const circ=[];const add=(cs)=>{const b=vnBits(N);for(let w=0;w<W;w++){let x=~0;cs.forEach(c=>x&=c.b[w]);b[w]=x;}let n=0;for(let w=0;w<W;w++){let x=b[w];while(x){x&=x-1;n++;}}
    if(n>=2&&n<=max)circ.push({cs,b,n,ks:cs.map(c=>c.k)});};
  conds.forEach(c=>add([c]));
  for(let i=0;i<conds.length;i++)for(let j=i+1;j<conds.length;j++)if(conds[i].k!==conds[j].k)add([conds[i],conds[j]]);
  const singles=circ.filter(c=>c.cs.length===1),pairs=circ.filter(c=>c.cs.length===2);
  const stars=new Set(pool.slice().filter(r=>r.srk).sort((a,b)=>a.srk-b.srk).slice(0,Math.min(12,Math.ceil(N/10))).map(r=>r.n));
  const starIx=pool.map((r,i)=>stars.has(r.n)?i:-1).filter(i=>i>=0),has=(b,i)=>b[i>>5]>>>(i&31)&1;
  const res=[],tb=1<<(ti&31),tw=ti>>5;
  const tryT=(a,b,c)=>{const ks=new Set([...a.ks,...b.ks,...c.ks]);if(ks.size!==a.ks.length+b.ks.length+c.ks.length)return;
    for(let w=0;w<W;w++){const x=a.b[w]&b.b[w]&c.b[w];if(x!==(w===tw?tb:0))return;}
    let s=0;const L=[a,b,c];
    L.forEach(x=>{s+=x.n>=4&&x.n<=N/3?1:x.n>=3?.5:0;});
    const pr=[[a,b,c],[a,c,b],[b,c,a]];pr.forEach(([x,y,z])=>{let any=0;for(let w=0;w<W&&!any;w++)any=x.b[w]&y.b[w]&~z.b[w];if(any)s+=.6;});
    let st=0;starIx.forEach(i=>{const k=L.filter(x=>has(x.b,i)).length;if(k===1||k===2)st++;});s+=st*.5;
    const bad=L.reduce((q,x)=>q+x.cs.filter(cd=>cd.bad).length,0);s+=bad===1?.4:bad>1?-.6*(bad-1):0;
    s-=L.filter(x=>x.cs.length===2).length*.4;
    res.push({s,L,key:L.map(x=>x.cs.map(cd=>cd.k+cd.d).join("&")).sort().join("|")});};
  for(let i=0;i<singles.length;i++)for(let j=i+1;j<singles.length;j++){
    for(let k=j+1;k<singles.length;k++)tryT(singles[i],singles[j],singles[k]);
    for(const p of pairs)tryT(singles[i],singles[j],p);}
  if(!res.length)return null;
  res.sort((a,b)=>b.s-a.s||(a.key<b.key?-1:1));
  const ex=new Set(o.ex||[]),top=res.filter(r=>!ex.has(r.key)).slice(0,30),pick=(top.length?top:res.slice(0,30));
  // the best set first (or the one already on screen), then a different good set each "Rig it again"
  let ch=(o.want&&!o.again&&res.find(r=>r.key===o.want))||pick[0];if(o.again){const w=pick.map(r=>Math.max(.05,r.s-pick[pick.length-1].s+.5)),t=w.reduce((a,x)=>a+x,0);let u=rng()*t;for(let i=0;i<pick.length;i++){u-=w[i];if(u<=0){ch=pick[i];break;}}}
  const sets=ch.L.map(x=>{const s=new Set();pool.forEach((r,i)=>{if(has(x.b,i))s.add(r.n);});return s;});
  return {key:ch.key,n:res.length,circles:ch.L.map((x,i)=>({name:x.cs.map(cd=>vnCondLbl(cd.k,cd.d,cd.v)).join(" & "),conds:x.cs.map(cd=>({k:cd.k,d:cd.d,v:cd.v})),inn:sets[i]}))};}
// check a rigged set the slow way (same rounding): used by the tests and as a guard before showing it
function vnRigOk(pool,target,rig){return pool.filter(r=>rig.circles.every(c=>c.conds.every(cd=>{const v=vnRd(cd.k,vnRaw(r,cd.k));return v!=null&&(cd.d==="ge"?v>=cd.v:v<=cd.v);}))).map(r=>r.n).join()===target;}
// "Is [player]": 25+ PPG (or his own PPG when lower) / Named [first name] / Is [player]
function vnIs(pool,target){const T=pool.find(r=>r.n===target);if(!T)return null;const first=target.split(" ")[0],c=Math.min(25,vnRd("pts",T.pts));
  return {cut:c,circles:[{name:`${c.toFixed(1).replace(/\.0$/,"")}+ PPG`,inn:new Set(pool.filter(r=>vnRd("pts",r.pts)>=c).map(r=>r.n))},
    {name:`Named ${first}`,inn:new Set(pool.filter(r=>r.n.split(" ")[0]===first).map(r=>r.n))},{name:`Is ${target}`,inn:new Set([target])}]};}
// real career scoring averages (regular season PPG), for "Thinks he's Kobe"
const VN_LEG=[["Kobe Bryant",25.0,"LAL",110],["Michael Jordan",30.1,"CHI",1035],["Allen Iverson",26.7,"PHI",0],["Larry Bird",24.3,"BOS",0],["Shaquille O'Neal",23.7,"LAL",0],
  ["Carmelo Anthony",22.5,"NY",0],["Dwyane Wade",22.0,"MIA",0],["Dirk Nowitzki",20.7,"DAL",0],["Tim Duncan",19.0,"SA",0]];
function vnKobe(pool,wannabe,legend){const W=pool.find(r=>r.n===wannabe),Lg=VN_LEG.find(x=>x[0]===legend)||VN_LEG[0];if(!W)return null;
  const c=Math.min(25,vnRd("pts",W.pts),Lg[1]),hit=new Set(pool.filter(r=>vnRd("pts",r.pts)>=c).map(r=>r.n));hit.add(Lg[0]);
  return {cut:c,leg:Lg,circles:[{inn:new Set([W.n])},{inn:hit},{inn:new Set([Lg[0]])}]};}
/* ---- END VN ENGINE ---- */

// ---------------------------------------------------------------- app data
const VN_ABBR={GS:"GSW",NO:"NOP",NY:"NYK",SA:"SAS",UTAH:"UTA",WSH:"WAS"};
const vnCol=t=>{const a=VN_ABBR[t]||t,x=typeof NBACOL!=="undefined"&&NBACOL.find(c=>c[0]===a);return x?x[2]:"#64748b";};
let VN_HQ=false;
function vnHist(){if(typeof HDATA==="undefined"||HDATA[HNOW]||VN_HQ)return;VN_HQ=true;try{histNow().then(()=>{if(nav==="analytics"&&SUB.analytics==="venn")renderRosters();});}catch(e){}}
// every player with season box scores: per-game line plus turnovers and +/- from the box-score history
function vnAll(minG){vnHist();const out=[];
  for(const p of Object.values(DIR)){const a=p.ss;if(!a||!a[11]||a[11]<minG)continue;const g=a[11],H=typeof shOf==="function"?shOf(p.n):null,P=typeof pcxPm==="function"?pcxPm(p.n):null;
    out.push({n:p.n,t:p.t,T:ownerNow(p.n),g,srk:p.srk||null,pts:a[K.PTS]/g,reb:a[K.REB]/g,ast:a[K.AST]/g,stl:a[K.STL]/g,blk:a[K.BLK]/g,tpm:a[K.TPM]/g,
      fgm:a[K.FGM]/g,fga:a[K.FGA]/g,ftm:a[K.FTM]/g,fta:a[K.FTA]/g,to:H&&H.g?H.to/H.g:null,pm:P&&P.g?P.s/P.g:null});}
  return out;}

// ---------------------------------------------------------------- settings (this device only)
const VN_PRE={
  win:{l:"Who wins you games",title:"Who wins you games?",c:[["Efficient scoring",["pts","ts"]],["Playmaking",["ast"]],["Defense & rebounding",["reb","stl","blk"]]],n:25},
  cats:{l:"Our 8 categories",title:"Our 8 categories",c:[["Scoring",["pts","tpm"]],["Shooting",["fgp","ftp"]],["Stuffs the sheet",["reb","ast","stl","blk"]]],n:25},
  big:{l:"Big men",title:"Best big men",c:[["Boards",["reb"]],["Rim protection",["blk"]],["Finishing",["fgp"]]],n:20},
  grd:{l:"Guards",title:"Best guards",c:[["Shooting",["tpm","ftp"]],["Playmaking",["ast"]],["Pickpockets",["stl"]]],n:20},
  new:{l:"Start from scratch",title:"My Venn",c:[["Circle 1",["pts"]],["Circle 2",["reb"]],["Circle 3",["ast"]]],n:25}};
const vnPreset=k=>{const P=VN_PRE[k]||VN_PRE.win;return {pre:k,title:P.title,c:P.c.map(([name,s])=>({name,s:s.slice(),cut:{m:"top",v:P.n}})),n:P.n};};
const VN_DEF=()=>({mode:"real",pool:"rost",ta:0,tb:0,minG:10,real:vnPreset("win"),par:{t:"rig",p:"Draymond Green",w:"Jayson Tatum",lg:"Kobe Bryant",txt:{},ex:[],key:""},open:0});
let VN=(()=>{try{const s=JSON.parse(localStorage.getItem("dfVenn")||"null");if(s&&s.real&&s.par)return Object.assign(VN_DEF(),s);}catch(e){}return VN_DEF();})();
const vnSave=()=>{try{localStorage.setItem("dfVenn",JSON.stringify(VN));}catch(e){}};

// ---------------------------------------------------------------- chart layout
// chart box is 100 wide by 112 tall (percent units). Circles: left, right, bottom.
const VN_G={A:[36,43],B:[64,43],C:[50,67.2],r:32,tag:[50,38.2]};
const vnIn=(x,y,c)=>Math.hypot(x-c[0],y-c[1])<VN_G.r;
const vnBitsAt=(x,y)=>(vnIn(x,y,VN_G.A)?1:0)|(vnIn(x,y,VN_G.B)?2:0)|(vnIn(x,y,VN_G.C)?4:0);
const vnMargin=(x,y)=>Math.min(...[VN_G.A,VN_G.B,VN_G.C].map(c=>Math.abs(VN_G.r-Math.hypot(x-c[0],y-c[1]))));
// chip spots for every region for one chip size (no two chips overlapping, the "All 3" tag kept clear).
// Chip sizes are in chart units (1 unit = 1% of the chart's width), so a bigger chart fits more players.
// Each region tries a few packing orders and keeps the one that fits the most chips.
const VN_SLOTC={};
// the top circles' names sit just above the circles (lh = a name's height in chart units)
const vnLabY=lh=>Math.max(.5,10.6-lh);
function vnSlots(cw,ch,pw,ph,lh){lh=lh||6;const key=[cw,ch,pw,ph,lh].map(v=>v.toFixed(2)).join();if(VN_SLOTC[key])return VN_SLOTC[key];
  // the circle names sit above the top circles and under the bottom one: keep chips off them
  const S={},taken=[[VN_G.tag[0],VN_G.tag[1],Math.max(8,cw*.8),Math.max(2.4,ch*.22)],[25,vnLabY(lh)+lh/2,46,lh],[75,vnLabY(lh)+lh/2,46,lh],[50,100+lh/2,60,lh]],st=cw<9?.4:.5;
  const free=(x,y,T)=>T.every(([a,b,w,h])=>Math.abs(x-a)>=(cw+w)/2||Math.abs(y-b)>=(ch+h)/2);
  const pts={};for(let y=10;y<=101;y+=st)for(let x=2;x<=98;x+=st){const b=vnBitsAt(x,y);if(b)(pts[b]=pts[b]||[]).push([x,y,vnMargin(x,y)]);}
  const cx={1:-1,2:1,4:0,3:0,5:-1,6:1,7:0};
  // the chart is symmetric: right-side regions mirror the left ones
  const CAP={7:9,3:9,5:9,1:18,4:18},MIR={5:6,1:2};
  [7,3,5,1,4].forEach(b=>{const all=pts[b]||[],e=(all.slice().sort((p,q)=>q[2]-p[2])[0]||[50,50]).slice(0,2);let best=[];
    [ch*.42,ch*.34,ch*.27].forEach(mg=>{const P=all.filter(p=>p[2]>=mg&&p[0]-cw/2>=0&&p[0]+cw/2<=100);
      const orders=[P.slice().sort((p,q)=>q[2]-p[2]||p[1]-q[1]||p[0]-q[0]),P.slice().sort((p,q)=>p[1]-q[1]||p[0]*cx[b]-q[0]*cx[b]||p[0]-q[0]),P.slice().sort((p,q)=>q[1]-p[1]||p[0]-q[0]),P.slice().sort((p,q)=>p[0]-q[0]||p[1]-q[1])];
      const sym=b===7||b===3||b===4;
      orders.forEach(O=>{const T=taken.slice(),got=[],put=(x,y)=>{got.push([x,y]);T.push([x,y,cw,ch]);};
        for(const [x,y] of O){if(got.length>=CAP[b])break;if(sym&&x>50)continue;if(!free(x,y,T))continue;
          if(!sym||x===50){put(x,y);continue;}
          if(got.length+2>CAP[b]||!free(100-x,y,T.concat([[x,y,cw,ch]])))continue;put(x,y);put(100-x,y);}
        if(got.length>best.length)best=got;});});
    best=best.slice(0,CAP[b]);best.forEach(([x,y])=>taken.push([x,y,cw,ch]));S[b]=best.sort((p,q)=>vnMargin(q[0],q[1])-vnMargin(p[0],p[1])||p[1]-q[1]||p[0]-q[0]);S[b].e=e;
    const m=MIR[b];if(m){S[m]=best.map(([x,y])=>[100-x,y]).filter(([x,y])=>free(x,y,taken));S[m].forEach(([x,y])=>taken.push([x,y,cw,ch]));S[m].e=[100-e[0],e[1]];}});
  // a spot for the "+N" pill (smaller than a chip) in every region
  const freeP=(x,y)=>taken.every(([a,b,w,h])=>Math.abs(x-a)>=(pw+w)/2||Math.abs(y-b)>=(ph+h)/2);
  // next to the region's last chip, so it reads as part of that region
  [7,3,5,6,1,2,4].forEach(b=>{const l=S[b][S[b].length-1]||S[b].e,d=p=>Math.hypot(p[0]-l[0],p[1]-l[1]),P=(pts[b]||[]).filter(p=>p[2]>=ph*.33).sort((p,q)=>d(p)-d(q));const f=P.find(([x,y])=>freeP(x,y));if(f){S[b].m=[f[0],f[1]];taken.push([f[0],f[1],pw,ph]);}});
  return (VN_SLOTC[key]=S);}
// chip size in px for a chart width (smaller chips on phones), and the slots that go with it
function vnSize(W){const c=W<500?{w:52,h:47,ph:30,fs:10.5}:W<760?{w:62,h:55,ph:36,fs:11.5}:{w:70,h:62,ph:42,fs:12.5};
  const lh=Math.min(40,Math.max(30,W*.065))/W*100;return Object.assign(c,{W,lh,S:vnSlots(c.w/W*100,c.h/W*100,30/W*100,20/W*100,lh)});}
// how wide the chart can be: the panel's width (phones bleed to the edges); on computers no taller than the window
let VN_W=0;
function vnWidth(){const el=document.querySelector(".vn"),cs=el&&getComputedStyle(el),phone=innerWidth<600;
  let w=el?el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight):Math.min(innerWidth,1200)-40;if(phone)w+=16;
  if(!phone)w=Math.min(w,(innerHeight-24)/1.12);return Math.max(280,Math.min(1000,Math.round(w/10)*10));}
const VN_RN={1:"A",2:"B",4:"C",3:"AB",5:"AC",6:"BC",7:"ABC"};
const vnShort=n=>{const l=typeof dashLast==="function"?dashLast(n):n.split(" ").pop();if(l.length<=10)return l;const f=n.split(" ")[0];return f.length<=10?f:l.slice(0,9)+".";};
const vnIni=n=>n.replace(/[^A-Za-z ]/g,"").split(/\s+/).filter(w=>!/^(Jr|Sr|II|III|IV)$/.test(w)).map(w=>w[0]).join("").slice(0,2).toUpperCase();
function vnShotUrl(n){if(n==="Kobe Bryant"||VN_LEG.some(x=>x[0]===n)){const x=VN_LEG.find(l=>l[0]===n);return x&&x[3]?`https://a.espncdn.com/combiner/i?img=/i/headshots/nba/players/full/${x[3]}.png&w=140&h=102&scale=crop&cquality=60`:"";}
  return typeof arpShot==="function"?arpShot(n):"";}
function vnFace(n,t,big){const sh=vnShotUrl(n);return `<span class="vn-ph${big?" big":""}" style="--tc:${vnCol(t)}"><i>${esc(vnIni(n))}</i>${sh?`<img alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(sh)}">`:""}</span>`;}
// the chart: circles, chips (photo + short name), "+N" and the empty-region text
function vnChart(V){requestAnimationFrame(()=>{if(typeof vnFit==="function")vnFit();});const Z=vnSize(VN_W=vnWidth()),SL=Z.S;V.SL=SL;const g=VN_G,col=["#f97316","#3b82f6","#22c55e"],cs=[g.A,g.B,g.C];
  const svg=`<svg class="vn-svg" viewBox="0 0 100 112" preserveAspectRatio="none" aria-hidden="true">${cs.map((c,i)=>`<circle cx="${c[0]}" cy="${c[1]}" r="${g.r}" fill="${col[i]}" fill-opacity=".13" stroke="${col[i]}" stroke-width=".5"/>`).join("")}</svg>`;
  const ly=vnLabY(Z.lh),lab=[[2,ly,"l"],[52,ly,"r"],[20,100,"c"]].map(([x,y,cl],i)=>`<button class="vn-cl vn-cl${cl}" data-vn="reg:${1<<i}" style="left:${x}%;top:${y/1.12}%;--c:${col[i]}"><b>${esc(V.names[i])}</b>${V.cuts&&V.cuts[i]?`<small>${esc(V.cuts[i])}</small>`:""}</button>`).join("");
  let chips="";const pos=(x,y)=>`left:${x}%;top:${y/1.12}%`;
  for(let b=1;b<8;b++){const L=V.R[b]||[],S=SL[b];
    if(!L.length){const t=(V.empty&&V.empty[b])||"No one",[x,y]=S.e;chips+=`<button class="vn-none${t.length>14?" long":""}" data-vn="reg:${b}" style="${pos(x,y)}">${esc(t)}</button>`;continue;}
    const cap=S.length,show=L.length>cap?(S.m?cap:cap-1):L.length;
    L.slice(0,show).forEach((r,i)=>{const [x,y]=S[i],rg=V.ring?V.ring(r):"";chips+=`<button class="vn-chip${rg?" "+rg:""}" data-vn="p:${esc(r.n)}" style="${pos(x,y)}" title="${esc(r.n)}">${vnFace(r.n,r.t)}<span class="vn-nm">${esc(vnShort(r.n))}</span></button>`;});
    if(L.length>cap){const [x,y]=S.m||S[cap-1];chips+=`<button class="vn-more" data-vn="reg:${b}" style="${pos(x,y)}" aria-label="${L.length-show} more">+${L.length-show}</button>`;}}
  const all=(V.R[7]||[]).length?`<span class="vn-all" style="${pos(VN_G.tag[0],VN_G.tag[1])}">All 3</span>`:"";
  return `<div class="vn-box" data-vn-box data-w="${Z.W}" style="width:${Z.W}px;--cw:${(Z.w/Z.W*100).toFixed(2)}%;--ph:${Z.ph}px;--fs:${Z.fs}px">${svg}${all}${lab}${chips}${V.tag?`<span class="vn-tag">cherrypicked</span>`:""}</div>`;}

// ---------------------------------------------------------------- what the screen shows
function vnPool(all){const me=myTeamNum()||(TEAMS[cur]?cur:0),k=VN.pool;
  if(k==="two"&&(!VN.tb||VN.tb===(VN.ta||me)))VN.tb=L.teams.map(t=>tnum(t.id)).find(T=>TEAMS[T]&&T!==(VN.ta||me))||0;
  if(k==="all")return all;if(k==="mine")return all.filter(r=>me&&r.T===me);
  if(k==="team")return all.filter(r=>r.T===(VN.ta||me));if(k==="two")return all.filter(r=>r.T&&(r.T===(VN.ta||me)||r.T===VN.tb));
  return all.filter(r=>r.T>0);}
function vnPoolTxt(n){const tn=T=>TEAMS[T]?TEAMS[T].name:"?",me=myTeamNum()||(TEAMS[cur]?cur:0);
  const w={rost:"rostered players",all:"rostered players + free agents",mine:"players on "+tn(me),team:"players on "+tn(VN.ta||me),two:`players on ${tn(VN.ta||me)} and ${tn(VN.tb)}`}[VN.pool]||"players";
  return `${n} ${w} · ${VN.minG}+ games`;}
const vnRing=(r)=>{const me=myTeamNum();if(VN.pool==="two")return r.T===(VN.ta||me||cur)?"ta":r.T===VN.tb?"tb":"";return me&&r.T===me?"mine":"";};
function vnCutTxt(c){const st=c.s.map(k=>VN_ST[k].l).join(" + ");if(c.cut.m==="top")return `Top ${c.cut.v} · ${st}`;
  if(c.s.length===1){const k=c.s[0],v=vnFmt(k,vnRd(k,vnCutV(k,c.cut.v)));return c.cut.m==="max"?`${v} ${VN_ST[k].u||VN_ST[k].l} or less`:`${v}+ ${VN_ST[k].u||VN_ST[k].l}`;}
  return `${st} score ${c.cut.m==="max"?"≤":"≥"} ${(+c.cut.v).toFixed(1)}`;}
let VN_LAST=null;
function vennView(){
  if(!L||!Object.keys(TEAMS).length)return `<section class="panel emptyst"><h2>No data yet</h2><p>Venn fills in once rosters and box scores exist.</p></section>`;
  const all=vnAll(VN.minG),base=all.filter(r=>r.T>0),pool=vnPool(all),par=VN.mode==="par";
  const sw=`<div class="tabs sm vn-mode" role="group" aria-label="Venn mode"><button data-vn="mode:real" aria-selected="${!par}">Real</button><button data-vn="mode:par" aria-selected="${par}">Parody</button></div>`;
  const body=par?vnParView(all,pool):vnRealView(pool,base);
  return `<section class="panel vn">${sw}${body}</section>`;}
function vnPoolCtl(){const ids=L.teams.map(t=>tnum(t.id)).filter(T=>TEAMS[T]),me=myTeamNum()||(TEAMS[cur]?cur:ids[0]);
  const opt=(v,l)=>`<option value="${v}"${VN.pool===v?" selected":""}>${l}</option>`,tsel=(k,v)=>`<select data-vni="${k}" aria-label="Team">${ids.map(T=>`<option value="${T}"${T===v?" selected":""}>${esc(TEAMS[T].name)}</option>`).join("")}</select>`;
  return `<div class="vn-pool"><label>Players <select data-vni="pool">${opt("rost","All rostered")}${me?opt("mine","My team"):""}${opt("team","One team")}${opt("two","Two teams")}${opt("all","Rostered + free agents")}</select></label>
    ${VN.pool==="team"||VN.pool==="two"?tsel("ta",VN.ta||me):""}${VN.pool==="two"?`<span class="muted">vs</span>${tsel("tb",VN.tb||ids.find(T=>T!==(VN.ta||me)))}`:""}
    <label>Min games <input type="number" inputmode="numeric" min="1" max="82" data-vni="minG" value="${VN.minG}"></label></div>`;}
function vnRealView(pool,base){const S=VN.real;
  const X=vnReal(pool,base,S.c);VN_LAST={kind:"real",pool,X,R:X.R,title:S.title,names:S.c.map(c=>c.name),cuts:S.c.map(vnCutTxt)};
  const CV={names:VN_LAST.names,cuts:VN_LAST.cuts,R:X.R,ring:vnRing},chart=vnChart(CV);VN_LAST.SL=CV.SL;
  const two=VN.pool==="two"?`<p class="vn-key"><i class="ta"></i>${esc(TEAMS[VN.ta||myTeamNum()||cur]?.name||"")} <i class="tb"></i>${esc(TEAMS[VN.tb]?.name||"")}</p>`:myTeamNum()?`<p class="vn-key"><i class="mine"></i>Your players</p>`:"";
  const usesH=S.c.some(c=>c.s.some(k=>k==="to"||k==="ato"||k==="pm"));
  const note=`<p class="anote">Season per-game stats from the app's box scores. Each circle ranks the players shown on its stats; with more than one stat, their z-scores are added. z-scores are measured against all ${base.length} rostered players with ${VN.minG}+ games, even when fewer players are shown. FG%, FT% and TS% count by attempts: TS% is points above average efficiency (PTS − 2 × average TS% × (FGA + 0.44 × FTA), average TS% ${(X.cx.ts*100).toFixed(1)}%). TO counts against a player. ${usesH?"TO, AST/TO and +/- come from the box-score history and fill in once it loads. ":""}Not included: on/off numbers (how the team does with him off the court), which no free feed has.</p>`;
  return `<div class="vn-hd"><h2 class="vn-title">${esc(S.title)}</h2><p class="muted vn-sub">${esc(vnPoolTxt(pool.length))} · ${esc(vnDate())}</p></div>${chart}${two}
    <div class="vn-acts"><button class="btn sm" data-vn="cust" aria-expanded="${!!VN.open}">Customize</button><button class="btn sm ghost" data-vn="share">Share</button><button class="btn sm ghost" data-vn="reset">Reset</button></div>
    ${VN.open?vnCustom():""}${note}`;}
const vnDate=()=>{try{return new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});}catch(e){return "";}};
function vnCustom(){const S=VN.real,pre=Object.entries(VN_PRE).map(([k,p])=>`<option value="${k}"${S.pre===k?" selected":""}>${esc(p.l)}</option>`).join("")+(S.pre==="custom"?`<option value="custom" selected>Custom</option>`:"");
  const allTop=S.c.every(c=>c.cut.m==="top"&&c.cut.v===S.c[0].cut.v);
  return `<div class="vn-cust">${vnPoolCtl()}
    <label class="vn-row">Preset <select data-vni="pre">${pre}</select></label>
    <label class="vn-row">Title <input type="text" maxlength="60" data-vni="title" value="${esc(S.title)}"></label>
    <label class="vn-row">Top N for every circle <input type="range" min="5" max="50" step="1" data-vni="n" value="${allTop?S.c[0].cut.v:S.n}"><b>${allTop?S.c[0].cut.v:"mixed"}</b></label>
    ${S.c.map((c,i)=>`<fieldset class="vn-cc" style="--c:${["#f97316","#3b82f6","#22c55e"][i]}"><legend>Circle ${i+1}</legend>
      <label class="vn-row">Name <input type="text" maxlength="40" data-vni="cn:${i}" value="${esc(c.name)}"></label>
      <div class="vn-stats" role="group" aria-label="Stats (1 to 4)">${VN_KEYS.map(k=>`<button class="vn-st" data-vn="st:${i}:${k}" aria-pressed="${c.s.includes(k)}"${!c.s.includes(k)&&c.s.length>=4?" disabled":""}>${VN_ST[k].l}</button>`).join("")}</div>
      <div class="vn-row"><select data-vni="cm:${i}" aria-label="Cutoff"><option value="top"${c.cut.m==="top"?" selected":""}>Top</option><option value="min"${c.cut.m==="min"?" selected":""}>At least</option><option value="max"${c.cut.m==="max"?" selected":""}>At most</option></select>
        <input type="number" step="${c.cut.m==="top"?1:.1}" data-vni="cv:${i}" value="${c.cut.v}" aria-label="Cutoff value"><small class="muted">${c.cut.m==="top"?"players (5–50)":c.s.length===1?(VN_ST[c.s[0]].p?"percent, e.g. 60":"per game"):"combined z-score"}</small></div></fieldset>`).join("")}</div>`;}

// ---- parody ----
const vnFirstPool=(all,pool,n)=>pool.some(r=>r.n===n)?pool:(all.find(r=>r.n===n)?[...pool,all.find(r=>r.n===n)]:pool);
const vnTx=(k,d)=>{const t=VN.par.txt[VN.par.t+":"+k];return t!=null&&t!==""?t:d;};
function vnParView(all,pool0){const P=VN.par,list=all.slice().sort((a,b)=>a.n<b.n?-1:1);
  if(!list.some(r=>r.n===P.p)&&list.length)P.p=(list.find(r=>/Draymond/.test(r.n))||list.slice().sort((a,b)=>(a.srk||999)-(b.srk||999))[0]).n;
  const dl=`<datalist id="vnPl">${list.map(r=>`<option value="${esc(r.n)}">`).join("")}</datalist>`;
  const tabs=`<div class="tabs sm vn-ptabs" role="group" aria-label="Joke"><button data-vn="pt:rig" aria-selected="${P.t==="rig"}">Rig it for anyone</button><button data-vn="pt:is" aria-selected="${P.t==="is"}">Is [player]</button><button data-vn="pt:kobe" aria-selected="${P.t==="kobe"}">Thinks he's Kobe</button></div>`;
  let names,R,empty={},cap,title,cuts=null,sub,note,ctl,fell=false,pool;
  const reg=(sets,rows)=>vnRegions(rows,sets,(r,i)=>-(r.pts||0));
  if(P.t==="kobe"){pool=vnFirstPool(all,pool0,P.w);const lg=VN_LEG.find(x=>x[0]===P.lg)||VN_LEG[0],X=vnKobe(pool,P.w,lg[0]);
    const wl=dashLast(P.w),ll=lg[0].split(" ").pop(),ln=lg[0].split(" ")[0];
    ctl=`<div class="vn-pick"><label>Wannabe <input list="vnPl" data-vni="pw" value="${esc(P.w)}" autocomplete="off"></label><label>Legend <select data-vni="plg">${VN_LEG.map(x=>`<option${x[0]===lg[0]?" selected":""}>${esc(x[0])}</option>`).join("")}</select></label></div>`;
    title=vnTx("title",`Thinks he's ${ln}`);
    if(!X){R={};for(let b=1;b<8;b++)R[b]=[];names=["","",""];cap=`${P.w} has no games yet.`;}
    else{const legRow={n:lg[0],t:lg[2],pts:lg[1],leg:1},rows=[...pool,legRow];R=reg(X.circles.map(c=>c.inn),rows);
      const ct=`${X.cut.toFixed(1).replace(/\.0$/,"")}+ PPG`;names=[vnTx("c0",`Thinks he's ${ln}`),vnTx("c1",ct),vnTx("c2",`Is ${ln}`)];
      empty={1:vnTx("e1","Everyone who has ever thrown paper in a trash can"),7:vnTx("e7",`No one (sorry, ${P.w.split(" ")[0]})`)};
      cap=vnTx("cap",`${wl} is just one circle away.`);
      note=`${lg[0]}: ${lg[1].toFixed(1)} career PPG. ${P.w}: ${pool.find(r=>r.n===P.w).pts.toFixed(1)} PPG this season. The ${ct} circle is every player shown at ${ct} this season, plus ${ln}'s career. The joke circles are jokes; every number is real.`;}
    sub=vnPoolTxt(pool0.length);}
  else{pool=vnFirstPool(all,pool0,P.p);
    ctl=`<div class="vn-pick"><label>Player <input list="vnPl" data-vni="pp" value="${esc(P.p)}" autocomplete="off"></label>${P.t==="rig"?`<button class="btn sm" data-vn="again">🎲 Rig it again</button>`:""}</div>`;
    let X=null;if(P.t==="rig"){X=vnRig(pool,P.p,{want:P.key});if(X&&!vnRigOk(pool,P.p,X))X=null;if(X)P.key=X.key;else fell=true;}
    if(X){names=X.circles.map((c,i)=>vnTx("c"+i,c.name));R=reg(X.circles.map(c=>c.inn),pool);title=vnTx("title","Cherrypicked");}
    else{const I=vnIs(pool,P.p);if(I){names=I.circles.map((c,i)=>vnTx((P.t==="rig"?"f":"")+"c"+i,c.name));R=reg(I.circles.map(c=>c.inn),pool);}else{R={};for(let b=1;b<8;b++)R[b]=[];names=["","",""];}
      title=vnTx("title","Cherrypicked");}
    cap=vnTx("cap",`${P.p} is the only player to do all 3.`);
    note=fell?`No set of three true cutoffs leaves only ${P.p} in the middle, so this is the "Is ${P.p}" version. `:P.t==="rig"?`Every cutoff is ${dashLast(P.p)}'s own number, and every circle is true at the rounded numbers shown. That's the joke. `:"";
    note+=`Season per-game stats.`;sub=vnPoolTxt(pool.length);}
  VN_LAST={kind:"par",pool,title,names,cuts,cap,R,empty,tag:1};
  const ed=`<details class="vn-ed"><summary>Edit text</summary>
    <label class="vn-row">Title <input type="text" maxlength="60" data-vni="tx:title" value="${esc(title)}"></label>
    ${names.map((n,i)=>`<label class="vn-row">Circle ${i+1} <input type="text" maxlength="60" data-vni="tx:${P.t==="rig"&&fell?"f":""}c${i}" value="${esc(n)}"></label>`).join("")}
    ${P.t==="kobe"?`<label class="vn-row">Middle <input type="text" maxlength="80" data-vni="tx:e7" value="${esc(empty[7]||"")}"></label><label class="vn-row">Left only <input type="text" maxlength="80" data-vni="tx:e1" value="${esc(empty[1]||"")}"></label>`:""}
    <label class="vn-row">Caption <input type="text" maxlength="100" data-vni="tx:cap" value="${esc(cap)}"></label>
    <small class="muted">Only the words change. Who lands in each circle always comes from the real numbers.</small></details>`;
  return `${tabs}${dl}${ctl}<div class="vn-hd"><h2 class="vn-title">${esc(title)}</h2><p class="muted vn-sub">${esc(sub)} · ${esc(vnDate())}</p></div>
    ${(()=>{const CV={names,cuts,R,empty,tag:1,ring:vnRing},h=vnChart(CV);VN_LAST.SL=CV.SL;return h;})()}<p class="vn-cap">${esc(cap)}</p>
    <div class="vn-acts"><button class="btn sm ghost" data-vn="share">Share</button><button class="btn sm ghost" data-vn="reset">Reset</button></div>${ed}${vnPoolCtl()}<p class="anote">${esc(note||"")}</p>`;}

// ---------------------------------------------------------------- tap a player / a region
function vnPlayerSheet(n){const X=VN_LAST;if(!X)return;const r=(X.pool||[]).find(x=>x.n===n);
  if(!r){const lg=VN_LEG.find(x=>x[0]===n);if(lg)openSheet(n,`<div class="vn-ps">${vnFace(n,lg[2],1)}<div><b>${esc(n)}</b><small class="muted">${lg[1].toFixed(1)} career PPG</small></div></div>`);return;}
  const g=[["PTS",r.pts.toFixed(1)],["REB",r.reb.toFixed(1)],["AST",r.ast.toFixed(1)],["TS%",vnFmt("ts",vnRaw(r,"ts"))],["STL",r.stl.toFixed(1)],["BLK",r.blk.toFixed(1)]];
  let rows="";
  if(X.kind==="real")rows=X.X.C.map((C,i)=>{const c=VN.real.c[i],v=C.sc.get(n),rk=C.rank.get(n),one=c.s.length===1;
    const shown=v==null?"–":one?vnFmt(c.s[0],vnRaw(r,c.s[0]))+" "+(VN_ST[c.s[0]].u||VN_ST[c.s[0]].l):(v>0?"+":"")+v.toFixed(2);
    return `<li style="--c:${["#f97316","#3b82f6","#22c55e"][i]}"><span><i></i>${esc(c.name)}</span><span>${esc(shown)} · ${rk?`#${rk} of ${C.of}`:"no rank"} ${C.inn.has(n)?`<b class="ok">✓ in</b>`:`<span class="muted">out</span>`}</span></li>`;}).join("");
  else rows=X.names.map((nm,i)=>{const b=1<<i,inn=Object.keys(X.R).some(k=>(k&b)&&X.R[k].some(x=>x.n===n));return `<li style="--c:${["#f97316","#3b82f6","#22c55e"][i]}"><span><i></i>${esc(nm)}</span><span>${inn?`<b class="ok">✓ in</b>`:`<span class="muted">out</span>`}</span></li>`;}).join("");
  const own=r.T&&TEAMS[r.T]?TEAMS[r.T].name:"Free agent";
  openSheet(n,`<div class="vn-ps">${vnFace(n,r.t,1)}<div><b>${esc(n)}</b><small class="muted">${esc(r.t||"")} · ${esc(own)} · ${r.g} games</small></div></div>
    <div class="vn-g">${g.map(([l,v])=>`<div><b>${esc(v)}</b><small>${l}</small></div>`).join("")}</div><ul class="vn-rk">${rows}</ul>
    <div class="sheetacts"><button class="btn ghost" data-vn="card:${esc(n)}">Player card</button></div>`);}
function vnRegionSheet(b){const X=VN_LAST;if(!X)return;const ix=[0,1,2].filter(i=>b>>i&1),nm=b===7?"All 3":ix.map(i=>X.names[i]).join(" + ")+(ix.length===1?" only":"");
  const L=X.R[b]||[];
  openSheet(nm,L.length?`<ol class="vn-list">${L.map(r=>`<li><button data-vn="p:${esc(r.n)}" class="vn-li">${vnFace(r.n,r.t)}<span><b>${esc(r.n)}</b><small class="muted">${r.leg?`${r.pts.toFixed(1)} career PPG`:`${r.pts.toFixed(1)} PTS · ${r.reb.toFixed(1)} REB · ${r.ast.toFixed(1)} AST`}</small></span></button></li>`).join("")}</ol>`:`<p class="muted">${esc((X.empty&&X.empty[b])||"No one")}</p>`);}

// ---------------------------------------------------------------- share as an image
async function vnShare(){const X=VN_LAST;if(!X)return;const W=1080,S0=(W-120)/100,legH=X.names.length*(X.cuts?72:46),H=Math.round(180+90*S0+40+legH+(X.cap?80:0)+70),cv=document.createElement("canvas");cv.width=W;cv.height=H;const g=cv.getContext("2d");
  const dark=matchMedia&&(document.documentElement.dataset.theme==="dark"||(!document.documentElement.dataset.theme&&matchMedia("(prefers-color-scheme: dark)").matches));
  const bg=dark?"#0f141d":"#ffffff",ink=dark?"#e5e7eb":"#111827",mut=dark?"#9ca3af":"#6b7280",col=["#f97316","#3b82f6","#22c55e"],F="-apple-system,Segoe UI,Roboto,sans-serif";
  g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=ink;g.font=`800 56px ${F}`;g.fillText(X.title,60,100,W-120);
  g.fillStyle=mut;g.font=`500 28px ${F}`;g.fillText(`${vnPoolTxt(X.pool.length)} · ${vnDate()}`,60,148,W-120);
  const ox=60,oy=180,S=S0,px=x=>ox+x*S,py=y=>oy+(y-10)*S;
  [VN_G.A,VN_G.B,VN_G.C].forEach((c,i)=>{g.beginPath();g.arc(px(c[0]),py(c[1]),VN_G.r*S,0,7);g.fillStyle=col[i]+"22";g.fill();g.lineWidth=4;g.strokeStyle=col[i];g.stroke();});
  const imgs=new Map(),load=n=>new Promise(res=>{const u=vnShotUrl(n);if(!u)return res(null);const im=new Image();im.crossOrigin="anonymous";im.referrerPolicy="no-referrer";
    const t=setTimeout(()=>res(null),2500);im.onload=()=>{clearTimeout(t);res(im);};im.onerror=()=>{clearTimeout(t);res(null);};im.src=u;});
  const shown=[];for(let b=1;b<8;b++){const SL=VN_LAST.SL||vnSize(500).S,L=X.R[b]||[],cap=SL[b].length;L.slice(0,L.length>cap?(SL[b].m?cap:cap-1):L.length).forEach((r,i)=>shown.push([r,SL[b][i]]));}
  await Promise.all(shown.map(async([r])=>imgs.set(r.n,await load(r.n))));
  const SLc=VN_LAST.SL||vnSize(500).S,cwU=VN_W?(VN_W<500?52:VN_W<760?62:70)/VN_W*100:10.4,rad=Math.max(18,Math.min(34,cwU*S*.3)),fz=Math.round(rad*.68);
  const draw=photos=>{shown.forEach(([r,[x,y]])=>{const cx=px(x),cy=py(y)-rad*.35;g.save();g.beginPath();g.arc(cx,cy,rad,0,7);g.fillStyle=vnCol(r.t);g.fill();
      const im=photos&&imgs.get(r.n);if(im){g.clip();g.drawImage(im,cx-rad*1.37,cy-rad,rad*2.74,rad*2);}else{g.fillStyle="#fff";g.font=`800 ${fz}px ${F}`;g.textAlign="center";g.fillText(vnIni(r.n),cx,cy+fz*.36);}
      g.restore();const rg=vnRing(r);if(rg){g.beginPath();g.arc(cx,cy,rad+3,0,7);g.lineWidth=6;g.strokeStyle=rg==="tb"?"#ef4444":rg==="ta"?"#6366f1":"#facc15";g.stroke();}
      g.fillStyle=ink;g.font=`700 ${fz}px ${F}`;g.textAlign="center";g.fillText(vnShort(r.n),cx,cy+rad+fz+2,S*cwU);g.textAlign="left";});
    for(let b=1;b<8;b++){const L=X.R[b]||[],S2=SLc[b];g.textAlign="center";
      if(!L.length){g.fillStyle=mut;g.font=`italic 500 20px ${F}`;const t=(X.empty&&X.empty[b])||"No one",[x,y]=S2.e;vnWrap(g,t,px(x),py(y),S*22,24);}
      else if(L.length>S2.length){const [x,y]=S2.m||S2[S2.length-1];g.fillStyle=mut;g.font=`800 30px ${F}`;g.fillText(`+${L.length-(S2.m?S2.length:S2.length-1)}`,px(x),py(y)+10);}g.textAlign="left";}
    if((X.R[7]||[]).length){g.fillStyle=mut;g.font=`800 18px ${F}`;g.textAlign="center";g.fillText("ALL 3",px(VN_G.tag[0]),py(VN_G.tag[1])+6);g.textAlign="left";}};
  draw(true);
  let y=py(100)+50;X.names.forEach((n,i)=>{g.fillStyle=col[i];g.fillRect(60,y-22,26,26);g.fillStyle=ink;g.font=`700 28px ${F}`;g.fillText(n,100,y,W-160);
    if(X.cuts&&X.cuts[i]){g.fillStyle=mut;g.font=`500 22px ${F}`;g.fillText(X.cuts[i],100,y+28,W-160);y+=26;}y+=44;});
  if(X.cap){g.fillStyle=ink;g.font=`800 32px ${F}`;g.textAlign="center";g.fillText(X.cap,W/2,y+30,W-120);g.textAlign="left";}
  g.fillStyle=mut;g.font=`600 22px ${F}`;g.fillText("Fantasy Ballerz",60,H-30);if(X.tag){g.font=`italic 800 26px ${F}`;g.textAlign="right";g.fillText("cherrypicked",W-50,H-30);g.textAlign="left";}
  let blob=null;try{blob=await new Promise(r=>cv.toBlob(r,"image/png"));}catch(e){blob=null;}
  if(!blob){g.fillStyle=bg;g.fillRect(0,0,W,H);/* photos without permission taint the canvas: redraw with initials */draw(false);try{blob=await new Promise(r=>cv.toBlob(r,"image/png"));}catch(e){}}
  if(!blob)return toast("Couldn't make the image.");
  const f=new File([blob],"venn.png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:X.title});return;}catch(e){if(e&&e.name==="AbortError")return;}}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="venn.png";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000);}
function vnWrap(g,t,x,y,w,lh){const ws=t.split(" "),ls=[];let l="";ws.forEach(s=>{const n=l?l+" "+s:s;if(g.measureText(n).width>w&&l){ls.push(l);l=s;}else l=n;});ls.push(l);
  ls.forEach((s,i)=>g.fillText(s,x,y+(i-(ls.length-1)/2)*lh+6));}

// ---------------------------------------------------------------- events
{const _av=analyticsView;analyticsView=function(){return SUB.analytics==="venn"?vennView():_av.apply(this,arguments);};}
const vnRedraw=()=>{vnSave();renderRosters();};
document.addEventListener("click",e=>{const b=e.target.closest("[data-vn]");
  if(!b){const box=e.target.closest("[data-vn-box]");if(box&&!e.target.closest("button")){const r=box.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*112,bt=vnBitsAt(x,y);if(bt)vnRegionSheet(bt);}return;}
  e.preventDefault();e.stopPropagation();const v=b.dataset.vn,S=VN.real;
  if(v.startsWith("mode:")){VN.mode=v.slice(5);return vnRedraw();}
  if(v.startsWith("p:")){if(sheet().open)sheet().close();return vnPlayerSheet(v.slice(2));}
  if(v.startsWith("reg:"))return vnRegionSheet(+v.slice(4));
  if(v.startsWith("card:")){sheet().close();return playerCard(v.slice(5));}
  if(v==="cust"){VN.open=VN.open?0:1;return vnRedraw();}
  if(v==="share")return vnShare();
  if(v==="reset"){if(VN.mode==="par"){VN.par=VN_DEF().par;}else{const o=VN.open;VN=Object.assign(VN_DEF(),{open:o});}return vnRedraw();}
  if(v.startsWith("st:")){const [,i,k]=v.split(":"),c=S.c[+i],h=c.s.indexOf(k);if(h>=0){if(c.s.length>1)c.s.splice(h,1);}else if(c.s.length<4)c.s.push(k);
    if(c.cut.m!=="top")c.cut={m:"top",v:S.n};S.pre="custom";return vnRedraw();}
  if(v.startsWith("pt:")){VN.par.t=v.slice(3);VN.par.key="";return vnRedraw();}
  if(v==="again"){const X=VN_LAST;const pool=X&&X.pool||[];const R=vnRig(pool,VN.par.p,{ex:[VN.par.key,...(VN.par.ex||[])].filter(Boolean),again:1});
    if(R){VN.par.ex=[VN.par.key,...(VN.par.ex||[])].filter(Boolean).slice(0,6);VN.par.key=R.key;}
    else toast("That's the only rigged set for him.");return vnRedraw();}
},true);
document.addEventListener("change",e=>{const el=e.target.closest("[data-vni]");if(!el)return;const k=el.dataset.vni,v=el.value,S=VN.real;
  if(k==="pool")VN.pool=v;else if(k==="ta")VN.ta=+v;else if(k==="tb")VN.tb=+v;else if(k==="minG")VN.minG=Math.max(1,Math.min(82,Math.round(+v)||10));
  else if(k==="pre")VN.real=vnPreset(v);else if(k==="title"){S.title=v.slice(0,60);S.pre="custom";}
  else if(k==="n"){const n=Math.max(5,Math.min(50,Math.round(+v)));S.n=n;S.c.forEach(c=>c.cut={m:"top",v:n});}
  else if(k.startsWith("cn:")){S.c[+k.slice(3)].name=v.slice(0,40);S.pre="custom";}
  else if(k.startsWith("cm:")){const c=S.c[+k.slice(3)];if(v==="top")c.cut={m:"top",v:S.n};else{const X=VN_LAST&&VN_LAST.kind==="real"?VN_LAST.X.C[+k.slice(3)]:null;
      // start a min/max cutoff at the value of the last player in the circle now
      let st=0;if(X){const one=c.s.length===1,ins=(VN_LAST.pool||[]).filter(r=>X.inn.has(r.n)),vals=ins.map(r=>one?vnRaw(r,c.s[0]):X.sc.get(r.n)).filter(x=>x!=null);st=vals.length?(v==="max"?Math.max(...vals):Math.min(...vals)):0;}
      c.cut={m:v,v:c.s.length===1&&VN_ST[c.s[0]].p?+(st*100).toFixed(1):+(+st).toFixed(1)};}S.pre="custom";}
  else if(k.startsWith("cv:")){const c=S.c[+k.slice(3)],n=+v;if(!isFinite(n))return;c.cut.v=c.cut.m==="top"?Math.max(5,Math.min(50,Math.round(n))):n;S.pre="custom";}
  else if(k==="pp"||k==="pw"){const all=vnAll(1);const m=all.find(r=>r.n.toLowerCase()===v.trim().toLowerCase())||all.find(r=>r.n.toLowerCase().includes(v.trim().toLowerCase()));if(!m){toast("No player by that name with games this season.");return renderRosters();}
    if(k==="pp"){VN.par.p=m.n;VN.par.key="";VN.par.ex=[];}else VN.par.w=m.n;}
  else if(k==="plg")VN.par.lg=v;
  else if(k.startsWith("tx:")){VN.par.txt[VN.par.t+":"+k.slice(3)]=v.slice(0,100);}
  vnRedraw();});
document.addEventListener("input",e=>{const el=e.target.closest("[data-vni='n']");if(el&&el.nextElementSibling)el.nextElementSibling.textContent=el.value;});
document.addEventListener("error",e=>{const t=e.target;if(t&&t.tagName==="IMG"&&t.parentElement&&t.parentElement.classList.contains("vn-ph"))t.remove();},true);

{const s=document.createElement("style");s.textContent=`
.vn .vn-mode{margin:0 0 10px}.vn .vn-ptabs{margin:0 0 8px;flex-wrap:wrap}
.vn-hd{margin:2px 0 4px}.vn-title{margin:0;font-size:1.25rem;line-height:1.2}.vn-sub{margin:2px 0 0;font-size:.78rem}
.vn-box{position:relative;max-width:calc(100% + 16px);margin:6px auto 4px;aspect-ratio:100/112;container-type:inline-size;touch-action:manipulation;cursor:pointer}
.vn-svg{position:absolute;inset:0;width:100%;height:100%}
.vn-chip,.vn-more,.vn-none,.vn-cl,.vn-all{position:absolute;transform:translate(-50%,-50%);font:inherit;color:var(--ink);background:none;border:0;padding:0;margin:0}
.vn-chip{width:var(--cw,15%);display:flex;flex-direction:column;align-items:center;gap:1px;cursor:pointer}
.vn-ph{position:relative;display:inline-grid;place-items:center;width:var(--ph,34px);height:var(--ph,34px);flex:none;border-radius:50%;background:var(--tc,#64748b);overflow:hidden;box-shadow:0 0 0 1.5px var(--surface,#fff)}
.vn-ph.big{width:56px;height:56px;max-width:none;max-height:none}
.vn-ph>i{font-style:normal;font-weight:800;color:#fff;font-size:calc(var(--ph,34px)*.36)}.vn-ph.big>i{font-size:18px}
.vn-ph>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 12%;background:var(--tc,#64748b)}
.vn-chip.mine .vn-ph{box-shadow:0 0 0 2px var(--surface,#fff),0 0 0 4.5px #facc15}
.vn-chip.ta .vn-ph{box-shadow:0 0 0 2px var(--surface,#fff),0 0 0 4.5px #6366f1}.vn-chip.tb .vn-ph{box-shadow:0 0 0 2px var(--surface,#fff),0 0 0 4.5px #ef4444}
.vn-nm{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--fs,11px);font-weight:700;line-height:1.15}
.vn-more{width:30px;height:20px;line-height:1;display:grid;place-items:center;border-radius:99px;font-weight:800;font-size:11px;background:color-mix(in srgb,var(--ink) 10%,transparent);cursor:pointer}
.vn-none{font-style:italic;color:var(--muted);font-size:clamp(10px,2.3cqw,13px);max-width:20%;line-height:1.2;text-align:center;cursor:pointer}.vn-none.long{max-width:21%;font-size:clamp(9.5px,2.1cqw,12px)}
.vn-all{font-size:clamp(9px,2cqw,12px);font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);pointer-events:none}
.vn-cl{transform:none;width:46%;text-align:left;display:flex;flex-direction:column;line-height:1.2;cursor:pointer}.vn-clr{text-align:right;align-items:flex-end}.vn-clc{width:60%;align-items:center;text-align:center}
.vn-cl b{font-size:clamp(12px,3cqw,17px);color:var(--c)}.vn-cl small{font-size:clamp(10.5px,2.4cqw,13px);color:var(--muted)}
.vn-tag{position:absolute;right:0;bottom:0;font-style:italic;font-weight:800;font-size:clamp(11px,2.6cqw,15px);color:var(--muted);opacity:.85;letter-spacing:.02em}
.vn-key{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:.76rem;color:var(--muted);margin:2px 0}.vn-key i{width:12px;height:12px;border-radius:50%;display:inline-block;border:3px solid #facc15}.vn-key i.ta{border-color:#6366f1}.vn-key i.tb{border-color:#ef4444;margin-left:8px}
.vn-acts{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.vn-acts .btn{min-height:40px}
.vn-cap{text-align:center;font-weight:800;font-size:1.02rem;margin:4px 0 6px}
.vn-pick{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin:4px 0 8px}.vn-pick label{display:flex;flex-direction:column;gap:2px;font-size:.74rem;color:var(--muted);flex:1;min-width:150px}
.vn-pick input,.vn-pick select,.vn-cust input[type=text],.vn-cust input[type=number],.vn-cust select,.vn-ed input,.vn-pool select,.vn-pool input{font:inherit;font-size:16px;padding:7px 9px;border-radius:10px;border:1px solid var(--line);background:var(--surface,transparent);color:var(--ink);min-height:40px}
.vn-pool{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0;font-size:.8rem}.vn-pool label{display:flex;gap:6px;align-items:center}.vn-pool input{width:72px}
.vn-cust{border-top:1px solid var(--line);padding-top:8px;display:flex;flex-direction:column;gap:8px}
.vn-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:.8rem}.vn-row input[type=text]{flex:1;min-width:160px}.vn-row input[type=number]{width:96px}.vn-row input[type=range]{flex:1;min-width:140px}
.vn-cc{border:1px solid var(--line);border-left:4px solid var(--c);border-radius:12px;padding:8px 10px;margin:0;display:flex;flex-direction:column;gap:6px}.vn-cc legend{font-weight:800;font-size:.78rem;color:var(--c);padding:0 4px}
.vn-stats{display:flex;flex-wrap:wrap;gap:5px}.vn-st{font:inherit;font-size:.76rem;font-weight:700;padding:6px 10px;min-height:34px;border-radius:99px;border:1px solid var(--line);background:none;color:var(--ink);cursor:pointer}
.vn-st[aria-pressed=true]{background:var(--c);border-color:var(--c);color:#fff}.vn-st:disabled{opacity:.4}
.vn-ed{margin:6px 0}.vn-ed summary{cursor:pointer;font-size:.8rem;color:var(--muted);min-height:32px;display:flex;align-items:center}.vn-ed .vn-row{margin:6px 0}
.vn-ps{display:flex;gap:12px;align-items:center}.vn-ps>div{display:flex;flex-direction:column}.vn-ps b{font-size:1.05rem}
.vn-g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:12px 0}.vn-g div{background:color-mix(in srgb,var(--ink) 6%,transparent);border-radius:10px;padding:8px;text-align:center}.vn-g b{display:block;font-size:1.05rem}.vn-g small{font-size:.7rem;color:var(--muted)}
.vn-rk{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:.82rem}.vn-rk li{display:flex;justify-content:space-between;gap:8px;align-items:center}.vn-rk li i{display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--c);margin-right:6px}.vn-rk .ok{color:var(--win)}
.vn-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}.vn-li{display:flex;gap:10px;align-items:center;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line);padding:6px 2px;font:inherit;color:var(--ink);cursor:pointer;min-height:44px}.vn-li span{display:flex;flex-direction:column}.vn-li small{font-size:.74rem}
@media (max-width:599px){.vn-box{margin-left:-8px;margin-right:-8px}}
`;document.head.appendChild(s);}
// redraw when the chart's room changes size (rotating a phone, resizing a window, opening the Duo)
// (also right after a draw: the first one guesses the width before the panel exists)
const vnFit=()=>{if(nav==="analytics"&&SUB.analytics==="venn"&&document.querySelector(".vn-box")&&Math.abs(vnWidth()-VN_W)>=20)renderRosters();};
{let t=0;addEventListener("resize",()=>{clearTimeout(t);t=setTimeout(vnFit,250);});}
