{
const $ = id => document.getElementById(id), E = Engine;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TYPES = [['Helmet', '頭部'], ['Body Armour', '胸甲'], ['Gloves', '手套'], ['Boots', '鞋子'], ['Shield', '盾'], ['Amulet', '項鍊'], ['Ring', '戒指'], ['Belt', '腰帶'], ['Quiver', '箭袋'], ['Jewel', '珠寶'], ['Cluster', '星團珠寶'], ['Flask', '藥劑'], ['Wand', '法杖'], ['Sceptre', '權杖'], ['Staff', '長杖'], ['Dagger', '匕首'], ['Claw', '爪'], ['Bow', '弓'], ['One Handed Sword', '單手劍'], ['One Handed Axe', '單手斧'], ['One Handed Mace', '單手錘'], ['Two Handed Sword', '雙手劍'], ['Two Handed Axe', '雙手斧'], ['Two Handed Mace', '雙手錘']];
const INF = [['shaper', '塑者', 'Shaper'], ['elder', '尊師', 'Elder'], ['crusader', '聖戰軍王', 'Crusader'], ['eyrie', '救贖者', 'Redeemer'], ['basilisk', '狩獵者', 'Hunter'], ['adjudicator', '總督軍', 'Warlord']];
const RAR = ['普通', '魔法', '稀有'], COLOR = ['#d6cfcf', 'var(--magic)', 'var(--rare)'], META = /cannot be changed|3 Crafted|Cannot roll/;
// 遊戲原圖（圖集）：art.s 圖集大小、art.b 底材位置、art.c 通貨位置，位置是 [x, y, 寬, 高]
const pic = (sheet, p, w, h) => { if (!p) return ''; const k = Math.min(w / p[2], h / p[3], 1), [W, H] = ART.s[sheet]; return `<i class="art" style="width:${p[2] * k}px;height:${p[3] * k}px;background-image:url(img/${sheet}.webp);background-position:${-p[0] * k}px ${-p[1] * k}px;background-size:${W * k}px ${H * k}px"></i>`; };
const ico = (z, s) => `<span class="ico" style="width:${s}px;height:${s}px" aria-hidden="true">${ART.c[z] ? pic('currency', ART.c[z], s, s) : pic('beast', ART.m[z], s, s)}</span>`;
const basePic = (b, w, h) => pic(b.t.replace(/ /g, '-'), ART.b[b.e], w, h);
const costHtml = l => l.map(([n, k]) => `<span class="cost" data-tip="${esc(n)}">${k.toLocaleString()} ${ico(n, 24)}<span>${esc(n)}</span></span>`).join('');
let BASES, MODS, BENCH, ESS, FOS, ART, COR, ELD, ENC, VEI, TIP, byKey, corKey, st, it, undo = [], view = 'blank', opened = new Set(), stopFlag = false, running = false;

const fresh = () => ({ b: st.base, l: st.ilvl, inf: st.inf, k: st.base.s ? st.base.s[st.k].t : undefined, r: 0, m: [], s: st.base.so ? { c: ['w'], l: [] } : undefined });
// 固定詞綴：腐化 > 異能 > 底材原本的
const impLines = en => {
  const b = it.b, base = E.showBase(it, en), x = it.x, l = [];
  if (b.s) l.push(clusterLines(en));
  if (it.en) l.push(en ? E.text(it.en, 1).split('\n').map(q => '{enchant}' + q).join('\n') : '附魔：' + E.text(it.en) + enNow());
  if (base && !it.el && (!x || !x.imps.length || x.kb)) l.push(base);
  if (it.el) it.el.forEach((y, s) => y && l.push(en ? E.text(y, 1).split('\n').map(q => (s ? '{eater}' : '{exarch}') + q).join('\n') : `${SIDE[s]}（${E.EN[y.t - 1]}）\n${E.text(y)}`));
  if (x) x.imps.forEach(y => l.push(E.show(it, y, en, 1)));
  if (it.gi) l.push(en ? 'Item sells for much more to vendors' : '商人收購價大幅提高');
  return l;
};
// 花園品質附魔：照目前品質算出的數值
const enNow = () => { const o = it.en.d.k.startsWith('hen_') && E.orbs['he_' + it.en.d.k.slice(4)], q = it.q?.t === 'n' ? it.q.v : 0; return o && q >= o.per ? `（目前 ${o.u.replace('#', Math.floor(q / o.per))}）` : ''; };
const qName = q => q.t === 'n' ? '品質' : `品質（${E.CATA.find(c => c[0] === q.t)[2].replace(/([^綴])$/, '$1詞綴')}）`;
const implicit = en => impLines(en).join('\n');
const clusterLines = (en) => { const b = it.b; const h = b.h[st.c], s = b.s[st.k]; return en ? h[2] + '\n' + s.e : h[1] + '\n' + s.z; };
const clampCluster = () => { const s = st.base.s; if (!s) return; if (!(st.k < s.length)) st.k = 0; if (!(st.c < st.base.h.length)) st.c = st.base.h.length - 1; };
const goalOf = m => ({ f: E.family(m), l: m.l, p: m.p, z: m.z });

// ---------- 存檔（只存在這個瀏覽器） ----------
const pack = () => ({ v: 1, e: st.base.e, ilvl: st.ilvl, inf: st.inf, k: st.k, c: st.c, ...packIt(it), spent: st.spent, goals: st.goals, all: st.all, how: $('how').value, ess: E.sel.ess?.e, et: $('esst').value, fos: E.sel.fos.map(f => f.e), x: packX(it.x), don: E.sel.don && { e: E.sel.don.b.e, l: E.sel.don.l, si: E.sel.don.si, ...packIt(E.sel.don) }, rec: E.sel.rec && { e: E.sel.rec.b.e, l: E.sel.rec.l, si: E.sel.rec.si, k: E.sel.rec.k, ...packIt(E.sel.rec) }, log: st.log.slice(0, 40), odds: { ...E.settings } });
const packIt = i => ({ q: i.q, ii: i.inf, r: i.r, m: i.m.map(x => [x.d.k, x.v, x.c, x.fr, x.of]), s: i.s, gi: i.gi, en: i.en && [i.en.d.k, i.en.v], el: i.el && i.el.map(y => y && [y.m.k, y.t, y.v]), im: i.im && i.im.length ? i.im.map(packIt) : undefined });
const extra = (s, b) => {
  const e = [...ENC, ...E.HEN].find(x => x.k === s.en?.[0]), el = (s.el || []).map(y => { const m = y && ELD.find(x => x.k === y[0]); return m ? { ...E.mkEld(m, y[1]), v: y[2] } : null; });
  const q = s.q && s.q.v > 0 && (s.q.t === 'n' || E.CATA.some(c => c[0] === s.q.t)) ? { t: s.q.t, v: Math.min(30, +s.q.v) } : undefined;
  return { q, s: b.so ? s.s || { c: ['w'], l: [] } : undefined, gi: s.gi, en: e ? { d: e, v: s.en[1] } : undefined, el: el.some(Boolean) ? el : null, ...(s.im ? { im: s.im.map(y => { const z = extra(y, b); return { inf: y.ii || [], r: y.r, m: unpackM(y.m), gi: z.gi, en: z.en, el: z.el }; }) } : {}) };
};
const unpackM = m => (m || []).filter(x => byKey[x[0]]).map(x => ({ d: byKey[x[0]], v: x[1], c: x[2], fr: x[3] || undefined, ...(x[4] ? { of: x[4].filter(k => byKey[k]) } : {}) }));
const packX = x => x && { ...x, imps: x.imps.map(y => [y.d.k, y.v]) };
const unpackX = x => !x ? undefined : { ...x, imps: (x.imps || (x.k ? [[x.k, x.v]] : [])).filter(y => corKey[y[0]]).map(y => ({ d: corKey[y[0]], v: y[1] })) };
const save = () => { try { localStorage.setItem('poe-craft-sim', JSON.stringify(pack())); } catch { } };
function unpack(s) {
  const base = s && BASES.find(b => b.e === s.e);
  if (!base) return false;
  st = { base, type: base.t, ilvl: s.ilvl, inf: s.inf || [], k: s.k || 0, c: s.c ?? 99, spent: s.spent || {}, goals: s.goals || [], all: s.all !== false, log: s.log || [] };
  E.sel.ess = ESS.find(e => e.e === s.ess) || null; E.sel.fos = (s.fos || []).map(n => FOS.find(f => f.e === n)).filter(Boolean).slice(0, 4); $('esst').value = s.et || '7';
  Object.assign(E.settings, s.odds || {}); $('how').value = s.how || 'alt'; clampCluster();
  it = { ...fresh(), inf: s.ii || s.inf || [], r: s.r, m: unpackM(s.m), x: unpackX(s.x), ...extra(s, base) };
  const d = s.don, db = d && BASES.find(b => b.e === d.e);
  const c = s.rec, cb = c && BASES.find(b => b.e === c.e);
  E.sel.rec = cb ? { b: cb, l: c.l, inf: c.ii, si: c.si || [], k: c.k, r: c.r, m: unpackM(c.m), ...extra(c, cb) } : null;
  E.sel.don = db ? { b: db, l: d.l, inf: d.ii, si: d.si || [], r: d.r, m: unpackM(d.m), ...extra(d, db) } : null;
  return true;
}
function sample() {
  st = { base: BASES.find(b => b.e === 'Titan Greaves'), type: 'Boots', ilvl: 85, inf: ['elder'], k: 0, c: 0, spent: {}, goals: [], all: true, log: ['範例：尊師的巨人脛甲，已經先洗過一次'] };
  it = fresh(); it.r = 2; E.use(it, 'chaos');
  const sp = E.cands(it).list.find(c => c.m.e === '+1 to Level of all Raise Spectre Gems');
  if (sp) st.goals.push(goalOf(sp.m));
}

// ---------- 動作 ----------
const say = t => { $('msg').textContent = t; };
const spend = (n, k = 1) => { st.spent[n] = (st.spent[n] || 0) + k; };
const mark = () => { undo.push({ it: E.clone(it), don: E.sel.don, rec: E.sel.rec, set: [st.base, st.ilvl, st.inf], spent: { ...st.spent }, log: st.log.slice() }); if (undo.length > 100) undo.shift(); };
const note = t => { st.log.unshift(t); st.log.length = Math.min(st.log.length, 60); };
const reached = () => st.goals.length && E.done(it, st.goals, st.all);
function orb(id) {
  if (running) return;
  const o = E.orbs[id];
  mark();
  const cost = E.costOf(id, it), why = E.use(it, id);
  if (why) { undo.pop(); return say(`${o.n}：${why}`); }
  if (o.ql) {
    let k = 1; if (qAll && o.ql < 3) while (!E.use(it, id)) k++;
    spend(o.n, k); note(`${o.n} ${k} 顆 → ${qName(it.q)} ${it.q.v}%`); say(`${qName(it.q)} +${it.q.v}%，用了 ${k} 顆${o.n}`); return draw();
  }
  cost.forEach(([n, k]) => spend(n, k)); note(o.sk ? `${o.sk > 1 ? '工藝台：' : ''}${o.n} → ${it.s.c.length} 個插槽，最長 ${E.longest(it.s.l)} 連線` : it.x ? `${o.n} → ${vaalText()}` : `${o.n} → ${RAR[it.r]}，${it.m.length} 條詞綴`);
  say(it.x && !o.sk ? vaalText() : reached() ? '目標達成' : E.hidden(it) && o.ve ? '有 1 條隱匿詞綴，可以揭露了' : ''); draw();
}
const vaalText = () => it.x.tw ? { imp: '第二次汙染：加上腐化固定詞綴', sock: '第二次汙染：白色插槽全部變成有色', gone: '物品被摧毀了' }[it.x.t2] : ({ none: '只有汙染，沒有其他變化', imp: '固定詞綴變成腐化詞綴', rare: it.b.t === 'Jewel' || it.b.s ? '重洗成隨機稀有珠寶' : '重洗成隨機稀有裝', sock: '1 個白色插槽變成有色', uniq: '變成瓦爾傳奇珠寶' })[it.x.t];
// 喚醒者之玉的祭品
function donate() {
  if (running) return;
  const why = E.canDonate(it);
  if (why) return say(why);
  mark(); E.sel.don = { ...E.clone(it), si: st.inf }; it = fresh(); note('放上祭品，換一件新的底材'); say('祭品放好了。把底材換成另一種勢力，做第二件。'); draw();
}
function swapDon() {
  const d = E.sel.don;
  if (running || !d) return;
  const why = E.canDonate(it), bare = !it.r && !it.x;
  if (why && !bare) return say(why);
  const mine = bare ? null : { ...E.clone(it), si: st.inf };
  st.base = d.b; st.type = d.b.t; st.ilvl = d.l; st.inf = d.si; clampCluster();
  it = { b: d.b, l: d.l, inf: d.inf, r: d.r, m: d.m, s: d.s, gi: d.gi, el: d.el, en: d.en, im: d.im, q: d.q }; E.sel.don = mine; undo = []; say(mine ? '兩件對調了' : '拿回祭品了'); drawSetup(); draw();
}
function drawDonor() {
  const d = E.sel.don, why = E.canDonate(it), l = d ? E.infMods(d) : [];
  $('donor').innerHTML = d ? `<div class="don"><span class="th">${basePic(d.b, 56, 56)}</span><div><b>祭品：${esc(d.b.n)}</b><small>${INF.find(i => i[0] === d.inf[0])[1]}　物品等級 ${d.l}</small>${l.map(x => `<p>${esc(E.text(x))}</p>`).join('') || '<p>沒有勢力詞綴，只會帶過去勢力。</p>'}${l.length > 1 ? `<small>${l.length} 條隨機留 1 條</small>` : ''}</div></div><div class="row"><button id="dswap">${it.r || it.x ? '和目前這件對調' : '拿回祭品'}</button><button id="ddrop">丟掉祭品</button></div>`
    : `<p class="hint">喚醒者之玉要兩件：祭品會被摧毀，另一件留下。兩件各保留 1 條勢力詞綴，其他重洗。</p><div class="row"><button id="dput" class="${why ? 'off' : ''}" title="${esc(why)}">把目前這件放成祭品</button></div>`;
}
function drawVaal() {
  const b = it.b, fl = b.t === 'Flask'; $('vbox').hidden = fl;
  if (fl) return;
  const { out, total } = E.vaalPool(it);
  const four = [['沒有變化', ''], ['固定詞綴變成腐化詞綴', b.s ? '附加天賦不變' : b.i || it.el ? '原本的固定詞綴會消失' : ''], E.isJewel(b) ? ['重洗成隨機稀有珠寶', ''] : ['重洗成 6 條詞綴的稀有裝', '鎖住和破裂的詞綴會留下'], b.d === 'jewel' ? ['變成瓦爾傳奇珠寶', ''] : b.so ? ['1 個白色插槽變成有色', '沒有白色插槽就沒有變化'] : ['等於沒有變化', E.isJewel(b) ? '這種珠寶沒有查到第 4 種結果' : '這個部位沒有插槽']];
  $('vfour').innerHTML = four.map(([z, s]) => `<li><b>25%</b><span>${z}${s ? `<small>${s}</small>` : ''}</span></li>`).join('');
  $('vsum').textContent = `可能的腐化詞綴（${out.length} 種）`;
  $('vlist').innerHTML = out.sort((x, y) => y[1] - x[1] || x[0].z.localeCompare(y[0].z)).map(([m, w]) => `<li><span>${esc(m.z)}</span><em>${(100 * w / total).toFixed(1)}%</em></li>`).join('');
  const why = E.orbs.altar.can(it); const ab = $('vsub').querySelector('[data-p=a]'); ab.hidden = E.isJewel(b); if (ab.hidden && ab.ariaPressed === 'true') subTab($('vsub'), 'v'); $('altar').className = 'go' + (why ? ' off' : ''); $('altar').title = why;
}
// ---------- 插槽和連線 ----------
const HUE = { w: '白', r: '紅', g: '綠', b: '藍' };
const sockHtml = s => `<div class="socks" role="img" aria-label="插槽：${s.c.map((c, i) => (i ? s.l[i - 1] ? '連' : '、' : '') + HUE[c]).join('')}">${s.c.map((c, i) => (i ? `<i class="${s.l[i - 1] ? 'ln' : ''}"></i>` : '') + `<b class="s-${c}"></b>`).join('')}</div>`;
function drawSock() {
  $('sockbox').hidden = !it.s; if (!it.s) return;
  const all = Object.entries(E.orbs);
  $('sorbs').innerHTML = all.filter(([, o]) => o.sk === 1).map(orbBtn).join('');
  $('sbench').innerHTML = all.filter(([, o]) => o.sk === 2).map(([k, o]) => { const why = o.can(it); return `<button data-o="${k}" class="${why ? 'off' : ''}" aria-disabled="${!!why}" title="${esc(why)}"><span>${o.n}</span><em>${costHtml(E.costOf(k, it))}</em></button>`; }).join('');
  $('sinfo').textContent = `目前 ${it.s.c.length} 個插槽，最多 ${E.maxSock(it)} 個（物品等級 ${it.l}）。`;
}
function linkAll() {
  if (running) return;
  const why = E.orbs.fus.can(it); if (why) return say(`鏈結石：${why}`);
  mark(); let n = 0; while (n < 200000 && !E.use(it, 'fus')) n++;
  spend('鏈結石', n); note(`鏈結石洗到 ${it.s.c.length} 連線：${n.toLocaleString()} 顆`); say(`用了 ${n.toLocaleString()} 顆鏈結石，${it.s.c.length} 個插槽全部連線`); draw();
}
// ---------- 異能固定詞綴 ----------
const SIDE = ['灼烙總督', '吞噬天地'], TARM = ['Body Armour', 'Helmet', 'Gloves', 'Boots'];
let eg = { s: 0, t: 1, k: '' };
let pcat = 0;
const facing = z => z.startsWith('在傳奇頭目') ? 1 : z.startsWith('在巔峰頭目') ? 2 : 0;
function drawEld() {
  const ok = TARM.includes(it.b.t); $('eldbox').hidden = !ok; if (!ok) return;
  const all = Object.entries(E.orbs).filter(([, o]) => o.el), why = E.orbs.e01.can(it), dom = E.domSide(it);
  $('eorbs').innerHTML = all.map(orbBtn).join('');
  $('einfo').textContent = why ? why : !it.el ? '灰燼加灼烙總督（紅王）詞綴，靈液加吞噬天地（藍王）詞綴。' : (dom < 0 ? '兩邊強度相同，沒有支配。' : `${SIDE[dom]}支配，異能通貨作用在${dom ? '後綴' : '前綴'}。`) + (it.el[0] && it.el[1] ? `衝突寶珠：${Math.round(100 * E.conflictUp(it))}% 升灼烙總督，${Math.round(100 - 100 * E.conflictUp(it))}% 升吞噬天地。` : '');
  $('es0').ariaPressed = !eg.s; $('es1').ariaPressed = !!eg.s; $('et').value = eg.t;
  const { out, total } = E.eldPool(it, eg.s, eg.t), w = words($('eq').value);
  const l = out.map(([m, x]) => [m, x, { z: m.z[eg.t - 1], e: m.e[eg.t - 1] }]).filter(x => match(x[2], w) && (w.length || facing(x[2].z) === pcat)).sort((a, b) => b[1] - a[1] || a[2].z.localeCompare(b[2].z));
  $('elist').innerHTML = l.map(([m, x, d]) => `<button data-k="${m.k}" aria-pressed="${m.k === eg.k}"><span>${esc(d.z)}</span><em>${(100 * x / total).toFixed(2)}%</em></button>`).join('') || '<p>沒有符合的詞綴。</p>';
  const g = out.some(x => x[0].k === eg.k); $('ego').className = 'go' + (!g || why || eg.t > 4 ? ' off' : '');
  $('ego').textContent = eg.t > 4 ? '精緻、完美只能靠衝突寶珠' : `用${E.orbs[`e${eg.s}${eg.t}`].n}洗到選的這條`;
}
function eldGo() {
  if (running || eg.t > 4) return;
  const id = `e${eg.s}${eg.t}`, why = E.orbs[id].can(it);
  if (why) return say(why);
  if (!E.eldPool(it, eg.s, eg.t).out.some(x => x[0].k === eg.k)) return say('先在清單選一條詞綴');
  mark(); let n = 0; do { E.use(it, id); n++; } while (it.el[eg.s].m.k !== eg.k && n < 100000);
  spend(E.orbs[id].n, n); note(`${E.orbs[id].n}洗到指定詞綴：${n} 顆`); say(`洗到了，用了 ${n.toLocaleString()} 顆${E.orbs[id].n}`); draw();
}
// ---------- 隱匿、穢生 ----------
function drawVeil() {
  $('veorbs').innerHTML = Object.entries(E.orbs).filter(([, o]) => o.ve).map(orbBtn).join('');
  const x = E.hidden(it), no = E.isJewel(it.b) || it.b.t === 'Flask'; $('veil').hidden = no; if (no) return;
  const side = x ? [x.d.p] : [1, 0];
  $('vehint').textContent = !x ? '用隱匿混沌石或隱匿崇高石後，在這裡揭露，3 個選項選 1 個。' : x.of ? '選 1 條，選了就固定。' : '先用工藝台做一條同類詞綴，可以擋掉不想要的選項。';
  $('vego').hidden = !x || !!x.of; $('vego').textContent = x ? `揭露${x.d.z}` : '';
  $('velist').innerHTML = x && x.of ? x.of.map(k => { const no = E.taken(it, k); return `<button data-k="${k}" class="${no ? 'off' : ''}"><span>${esc(byKey[k].z)}</span><em>${no ? '已有同類' : '選這條'}</em></button>`; }).join('')
    : side.map(p => `<h3>${p ? '前綴' : '後綴'}<small>出現在 3 個選項中的機率</small></h3>` + E.veilOdds(it, p).map(([m, q]) => `<div class="ro"><span>${esc(m.z)}</span><em>${(100 * q).toFixed(1)}%</em></div>`).join('')).join('');
}
function reveal() { if (running) return; mark(); const why = E.reveal(it); if (why) { undo.pop(); return say(why); } pageOf.velist = 0; note('揭露：抽出 3 個選項'); say('選 1 條詞綴'); draw(); }
function unveil(k) { if (running) return; mark(); const why = E.unveil(it, k); if (why) { undo.pop(); return say(why); } note(`揭露：${byKey[k].z.replace(/\n/g, '、')}`); say(''); draw(); }
// ---------- 品質和催化劑 ----------
let qAll = true;
function drawQual() {
  const kind = E.qKind(it.b); $('qubox').hidden = !kind; if (!kind) return;
  const g = E.qGain(it.l), a = Math.floor(g), f = g - a, tag = { a: '護甲、閃避、能量護盾', w: '物理傷害', f: '回復量或持續時間' }[kind];
  $('quinfo').textContent = `${it.q ? `目前${qName(it.q)} ${it.q.v}%。` : '目前沒有品質。'}物品等級 ${it.l}，1 顆加 ${f > .001 ? `${a}%（${Math.round(100 - 100 * f)}%）或 ${a + 1}%（${Math.round(100 * f)}%）` : a + '%'}。${kind === 'j' ? '換另一種催化劑會從 0% 重新開始。' : `品質 20% 時${tag}多 20%${kind === 'f' ? '' : '，也會提高插槽有色的機率'}。`}`;
  $('quorbs').innerHTML = Object.entries(E.orbs).filter(([k, o]) => o.ql && (kind === 'j' ? o.ql === 2 || k === 'qtc' : ({ a: ['qa', 'qta'], w: ['qw', 'qtw'], f: ['qf'] })[kind].includes(k))).map(orbBtn).join('');
  $('quall').ariaPressed = qAll; $('quall').textContent = `一次加到 20%：${qAll ? '開' : '關'}`;
}
// ---------- 合成器 ----------
// rc：m 模式（r 隨機、p 指定）、want 勾選的詞綴（物件）、base 想要的底材（-1 不限、0 放進去的、1 目前這件）、pct 指定模式的成功率
let rc = { m: 'r', want: [], base: -1, pct: 25 }, recMemo = [];
const recKeep = a => { const l = [...a.m, ...it.m]; rc.want = rc.want.filter(x => l.includes(x)); };
const recPut = () => ({ ...E.clone(it), si: st.inf });
const recLoad = d => { st.base = d.b; st.type = d.b.t; st.ilvl = d.l; st.inf = d.si || []; clampCluster(); it = { b: d.b, l: d.l, inf: d.inf, k: d.k, r: d.r, m: d.m, s: d.s, gi: d.gi, el: d.el, en: d.en, im: d.im, q: d.q }; };
const recOdds = () => { const a = E.sel.rec; if (recMemo[0] !== a.m || recMemo[1] !== it.m || recMemo[2] !== a.b || recMemo[3] !== it.b || recMemo[4] !== it.inf || recMemo[5] !== it.x || recMemo[6] !== a.inf) recMemo = [a.m, it.m, a.b, it.b, it.inf, it.x, a.inf, E.recOdds(a, it)]; return recMemo[7]; };
// 勾選的詞綴裡，同一類（兩件都有）只要留下其中一條就算
const recHit = o => (rc.base < 0 || o.base === rc.base) && rc.want.every(x => o.m.some(y => rc.want.includes(y.x) && y.p === x.d.p && y.x.d.g.some(g => x.d.g.includes(g))));
const pctText = q => { const n = 100 * q; return (n >= 10 ? n.toFixed(1) : n >= .1 ? n.toFixed(2) : n > 0 ? n.toFixed(3) : '0') + '%'; };
function drawRec() {
  const no = E.isJewel(it.b) || it.b.t === 'Flask'; $('recbox').hidden = no; if (no) return;
  const a = E.sel.rec, why = a ? E.recPair(a, it) : E.recNo(it), p = rc.m === 'p';
  $('recsub').hidden = $('recopt').hidden = $('recgo').hidden = $('recsum').hidden = !a;
  $('rechint').textContent = !a ? '合成器把兩件同部位的裝備變成一件，前綴和後綴分開抽。先做好第一件放進來，再換底材做第二件。' : why ? `${why}。先把目前這件做好。` : p ? '勾選要留的詞綴，成功率填遊戲裡顯示的數字。失敗時兩件都會消失。' : '勾選想要的詞綴，下面會算出全部留下的機率。右邊是每條單獨留下的機率。';
  const side = (d, z) => `<div class="rs"><span class="th">${basePic(d.b, 34, 34)}</span><span>${z}：${esc(d.b.n)}<small>物品等級 ${d.l}${d.inf.map(k => '　' + INF.find(i => i[0] === k)[1]).join('')}${d.q ? `　品質 ${d.q.v}%` : ''}</small></span></div>`;
  $('recitems').innerHTML = a ? side(a, 'A') + side(it, 'B') : `<button id="rput" class="go${why ? ' off' : ''}" title="${esc(why)}">把目前這件放進合成器</button>`;
  if (!a) { $('reclist').innerHTML = ''; return; }
  recKeep(a);
  const l = why ? [] : E.recMods(a, it), odds = why || p ? [] : recOdds(), pr = m => odds.reduce((s, o) => s + (o.m.some(y => y.x === m.x) ? o.q : 0), 0), pair = [a, it];
  if (p && rc.base < 0) rc.base = 0;
  $('recbase').innerHTML = (p ? [] : [[-1, '底材不限']]).concat([[0, '要 A 的底材'], [1, '要 B 的底材']]).map(([v, z]) => `<button data-v="${v}" aria-pressed="${rc.base === v}">${z}</button>`).join('');
  $('recpl').hidden = !p; if (document.activeElement !== $('recpct')) $('recpct').value = rc.pct;
  $('reclist').innerHTML = [1, 0].flatMap(s => l.map((m, i) => [m, i]).filter(([m]) => m.p === s).map(([m, i]) => {
    const only = E.fits(m.x, pair[m.i], pair[1 - m.i]) ? '' : `　只能在 ${'AB'[m.i]} 的底材上`;
    return `<button data-n="${i}" aria-pressed="${rc.want.includes(m.x)}"><span>${esc(E.show(pair[m.i], m.x)).replace(/\n/g, '、')}<small>${'AB'[m.i]}　${s ? '前綴' : '後綴'}${m.x.fr ? '　破裂' : ''}${m.x.c ? '　工藝' : ''}${m.ex ? '　獨佔' : ''}${only}</small></span><em>${p ? '' : pctText(pr(m))}</em></button>`;
  })).join('');
  const bad = why || (p ? E.recCheck(a, it, rc.base, rc.want) : ''), q = why || p ? 0 : odds.reduce((s, o) => s + (recHit(o) ? o.q : 0), 0);
  $('recsum').innerHTML = why ? '' : p ? bad || `會留下勾選的 ${rc.want.length} 條，其他全部消失。` : rc.want.length || rc.base >= 0 ? `<b>${pctText(q)}</b> 符合勾選${q > 0 ? `，平均 ${(1 / q < 10 ? (1 / q).toFixed(1) : Math.round(1 / q).toLocaleString())} 次成功 1 次` : ''}` : '還沒勾選詞綴。';
  $('recgo').className = 'go' + (bad ? ' off' : ''); $('recgo').title = bad; $('recgo').textContent = p ? '指定合成' : '隨機合成';
}
function recGo() {
  const a = E.sel.rec; if (running || !a) return;
  const p = rc.m === 'p', why = E.recPair(a, it) || (p ? E.recCheck(a, it, rc.base, rc.want) : ''); if (why) return say(why);
  mark(); spend('合成器');
  const want = rc.want.slice(), r = p ? { base: rc.base, it: E.recPick(a, it, rc.base, want, rc.pct) } : E.recRandom(a, it), src = [a, { ...it, si: st.inf }][r.base];
  E.sel.rec = null;
  if (!r.it) { it = fresh(); note('指定合成失敗，兩件都消失'); say('合成失敗，兩件都消失了。可以按復原。'); drawSetup(); return draw(); }
  const hit = !p && want.length && recHit({ base: r.base, m: r.it.m.map(x => ({ x, p: x.d.p })) }), n = r.it.m.length;
  recLoad({ ...r.it, si: src.si }); it.im = undefined;
  note(`${p ? '指定' : '隨機'}合成 → ${'AB'[r.base]} 的底材，${n} 條詞綴`); say(`留下 ${'AB'[r.base]} 的底材和 ${n} 條詞綴${want.length && !p ? hit ? '，勾選的都有' : '，勾選的沒有全中' : ''}`); drawSetup(); draw();
}
// ---------- 藥劑附魔 ----------
// 右邊的功能一次只開一頁；換底材後目前這頁不能用，就回到通貨
const panes = [...document.querySelectorAll('.pane')];
const openPane = id => { panes.forEach(p => { p.open = p.id === id; }); };
// 清單放不下就分頁，不用捲動：先全部顯示量高度，再切成一頁一頁
let pageOf = {};
const fits = [...document.querySelectorAll('.fit')];
fits.forEach(l => { const p = document.createElement('div'); p.className = 'pager'; p.hidden = true; p.innerHTML = '<button data-d="-1">上一頁</button><span></span><button data-d="1">下一頁</button>'; l.after(p); });
function fit(l) {
  const p = l.nextElementSibling, kids = [...l.children];
  if (!l.closest('.pane').open || !l.offsetParent) return;
  kids.forEach(k => { k.hidden = false; }); l.style.minHeight = ''; p.hidden = true;
  const last = kids[kids.length - 1], room = () => Math.floor(l.getBoundingClientRect().height);
  if (!last || last.getBoundingClientRect().bottom - kids[0].getBoundingClientRect().top <= room() + 1) return;
  p.hidden = false;
  const h = room(), box = kids.map(k => { const r = k.getBoundingClientRect(); return [r.top, r.bottom]; }), page = [];
  let n = 0, top = box[0][0];
  box.forEach(([a, b], i) => { if (b - top > h + 1 && a > top) { n++; top = a; } page[i] = n; });
  // 小標題不要單獨留在頁尾
  kids.forEach((k, i) => { if (k.tagName === 'H3' && page[i + 1] > page[i]) page[i] = page[i + 1]; });
  const at = pageOf[l.id] = Math.min(pageOf[l.id] || 0, n);
  kids.forEach((k, i) => { k.hidden = page[i] !== at; });
  l.style.minHeight = h + 'px'; p.children[1].textContent = `${at + 1}／${n + 1}`;
  p.children[0].className = at ? '' : 'off'; p.children[2].className = at < n ? '' : 'off';
}
const fitAll = () => fits.forEach(fit);
fits.forEach(l => {
  new MutationObserver(() => fit(l)).observe(l, { childList: true });
  l.nextElementSibling.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { pageOf[l.id] = Math.max(0, (pageOf[l.id] || 0) + +b.dataset.d); fit(l); } });
});
{ const ro = new ResizeObserver(fitAll); document.querySelectorAll('.pane>.body').forEach(b => ro.observe(b)); document.fonts?.ready.then(fitAll); const rc = new ResizeObserver(() => it && fitCard()); rc.observe(document.querySelector('.mid')); rc.observe($('msg')); document.fonts?.ready.then(() => it && fitCard()); }
// 功能裡面的小分頁
function subTab(s, k) {
  s.querySelectorAll('button').forEach(b => { b.ariaPressed = b.dataset.p === k; });
  s.parentElement.querySelectorAll('.part').forEach(x => { x.hidden = x.dataset.part !== k; });
  if (s.id === 'hsub') { hcat = k; pageOf.harvest = 0; if (it) drawOrbs(); }
  if (s.id === 'bsub') { bcat = k; pageOf.bench = 0; $('bq').value = ''; if (it) drawBench(); }
  if (s.id === 'recsub') { rc.m = k; if (k === 'r') rc.base = -1; pageOf.reclist = 0; if (it) drawRec(); }
  if (s.id === 'besub') { becat = k; pageOf.beast = 0; if (it) drawBeast(); }
  if (s.id === 'psub') { pcat = +k; pageOf.elist = 0; $('eq').value = ''; if (it) drawEld(); }
  fitAll();
}
document.querySelectorAll('.sub').forEach(s => s.addEventListener('click', e => { const b = e.target.closest('button'); if (b) subTab(s, b.dataset.p); }));
function drawPanes() {
  $('tray').style.setProperty('--rows', Math.ceil(panes.filter(p => !p.hidden).length / 3));
  if (panes.some(p => p.open && p.hidden)) openPane('curbox');
  const why = E.orbs.vaal.can(it); $('vaalgo').className = 'go' + (why ? ' off' : ''); $('vaalgo').title = why;
  $('picked').hidden = !st.goals.length; $('pickn').textContent = `已選 ${st.goals.length} 個目標`;
}
function drawFlask() {
  const f = it.b.t === 'Flask'; $('flbox').hidden = !f; $('fosbox').hidden = $('harbox').hidden = f; if (!f) return;
  $('florbs').innerHTML = Object.entries(E.orbs).filter(([, o]) => o.fl).map(orbBtn).join('');
  $('flbench').innerHTML = ENC.map((x, i) => [x, i]).filter(([x]) => x.b).map(([x, i]) => `<button data-n="${i}"><span><b>${esc(x.z)}</b></span><em>${costHtml(ENCOST)}</em></button>`).join('');
}
const ENCOST = [['滴注石', 5], ['玻璃彈珠', 5]];
function enchant(i) {
  if (running) return;
  const why = E.canEnch(it); if (why) return say(why);
  const d = ENC[i]; mark(); it.en = { d, v: E.roll(d) }; ENCOST.forEach(([n, k]) => spend(n, k)); note(`工藝台附魔：${d.z}`); say(''); draw();
}
function craft(i) {
  if (running) return;
  const b = BENCH[i], why = E.canCraft(it, b);
  if (why) return say(`工藝台：${why}`);
  const old = E.swapOut(it, b), z = d => d.z.replace(/\n/g, '、');
  mark(); E.craftCost(it, b).forEach(([n, k]) => spend(n, k)); E.craft(it, b); note(`工藝台：${z(b)}${old ? `（取代${z(old.d)}）` : ''}`); say(''); draw();
}
function bless(i) {
  if (running) return;
  const d = E.BEAST[i], why = E.canBeast(it, d);
  if (why) return say(`野獸祝福：${why}`);
  mark(); E.beast(it, d); d.o.forEach(([n, k]) => spend(n, k)); note(`獸獵：${d.z}`); say(''); draw();
}
function imprint() {
  if (running) return;
  const why = E.canImprint(it);
  if (why) return say(`製造拓印：${why}`);
  mark(); E.imprint(it); E.IMPRINT.forEach(([n, k]) => spend(n, k)); note('獸獵：製造拓印'); say('拓印做好了，洗壞可以還原'); draw();
}
function restore(i) {
  if (running) return;
  const why = E.noImp(it);
  if (why) return say(`還原拓印：${why}`);
  mark(); E.restore(it, i); note(`用掉拓印，還原成${RAR[it.r]}物品`); say('已還原到拓印時的狀態'); draw();
}
function changed() {
  clampCluster(); it = fresh(); undo = []; $('res').textContent = ''; say('換了底材設定，從空白物品開始');
  const ok = new Set(E.cands(it).list.filter(c => c.w > 0).map(c => E.family(c.m) + '@' + c.m.l));
  st.goals = st.goals.filter(g => ok.has(g.f + '@' + g.l));
  drawSetup(); draw();
}
function setBase(b) { pageOf = {}; if (b !== st.base) { st.k = 0; st.c = 99; if (b.s) st.k = Math.max(0, b.s.findIndex(s => s.t === 'affliction_minion_damage')); } st.base = b; st.type = b.t; st.inf = st.inf.filter(i => b.f[i]); changed(); }

// ---------- 自動洗 ----------
const pause = () => new Promise(r => setTimeout(r)), LIMIT = 200000;
function lock(on) { running = on; stopFlag = false; $('stop').hidden = !on; $('once').hidden = $('many').hidden = on; }
async function runTo(item, used) {
  let n = 0, t = performance.now();
  const how = $('how').value, g = st.goals.slice(), all = st.all;
  while (!E.done(item, g, all)) {
    if (n >= LIMIT || stopFlag) return false;
    const id = E.autoStep(item, how, g, all);
    if (!id) return false;
    used[id] = (used[id] || 0) + 1; n++;
    if (n % 200 === 0 && performance.now() - t > 40) { await pause(); t = performance.now(); }
  }
  return true;
}
function ready() {
  const h = $('how').value, bad = h === 'fos' ? E.orbs.fos.can({ ...fresh(), r: 2 }) : h === 'ess' ? E.orbs.ess.can(fresh()) : '';
  if (bad) { $('res').textContent = bad + '。'; return false; }
  const why = E.impossible(st.goals, st.all, $('how').value, st.base);
  if (why) $('res').textContent = why;
  return !why;
}
const costs = u => { const o = {}; for (const id in u) for (const [n, k] of E.costOf(id)) o[n] = (o[n] || 0) + k * u[id]; return o; };
const usedText = u => Object.entries(costs(u)).map(([k, n]) => `${k} ${n.toLocaleString()}`).join('、') || '沒有用掉通貨';
$('once').onclick = async () => {
  if (running || !ready()) return;
  if (reached()) { $('res').textContent = '目前這件已經符合目標。想重洗的話，先用一次通貨。'; return; }
  mark(); lock(true); $('res').textContent = '洗裝中…';
  const u = {}, ok = await runTo(it, u);
  lock(false);
  Object.entries(costs(u)).forEach(([k, n]) => spend(k, n)); note(`自動洗：${usedText(u)}`);
  $('res').innerHTML = ok ? `<p>洗到了，這次用掉</p><strong>${usedText(u)}</strong>` : `<p>沒有洗到，已經用掉 ${usedText(u)}。</p><p>可能是按了停止、目標太難，或鎖住的詞綴擋住了。</p>`;
  say(ok ? '目標達成' : ''); draw();
};
$('many').onclick = async () => {
  if (running || !ready()) return;
  lock(true);
  const main = $('how').value, runs = [], sum = {}, start = performance.now();
  let fail = false;
  for (let i = 0; i < 200 && !stopFlag && !fail && performance.now() - start < 45000; i++) {
    const u = {};
    if (await runTo(fresh(), u)) { runs.push(u[main] || 0); const o = costs(u); for (const k in o) sum[k] = (sum[k] || 0) + o[k]; }
    else if (!stopFlag) fail = true;
    if (i % 5 === 0) { $('res').textContent = `已模擬 ${i + 1} 次…`; await pause(); }
  }
  lock(false); runs.sort((a, b) => a - b);
  if (fail) { $('res').textContent = `有一次洗不到：試了 ${LIMIT.toLocaleString()} 次還沒中，或這個底材不能這樣洗。`; return; }
  if (!runs.length) { $('res').textContent = '已停止。'; return; }
  const n = runs.length, avg = k => { const v = sum[k] / n; return v < 10 ? v.toFixed(1) : Math.round(v).toLocaleString(); };
  $('res').innerHTML = `<p>從空白底材開始，${n} 次的平均</p><strong>${Object.keys(sum).map(k => `${k} ${avg(k)}`).join('、')}</strong><p>一半的人用${E.orbs[main].n}洗 ${runs[n >> 1].toLocaleString()} 次以內就中，運氣差的一成要超過 ${runs[Math.floor(n * .9)].toLocaleString()} 次。</p>${n < 200 ? '<p>沒有跑滿 200 次，數字比較粗略。</p>' : ''}`;
};
$('stop').onclick = () => { stopFlag = true; };

// ---------- 畫面 ----------
function drawSetup() {
  $('type').value = st.type; $('ilvl').value = st.ilvl;
  $('inf').innerHTML = INF.map(([k, z]) => `<button data-i="${k}" aria-pressed="${st.inf.includes(k)}" class="${st.base.f[k] ? '' : 'off'}">${z}</button>`).join('');
  const cl = st.base.s; $('cl').hidden = !cl; $('infbox').hidden = !!cl;
  if (cl) { $('skill').innerHTML = cl.map((s, i) => `<option value="${i}">${esc(s.z.split('\n')[0].replace(/^附加的小(型)?天賦給予：/, ''))}</option>`).join(''); $('skill').value = st.k; $('nodes').innerHTML = st.base.h.map((h, i) => `<option value="${i}">${h[0]} 個天賦</option>`).join(''); $('nodes').value = st.c; }
  drawBases();
  for (const k of ['r4', 'r5', 'r6', 'magic2', 'j3', 'like', 'six', 'col']) $(k).value = E.settings[k];
  $('mAll').ariaPressed = st.all; $('mAny').ariaPressed = !st.all;
}
function drawBases() {
  const q = $('find').value.trim().toLowerCase();
  const l = BASES.filter(b => q ? (b.n + b.e).toLowerCase().includes(q) : b.t === st.type).sort((a, b) => b.l - a.l).slice(0, 150);
  $('bases').innerHTML = l.map(b => `<button data-b="${BASES.indexOf(b)}" aria-pressed="${b === st.base}" title="${esc(b.e)}"><span class="th">${basePic(b, 40, 40)}</span><span>${esc(b.n)}</span><small>等級 ${b.l}</small></button>`).join('') || '<p style="padding:0 12px">找不到這個底材</p>';
}
// 勢力詞綴屬於物品上的哪個勢力；高尚詞綴沒有權重，從升級前的詞綴反查
const infOf = x => {
  if (x.c || !E.isInf(x.d)) return '';
  const k = it.inf.find(i => { const t = it.b.f[i]; return x.d.w.some(([g, w]) => g === t && w > 0) || x.d.u && MODS.some(m => m.n && m.n[t] === x.d.k); });
  return k ? INF.find(i => i[0] === k)[1] : '';
};
function tierOf(x) {
  if (x.c) return '工藝';
  if (x.d.vl) return '揭露';
  if (x.d.bst) return '野獸';
  if (x.d.u) return '高尚';
  if (x.d.o) return x.d.o === 1 || x.d.k.startsWith('Delve') ? '化石' : '精髓';
  const f = E.family(x.d), i = E.cands(it).list.filter(c => c.w > 0 && E.family(c.m) === f).map(c => c.m).sort((p, q) => q.l - p.l).indexOf(x.d);
  return i < 0 ? '' : 'T' + (i + 1);
}
function drawCard() {
  const b = it.b, req = ['力量', '敏捷', '智慧'].map((n, i) => b.q[i] ? `${b.q[i]} ${n}` : '').filter(Boolean);
  const line = p => it.m.filter(x => x.d.p === p).map((x, i) => `<li class="${x.c ? 'c' : ''}${x.fr ? ' fr' : ''}${!p && !i && E.count(it, 1) ? ' sp' : ''}"><small>${p ? '前綴' : '後綴'}</small><b>${esc(E.show(it, x))}</b><small>${x.fr ? '破裂 ' : ''}${infOf(x) ? `<u>${infOf(x)}</u> ` : ''}${tierOf(x)}</small></li>`).join('');
  $('card').style.setProperty('--c', COLOR[it.r]); $('card').classList.toggle('lab', it.m.some(x => x.fr || infOf(x)));
  $('card').innerHTML = `<div class="name">${esc(b.n)}</div><div class="pic">${basePic(b, 156, 234)}</div>${it.s ? sockHtml(it.s) : ''}<div class="meta">${[RAR[it.r], `物品等級 ${it.l}`, ...it.inf.map(k => INF.find(i => i[0] === k)[1])].join('　')}<br>${b.s ? '' : `底材需求：等級 ${b.l}${req.length ? '、' + req.join('、') : ''}`}${it.q ? `<br><span class="ql">${qName(it.q)}：+${it.q.v}%</span>` : ''}</div>${implicit() ? `<div class="imp">${esc(implicit())}</div>` : ''}${it.m.length ? `<ul>${line(1)}${line(0)}</ul>` : it.x ? '' : '<p class="none">沒有詞綴。用蛻變石或點金石開始。</p>'}${it.x ? `<p class="cor">${it.x.gone ? '已摧毀' : it.x.tw ? '已汙染兩次' : '已汙染'}<small>${vaalText()}</small></p>` : ''}`;
}
// 裝備卡不用捲軸：放不下時先縮圖片，再縮緊行距，最後才縮字
function fitCard() {
  const c = $('card'), set = (p, t, z) => { c.style.setProperty('--pz', p); c.classList.toggle('tight', t); c.style.setProperty('--z', z); };
  const over = () => c.scrollHeight > c.clientHeight + 1;
  set(1, false, 1); if (!over()) return;
  for (let p = .9; p > .55; p -= .1) { set(p, false, 1); if (!over()) return; }
  for (let p = .8; p > .25; p -= .1) { set(p, true, 1); if (!over()) return; }
  for (let z = .97; z > .5; z -= .03) { set(.3, true, z); if (!over()) return; }
}
const orbBtn = ([k, o]) => {
  const why = o.can(it), n = st.spent[o.n];
  return `<button data-o="${k}" class="${why ? 'off' : ''}" aria-disabled="${!!why}" data-tip="${esc(o.n)}" data-why="${esc(why)}">${ico(o.n, 44)}<span>${o.n}<small>${k.startsWith('ex_') ? '加上勢力' : o.d}</small></span>${n ? `<output>已用 ${n.toLocaleString()}</output>` : ''}</button>`;
};
let hcat = 'h';
function drawOrbs() {
  const all = Object.entries(E.orbs), inf = Object.keys(st.base.f).length;
  $('orbs').innerHTML = all.filter(([, o]) => !o.x && !o.y && !o.o && !o.sk && !o.el && !o.fl && !o.ve && !o.ql).map(orbBtn).join('');
  $('xbox').hidden = !inf; $('xorbs').innerHTML = inf ? all.filter(([, o]) => o.x).map(orbBtn).join('') : '';
  const hv = (z, f, lab) => { const l = all.filter(([, o]) => f(o)); return `<h3>${z}</h3>` + l.map(([k, o]) => { const why = o.can(it); return `<button data-o="${k}" class="${why ? 'off' : ''}" aria-disabled="${!!why}" title="${esc(why)}"><span>${lab(o)}</span><em>${costHtml(o.o)}</em></button>`; }).join(''); };
  const HV = { h: () => hv('重鑄，保證 1 條', o => o.h, o => o.h) + hv('重鑄，參考目前的詞綴類型', o => o.hl, o => o.hl) + (Object.keys(st.base.f).length ? hv('更換勢力', o => o.hi, o => o.hi) : ''), r: () => hv('換抗性', o => o.wk === 'r', o => o.w), d: () => hv('換傷害元素', o => o.wk === 'd', o => o.w), a: () => hv('加 1 條，再隨機移除另 1 條', o => o.a, o => o.a) };
  HV.e = () => { const s = st.base.t === 'Body Armour' ? 'a' : 'w'; return hv(s === 'a' ? '品質不會增加防禦，改成' : '品質不會增加物理傷害，改成', o => o.hs === s, o => `${o.he}<small>品質 20% 時 ${o.q20}</small>`); };
  const eb = $('hsub').querySelector('[data-p=e]'); eb.hidden = st.base.t !== 'Body Armour' && !E.isWeapon(st.base);
  if (eb.hidden && hcat === 'e') { hcat = 'h'; $('hsub').querySelectorAll('button').forEach(b => { b.ariaPressed = b.dataset.p === 'h'; }); }
  $('harvest').innerHTML = HV[hcat]();
}
// 精髓、化石
function drawCraft() {
  const s = E.sel, has = ESS.some(e => e.m[st.base.c]);
  $('essbox').hidden = !has;
  if (has) {
    const lv = +$('esst').value, l = ESS.map((e, i) => [e, i]).filter(([e]) => e.m[st.base.c] && (lv ? e.r === lv : e.r === 0 || e.r > 7));
    $('ess').innerHTML = l.map(([e, i]) => { const d = byKey[e.m[st.base.c]]; return `<button data-e="${i}" data-tip="${esc(e.n)}" aria-pressed="${e === s.ess}">${ico(e.n, 36)}<span>${esc(e.n)}<small>${esc(d.z)}（${d.p ? '前綴' : '後綴'}）</small></span></button>`; }).join('');
  }
  const y = E.orbs.ess.can(it), f = E.orbs.fos.can(it);
  $('essgo').className = 'go' + (y ? ' off' : ''); $('essgo').title = y; $('essgo').textContent = s.ess ? `使用${s.ess.n}` : '使用精髓';
  $('fos').innerHTML = FOS.map((e, i) => `<button data-f="${i}" data-tip="${esc(e.n)}" aria-pressed="${s.fos.includes(e)}">${ico(e.n, 36)}<span>${esc(e.n)}<small>${esc(e.d)}</small></span></button>`).join('');
  $('fosgo').className = 'go' + (f ? ' off' : ''); $('fosgo').title = f;
  $('foscost').innerHTML = s.fos.length ? costHtml(E.costOf('fos')) : '選 1～4 顆，每顆不同。';
}
const words = q => q.trim().toLowerCase().split(/\s+/).filter(Boolean);
const match = (m, w) => { const t = (m.z + ' ' + m.e).toLowerCase(); return w.every(x => t.includes(x)); };
// 最高階的勢力詞綴，用支配之玉會變成什麼
const upRow = m => { const n = m.n && Object.keys(st.base.f).map(i => m.n[st.base.f[i]]).find(Boolean), u = n && byKey[n]; return u ? `<div class="tier up"><span></span><span>高尚</span><div>${esc(u.z)}<small>用支配之玉升級才有，不能直接洗出來</small></div><em></em></div>` : ''; };
function drawPool() {
  const now = view === 'now', fv = view === 'fos', { out, total } = fv ? E.fossilPool(fresh()) : now && it.x ? { out: [], total: 0 } : E.pool(now ? it : { ...fresh(), r: st.base.t === 'Flask' ? 1 : 2 }), w = words($('q').value);
  $('basis').textContent = fv ? (E.sel.fos.length ? `用${E.sel.fos.map(f => f.n).join('＋')}時，同一側裡中的機率。` : '還沒選化石，現在和空白底材一樣。') : !now ? '百分比是在同一側（前綴或後綴）裡中的機率。點開詞綴、勾選階級，就會加進自動洗的目標，更高階也算中。'
    : total ? '百分比是「再加一條」時中的機率，已經算進目前物品的詞綴和鎖詞綴。' : it.x ? '已汙染的物品不能再加詞綴。' : it.r ? '前綴和後綴都滿了，沒有下一條。' : '普通物品要先用蛻變石或點金石。';
  $('vBlank').ariaPressed = view === 'blank'; $('vFos').ariaPressed = fv; $('vNow').ariaPressed = now;
  $('pool').innerHTML = [1, 0].map(p => {
    const side = out.filter(x => x[0].p === p), sum = side.reduce((a, x) => a + x[1], 0), div = now ? total : sum, fam = new Map();
    for (const x of side) { const f = E.family(x[0]); if (!fam.has(f)) fam.set(f, []); fam.get(f).push(x); }
    const rows = [...fam].map(([f, a]) => ({ f, a: a.sort((x, y) => y[0].l - x[0].l), s: a.reduce((n, x) => n + x[1], 0) })).filter(r => match(r.a[0][0], w)).sort((x, y) => y.s - x.s);
    const top = Math.max(...rows.map(r => r.s), 1), pc = v => { const n = 100 * v / div; return n.toFixed(n < .1 ? 3 : n < 10 ? 2 : 1) + '%'; };
    const body = rows.map(r => {
      const m = r.a[0][0], inf = INF.find(i => (now ? it.inf : st.inf).includes(i[0]) && m.w.some(([t]) => t === st.base.f[i[0]])), op = opened.has(r.f);
      const tiers = op ? r.a.map(([m, v], i) => `<label class="tier"><input type="checkbox" data-k="${m.k}" id="t-${m.k}"${st.goals.some(g => g.f === r.f && g.l === m.l) ? ' checked' : ''}><span>T${i + 1}</span><div>${esc(m.z)}<small>物品等級 ${m.l}　權重 ${Math.round(v).toLocaleString()}</small></div><em>${pc(v)}</em></label>`).join('') + upRow(m) : '';
      return `<div class="fam"><button data-f="${esc(r.f)}" aria-expanded="${op}"><span>${esc(m.z)}${inf ? `<b class="tag">${inf[1]}</b>` : ''}</span><em>${pc(r.s)}</em><i style="--w:${100 * r.s / top}%"></i></button>${tiers}</div>`;
    }).join('');
    return `<div><h3>${p ? '前綴' : '後綴'}<small>${rows.length} 種　總權重 ${Math.round(sum).toLocaleString()}</small></h3>${body || '<p>沒有符合的詞綴。</p>'}</div>`;
  }).join('');
}
// 野獸工藝：調整詞綴、拓印、祝福
let becat = 'c';
function drawBeast() {
  if (document.activeElement !== $('blv')) $('blv').value = E.settings.beast;
  const flask = it.b.t === 'Flask', jewel = E.isJewel(it.b), eats = o => `獻祭${o.map(x => x[0]).join('、')}`;
  const tabs = { c: !flask, v: Object.keys(it.b.f).length > 0, i: true, b: !flask && !jewel };
  if (!tabs[becat]) becat = flask ? 'i' : 'c';
  $('besub').querySelectorAll('button').forEach(b => { b.hidden = !tabs[b.dataset.p]; b.ariaPressed = b.dataset.p === becat; });
  const row = (at, why, z, sub, o) => `<button ${at} class="${why ? 'off' : ''}" aria-disabled="${!!why}" title="${esc(why)}"><span class="bi">${o.map(x => ico(x[0], 40)).join('')}</span><span>${esc(z)}<small>${esc(sub)}</small></span></button>`;
  $('belv').hidden = becat !== 'c';
  $('behint').textContent = { c: '前兩種能加的詞綴只看野獸等級，不看物品等級。', v: '和崇高石一樣加 1 條，不保證是勢力詞綴。物品要先有那種勢力。', i: '拓印會記住魔法物品的狀態，洗壞了可以還原，用一次就消失。插槽不會變。', b: '直接加 1 條後綴，不算工藝詞綴，一件只能有 1 條。' }[becat];
  if (becat === 'c' || becat === 'v') {
    const n = E.metas(it).length;
    $('beast').innerHTML = Object.entries(E.orbs).filter(([, o]) => o.be && (becat === 'v' ? o.bi && it.b.f[o.bi] : !o.bi) && !(jewel && o === E.orbs.b_meta)).map(([k, o]) => row(`data-b="${k}"`, o.can(it), o.n, eats(o.o) + (k === 'b_meta' && n && !o.can(it) ? `　現在可能出 ${n} 種` : ''), o.o)).join('');
  } else if (becat === 'i') {
    const no = E.noImp(it);
    $('beast').innerHTML = row('data-i="new"', E.canImprint(it), '製造拓印', eats(E.IMPRINT), E.IMPRINT) + (it.im || []).map((s, i) => row(`data-i="${i}"`, no, `還原拓印 ${i + 1}`, s.m.map(x => E.text(x).replace(/\n/g, '、')).join('／') || '沒有詞綴', [['拓印', 1]])).join('');
  } else $('beast').innerHTML = E.BEAST.map((d, i) => row(`data-a="${i}"`, E.canBeast(it, d), d.z, '後綴　' + eats(d.o), d.o)).join('');
}
// 工藝台：分前綴、後綴、鎖詞綴；同一種詞綴預設只列最高階。有搜尋字時三類一起找
let bcat = '1', btop = true;
const kind = b => b.p + b.e.replace(/[\d.]+/g, '#');
function drawBench() {
  const w = words($('bq').value), top = {}; let l = BENCH.map((b, i) => [b, i]).filter(([b]) => b.c.includes(st.base.c));
  for (const [b] of l) if (!top[kind(b)] || b.l > top[kind(b)].l) top[kind(b)] = b;
  l = l.filter(([b]) => match(b, w) && (w.length || (META.test(b.e) ? 'm' : String(b.p)) === bcat) && (!btop || top[kind(b)] === b));
  $('btop').ariaPressed = btop;
  l.sort((a, b) => META.test(b[0].e) - META.test(a[0].e) || a[0].y.localeCompare(b[0].y) || b[0].l - a[0].l);
  $('bench').innerHTML = l.map(([b, i]) => { const why = E.canCraft(it, b); return `<button data-c="${i}" class="${why ? 'off' : ''}" aria-disabled="${!!why}" title="${esc(why)}"><span><b>${esc(b.z)}</b><small>${b.p ? '前綴' : '後綴'}　等級 ${b.l}${E.swapOut(it, b) ? '　取代目前的工藝' : ''}</small></span><em>${costHtml(E.craftCost(it, b))}</em></button>`; }).join('') || `<p>${E.isJewel(st.base) ? '珠寶不能用工藝台加詞綴。' : '沒有符合的工藝。'}</p>`;
  $('uncraft').className = !it.x && it.m.some(x => x.c) ? '' : 'off';
}
function drawSide() {
  $('goals').innerHTML = st.goals.map((g, i) => `<li><span>${esc(g.z)}<small>${g.p ? '前綴' : '後綴'}，這階以上</small></span><button data-g="${i}">移除</button></li>`).join('') || '<li style="color:var(--dim)">到下面的詞綴池點開詞綴，勾選想要的階級。</li>';
  $('spent').innerHTML = Object.entries(st.spent).map(([n, k]) => `<span data-tip="${esc(n)}">${ART.c[n] || ART.m[n] ? ico(n, 28) : ''}${esc(n)} <b>${k.toLocaleString()}</b></span>`).join('') || '還沒用掉任何通貨。';
  $('log').innerHTML = st.log.map(t => `<li>${esc(t)}</li>`).join('');
  $('undo').className = undo.length ? '' : 'off';
}
function draw() { drawCard(); drawOrbs(); drawDonor(); drawVaal(); drawSock(); drawEld(); drawVeil(); drawBeast(); drawFlask(); drawQual(); drawRec(); drawPanes(); drawCraft(); drawPool(); drawBench(); drawSide(); fitAll(); fitCard(); save(); }

// ---------- 事件 ----------
const on = (id, sel, fn) => $(id).addEventListener('click', e => { const b = e.target.closest(sel); if (b) fn(b); });
for (const box of ['orbs', 'xorbs', 'harvest', 'sorbs', 'sbench', 'eorbs', 'veorbs', 'florbs', 'quorbs']) on(box, 'button', b => { const y = $(box).scrollTop; orb(b.dataset.o); $(box).scrollTop = y; $(box).querySelector(`[data-o=${b.dataset.o}]`)?.focus({ preventScroll: true }); });
$('skill').onchange = e => { if (running) return drawSetup(); st.k = +e.target.value; changed(); };
$('nodes').onchange = e => { if (running) return drawSetup(); st.c = +e.target.value; draw(); };
on('ess', 'button', b => { if (running) return; E.sel.ess = ESS[+b.dataset.e]; keepScroll('ess', drawCraft); save(); });
on('fos', 'button', b => {
  if (running) return;
  const f = FOS[+b.dataset.f], l = E.sel.fos;
  if (l.includes(f)) l.splice(l.indexOf(f), 1); else if (l.length >= 4) return say('最多 4 顆化石，先取消一顆'); else l.push(f);
  keepScroll('fos', drawCraft); drawPool(); save();
});
const keepScroll = (id, fn) => { const y = $(id).scrollTop, d = document.activeElement?.dataset, s = d && (d.e ? `[data-e="${d.e}"]` : d.f ? `[data-f="${d.f}"]` : ''); fn(); $(id).scrollTop = y; if (s) $(id).querySelector(s)?.focus({ preventScroll: true }); };
$('esst').onchange = () => { pageOf.ess = 0; drawCraft(); save(); };
$('essgo').onclick = () => orb('ess'); $('fosgo').onclick = () => orb('fos');
on('beast', 'button', b => {
  const { a, b: k, i } = b.dataset, s = a ? `[data-a="${a}"]` : k ? `[data-b="${k}"]` : '[data-i="new"]';
  if (a) bless(+a); else if (k) orb(k); else if (i === 'new') imprint(); else restore(+i);
  $('beast').querySelector(s)?.focus({ preventScroll: true });
});
$('blv').value = E.settings.beast;
$('blv').onchange = () => { E.settings.beast = Math.min(100, Math.max(1, Math.round(+$('blv').value) || 83)); $('blv').value = E.settings.beast; draw(); };
on('bench', 'button', b => { const y = $('bench').scrollTop; craft(+b.dataset.c); $('bench').scrollTop = y; });
on('bases', 'button', b => { if (running) return; const y = $('bases').scrollTop; setBase(BASES[+b.dataset.b]); $('bases').scrollTop = y; });
on('inf', 'button', b => {
  if (running) return;
  const k = b.dataset.i;
  if (!st.base.f[k]) return say('這個底材不能有勢力');
  if (st.inf.includes(k)) st.inf = st.inf.filter(x => x !== k);
  else if (st.inf.length >= 2) return say('最多 2 種勢力，先取消一個');
  else st.inf = [...st.inf, k];
  changed();
});
on('pool', '.fam>button', b => { const f = b.dataset.f; opened.has(f) ? opened.delete(f) : opened.add(f); drawPool(); [...$('pool').querySelectorAll('.fam>button')].find(x => x.dataset.f === f)?.focus({ preventScroll: true }); });
$('pool').addEventListener('change', e => {
  const m = byKey[e.target.dataset.k];
  if (!m || running) return drawPool();
  const g = goalOf(m);
  st.goals = st.goals.filter(x => x.f !== g.f);
  if (e.target.checked) st.goals.push(g);
  drawCard(); drawPool(); drawSide(); drawPanes(); save(); $('t-' + m.k)?.focus({ preventScroll: true });
});
on('goals', 'button', b => { if (running) return; st.goals.splice(+b.dataset.g, 1); draw(); });
$('type').onchange = e => { if (running) return drawSetup(); $('find').value = ''; const t = e.target.value; setBase(BASES.filter(b => b.t === t).sort((a, b) => b.l - a.l)[0]); };
$('find').oninput = drawBases;
$('ilvl').onchange = e => { if (running) return drawSetup(); st.ilvl = Math.min(100, Math.max(1, Math.round(+e.target.value) || 1)); changed(); };
$('q').oninput = drawPool; $('btop').onclick = () => { btop = !btop; pageOf.bench = 0; drawBench(); };
$('bq').oninput = () => { pageOf.bench = 0; drawBench(); };
$('vBlank').onclick = () => { view = 'blank'; drawPool(); };
$('vFos').onclick = () => { view = 'fos'; drawPool(); };
$('vNow').onclick = () => { view = 'now'; drawPool(); };
const mode = all => { if (running) return; st.all = all; drawSetup(); save(); };
$('mAll').onclick = () => mode(true); $('mAny').onclick = () => mode(false);
$('how').onchange = save;
$('undo').onclick = () => { if (running) return; const u = undo.pop(); if (!u) return say('沒有可以復原的步驟'); it = u.it; E.sel.don = u.don; E.sel.rec = u.rec; [st.base, st.ilvl, st.inf] = u.set; st.type = st.base.t; drawSetup(); st.spent = u.spent; st.log = u.log; say('已復原'); draw(); };
$('fresh').onclick = () => { if (running) return; mark(); it = fresh(); note('換一件新的底材'); say(''); draw(); };
$('uncraft').onclick = () => { if (running) return; if (it.x) return say('已汙染的物品不能再改'); if (!it.m.some(x => x.c)) return say('沒有工藝詞綴'); mark(); it.m = it.m.filter(x => !x.c); spend('重鑄石'); note('移除工藝詞綴'); say(''); draw(); };
on('donor', 'button', b => {
  if (b.id === 'dput') donate(); else if (b.id === 'dswap') swapDon(); else if (!running) { mark(); E.sel.don = null; note('丟掉祭品'); say(''); draw(); }
});
panes.forEach(p => p.addEventListener('toggle', () => { if (p.open) { panes.forEach(o => { if (o !== p) o.open = false; }); fitAll(); } }));
const go = el => el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
$('toLow').onclick = () => go($('low')); $('toTop').onclick = () => go(document.querySelector('.top'));
$('toAuto').onclick = () => { openPane('autobox'); go(innerWidth < 1080 ? $('autobox') : document.querySelector('.top')); };
$('vaalgo').onclick = () => orb('vaal'); $('vego').onclick = reveal; on('velist', 'button', b => unveil(b.dataset.k));
// 滑鼠移到通貨上（或用鍵盤移到）顯示遊戲內的官方說明
{
  const box = $('tip'); let cur = null;
  const hide = () => { cur = null; box.hidden = true; };
  const place = (x, y) => { const w = box.offsetWidth, h = box.offsetHeight; box.style.left = Math.max(8, x + 18 + w > innerWidth - 8 ? x - w - 14 : x + 18) + 'px'; box.style.top = Math.max(8, Math.min(y + 14, innerHeight - h - 8)) + 'px'; };
  const show = (el, x, y) => {
    const n = el.dataset.tip, t = TIP && TIP[n]; if (!t) return hide();
    if (cur !== el) { cur = el; box.innerHTML = `<b>${esc(n)}</b><p class="st">${esc(t[0])}</p>${t[1].map(l => `<p>${esc(l)}</p>`).join('')}${t[2] ? `<p class="us">${esc(t[2])}</p>` : ''}${el.dataset.why ? `<p class="no">現在不能用：${esc(el.dataset.why)}</p>` : ''}`; box.hidden = false; }
    place(x, y);
  };
  document.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const el = e.target.closest?.('[data-tip]'); el ? show(el, e.clientX, e.clientY) : hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el && el.matches(':focus-visible')) { const r = el.getBoundingClientRect(); show(el, r.right - 18, r.top); } else hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  document.addEventListener('pointerleave', hide); addEventListener('scroll', hide, { passive: true, capture: true }); addEventListener('blur', hide);
}
$('quall').onclick = () => { qAll = !qAll; drawQual(); };
for (const box of ['recitems', 'recact']) on(box, 'button', b => {
  if (running) return;
  if (b.id === 'rput') { const why = E.recNo(it); if (why) return say(why); mark(); E.sel.rec = recPut(); rc.want = []; it = fresh(); note('放進合成器，換一件新的底材'); say('第一件放好了。現在做第二件。'); }
  else if (b.id === 'rdrop') { mark(); E.sel.rec = null; note('丟掉合成器裡的那件'); say(''); }
  else { const why = E.recNo(it), a = E.sel.rec; if (why && (it.r || it.x)) return say(why); mark(); const mine = why ? null : recPut(); recLoad(a); E.sel.rec = mine; if (rc.base >= 0) rc.base = 1 - rc.base; say(mine ? '兩件對調了' : '拿回放進去的那件'); drawSetup(); }
  draw();
});
on('reclist', 'button', b => { const m = E.recMods(E.sel.rec, it)[+b.dataset.n]; rc.want = rc.want.includes(m.x) ? rc.want.filter(x => x !== m.x) : [...rc.want, m.x]; drawRec(); $('reclist').querySelector(`[data-n="${b.dataset.n}"]`)?.focus({ preventScroll: true }); });
on('recbase', 'button', b => { rc.base = +b.dataset.v; drawRec(); $('recbase').querySelector(`[data-v="${rc.base}"]`)?.focus({ preventScroll: true }); });
$('recpct').onchange = () => { rc.pct = Math.min(100, Math.max(0, +$('recpct').value || 0)); $('recpct').value = rc.pct; };
$('recgo').onclick = recGo;
$('altar').onclick = () => orb('altar'); $('slink').onclick = linkAll; $('ego').onclick = eldGo;
on('flbench', 'button', b => enchant(+b.dataset.n));
$('unench').onclick = () => { if (running) return; if (!it.en) return say('沒有附魔'); mark(); it.en = undefined; spend('重鑄石', 3); note('移除附魔'); say(''); draw(); };
const eset = o => { if (!('k' in o) || o.k === '') pageOf.elist = 0; eg = { ...eg, ...o }; drawEld(); };
$('es0').onclick = () => eset({ s: 0, k: '' }); $('es1').onclick = () => eset({ s: 1, k: '' }); $('et').onchange = e => eset({ t: +e.target.value }); $('eq').oninput = () => eset({});
on('elist', 'button', b => { const y = $('elist').scrollTop; eset({ k: b.dataset.k }); $('elist').scrollTop = y; $('elist').querySelector(`[data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true }); });
$('zero').onclick = () => { if (running) return; st.spent = {}; st.log = []; undo = []; draw(); };
for (const k of ['r4', 'r5', 'r6', 'magic2', 'j3', 'like', 'six', 'col']) $(k).onchange = e => {
  const v = Math.max(0, +e.target.value || 0);
  E.settings[k] = k[0] === 'r' || k === 'like' || k === 'six' ? v : Math.min(100, v);
  if (!(E.settings.r4 + E.settings.r5 + E.settings.r6)) E.settings.r4 = 1;
  if (!(E.settings.six >= 1)) E.settings.six = 1; if (!(E.settings.like >= 1)) E.settings.like = 1;
  drawSetup(); draw();
};
const pobText = () => {
  const b = it.b, en = implicit(true), imp = en ? en.split('\n') : [];
  return [`Rarity: ${['NORMAL', 'MAGIC', 'RARE'][it.r]}`, ...(it.r === 2 ? ['Craft Sim'] : []), b.e, ...it.inf.map(k => INF.find(i => i[0] === k)[2] + ' Item'), ...(it.el || []).map((y, s) => y && ['Searing Exarch Item', 'Eater of Worlds Item'][s]).filter(Boolean), `Item Level: ${it.l}`, ...(it.q?.t === 'n' ? [`Quality: ${it.q.v}`] : []), ...(it.s ? ['Sockets: ' + it.s.c.map((c, i) => (i ? it.s.l[i - 1] ? '-' : ' ' : '') + c.toUpperCase()).join('')] : []), `Implicits: ${imp.length}`, ...imp,
    ...[1, 0].flatMap(p => it.m.filter(x => x.d.p === p)).flatMap(x => E.show(it, x, 1).split('\n').map(l => (x.c ? '{crafted}' : x.fr ? '{fractured}' : '') + l)), ...(it.x ? ['Corrupted'] : [])].join('\n');
};
$('copy').onclick = async () => { if (it.x?.t === 'uniq' || it.x?.gone) return say('這件物品已經不在了，不能複製'); try { await navigator.clipboard.writeText(pobText()); say('已複製英文物品文字，到 PoB 的物品頁貼上'); } catch { say('瀏覽器不允許複製'); } };

// ---------- 載入 ----------
(async () => {
  try {
    const got = Array(11).fill(0);
    const get = async (f, i) => {
      const r = await fetch(f); if (!r.ok) throw Error(f + ' ' + r.status);
      const rd = r.body.getReader(), parts = [];
      for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got[i] += value.length; $('load').textContent = `載入 3.30 詞綴資料中… 已收到 ${(got.reduce((a, b) => a + b) / 1e6).toFixed(1)} MB`; }
      return JSON.parse(await new Blob(parts).text());
    };
    [BASES, MODS, BENCH, ESS, FOS, ART, COR, ELD, ENC, VEI, TIP] = await Promise.all(['bases.json', 'mods.json', 'bench.json', 'ess.json', 'fos.json', 'art.json', 'cor.json', 'eld.json', 'enc.json', 'veil.json', 'tip.json'].map(get));
    byKey = Object.fromEntries([...MODS, ...BENCH, ...VEI, ...E.HID, ...E.BEAST].map(m => [m.k, m]));
    corKey = Object.fromEntries(COR.map(m => [m.k, m]));
    E.init(MODS, { cor: COR, eld: ELD, enc: ENC, ess: ESS, veil: VEI, bench: BENCH });
    $('how').insertAdjacentHTML('beforeend', Object.entries(E.orbs).filter(([k, o]) => (o.h || o.y) && k !== 'h_influence_mod').map(([k, o]) => `<option value="${k}">${o.y ? `選好的${o.n}` : o.n}（稀有物品）</option>`).join(''));
    $('type').innerHTML = TYPES.map(([k, z]) => `<option value="${k}">${z}</option>`).join('');
    const boot = d => {
      let s = d && d.e ? d : null;
      if (!s) try { s = JSON.parse(localStorage.getItem('poe-craft-sim')); } catch { }
      if (!unpack(s)) sample();
      drawSetup(); draw();
      $('load').textContent = `流亡黯道 3.30，${BASES.length.toLocaleString()} 種底材、${MODS.filter(m => !m.u && !m.o).length.toLocaleString()} 條詞綴，台服用語`;
    };
    const h = window.claude?.hot;
    h?.snapshot?.(() => st ? pack() : {});
    if (h?.ready) h.ready(boot); else boot(h?.data);
  } catch (e) { $('load').textContent = '資料載入失敗，請重新整理頁面。'; console.error(e); }
})();
window.__sim = { pobText };
}
