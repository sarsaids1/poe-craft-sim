// 品質、催化劑、合成器規則測試
const E=require('./site/engine.js'),fs=require('fs'),assert=require('assert');const J=f=>JSON.parse(fs.readFileSync(__dirname+'/site/'+f+'.json','utf8'));
const B=J('bases'),M=J('mods'),C=J('bench'),COR=J('cor');E.init(M,{bench:C,cor:COR,eld:J('eld'),enc:J('enc'),ess:J('ess'),veil:J('veil')});
const mk=(n,l=85,inf=[],r=0)=>{const b=B.find(x=>x.e===n);assert(b,n);return{b,l,inf,r,m:[],s:b.so?{c:['w'],l:[]}:undefined}},ok=(it,id)=>assert.equal(E.use(it,id),'',id);
const mod=f=>{const d=M.find(f);assert(d);return d},X=(d,v,o={})=>({d,v:v||E.roll(d),c:0,...o}),near=(a,b,e,t)=>assert(Math.abs(a-b)<e,`${t} ${a} ${b}`);
// 品質公式：poewiki 表格上的數字
near(E.qGain(84)-1,.5243,.0002,'84');near(E.qGain(75)-2,.1625,.0002,'75');assert.equal(E.qGain(95),1);assert.equal(E.qGain(1),20);
{let s=0,N=60000;for(let i=0;i<N;i++){const it=mk('Titan Greaves',84);ok(it,'qa');s+=it.q.v}near(s/N,1.5243,.01,'平均');}
{const it=mk('Titan Greaves',84);let n=0;while(!E.use(it,'qa'))n++;assert.equal(it.q.v,20);assert(n>=10&&n<=20);assert(E.use(it,'qw')&&E.use(it,'c_fertile')&&E.use(it,'qta').includes('已汙染'));ok(it,'transmute');ok(it,'scour');assert.equal(it.q.v,20);ok(it,'vaal');assert(E.use(it,'qa'));ok(it,'qta');assert(it.q.v>=1&&it.q.v<=20)}
for(const b of B){const k=E.qKind(b);assert.equal(!!k,!['Quiver','Jewel','Cluster'].includes(b.t),b.t)}
// 催化劑：換種類歸零、只增強同類、技能等級不變
{const it=mk('Coral Ring',84);it.q={t:'prismatic',v:20};ok(it,'c_fertile');assert(it.q.t==='fertile'&&it.q.v<=2);it.q.v=20;assert.equal(E.showBase(it,1),'+(24-36) to maximum Life');assert.equal(E.showBase(it,0),'+(24-36) 最大生命');
 const life=mod(m=>m.d==='item'&&m.y==='IncreasedLife'&&/100-114/.test(m.e)),fire=mod(m=>m.d==='item'&&m.y==='FireResistance'&&/46-48/.test(m.e));
 assert.equal(E.show(it,X(life,['101']),1),'+121 to maximum Life');assert.equal(E.show(it,X(fire,['47']),1),'+47% to Fire Resistance');it.q.t='prismatic';assert.equal(E.show(it,X(fire,['47']),0),E.text(X(fire,['56']),0));
 it.q.t='dextral';assert(/^\+56%/.test(E.show(it,X(fire,['47']),1))&&/^\+101 /.test(E.show(it,X(life,['101']),1)));assert.equal(E.showBase(it,1),'+(20-30) to maximum Life');it.q.t='sinistral';assert(/^\+121 /.test(E.show(it,X(life,['101']),1)));
 for(const m of [...M,...C])if(m.e&&m.d!=='flask')for(const[t]of E.CATA){it.q.t=t;const x=X(m);for(const en of[0,1]){const s=E.show(it,x,en);assert(!/NaN|undefined/.test(s),s);assert.equal((s.match(/Level (\d+)/)||[])[1],(E.text(x,en).match(/Level (\d+)/)||[])[1],s)}}
 let bad=[];for(const b of B)if(b.im){const y={b,q:{t:'fertile',v:20}};for(const[t]of E.CATA){y.q.t=t;for(const en of[0,1])assert(!/NaN|undefined/.test(E.showBase(y,en)))}assert.equal(b.im.length,b.j.split('\n').length,b.e);if(b.i.split('\n').length!==b.j.split('\n').length)bad.push(b.e)}console.log('固定詞綴行數不同',bad);
 for(const c of COR){assert(c.s);E.show(it,X(c),1,1)}
 const jw=[...M.filter(m=>m.d==='item'&&m.w.some(([t,w])=>w>0&&/^(ring|amulet|belt)/.test(t))),...C.filter(m=>m.c.includes('Ring')||m.c.includes('Amulet')||m.c.includes('Belt'))],seen={};
 for(const m of jw)for(const[t]of E.CATA){it.q.t=t;const x=X(m);const a=E.text(x),b=E.show(it,x),en=E.show(it,x,1);if(a!==b&&!/\(/.test(m.e))seen[m.e]=en+' | '+b;const num=s=>(s.match(/\d+(\.\d+)?/g)||[]).map(Number),dif=(p,q)=>{const r=num(q);num(p).forEach(n=>{const i=r.indexOf(n);if(i>=0)r.splice(i,1)});return r.sort((x,y)=>x-y).join()};assert.equal(dif(a,b),dif(E.text(x,1),en),m.k+' '+b+' / '+en)}console.log('固定數值放大',seen)}
{const it=mk('Primordial Regalia'in{}?'':'Astral Plate',85);it.s={c:Array(6).fill('w'),l:Array(5).fill(true)};const rate=v=>{it.q=v?{t:'n',v}:undefined;let n=0;for(let i=0;i<60000;i++){ok(it,'chr');n+=it.s.c.filter(c=>c!=='w').length}return n/60000};const a=rate(0),b=rate(20);console.log('有色插槽 平均',a.toFixed(3),b.toFixed(3));near((b-1)/(a-1),1.2,.05,'色')}
// 合成器
const life=mod(m=>m.d==='item'&&m.y==='IncreasedLife'&&/100-114/.test(m.e)),L2=mod(m=>m.d==='item'&&m.y==='IncreasedLife'&&/85-99/.test(m.e)),fire=mod(m=>m.d==='item'&&m.y==='FireResistance'&&/46-48/.test(m.e)),cold=mod(m=>m.d==='item'&&m.y==='ColdResistance'&&/46-48/.test(m.e)),lit=mod(m=>m.d==='item'&&m.y==='LightningResistance'&&/46-48/.test(m.e)),chaos=mod(m=>m.d==='item'&&m.y==='ChaosResistance'&&/31-35/.test(m.e)),arm=mod(m=>m.d==='item'&&/^\(\d+-\d+\)% increased Armour$/.test(m.e)&&m.l>70),mana=mod(m=>m.d==='item'&&m.y==='IncreasedMana'&&m.l>60);
const it=(n,l,ms,inf=[])=>({...mk(n,l,inf,2),m:ms}),sum=(o,f)=>o.reduce((s,z)=>s+(f(z)?z.q:0),0),has=(z,...d)=>d.every(q=>z.m.some(y=>y.x.d===q));
const G='Leviathan Gauntlets',one=o=>near(sum(o,()=>1),1,1e-9,'總和');
{const a=it(G,85,[X(fire)]),b=it(G,83,[X(cold)]),o=E.recOdds(a,b);one(o);near(sum(o,z=>has(z,fire,cold)),.04,1e-9,'1+1');near(sum(o,z=>!z.m.length),.15,1e-9,'0');near(sum(o,z=>has(z,fire)&&z.m.length===1),.405,1e-9,'1');
 const c=it(G,85,[X(chaos)]),q=E.recOdds(a,c);assert(sum(q,z=>has(z,fire))>2.5*sum(q,z=>has(z,chaos)));
 const d=it(G,85,[X(life)]),r=E.recOdds(a,d);one(r);near(sum(r,z=>has(z,life,fire)),1/3,1e-9,'1p1s');near(sum(r,z=>!z.m.length),0,1e-9,'1p1s 0');
 // 兩件同一條：只會留 1 條
 const e=E.recOdds(it(G,85,[X(fire),X(cold)]),it(G,85,[X(fire),X(cold)]));one(e);assert(e.every(z=>z.m.length<=2));near(sum(e,z=>has(z,fire,cold)),.9*1,.25,'加倍')}
// 破裂：只能留在原底材；護甲詞綴不能去閃避底材，也不算條數；等級不擋
{const fr=X(lit,0,{fr:1}),a=it(G,85,[fr]),b=it(G,60,[X(fire),X(chaos)]),o=E.recOdds(a,b);one(o);assert.equal(sum(o,z=>z.base===1&&has(z,lit)),0);assert(sum(o,z=>z.base===0&&has(z,lit))>0);near(sum(o,z=>z.base===1&&has(z,fire,chaos)),.02,1e-9,'破裂不算條數');near(sum(o,z=>has(z,fire,chaos,lit)),.03,1e-9,'三條');
 const ev=B.find(x=>x.t==='Gloves'&&x.q[1]>0&&!x.q[0]&&!x.q[2]).e,p=E.recOdds(it(G,85,[X(arm)]),it(ev,85,[X(life)]));one(p);assert.equal(sum(p,z=>z.base===1&&has(z,arm)),0);near(sum(p,z=>z.base===1&&has(z,life)),.235,1e-9,'不合法不算')}
// 獨佔：最多 1 條；工藝生命、抗性不是獨佔
{const bench=(re)=>{const b=C.find(x=>re.test(x.e)&&x.c.includes('Gloves'));assert(b,re);return{d:b,v:E.roll(b),c:1}};const min=bench(/^Minions deal .* increased Damage$/),lk=bench(/^Suffix Modifiers cannot be changed/),l1=bench(/^1 Suffix Mod/),lf=bench(/^\+\S+ to maximum Life$/),rs=bench(/^\+\S+ to Fire Resistance$/),mu=bench(/^Can have up to 3/);
 assert.deepEqual([min,lk,l1,lf,rs,mu].map(E.solo),[true,true,false,false,false,true]);
 const o=E.recOdds(it(G,85,[min,X(life),X(fire)]),it(G,85,[lk,mu,X(cold)]));one(o);assert(o.every(z=>z.m.filter(y=>y.ex).length<=1));
 assert(E.recCheck(it(G,85,[min]),it(G,85,[X(life)]),0,[min]).includes('獨佔'))}
// 勢力詞綴：只能在有那種勢力的底材上
{const d=mod(m=>m.v&&m.w.some(([t,w])=>t==='gloves_elder'&&w>0)&&m.p===1),a=it(G,85,[X(d)],['elder']),b=it(G,85,[X(life)]),o=E.recOdds(a,b);one(o);assert.equal(sum(o,z=>z.base===1&&has(z,d)),0);assert(sum(o,z=>has(z,d))>0)}
// 實際合成：抽樣等於算出的機率，屬性跟著底材，詞綴數值不變
{const a={...it(G,85,[X(fire),X(chaos),X(life),X(mana)]),q:{t:'n',v:20}},b=it('Titan Gauntlets',84,[X(cold),X(lit),X(arm)]),o=E.recOdds(a,b);one(o);let n=0,N=30000;for(let i=0;i<N;i++){const r=E.recRandom(a,b),z=r.it,s=[a,b][r.base];assert(z.b===s.b&&z.l===s.l&&z.q===s.q);assert(z.m.every(x=>a.m.includes(x)||b.m.includes(x)));const g=z.m.flatMap(x=>[...new Set(x.d.g)]);assert.equal(new Set(g).size,g.length);assert(E.count(z,1)<=E.cap(z)&&E.count(z,0)<=E.cap(z));if(z.m.some(x=>x.d===cold)&&z.m.some(x=>x.d===chaos))n++}near(n/N,sum(o,z=>has(z,cold,chaos)),.012,'抽樣');
 assert.equal(E.recCheck(a,b,0,[a.m[0],b.m[0]]),'');assert.equal(E.recPick(a,b,0,[a.m[0],b.m[0]],100).m.length,2);assert.equal(E.recPick(a,b,0,[a.m[0]],0),null);assert(E.recCheck(it(G,85,[X(life)]),it(G,85,[X(L2)]),0,[]).includes('勾選'));
 const p=X(life),q=X(L2);assert(E.recCheck(it(G,85,[p]),it(G,85,[q]),0,[p,q]).includes('同一類'));
 assert(E.recPair(a,it('Titan Greaves',85,[X(life)])).includes('部位'));assert(E.recNo(mk(G)).includes('普通'));const v=it(G,85,[X(life)]);v.x={t:'none',imps:[]};assert(E.recNo(v).includes('汙染'));assert(E.recNo(mk('Cobalt Jewel')).includes('珠寶'))}
// 隨機亂合：各種物品，機率總和都是 1
{let max=0,ids=['chaos','qa','e01','e12','vexa'];for(let i=0;i<1500;i++){const bs=B.filter(b=>['Gloves','Ring','Wand','Body Armour'].includes(b.t)),x=bs[i*31%bs.length],y=bs.filter(b=>b.c===x.c)[i*7%bs.filter(b=>b.c===x.c).length],m=b=>{const z=mk(b.e,60+i%41,i%4?[]:Object.keys(b.f).slice(i%5,i%5+1),2);ok(z,'chaos');ids.forEach(k=>Math.random()<.3&&E.use(z,k));const l=C.filter(c=>c.c.includes(b.c));E.craft(z,l[Math.floor(Math.random()*l.length)]);return z},a=m(x),b=m(y);if(E.recPair(a,b))continue;const t=Date.now(),o=E.recOdds(a,b);max=Math.max(max,Date.now()-t);one(o);const r=E.recRandom(a,b);assert(E.count(r.it,1)<=3&&E.count(r.it,0)<=3)}console.log('合成亂測 ok，最久',max,'ms')}
console.log('品質、催化劑、合成器 全部通過');
