const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const site = path.join(__dirname, 'site'), types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => { const f = path.join(site, q.url === '/' ? 'index.html' : path.normalize(q.url).replace(/\?.*/, '')); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] }); r.end(fs.readFileSync(f)); }).listen(8792);
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=9334', '--user-data-dir=' + path.join(__dirname, 'prof' + Date.now()), '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let t; for (let i = 0; i < 40 && !t; i++) { await wait(300); try { t = (await (await fetch('http://127.0.0.1:9334/json')).json()).find(x => x.type === 'page'); } catch { } }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}, errs = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) pend[m.id]?.(m); else if (m.method === 'Runtime.exceptionThrown') errs.push(m.params.exceptionDetails.exception?.description); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errs.push(JSON.stringify(m.params.args)); };
  const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async s => { const r = await cmd('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) errs.push(s.slice(0, 70) + ' ' + r.result.exceptionDetails.exception?.description); return r.result.result?.value; };
  const shot = async (n, w, h) => { await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await wait(400); const r = await cmd('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(__dirname, n), Buffer.from(r.result.data, 'base64')); console.log(n, 'overflow', await ev('document.documentElement.scrollWidth-document.documentElement.clientWidth')); };
  const T = async i => (await ev(`(()=>{const p=document.getElementById(${JSON.stringify(i)}).closest('.pane');if(p&&!p.open&&!p.hidden)p.open=true})()`), await ev(`document.getElementById(${JSON.stringify(i)}).innerText`)).replace(/\n+/g, ' / ');
  const click = s => ev(`document.querySelector(${JSON.stringify(s)}).click()`);
  const set = (i, v, e = 'input') => ev(`(()=>{const x=document.getElementById('${i}');x.value=${JSON.stringify(v)};x.dispatchEvent(new Event('${e}'))})()`);
  const goalLife = async () => { await set('q', '最大生命'); await ev(`(()=>{const f=[...document.querySelectorAll('.fam>button')].find(b=>/^\\+\\S+ 最大生命/.test(b.innerText));if(f.getAttribute('aria-expanded')!=='true')f.click();document.querySelector('.tier input').click()})()`); await set('q', ''); };
  await cmd('Runtime.enable'); await cmd('Page.enable');
  // 先放入第一版的存檔，確認讀得回來
  await cmd('Page.navigate', { url: 'http://127.0.0.1:8792/' }); await wait(3000);
  await ev(`localStorage.setItem('poe-craft-sim', JSON.stringify({v:1,e:'Titan Greaves',ilvl:85,inf:['elder'],r:1,m:[['GlobalRaiseSpectreGemLevelUber1',[],0]],spent:{改造石:9},goals:[],all:true,how:'alt',log:['old'],odds:{}}))`);
  await cmd('Page.reload'); await wait(2500);
  console.log('V1 save:', await T('card'), await T('spent'));
  await ev('localStorage.clear();window.claude=undefined'); await click('#fresh');
  // 做鞋流程：無勢力 → 點金直到有空後綴 → 尊師崇高石
  await click('[data-i=elder]'); console.log('inf off:', await T('card'));
  let ok = false; const cnt = s => [(s.match(/前綴 \//g) || []).length, (s.match(/後綴 \//g) || []).length].join();
  for (let n = 0; n < 3000 && !ok; n++) {
    await click('#fresh'); await click('[data-o=transmute]'); await click('[data-o=regal]'); await click('[data-o=exalt]');
    ok = cnt(await T('card')) === '2,1';
  }
  console.log('2前1後:', ok, await T('card'));
  await set('bq', '護甲'); await ev(`[...document.querySelectorAll('#bench button:not(.off)')].find(b=>b.textContent.includes('前綴')).click()`); console.log('補前綴:', cnt(await T('card')));
  await click('[data-o=ex_elder]'); console.log('elder exalt:', await T('msg'), await T('card'));
  await click('#uncraft');
  await set('bq', '後綴無法被變更'); await click('#bench button'); console.log('lock:', await T('msg'), await T('card'));
  await click('[data-o=h_minion]'); console.log('harvest:', await T('msg'), await T('card'));
  await click('[data-o=dom]'); console.log('dom:', await T('msg'), await T('card'));
  console.log('spent:', await T('spent')); await click('#undo'); await click('#undo'); console.log('undo x2:', await T('card'));
  await click('[data-i=elder]'); await set('q', '幽魂'); await click('.fam>button'); console.log('pool:', await T('pool')); await set('q', '');
  await shot('d.png', 1240, 1500);
  // 花園：洗到有火焰抗性再換冰冷
  await click('[data-i=elder]'); await click('[data-o=alch]');
  await click('#hsub [data-p=r]');
  for (let n = 0; n < 200 && (await ev('document.querySelector("[data-o=s_r_fire_cold]").className')) === 'off'; n++) await click('[data-o=chaos]');
  console.log('swap before:', await T('card')); await click('[data-o=s_r_fire_cold]'); console.log('swap after:', await T('msg'), await T('card'));
  await click('#hsub [data-p=a]');
  for (let n = 0; n < 200 && (await ev('document.querySelector("[data-o=a_life]").className')) === 'off'; n++) await click('[data-o=chaos]');
  console.log('aug before:', await T('card')); await click('[data-o=a_life]'); console.log('aug after:', await T('card')); console.log('spent:', await T('spent'));
  await ev('document.getElementById("harvest").scrollTop=760'); await shot('g.png', 1240, 1500);
  // 精髓、化石
  await click('#ess button:nth-child(3)'); await click('#essgo'); console.log('essence:', await T('msg'), await T('essgo'), await T('card'));
  await click('[data-f="5"]'); await click('[data-f="0"]'); console.log('cost', await T('foscost')); await click('#fosgo'); console.log('fossil:', await T('msg'), await T('card'));
  await click('#vFos'); console.log('fospool:', (await T('basis')), (await T('pool')).slice(0, 160)); await click('#vBlank');
  await set('how', 'fos', 'change'); await goalLife(); await click('#many'); for (let i = 0; i < 120 && await ev('!document.getElementById("stop").hidden'); i++) await wait(300); console.log('fos many:', await T('res')); await set('how', 'alt', 'change');
  console.log('art', await ev('[...document.querySelectorAll(".ico")].filter(e=>!e.firstElementChild).length'), await ev('[...document.querySelectorAll(".th")].filter(e=>!e.firstElementChild).length'), await ev('document.querySelectorAll(".art").length'));
  await shot('h.png', 1240, 2600);
  // 喚醒者之玉、瓦爾寶珠
  if (!(await T('card')).includes('巨人脛甲')) console.log('BASE?', await T('card'));
  await ev(`(()=>{const b=document.querySelector('[data-i=elder]');if(b.ariaPressed==='true')b.click()})()`);
  const inf1 = async k => { let g = false; for (let n = 0; n < 400 && !g; n++) { await click('#fresh'); await click('[data-o=transmute]'); await click('[data-o=regal]'); await click('[data-o=ex_' + k + ']'); g = (await T('msg')) === ''; } };
  await inf1('elder'); await click('#dput'); console.log('donor:', await T('msg'), '|', await T('donor'));
  await click('#undo'); console.log('undo donor:', (await T('donor')).slice(0, 40), await T('card')); await click('#dput');
  await inf1('basilisk'); console.log('2nd:', await T('card')); await click('#dswap'); console.log('swap:', await T('msg'), await T('donor')); await click('#dswap');
  await ev('document.getElementById("donor").scrollIntoView({block:"center"})'); await shot('i.png', 1240, 1500);
  await cmd('Page.reload'); await wait(2500); console.log('reload donor:', await T('donor'));
  await click('[data-o=awa]'); console.log('awakened:', await T('msg'), await T('card'), '|', (await T('donor')).slice(0, 30));
  const seen = {}; for (let n = 0; n < 60 && Object.keys(seen).length < 4; n++) { await click('[data-o=vaal]'); const m = await T('msg'); if (!seen[m]) { seen[m] = await T('card'); await shot('v' + Object.keys(seen).length + '.png', 1240, 1500); } if (Object.keys(seen).length < 4) await click('#undo'); }
  console.log('vaal:', seen); await click('[data-o=chaos]'); console.log('blocked:', await T('msg')); await ev('1'); console.log('vaal list', (await T('vlist')).slice(0, 200), await T('vfour'));
  await cmd('Page.reload'); await wait(2500); console.log('reload vaal:', (await T('card')).slice(-60)); console.log((await ev('__sim.pobText()')).slice(-40));
  await set('type', 'Jewel', 'change'); await set('find', '鈷藍'); await click('#bases button'); await click('[data-o=alch]'); console.log('jewel:', await T('card'), await T('vfour')); await set('find', '');
  // 第六版：破裂石、紅藍王、插槽、祭壇、藥劑
  await set('type', 'Boots', 'change'); await set('find', '巨人脛甲'); await click('#bases button'); await set('find', '');
  await click('[data-o=alch]'); for (let n = 0; n < 99 && (await ev('document.querySelector("[data-o=frac]").className')) === 'off'; n++) await click('[data-o=chaos]');
  await click('[data-o=frac]'); console.log('frac:', await T('msg'), await T('card')); await click('[data-o=chaos]');
  await click('[data-o=e01]'); await click('[data-o=e12]'); console.log('eld:', await T('einfo'), '|', await T('card'));
  await click('#es1'); await set('et', '4', 'change'); await set('eq', '生命'); console.log('elist:', await T('elist')); await click('#elist button'); await click('#ego'); console.log('ego:', await T('msg'), await T('einfo'));
  await click('[data-o=conf]'); console.log('conf:', await T('einfo')); await click('[data-o=echa]'); console.log('echa:', await T('msg')); await set('eq', '');
  await click('[data-o=ks4]'); for (let n = 0; n < 50 && (await ev('document.querySelector("[data-o=fus]").className')) === 'off'; n++) { await click('[data-o=ks3]'); await click('[data-o=ks4]'); } await click('#slink'); console.log('sock:', await T('msg'), await T('sinfo'), await ev('document.querySelector(".socks").getAttribute("aria-label")')); await click('[data-o=chr]');
  console.log('POB6\n' + await ev('__sim.pobText()')); fs.writeFileSync(path.join(__dirname, 'pob6.txt'), await ev('__sim.pobText()'));
  const heads = await ev('[...document.querySelectorAll(".pane:not([hidden])")].map(p=>p.id)');
  await click('#fosbox>summary'); await wait(80); console.log('exclusive', await ev('[...document.querySelectorAll(".pane[open]")].map(p=>p.id).join()'));
  const noBar = async (tag, sizes) => { for (const [w, h] of sizes) { await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    for (const id of await ev('[...document.querySelectorAll(".pane:not([hidden])")].map(p=>p.id)')) { if (!await ev(`document.getElementById("${id}").open`)) await click(`#${id}>summary`);
      const subs = await ev(`[...document.querySelectorAll('#${id} .sub button:not([hidden])')].map(b=>b.dataset.p)`);
      for (const s of subs.length ? subs : ['']) { if (s) await click(`#${id} .sub [data-p="${s}"]`); await wait(80);
        const r = await ev(`(()=>{const b=document.querySelector('#${id}>.body'),t=[];b.querySelectorAll('*').forEach(e=>{if(e.offsetParent&&!e.matches('.fit')&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight)t.push(e.id||e.tagName)});const cut=[...b.querySelectorAll('.fit')].filter(l=>l.offsetParent&&l.scrollHeight>l.clientHeight+1).map(l=>l.id+(l.scrollHeight-l.clientHeight));
          const pg=[...b.querySelectorAll('.pager')].filter(p=>p.offsetParent).map(p=>p.children[1].textContent);return {over:b.scrollHeight-b.clientHeight,wide:b.scrollWidth-b.clientWidth,inner:t,cut,pg,open:document.querySelectorAll('.pane[open]').length}})()`);
        if (!r) { console.log('EVAL', id, s, errs.slice(-2)); continue; }
        const bad = r.over > 0 || r.wide > 0 || r.inner.length || r.cut.some(c => +c.match(/\d+$/)[0] > 6) || r.open !== 1; if (bad || w === 1440 && r.pg.length) console.log(bad ? 'BAD' : 'pg', tag, w, id, s, JSON.stringify(r)); if (w === 1440 && tag === 'boots') { await shot('p_' + id + s + '.png', w, h); } } } } };
  const SZ = [[1366, 768], [1440, 900], [1920, 1080], [375, 800]];
  await noBar('boots', SZ);
  // 每一頁加起來要等於全部，不漏不重複
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }); await click('#benbox>summary'); await click('#bsub [data-p="1"]'); await click('#btop'); await wait(80);
  console.log('pages', await ev(`(()=>{const l=document.getElementById('bench'),p=l.nextElementSibling,s=new Set();let n=0,g=0;do{[...l.children].filter(x=>!x.hidden).forEach(x=>{s.add(x);n++});g++;if(p.children[2].className)break;p.children[2].click()}while(g<50);return g+'頁 '+n+' '+s.size+' '+l.children.length})()`)); await click('#btop');
  await shot('j.png', 1240, 2600); await ev('document.getElementById("eldbox").scrollIntoView()'); await shot('k.png', 1240, 1900);
  await cmd('Page.reload'); await wait(2500); console.log('reload6:', await T('card'));
  await click('[data-o=vaal]'); await click('#altar'); console.log('altar:', await T('msg'), await T('card'), await T('sbench'));
  await set('type', 'Flask', 'change'); await set('find', '堅岩'); await click('#bases button'); await set('find', ''); await click('[data-o=transmute]'); await click('[data-o=inst]'); console.log('flask:', await T('card')); await click('#flbench button'); await noBar('flask', SZ); console.log('panes flask', await ev('[...document.querySelectorAll(".pane:not([hidden])")].map(p=>p.id).join()')); console.log('ench:', await T('card'), await T('spent')); await shot('l.png', 1240, 1500);
  await ev(`(()=>{const f=document.querySelector('.fam>button');if(f.getAttribute('aria-expanded')!=='true')f.click();const i=document.querySelector('.tier input');if(!i.checked)i.click()})()`); await set('how', 'chaos', 'change'); await click('#many'); await wait(500); console.log('flask chaos:', await T('res')); await set('how', 'alt', 'change'); await ev('document.getElementById("toAuto").click()'); await wait(700); console.log('toAuto', await ev('document.getElementById("autobox").open+" "+scrollY+" "+document.getElementById("pickn").textContent')); await click('#once'); for (let i = 0; i < 60 && await ev('!document.getElementById("stop").hidden'); i++) await wait(300); console.log('flask once:', await T('res'));
  await shot('m.png', 375, 2000);
  // 品質、催化劑、合成器
  const pick = async (ty, name) => { await set('type', ty, 'change'); await set('find', name); await click('#bases button'); await set('find', ''); };
  await pick('Ring', '珊瑚戒指'); await click('[data-o=alch]'); await click('[data-o=c_fertile]'); console.log('cata:', await T('msg'), '|', await T('quinfo'), '|', await T('card')); console.log('POBQ\n' + await ev('__sim.pobText()'));
  await click('#quall'); await click('[data-o=c_dextral]'); console.log('one:', await T('msg')); await click('#quall'); await noBar('ring', SZ);
  await pick('Gloves', '海獸護手'); await click('[data-o=alch]'); await click('[data-o=qa]'); console.log('scrap:', await T('msg'), await T('quinfo'));
  const many = async () => { for (let n = 0; n < 600; n++) { const s = await ev('document.querySelectorAll("#card li").length'); if (s >= 6) break; await click('[data-o=chaos]'); } };
  await many(); console.log('A:', await T('card')); await click('#rput'); console.log('put:', await T('msg'), '|', await T('recbox')); await pick('Gloves', '巨人護手'); await click('[data-o=alch]'); await many(); await click('#reclist button:nth-child(1)'); await click('#reclist button:nth-child(8)');
  console.log('rec:', await T('recsum'), '|', await T('reclist'), '|', await T('recitems')); await noBar('rec', SZ); await cmd('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await ev('document.getElementById("recbox").open=true'); await click('#recsub [data-p=r]'); await wait(100); await shot('rec.png', 1440, 900); await click('#recsub [data-p=p]'); await wait(100); await shot('recp.png', 1440, 900); console.log('pred:', await T('recsum'), await T('rechint'));
  await cmd('Page.reload'); await wait(2500); console.log('reload rec:', await T('recitems')); await click('#rswap'); console.log('swap:', await T('msg'), await T('recitems')); await click('#recgo'); console.log('go:', await T('msg'), '|', await T('card')); await click('#undo'); console.log('undo:', await T('msg'), await T('recitems'));
  await click('#recsub [data-p=p]'); await set('recpct', '0', 'change'); await click('#reclist button:nth-child(1)'); await click('#recgo'); console.log('fail:', await T('msg')); await click('#undo'); await click('#recgo'); console.log('spent:', await T('spent'), await T('log'));
  await pick('Ring', '珊瑚戒指'); await click('[data-o=alch]'); await click('[data-o=c_fertile]'); await ev('document.getElementById("qubox").open=true'); await wait(100); await shot('qual.png', 1440, 900); await pick('Jewel', '鈷藍'); console.log('jewel panes', await ev('document.getElementById("qubox").hidden+" "+document.getElementById("recbox").hidden')); await pick('Boots', '巨人脛甲');
  // 星團
  await set('type', 'Cluster', 'change'); console.log('cluster:', await T('card'), '| base', await ev('document.querySelector("#bases [aria-pressed=true]").innerText'));
  await ev(`[...document.querySelectorAll('#bases button')].find(b=>b.innerText.includes('巨型')).click()`);
  await ev(`(()=>{const s=document.getElementById('skill');s.value=[...s.options].find(o=>o.text.includes('召喚物')).value;s.dispatchEvent(new Event('change'))})()`);
  const goal = async (q, txt) => { await set('q', q); await ev(`(()=>{const f=[...document.querySelectorAll('.fam>button')].find(b=>b.innerText.includes(${JSON.stringify(txt)}));if(f.getAttribute('aria-expanded')!=='true')f.click();document.querySelector('.tier input').click()})()`); };
  await goal('35%', '35%'); await goal('召喚物 攻擊 施放', '召喚物'); await set('q', ''); console.log('goals:', await T('goals'));
  await click('#once'); for (let i = 0; i < 60 && await ev('!document.getElementById("stop").hidden'); i++) await wait(300);
  console.log('once:', await T('res'), '|', await T('card'));
  await click('#many'); for (let i = 0; i < 120 && await ev('!document.getElementById("stop").hidden'); i++) await wait(500); console.log('many:', await T('res'));
  await click('[data-o=regal]'); console.log('POB\n' + await ev('__sim.pobText()')); fs.writeFileSync(path.join(__dirname, 'pob2.txt'), await ev('__sim.pobText()'));
  await set('how', 'h_minion', 'change'); await click('#once'); for (let i = 0; i < 60 && await ev('!document.getElementById("stop").hidden'); i++) await wait(500); console.log('harvest auto:', await T('res'));
  await cmd('Page.reload'); await wait(2500); console.log('reload:', await T('card'));
  await set('type', 'Boots', 'change'); await ev(`(()=>{for(let i=0;i<8;i++){const f=document.querySelectorAll('.fam>button')[i];if(f.getAttribute('aria-expanded')!=='true')f.click();const c=document.querySelectorAll('.fam')[i].querySelector('input');if(c&&!c.checked)c.click()}})()`);
  await click('#mAny'); await set('how', 'chaos', 'change'); await click('#many'); for (let i = 0; i < 100 && await ev('!document.getElementById("stop").hidden'); i++) await wait(200); console.log('goals', await T('pickn'), await T('res')); await noBar('goals', SZ); await click('#autobox>summary'); if (!await ev('document.getElementById("autobox").open')) await click('#autobox>summary'); await shot('ag.png', 1366, 768); await click('#fresh');
  await set('type', 'Cluster', 'change');
  await noBar('cluster', SZ); await set('type', 'Ring', 'change'); await noBar('ring', SZ); await set('type', 'Body Armour', 'change'); await noBar('armour', SZ); await set('type', 'Bow', 'change'); await noBar('bow', SZ);
  // 工藝台直接取代
  await set('type', 'Boots', 'change'); await click('#fresh'); await click('[data-o=alch]'); for (let i = 0; i < 300 && cnt(await T('card')) !== '2,2'; i++) await click('[data-o=chaos]');
  await click('#bsub [data-p="1"]'); await click('#bench button:not(.off)'); console.log('craft1:', await T('card')); await cmd('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }); await wait(150); await shot('sw.png', 1366, 768);
  await click('#bsub [data-p="m"]'); await ev(`[...document.querySelectorAll('#bench button')].find(b=>b.querySelector('b').textContent==='後綴無法被變更').click()`); console.log('craft2:', await T('card'), '|', await T('spent'), '|', await T('log'));
  await click('#fresh'); await click('[data-o=transmute]'); for (let i = 0; i < 50 && !/^1,0$/.test(cnt(await T('card'))); i++) await click('[data-o=alt]'); await click('#beabox>summary'); if (!await ev('document.getElementById("beabox").open')) await click('#beabox>summary'); await click('#besub [data-p="b"]'); await wait(100); await click('#beast [data-a="1"]'); console.log('bless:', await T('card'), '|', await T('beast'), '|', (await T('spent')).slice(-60)); await ev('document.getElementById("beabox").open=true'); await shot('bl.png', 1366, 768); await cmd('Page.reload'); await wait(2500); console.log('bless reload:', await T('card'), (await ev('__sim.pobText()')).split('\n').slice(-3).join('/')); await click('#fresh');
  { const openB = async p => { if (!await ev('document.getElementById("beabox").open')) await click('#beabox>summary'); await click(`#besub [data-p="${p}"]`); await wait(100); };
    await click('[data-o=transmute]'); await openB('i'); await click('#beast [data-i="new"]'); const a = await T('card'); await click('[data-o=regal]'); await cmd('Page.reload'); await wait(2500); await openB('i'); console.log('imprint list:', await T('beast'), '|', await T('card')); await shot('b2.png', 1366, 768); await click('#beast [data-i="0"]'); console.log('imprint back:', (await T('card')) === a ? 'same' : 'BAD ' + a + ' // ' + await T('card'), '|', await T('beast'));
    await click('[data-o=regal]'); await openB('c'); console.log('beast c:', await T('beast')); await shot('b1.png', 1366, 768); await openB('v'); console.log('beast v:', await T('beast')); await shot('b3.png', 1366, 768); await openB('b'); await shot('b4.png', 1366, 657); console.log('beast pages:', await ev('document.getElementById("beast").nextElementSibling.innerText')); await openB('c'); await click('#beast [data-b="b_meta"]'); console.log('meta:', await T('card'), '|', await T('msg'), '|', (await T('spent')).slice(-60)); await click('#fresh'); }
  // 裝備卡：詞綴最多、行數最多時也不能有捲軸或被切掉
  { const BS = JSON.parse(fs.readFileSync(path.join(site, 'bases.json'))), MS = JSON.parse(fs.readFileSync(path.join(site, 'mods.json'))), EL = JSON.parse(fs.readFileSync(path.join(site, 'eld.json'))), CR = JSON.parse(fs.readFileSync(path.join(site, 'cor.json')));
    const nm = m => [m.k, [...m.e.matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map(r => r[2]), 0], len = m => m.z.split('\n').length * 100 + m.z.length;
    for (const [e, inf] of [['Astral Plate', []], ['Titan Greaves', []], ['Astral Plate', ['elder', 'shaper']], ['Large Cluster Jewel', []], ['Spine Bow', ['elder']]]) {
      const b = BS.find(x => x.e === e), tags = new Set([...b.g, ...inf.map(i => b.f[i])]), pool = MS.filter(m => m.d === b.d && m.w.some(([t, w]) => w > 0 && tags.has(t))).sort((p, q) => len(q) - len(p)), n = b.t === 'Cluster' ? 2 : 3, pick = p => { const u = new Set(), o = []; for (const m of pool) if (o.length < n && m.p === p && !m.g.some(g => u.has(g))) { m.g.forEach(g => u.add(g)); o.push(nm(m)); } return o; };
      const tg = { 'Body Armour': 'body_armour', Boots: 'boots' }[b.t], el = tg && !inf.length ? [0, 1].map(s => { const m = EL.filter(x => x.s === s && x.w[tg]).sort((p, q) => q.z[5].length - p.z[5].length)[0]; return [m.k, 6, [...m.e[5].matchAll(/\((-?[\d.]+)-(-?[\d.]+)\)/g)].map(r => r[2])]; }) : null;
      const sv = { v: 1, e, ilvl: 86, ii: inf, inf, r: 2, k: 0, c: 0, m: [...pick(1), ...pick(0)], el, s: b.so ? { c: Array(b.so).fill('w'), l: Array(b.so - 1).fill(true) } : undefined, x: el ? { t: 'none', imps: [] } : undefined, goals: [], all: true, how: 'alt', log: [], spent: {}, odds: {} };
      await ev(`localStorage.setItem('poe-craft-sim',${JSON.stringify(JSON.stringify(sv))})`); await cmd('Page.reload'); await wait(2000);
      for (const [w, h] of [[1366, 768], [1366, 657], [1440, 900], [1920, 1080], [375, 800]]) { await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await wait(250);
        const r = await ev(`(()=>{const c=document.getElementById('card');return [c.scrollHeight-c.clientHeight,c.style.getPropertyValue('--pz'),c.style.getPropertyValue('--z'),c.querySelectorAll('li').length].join()})()`); if (w === 1440) console.log('labels', await ev(`[...document.querySelectorAll('#card li small:last-child')].map(x=>x.textContent).join('、')`)); if (e === 'Astral Plate' && inf.length && (w === 1440 || w === 375)) await shot('inf' + w + '.png', w, h); console.log(+r.split(',')[0] > 1 ? 'BAD card' : 'card', e, inf.length, w, h, r); if (h < 800) await shot('c_' + e.replace(/ /g, '') + inf.length + h + '.png', w, h); } } }
  // 隱匿、說明框、官方文字
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }); await set('type', 'Boots', 'change'); await click('#fresh'); await click('[data-o=alch]'); await click('#vebox>summary'); await wait(100); await shot('v1.png', 1440, 900);
  await click('[data-o=vcha]'); console.log('veil:', await T('msg'), await T('vehint'), await ev('document.getElementById("vego").innerText')); await shot('v2.png', 1440, 900);
  await click('#vego'); console.log('offer:', await T('velist')); await noBar('offer', SZ); await cmd('Page.reload'); await wait(2500); await click('#vebox>summary'); console.log('offer after reload:', await T('velist')); await shot('v3.png', 1366, 768);
  await click('#velist button:not(.off)'); console.log('unveiled:', await T('card')); await cmd('Page.reload'); await wait(2500); console.log('reload:', await T('card')); console.log('POB', await ev('__sim.pobText()'));
  const hover = async s => { const p = await ev(`(()=>{const r=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p[0], y: p[1] }); await wait(80); return ev(`(()=>{const t=document.getElementById('tip'),r=t.getBoundingClientRect();return t.hidden?'(hidden)':t.innerText.replace(/\\n+/g,' / ')+' | '+(r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight)})()`); };
  for (const [p, l] of [['vebox', ['[data-o=vcha]', '[data-o=vexa]', '[data-o=faug]', '[data-o=fregal]', '[data-o=fexalt]']], ['curbox', ['[data-o=chaos]', '[data-o=divine]']], ['eldbox', ['[data-o=e04]', '[data-o=conf]']], ['essbox', ['#ess button']], ['fosbox', ['#fos button']], ['benbox', ['#bench .cost']], ['harbox', ['#harvest .cost']]]) { await ev(`document.getElementById('${p}').open||document.querySelector('#${p}>summary').click()`); await wait(100); for (const s of l) console.log('tip', s, await hover(s)); if (p === 'essbox') await shot('v4.png', 1366, 768); }
  console.log('tip none:', await hover('h1')); await click('#curbox>summary'); await wait(80); if (!await ev('document.getElementById("curbox").open')) await click('#curbox>summary'); await hover('[data-o=exalt]'); await shot('v5.png', 1366, 768);
  console.log('no tip text', await ev(`[...document.querySelectorAll('[data-tip]')].map(e=>e.dataset.tip).filter(n=>{const x=document.querySelector('#tip');return !n}).length`));
  await shot('e.png', 720, 1900); await shot('f.png', 375, 2400);
  console.log('errors', errs); ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' })); await wait(1500); srv.close(); process.exit();
})();
