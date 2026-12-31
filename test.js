const E=require('./site/engine.js'),fs=require('fs'),assert=require('assert');const J=f=>JSON.parse(fs.readFileSync(__dirname+'/site/'+f+'.json','utf8'));
const B=J('bases'),M=J('mods'),C=J('bench');const COR=J('cor');E.init(M,{bench:C,cor:COR,eld:J('eld'),enc:J('enc'),ess:J('ess')});const by=Object.fromEntries(M.map(m=>[m.k,m]));
const mk=(n,l,inf=[],r=0,k)=>({b:B.find(x=>x.e===n),l,inf,r,m:[],k});const craft=(it,e)=>E.craft(it,C.find(b=>b.e===e&&b.c.includes(it.b.c)));
for(const m of M){if(m.n)for(const t in m.n){assert(by[m.n[t]],m.k);assert(E.isInf(m),'inf '+m.k);assert(by[m.n[t]].p===m.p)}if(m.u)assert(E.isInf(m),m.k)}
let ops={};const ids=Object.keys(E.orbs).filter(i=>!E.orbs[i].y&&!['vaal','awa','altar','frac'].includes(i)&&!E.orbs[i].sk&&!E.orbs[i].el&&!E.orbs[i].fl);
for(let k=0;k<9000;k++){const b=k%4?B[k%B.length]:B[B.length-1-k%3];const it={b,l:1+k%86,inf:Object.keys(b.f).slice(k%5,k%5+k%3),r:0,m:[],k:b.s&&b.s[k%b.s.length].t};const bs=C.filter(x=>x.c.includes(b.c));
 for(let i=0;i<30;i++){const id=ids[Math.floor(Math.random()*ids.length)],lk=E.metaOf(it),old=it.m.slice(),inf0=it.inf;const why=E.use(it,id);if(!why){ops[id]=(ops[id]||0)+1;
  if(id!=='divine'){if(lk.P)old.filter(x=>x.d.p).forEach(x=>assert(it.m.includes(x),'P '+id));if(lk.S)old.filter(x=>!x.d.p).forEach(x=>assert(it.m.includes(x),'S '+id))}
  if(id.startsWith('h_'))assert(it.m.some(x=>id==='h_influence_mod'?E.isInf(x.d):x.d.s.includes(id.slice(2))),id);
  if(id==='dom'){assert(it.m.length===old.length-1);assert(old.filter(x=>E.isInf(x.d)).length>=2)}
  if(id.startsWith('ex_')){assert(!inf0.length&&it.inf.length===1);assert(E.isInf(it.m[it.m.length-1].d),it.m[it.m.length-1].d.k)}}
  if(bs.length&&Math.random()<.4)E.craft(it,bs[Math.floor(Math.random()*bs.length)]);
  assert(E.count(it,1)<=E.cap(it)&&E.count(it,0)<=E.cap(it));const g=it.m.flatMap(x=>[...new Set(x.d.g)]);assert.equal(new Set(g).size,g.length);
  if(b.mx){const n=it.m.filter(x=>x.d.a.includes('has_affliction_notable'));assert(n.length<=b.mx&&n.filter(x=>!x.d.p).length<=1)}
  it.m.forEach(x=>assert(!/\(-?\d[\d.]*-/.test(E.text(x)+E.text(x,1)),E.text(x)))}}
console.log('random play ok',Object.values(ops).reduce((a,b)=>a+b),'never used:',ids.filter(i=>!ops[i]));
{const it=mk('Large Cluster Jewel',84,[],2,'affliction_minion_damage');const p=E.pool(it),s=p.out.filter(x=>x[0].p).reduce((a,x)=>a+x[1],0),q=p.out.filter(x=>!x[0].p).reduce((a,x)=>a+x[1],0),w=e=>p.out.find(x=>x[0].e.includes(e));console.log('cluster',s,q,w('35% increased Effect')[1],w('Minions have 3% increased Attack and Cast')[1]);
 const G=[w('35% increased Effect')[0],w('Minions have 3% increased Attack and Cast')[0]].map(m=>({f:E.family(m),l:m.l,p:m.p}));let a=0,n=60;for(let i=0;i<n;i++){const y={...it,r:0,m:[]};while(!E.done(y,G,true)){const id=E.autoStep(y,'alt',G,true);assert(id);if(id==='alt')a++}}console.log('35%+3速 平均改造石',a/n)}
// 使用者的 +2 幽魂鞋流程：兩後綴(T1混抗＋尊師詞綴) → 鎖後綴 → 花園召喚物 → 支配之玉
{let first=0,rounds=0,fail=0,blocked=0,N=4000,forced=0;const res=M.find(m=>m.d==='item'&&/^\+\(31-35\)% to Chaos Resistance$/.test(m.e));
 for(let i=0;i<N;i++){const it=mk('Titan Greaves',85,[],2);it.m=[{d:res,v:E.roll(res),c:0}];assert.equal(E.use(it,'ex_elder'),'');const i0=it.m[1].d;if(i0.p||/Spectre/.test(i0.e)){fail++;continue}
  assert.equal(craft(it,'Suffix Modifiers cannot be changed'),'');assert.equal(E.use(it,'h_minion'),'');assert(it.m.includes(it.m.find(x=>x.d===res)));if(it.m.some(x=>/Spectre/.test(x.d.e)))forced++;rounds++;
  const infs=it.m.filter(x=>E.isInf(x.d)).length;assert.equal(E.use(it,'dom'),'');if(it.m.some(x=>x.d.e==='+2 to Level of all Raise Spectre Gems')){first++;}}
 console.log('尊師石給前綴或直接幽魂(略過)',(fail/N).toFixed(2),'重鑄必出幽魂',forced/rounds,'支配之玉成功率',(first/rounds).toFixed(3))}
// 花園：換元素、加減詞綴
{const EL=['fire','cold','lightning'];let n=0;for(const m of M)if(m.q)for(const t in m.q.to){n++;const d=by[m.q.to[t]];assert(d&&d.p===m.p&&d.d===m.d);assert(d.s.includes(t)||new RegExp(t,'i').test(d.e),d.k)}
 const T=e=>M.find(m=>m.d==='item'&&m.e===e);const X=(d,c)=>({d,v:E.roll(d),c:c||0});
 const f=T('+(46-48)% to Fire Resistance'),c=T('+(46-48)% to Cold Resistance'),l=T('+(36-41)% to Lightning Resistance');
 let it=mk('Titan Greaves',85,['elder'],2);it.m=[X(f),X(l)];assert.equal(E.use(it,'s_r_fire_cold'),'');assert.equal(it.m[0].d,c);assert(+it.m[0].v[0]>=46);
 assert(E.use(it,'s_r_lightning_cold').includes('已經有同類'));assert(E.use(it,'s_r_fire_cold').includes('沒有可以換'));
 assert.equal(craft(it,'Suffix Modifiers cannot be changed'),'');assert(E.use(it,'s_r_cold_fire').includes('鎖住'));
 it=mk('Titan Greaves',85,[],2);assert.equal(craft(it,'+(29-35)% to Fire Resistance'),'');assert(E.use(it,'s_r_fire_cold').includes('工藝'));
 // maxroll 例子：鎖前綴＋不能骰攻擊＋可有 3 條工藝，加減物理 → 前綴保留，只掉 metamod
 for(let i=0;i<300;i++){it=mk('Onyx Amulet',85,[],2);const a=M.find(m=>m.e==='+1 to Level of all Skill Gems'&&m.d==='item'&&m.w.some(w=>w[0]==='amulet'&&w[1])),h=M.find(m=>m.y==='IncreasedLife'&&m.p&&m.d==='item');it.m=[X(a),X(h)];
  for(const e of['Can have up to 3 Crafted Modifiers','Prefixes Cannot'.length?'Prefix Modifiers cannot be changed':'','Cannot roll Attack Modifiers'])assert.equal(craft(it,e),'',e);
  assert.equal(E.use(it,'a_physical'),'');assert(it.m.some(x=>x.d===a)&&it.m.some(x=>x.d===h));assert.equal(it.m.filter(x=>x.c).length,2);const nw=it.m.find(x=>!x.c&&x.d!==a&&x.d!==h);assert(nw&&/Physical/.test(nw.d.e),nw&&nw.d.e);if(!i)console.log('maxroll +2 物理項鍊例子',nw.d.e)}
 it=mk('Titan Greaves',85,['elder'],2);assert(E.use(it,'a_life').includes('勢力'));console.log('swap pairs',n,'harvest ok')}
// 精髓、化石
{const ESS=J('ess'),FOS=J('fos').filter(f=>!f.h),art=J('art');const eT=n=>ESS.find(e=>e.e===n),fT=n=>FOS.find(f=>f.e===n+' Fossil');
 for(const m of M)if(m.q&&!m.o)for(const t in m.q.to)assert(!by[m.q.to[t]].o,m.k);
 let c=0;for(const e of ESS)for(const b of B){if(!e.m[b.c]||b.t==='Jewel'||b.t==='Flask')continue;if(c++%7)continue;const it={b,l:86,inf:[],r:0,m:[]};E.sel.ess=e;assert.equal(E.use(it,'ess'),'',e.e+b.e);assert(it.r===2&&it.m[0].d===by[e.m[b.c]]&&it.m.length>=4||it.m.length>=1);if(e.l)it.m.slice(1).forEach(x=>assert(x.d.l<=e.l));const w=E.use(it,'ess');assert.equal(!!w,e.r>0&&e.r<5);const g=it.m.flatMap(x=>[...new Set(x.d.g)]);assert.equal(new Set(g).size,g.length)}
 let it=mk('Titan Greaves',85,[],2);E.sel.ess=eT('Deafening Essence of Woe');craft(it,'Suffix Modifiers cannot be changed');assert(E.use(it,'ess').includes('鎖'));E.sel.fos=[fT('Pristine')];assert(E.use(it,'fos').includes('鎖'));
 const sh=(r,f)=>{const p=r.out.filter(x=>x[0].p===1),s=p.reduce((a,x)=>a+x[1],0);return p.filter(x=>f(x[0])).reduce((a,x)=>a+x[1],0)/s};
 const T=mk('Titan Greaves',85,[],2),life=m=>m.y==='IncreasedLife';console.log('最大生命 空白',(100*sh(E.pool(T),life)).toFixed(1),'原始化石',(100*sh(E.fossilPool(T),life)).toFixed(1));
 let hit=0,n=20000,lifeT=0;for(let i=0;i<n;i++){const y=mk('Titan Greaves',85,[],2);assert.equal(E.use(y,'fos'),'');assert(!y.m.some(x=>x.d.s.includes('defences')));if(y.m.some(x=>life(x.d)))lifeT++}console.log('原始化石 出生命',lifeT/n);
 for(let k=0;k<4000;k++){const b=B[k*37%B.length],y={b,l:85,inf:Object.keys(b.f).slice(0,k%3),r:2,m:[],k:b.s&&b.s[0].t};E.sel.fos=FOS.filter((f,i)=>i%5===k%5).slice(0,1+k%4);if(!E.use(y,'fos')){assert(E.count(y,1)<=E.cap(y)&&E.count(y,0)<=E.cap(y));for(const f of E.sel.fos)for(const[t,v]of f.q)if(!v)assert(!y.m.some(x=>x.d.s.includes(t)));assert(E.costOf('fos')[0][0].endsWith('混沌鑄新儀'))}}
 E.sel.fos=[fT('Hollow')];it=mk('Titan Greaves',85,[],2);assert.equal(E.use(it,'fos'),'');assert(it.m[0].d.e==='Has 1 Abyssal Socket');it=mk('Onyx Amulet',85,[],2);assert(E.use(it,'fos').includes('部位'));
 E.sel.fos=[fT('Faceted')];const gp=E.fossilPool(T).out.filter(x=>/Socketed (Strength|Dexterity|Intelligence) Gems/.test(x[0].e));console.log('雕琢化石 寶石詞綴',gp.map(x=>x[0].k+':'+x[1]).join());assert(!E.pool(T).out.some(x=>x[0].o));
 for(const id of Object.keys(E.orbs)){E.sel.ess=ESS[0];for(const[n]of E.costOf(id))assert((E.orbs[id].be?art.m:art.c)[n],'no icon '+n)}for(const b of C)for(const[n]of b.o)assert(art.c[n],n);for(const e of[...ESS,...FOS])assert(art.c[e.n],e.n);for(const b of B)assert(art.b[b.e],b.e);console.log('essence/fossil/icons ok',c)}

// 喚醒者之玉
{const inf=(it,k)=>{it.r=2;assert.equal(E.use(it,'ex_'+k),'');return it};let n=0,conf=0,cnt=[0,0,0,0,0,0,0];const KS=['shaper','elder','crusader','eyrie','basilisk','adjudicator'];
 const bs=B.filter(b=>Object.keys(b.f).length===6);
 for(let i=0;i<12000;i++){const b=bs[i*31%bs.length],b2=bs.filter(x=>x.c===b.c)[i%7]||b,a=KS[i%6],c=KS[(i%6+1+i%5)%6];
  const d=inf({b:b2,l:86,inf:[],r:2,m:[]},a),it=inf({b,l:80+i%7,inf:[],r:2,m:[]},c);if(i%3===0)E.use(d,'exalt');if(i%4===0)craft(it,'Prefix Modifiers cannot be changed');
  const D=E.infMods(d).map(x=>x.d),R=E.infMods(it).map(x=>x.d);assert.equal(E.canDonate(d),'');E.sel.don=d;assert.equal(E.use(it,'awa'),'');n++;assert(!E.sel.don);
  assert(it.r===2&&it.inf.length===2&&it.b===b&&!it.m.some(x=>x.c));const hasD=it.m.slice(0,2).some(x=>D.includes(x.d)),hasR=it.m.slice(0,2).some(x=>R.includes(x.d));
  if(D.length===1&&R.length===1&&D[0].g.some(g=>R[0].g.includes(g))){conf++;assert(hasD||hasR)}else if(D.length===1&&R.length===1)assert(hasD&&hasR);else assert(hasD||hasR);
  assert(E.count(it,1)<=3&&E.count(it,0)<=3);cnt[it.m.length]++;const g=it.m.flatMap(x=>[...new Set(x.d.g)]);assert.equal(new Set(g).size,g.length)}
 const T=inf(mk('Titan Greaves',85),'elder'),H=inf(mk('Titan Greaves',85),'elder');E.sel.don=null;assert(E.use(H,'awa').includes('先放'));E.sel.don=T;assert(E.use(H,'awa').includes('不同'));const G=mk('Titan Gauntlets',85);inf(G,'shaper');assert(E.use(G,'awa').includes('同一種'));
 // 昇華詞綴也會帶過去
 const el=M.find(m=>m.u&&m.e==='+2 to Level of all Raise Spectre Gems'),Y=inf(mk('Titan Greaves',85),'basilisk');T.m=[{d:el,v:[],c:0}];assert.equal(E.use(Y,'awa'),'');assert(Y.m.some(x=>x.d===el));
 console.log('awakener ok',n,'conflicts',conf,'mod count',cnt.slice(4).join())}
// 瓦爾寶珠
{const byT={},co=Object.fromEntries(COR.map(m=>[m.k,m]));let six=0,less=0;for(let i=0;i<60000;i++){const b=B[i%B.length],it={b,l:84,inf:Object.keys(b.f).slice(0,i%3),r:0,m:[],k:b.s&&b.s[0].t};if(b.t==='Flask')continue;if(b.so)it.s={c:['w'],l:[]};E.use(it,'alch');const lk=i%2&&!E.isJewel(b)&&craft(it,'Suffix Modifiers cannot be changed')==='',keep=lk?it.m.filter(x=>!x.d.p):[],old=it.m.slice();
  assert.equal(E.use(it,'vaal'),'');byT[it.x.t]=(byT[it.x.t]||0)+1;keep.forEach(x=>assert(it.m.includes(x)));if(it.x.t==='rare'&&!E.isJewel(b)){it.m.length===6?six++:less++}if(it.x.t==='none'||it.x.t==='imp'||it.x.t==='sock')assert.deepEqual(it.m,old);if(it.x.t==='uniq')assert(b.d==='jewel');
  if(it.x.t==='imp'){assert(it.x.imps[0].d.l<=84);assert(!/\(-?\d[\d.]*-/.test(E.text(it.x.imps[0])))}
  for(const id in E.orbs)if(id!=='altar'&&E.orbs[id].sk!==2&&E.orbs[id].ql!==3)assert(E.orbs[id].can(it).includes('汙染'),id);assert(E.canDonate(it).includes('汙染'))}
 const none=B.filter(b=>b.t!=='Flask'&&!E.vaalPool({b,l:84}).total).map(b=>b.e);console.log('vaal',byT,'六條',six,'不足六條',less,'沒有腐化詞綴的底材',none.length,none.slice(0,5));
 const cj=mk('Cobalt Jewel',84,[],2);console.log('cobalt',E.pool(cj).out.length,'minion',E.pool(cj).out.filter(x=>/Minion/.test(x[0].e)).length,'corrupt',E.vaalPool(cj).out.length)}
