// 第六版規則測試
const E=require('./site/engine.js'),fs=require('fs'),assert=require('assert');const J=f=>JSON.parse(fs.readFileSync(__dirname+'/site/'+f+'.json','utf8'));
const B=J('bases'),M=J('mods'),C=J('bench'),ESS=J('ess'),FOS=J('fos'),ELD=J('eld'),ENC=J('enc');E.init(M,{bench:C,cor:J('cor'),eld:ELD,enc:ENC,ess:ESS,veil:J('veil')});
const so=b=>b.so?{c:['w'],l:[]}:undefined,mk=(n,l,inf=[],r=0)=>{const b=B.find(x=>x.e===n);return{b,l,inf,r,m:[],s:so(b)}},craft=(it,e)=>E.craft(it,C.find(b=>b.e===e&&b.c.includes(it.b.c))),ok=(it,id)=>assert.equal(E.use(it,id),'',id);
const groups=it=>{const g=it.m.flatMap(x=>[...new Set(x.d.g)]);assert.equal(new Set(g).size,g.length)};
// 隨機亂玩：破裂詞綴永遠不變
{const ids=Object.keys(E.orbs).filter(i=>i!=='awa');let n=0,used={},frN=0;for(let k=0;k<12000;k++){const b=B[(k*17)%B.length];let it={b,l:1+k%86,inf:k%3?[]:Object.keys(b.f).slice(0,1),r:0,m:[],s:so(b),k:b.s&&b.s[0].t};const bs=C.filter(x=>x.c.includes(b.c));
 for(let i=0;i<30;i++){E.sel.ess=ESS[Math.floor(Math.random()*ESS.length)];E.sel.fos=FOS.filter(()=>Math.random()<.08).slice(0,4);const id=ids[Math.floor(Math.random()*ids.length)];if(id==='vaal'&&Math.random()<.8)continue;const fr=it.m.find(x=>x.fr),x0=it.x,lk=E.metaOf(it),old=it.m.slice();const why=E.use(it,id);if(!why){n++;used[id]=(used[id]||0)+1;
  if(fr){frN++;if(!it.x||it.x.t!=='uniq')assert(it.m.includes(fr),'fr '+id);assert.equal(it.m.filter(x=>x.fr).length,1)}
  if(lk.P&&id!=='divine')old.filter(x=>x.d.p&&!(id==='frac')).forEach(x=>assert(it.m.some(y=>y.d===x.d),'P '+id));if(lk.S&&id!=='divine')old.filter(x=>!x.d.p).forEach(x=>assert(it.m.some(y=>y.d===x.d),'S '+id));
  if(x0)assert(id==='altar'||E.orbs[id].sk===2||E.orbs[id].ql===3,id);if(b.t==='Flask')assert(it.r<2&&!it.x);assert(E.costOf(id,it).every(c=>c[1]>0))}
  if(bs.length&&Math.random()<.4)E.craft(it,bs[Math.floor(Math.random()*bs.length)]);
  if(it.r)assert(E.count(it,1)<=E.cap(it)&&E.count(it,0)<=E.cap(it),id);groups(it);
  if(it.s){assert(it.s.l.length===it.s.c.length-1&&it.s.c.length<=b.so)}if(it.el){assert(!it.inf.length);it.el.forEach((y,s)=>y&&assert(y.m.s===s&&y.t>=1&&y.t<=6&&!/\(-?\d[\d.]*-/.test(E.text(y))))}}}
 console.log('random ok',n,'破裂後操作',frN,'never used',ids.filter(i=>!used[i]))}
// 破裂石
{const it=mk('Titan Greaves',85,[],2);while(it.m.length<4)ok(it,'chaos');ok(it,'frac');const f=it.m.find(x=>x.fr);assert(E.use(it,'frac').includes('已破裂'));for(let i=0;i<300;i++){ok(it,'chaos');assert(it.m.includes(f))}ok(it,'scour');assert(it.r===0&&it.m.length===1);ok(it,'transmute');ok(it,'alt');ok(it,'regal');assert(it.m.includes(f)&&it.r===2);while(!E.use(it,'annul'));assert(it.m.length===1);const e=mk('Titan Greaves',85,['elder'],2);ok(e,'chaos');assert(E.use(e,'frac').includes('勢力'))}
// 紅藍王
{const it=mk('Titan Greaves',85,[],2);ok(it,'chaos');assert(E.use(it,'echa').includes('先有'));ok(it,'e01');ok(it,'e11');assert.equal(E.domSide(it),-1);assert(E.use(it,'echa').includes('沒有支配'));ok(it,'e04');assert.equal(E.domSide(it),0);assert(it.el[0].t===4&&it.el[1].t===1);
 const cnt=[0,0,0,0];for(let i=0;i<20000;i++){const s=it.m.filter(x=>!x.d.p);ok(it,'echa');assert.deepEqual(it.m.filter(x=>!x.d.p),s);cnt[E.count(it,1)]++}console.log('異能混沌 前綴條數',cnt.join());
 for(let i=0;i<9;i++)E.use(it,'eexa');assert.equal(E.count(it,1),3);while(!E.use(it,'eann'));assert.equal(E.count(it,1),0);const full=E.count(it,0)>=3;assert.equal(craft(it,'Prefix Modifiers cannot be changed')||'',full?'後綴滿了':'');if(E.metaOf(it).P)assert(E.use(it,'echa').includes('鎖'));
 let up=0,N=40000;for(let i=0;i<N;i++){const y=mk('Titan Greaves',85);y.el=[E.mkEld(ELD.find(m=>!m.s),5),E.mkEld(ELD.find(m=>m.s),3)];ok(y,'conf');if(y.el[0].t===6){up++;assert.equal(y.el[1].t,2)}else assert(y.el[0].t===4&&y.el[1].t===4)}console.log('衝突寶珠 5/3 升成 6/2',(up/N).toFixed(3),'(poewiki 約 0.28)');
 const z=mk('Titan Greaves',85);ok(z,'e01');ok(z,'e11');ok(z,'conf');assert(z.el.filter(Boolean).length===1&&z.el.find(Boolean).t===2);assert(E.use(mk('Titan Greaves',85,['elder']),'e01').includes('勢力'));assert(E.use(z,'ex_elder'))}
// 插槽
{const it=mk('Astral Plate',85);const c={};for(let i=0;i<200000;i++){it.s={c:['w','w'],l:[true]};ok(it,'jew');c[it.s.c.length]=(c[it.s.c.length]||0)+1}console.log('工匠石(從2格)',c);it.s={c:'wwwwww'.split(''),l:Array(5).fill(false)};let six=0,four=0,N=600000;for(let i=0;i<N;i++){it.s.l=[0,0,0,0,0].map(Boolean);ok(it,'fus');const k=E.longest(it.s.l);if(k===6)six++;if(k>=4)four++}console.log('六連 1/',Math.round(N/six),'四連以上',(four/N).toFixed(3));
 assert.equal(E.maxSock(mk('Astral Plate',30)),4);const y=mk('Astral Plate',10);ok(y,'ks6');ok(y,'kl6');assert.equal(E.longest(y.s.l),6);assert(E.use(y,'fus').includes('全部連線'));ok(y,'kc4');assert(y.s.c.filter(x=>x!=='w').length>=4);ok(y,'kw');assert(y.s.c.every(x=>x==='w'));ok(y,'chr');assert(y.s.c.some(x=>x!=='w'));
 assert.deepEqual(E.costOf('kl6',y),[['鏈結石',1500]]);y.x={t:'none',imps:[]};assert.deepEqual(E.costOf('kl6',y),[['鏈結石',1500],['瓦爾寶珠',1500]]);assert.deepEqual(E.costOf('kw',y)[1],['瓦爾寶珠',1])}
// 祭壇、瓦爾
{const r={},v={};for(let i=0;i<40000;i++){const it=mk('Titan Greaves',85,[],2);ok(it,'chaos');assert(E.use(it,'altar').includes('先用'));ok(it,'vaal');v[it.x.t]=(v[it.x.t]||0)+1;const n=it.x.imps.length;ok(it,'altar');r[it.x.t2]=(r[it.x.t2]||0)+1;if(it.x.t2==='imp'){assert.equal(it.x.imps.length,n+1);if(n)assert(!it.x.imps[0].d.g.some(g=>it.x.imps[1].d.g.includes(g)))}assert(E.use(it,'altar'));if(it.x.gone)for(const id in E.orbs)assert(E.orbs[id].can(it))}console.log('瓦爾',v,'祭壇',r)}
// 特殊化石、藥劑、同類重鑄
{const f=n=>FOS.find(x=>x.e===n+' Fossil');E.sel.fos=[f('Glyphic')];const g=ESS.filter(e=>/Insanity|Horror|Delirium|Hysteria/.test(e.e)).map(e=>e.m.Boots);assert.equal(g.length,4);const c={};for(let i=0;i<4000;i++){const it=mk('Titan Greaves',85,[],2);ok(it,'fos');const x=it.m.find(x=>g.includes(x.d.k));assert(x);c[x.d.k]=(c[x.d.k]||0)+1}console.log('雕紋',c);
 E.sel.fos=[f('Bloodstained'),f('Fractured')];let it=mk('Titan Greaves',85,[],2);ok(it,'fos');assert(it.x&&it.x.imps.length===1&&it.m.some(x=>x.fr));E.sel.fos=[f('Fractured')];assert(E.use(mk('Titan Greaves',85,['elder'],2),'fos').includes('勢力'));E.sel.fos=[f('Gilded')];it=mk('Titan Greaves',85,[],2);ok(it,'fos');assert(it.gi);
 E.sel.fos=[f('Tangled')];let ge=0;for(let i=0;i<5000;i++){it=mk('Titan Greaves',85,[],2);ok(it,'fos');if(it.m.some(x=>g.includes(x.d.k)))ge++}console.log('糾結 精髓詞綴',ge/5000);
 it=mk('Granite Flask',85);ok(it,'transmute');while(it.m.length<2)E.use(it,'aug')&&ok(it,'alt');assert(E.use(it,'regal').includes('藥劑'));assert(E.use(it,'vaal').includes('藥劑'));ok(it,'inst');assert(E.text(it.en));ok(it,'enk');const L=mk('Eternal Life Flask',85);assert(E.use(L,'inst').includes('功能'));console.log('藥劑',it.m.map(x=>E.text(x)),E.text(it.en),'功能型詞綴',E.pool({...it,m:[]}).out.length,'生命',E.pool({...L,r:1}).out.length);
 const life=M.find(m=>m.y==='IncreasedLife'&&m.d==='item'),rate=id=>{let n=0;for(let i=0;i<6000;i++){const y=mk('Titan Greaves',85,[],2);y.m=[{d:life,v:E.roll(life),c:0}];ok(y,id);if(y.m.some(x=>x.d.s.includes('life')))n++}return n/6000};console.log('同類重鑄 有生命詞綴 更容易',rate('hl_more').toFixed(3),'混沌石',rate('chaos').toFixed(3),'更不容易',rate('hl_less').toFixed(3));
 const art=J('art');for(const id in E.orbs){E.sel.ess=ESS[0];for(const[n]of E.costOf(id))assert((E.orbs[id].be?art.m:art.c)[n],n)}for(const[n]of[...E.BEAST.flatMap(d=>d.o),...E.IMPRINT])assert(art.m[n],n);for(const x of FOS)assert(art.c[x.n],x.n);for(const b of B)assert(art.b[b.e],b.e);for(const b of B.filter(b=>b.t!=='Cluster'))assert(/[\u4e00-\u9fff]/.test(b.n)||b.e==='Artillery Quiver',b.e)}
// 花園完整清單：poedb 上能用在裝備的 57 種
{const n=Object.entries(E.orbs).filter(([k,o])=>o.h||o.hl||o.w||o.a||o.hi||o.he);console.log('花園選項',n.length);assert.equal(n.length,57);
 for(let i=0;i<4000;i++){const two=i%2,it=mk('Titan Greaves',85,two?['elder','basilisk']:['elder'],i%3);if(it.r===1)ok(it,'alt');if(it.r===2)ok(it,'chaos');const o=it.inf.slice().sort().join(),r=it.r;ok(it,'hi_rand');assert(it.inf.length===(two?2:1)&&new Set(it.inf).size===it.inf.length&&it.inf.slice().sort().join()!==o&&it.r===r);const t=it.inf.map(k=>it.b.f[k]);it.m.filter(x=>x.d.v).forEach(x=>assert(x.d.w.some(([g,w])=>w>0&&t.includes(g))))}
 assert(E.use(mk('Titan Greaves',85,[],2),'hi_rand').includes('勢力'));
 const l=mk('Titan Greaves',85,['elder'],2);l.m=[{d:M.find(m=>m.v&&!m.p&&m.w.some(([g,w])=>w>0&&g===l.b.f.elder)),v:[],c:0}];l.m[0].v=E.roll(l.m[0].d);assert.equal(craft(l,'Suffix Modifiers cannot be changed')||'','');assert(E.use(l,'hi_rand').includes('鎖住'));
 const c=mk('Astral Plate',85);ok(c,'he_life');assert(E.text(c.en).includes('最大生命')&&E.text(c.en,1).split('\n').length===2);ok(c,'he_fire');assert(E.text(c.en).includes('火焰'));assert(E.use(c,'he_aoe').includes('武器'));c.x={t:'none',imps:[]};assert(E.use(c,'he_life'));
 const bow=B.find(b=>b.t==='Bow'),sw=B.find(b=>b.t==='Two Handed Sword');assert(E.use({b:bow,l:85,inf:[],r:0,m:[]},'he_range').includes('近戰'));ok({b:sw,l:85,inf:[],r:0,m:[]},'he_range');ok({b:bow,l:85,inf:[],r:0,m:[]},'he_crit')}
// 隱匿、穢生
{const {deepEqual}=assert,N=60000;let it=mk('Titan Greaves',85,[],2),pre=0,cn={};assert(E.use(mk('Titan Greaves',85,[],1),'vcha'));
 for(let i=0;i<N;i++){ok(it,'vcha');const h=it.m.filter(x=>x.d.hid);assert.equal(h.length,1);pre+=h[0].d.p;cn[it.m.length]=(cn[it.m.length]||0)+1}console.log('隱匿混沌 前綴',pre/N,'條數',cn);assert(Math.abs(pre/N-.5)<.01);
 assert(E.use(it,'vexa').includes('隱匿'));
 // 揭露：抽樣和精確機率一致
 while(!E.hidden(it).d.p)ok(it,'vcha');it.m=it.m.filter(x=>x.d.hid);const od=new Map(E.veilOdds(it,1).map(([m,q])=>[m.k,q])),c={};let ms=0;assert(Math.abs([...od.values()].reduce((a,b)=>a+b)-3)<1e-9);
 for(let i=0;i<N;i++){const y=E.clone(it);assert.equal(E.reveal(y),'');const of=E.hidden(y).of;assert.equal(of.length,3);of.forEach(k=>c[k]=(c[k]||0)+1);const V=J.v=J.v||J('veil');if(of.some(k=>/Movement Speed/.test(V.find(m=>m.k===k).e)))ms++}
 for(const[k,q]of od)assert(Math.abs(c[k]/N-q)<.012,k);console.log('跑速出現',ms/N,'(研究筆記 0.942)');assert(Math.abs(ms/N-.942)<.006);
 const y=E.clone(it);E.reveal(y);const of=E.hidden(y).of;assert.equal(E.reveal(y),'');deepEqual(E.hidden(y).of,of);assert(E.unveil(y,'x'));assert.equal(E.unveil(y,of[1]),'');assert(!E.hidden(y)&&y.m[0].d.k===of[1]&&!/\(-?\d[\d.]*-/.test(E.text(y.m[0])));assert(E.use(y,'vexa').includes('隱匿'));ok(y,'vcha');
 // 鎖住的隱匿詞綴擋隱匿混沌石；沒有隱匿類時鎖側不動
 const z=mk('Titan Greaves',85,[],2);do ok(z,'chaos');while(E.count(z,0)<3||E.count(z,1)>2);assert.equal(craft(z,'Suffix Modifiers cannot be changed')||'','');const sf=z.m.filter(x=>!x.d.p).map(x=>x.d.k).join();ok(z,'vcha');assert.equal(z.m.filter(x=>!x.d.p).map(x=>x.d.k).join(),sf);assert.equal(E.hidden(z).d.p,1);
 const q=mk('Titan Greaves',85,[],2);do ok(q,'vcha');while(E.hidden(q).d.p||E.count(q,1)>2);assert.equal(craft(q,'Suffix Modifiers cannot be changed')||'','');assert(E.use(q,'vcha').includes('鎖住'));
 for(let i=0;i<5000;i++){const w=mk('Titan Greaves',85,[],2);ok(w,'chaos');const n=w.m.length;ok(w,'vexa');assert(w.m.length===n&&E.hidden(w));groups(w)}
 const jw=B.find(b=>b.t==='Jewel');assert(E.use({b:jw,l:85,inf:[],r:2,m:[]},'vcha').includes('珠寶'));
 // 穢生：留下的階級數
 const K=[1,1,2,2,3,3,4,5,5,6,6,7,7];K.forEach((k,i)=>{const a=Array.from({length:i+1},(_,j)=>[{p:1,y:'t',l:j+1},100]);const r=E.topTiers(a);assert.equal(r.out.length,k);assert(Math.abs(r.total-100*(i+1))<1e-6);assert(r.out.every(x=>x[0].l>i+1-k))});
 const T=ms=>{const o={};for(const[m]of ms){(o[m.p+m.y]=o[m.p+m.y]||[]).push(m.l)}return o},bare=mk('Titan Greaves',85,[],2),all=T(E.pool(bare).out);
 for(let i=0;i<40000;i++){const w=mk('Titan Greaves',85,[],i%3===0?1:2);if(i%3===0){if(i%2)ok(w,'fregal');else{ok(w,'faug')}}else ok(w,'fexalt');const d=w.m[w.m.length-1].d,l=[...new Set(all[d.p+d.y])].sort((a,b)=>b-a);assert(l.indexOf(d.l)<Math.floor(4*(l.length-1)/7)+1,d.k)}
 const full=mk('Titan Greaves',85,[],2);while(!E.use(full,'fexalt'));assert.equal(full.m.length,6)}
// 工藝台直接取代
{const cs=C.filter(c=>c.c.includes('Boots')),pf=cs.filter(c=>c.p),life=pf.filter(c=>c.y==='IncreasedLife'),sf=cs.find(c=>!c.p&&c.s.includes('resistance')),lk=cs.find(c=>c.e==='Suffix Modifiers cannot be changed'),mm=cs.find(c=>/up to 3 Crafted/.test(c.e));
 const n=B.find(b=>b.e==='Titan Greaves'),A=(p,k)=>{const it=mk('Titan Greaves',85,[],2);const u=M.filter(m=>m.d==='item'&&!m.v&&!m.o&&!m.u&&m.p===p&&E.cands(it).list.some(c=>c.m===m&&c.w>0)&&m.y!=='IncreasedLife'&&!m.s.includes('resistance'));const g=new Set();for(const m of u)if(it.m.length<k&&!m.g.some(x=>g.has(x))){m.g.forEach(x=>g.add(x));it.m.push({d:m,v:E.roll(m),c:0})}return it};
 let it=A(1,2);assert.equal(E.craft(it,life[0]),'');assert.equal(it.m.length,3);assert.deepEqual(E.craftCost(it,lk),[...lk.o,['重鑄石',1]]);assert.equal(E.craft(it,lk),'');assert(it.m.length===3&&it.m.filter(x=>x.c).length===1&&it.m[2].d===lk);assert.equal(E.craft(it,life[0]),'');assert.equal(E.craft(it,life[1]),'');assert(it.m[2].d===life[1]);assert(E.craft(it,life[1]).includes('已經是'));
 assert.equal(E.craft(it,sf),'');assert(it.m.filter(x=>x.c).length===1&&E.count(it,1)===2);
 it=A(0,3);assert.equal(E.craft(it,life[0]),'');assert(E.craft(it,sf).includes('多條')||E.craft(it,sf).includes('滿'));assert(it.m.some(x=>x.d===life[0]));
 it=A(1,1);assert.equal(E.craft(it,mm),'');assert.deepEqual(E.craftCost(it,life[0]),life[0].o);assert.equal(E.craft(it,life[0]),'');assert.equal(E.craft(it,lk),'');assert.equal(it.m.filter(x=>x.c).length,3);assert(E.craft(it,sf).includes('3 條'))}
// 野獸祝福
{assert.equal(E.BEAST.length,8);const it=mk('Titan Greaves',85,['elder'],2),d=E.BEAST[0];assert.equal(E.beast(it,d),'');assert(it.m[0].d===d&&!it.m[0].c&&E.count(it,0)===1);assert(E.canBeast(it,E.BEAST[3]).includes('已經有野獸'));
 assert.equal(craft(it,'Suffix Modifiers cannot be changed')||'','');ok(it,'chaos');assert(it.m.some(x=>x.d===d));for(let i=0;i<50;i++)ok(it,'chaos');assert(!it.m.some(x=>x.d.bst));
 for(let i=0;i<3000;i++){ok(it,'chaos');const n=E.count(it,0);assert.equal(E.beast(it,E.BEAST[i%8]),n>2?'後綴滿了':'');groups(it);assert(E.count(it,0)<=3)}
 assert(E.beast({b:B.find(b=>b.t==='Jewel'),l:85,inf:[],r:2,m:[]},d).includes('珠寶'));assert(E.beast(mk('Titan Greaves',85),d).includes('先把'))}
// 對調、強勢詞綴、勢力加詞綴
{const LX='b_lynx',WF='b_wolf',lock=e=>x=>x.d.e===e;let rm={},hi=0;
 const base=(p,s,l=85,inf=[])=>{for(;;){const it=mk('Titan Greaves',l,inf,2);ok(it,'chaos');if(E.count(it,1)>=p&&E.count(it,0)>=s){for(const[q,n]of[[1,p],[0,s]])while(E.count(it,q)>n)it.m.splice(it.m.findIndex(x=>x.d.p===q),1);return it}}};
 for(let i=0;i<4000;i++){const it=base(3,2),o=it.m.slice();ok(it,LX);assert.equal(E.count(it,1),2);assert.equal(E.count(it,0),3);groups(it);const gone=o.findIndex(x=>!it.m.includes(x));rm[gone]=(rm[gone]||0)+1}
 console.log('山貓 移除分布',rm);
 {const it=base(2,1);ok(it,WF);assert.equal(E.count(it,1),3);assert.equal(E.count(it,0),0);assert(E.use(it,WF).includes('前綴滿了'))}
 {const it=base(1,3);assert(E.use(it,LX).includes('後綴滿了'))}
 for(let i=0;i<300;i++){const it=base(2,1);assert.equal(craft(it,'Prefix Modifiers cannot be changed')||'','');const o=it.m.slice();ok(it,LX);assert(o.every(x=>it.m.includes(x))&&it.m.length===o.length+1)}
 for(let i=0;i<300;i++){const it=base(3,1);assert.equal(craft(it,'2 Prefix Modifiers cannot be changed')||'','');ok(it,LX);assert.equal(E.count(it,1),2)}
 {let seen=0;for(let i=0;i<3000;i++){const it=base(2,1,30);ok(it,LX);if(it.m.some(x=>x.d.l>30))seen++}assert(seen>0);E.settings.beast=30;for(let i=0;i<1000;i++){const it=base(2,1,85),o=it.m.slice();ok(it,LX);it.m.filter(x=>!o.includes(x)).forEach(x=>assert(x.d.l<=30))}E.settings.beast=83;console.log('低等物品加到高階',seen)}
 {const it=base(2,1);it.m.filter(x=>x.d.p).forEach(x=>x.fr=1);assert(E.use(it,LX).includes('沒有可以移除'))}
 const c={};for(let i=0;i<9000;i++){const it=base(2,2);ok(it,'b_meta');const x=it.m[it.m.length-1];assert(x.c);c[x.d.e]=(c[x.d.e]||0)+1}console.log('強勢詞綴',c);assert.equal(Object.keys(c).length,9);
 for(let i=0;i<200;i++){const it=base(2,3);ok(it,'b_meta');assert(/Suffix Mod/.test(it.m[it.m.length-1].d.e))}
 {const it=base(3,3);assert(E.use(it,'b_meta'));const y=base(1,1);assert.equal(craft(y,'Suffix Modifiers cannot be changed')||'','');assert(E.use(y,'b_meta').includes('已經有工藝'));const z=base(1,1);assert.equal(craft(z,'Can have up to 3 Crafted Modifiers')||'','');ok(z,'b_meta');groups(z)}
 let v=0;for(let i=0;i<4000;i++){const it=base(2,1,85,['elder']);const n=it.m.length;ok(it,'b_elder');assert.equal(it.m.length,n+1);if(E.isInf(it.m[n].d))v++;assert(E.use(it,'b_shaper').includes('塑者'))}console.log('尊師野獸 出勢力詞綴',v/4000);assert(v>0&&v<4000)}
// 拓印
{const it=mk('Titan Greaves',85,['elder']);assert(E.imprint(it).includes('魔法'));ok(it,'transmute');assert.equal(E.imprint(it),'');const was=JSON.stringify(it.m);ok(it,'regal');ok(it,'exalt');ok(it,'divine');assert(E.imprint(it).includes('魔法'));ok(it,'kw'in E.orbs?'exalt':'exalt');assert.equal(E.restore(it,0),'');assert.equal(JSON.stringify(it.m),was);assert(it.r===1&&!it.im.length&&it.inf[0]==='elder');assert(E.restore(it,0));
 E.imprint(it);ok(it,'alt');E.imprint(it);assert.equal(it.im.length,2);ok(it,'scour');E.restore(it,0);assert.equal(JSON.stringify(it.m),was);assert.equal(it.im.length,1);ok(it,'vaal');assert(E.restore(it,0).includes('汙染'));
 const f=mk('Titan Greaves',85);ok(f,'transmute');E.imprint(f);ok(f,'regal');while(f.m.length<4)ok(f,'exalt');ok(f,'frac');assert(E.restore(f,0).includes('破裂'))}
console.log('v6 ok');
