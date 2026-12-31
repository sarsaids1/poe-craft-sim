// 做裝規則引擎：不碰畫面，可以單獨測試。
// 詞綴欄位：k id, p 1=前綴 0=後綴, l 需求等級, y 種類, g 詞綴群組, w 出現權重, x 權重倍率, a 會加上的標籤, s 詞綴標籤, z 中文, e 英文
const Engine = (() => {
  const NUM = /[+-]?(?:\(-?[\d.]+-+-?[\d.]+\)|\d+(?:\.\d+)?)/g;
  const RANGE = /\((-?[\d.]+)-(-?[\d.]+)\)/g;
  const family = m => m.f || (m.f = m.p + '|' + m.y + '|' + m.e.replace(NUM, '#'));
  const settings = { magic2: 50, r4: 8, r5: 3, r6: 1, j3: 65, like: 10, six: 1000, col: 10, beast: 83 };
  let rnd = Math.random;

  const isJewel = b => b.t === 'Jewel' || b.t === 'Cluster';
  const isInf = m => !!m.v;
  let MODS = [], BY = {}, FMODS = [], COR = [], ELD = [], ENC = [], GLY = [], VEIL = [], METAS = [];
  // 目前選的精髓、化石（介面設定），fx 是這次重鑄的權重規則
  const sel = { ess: null, fos: [], don: null, rec: null };
  let fx = null, tilt = false;
  const init = (mods, x = {}) => { COR = x.cor || []; ELD = x.eld || []; ENC = x.enc || []; VEIL = x.veil || []; METAS = (x.bench || []).filter(m => /cannot be changed|3 Crafted|Cannot roll/.test(m.e)); GLY = (x.ess || []).filter(e => /Insanity|Horror|Delirium|Hysteria/.test(e.e)); MODS = mods.filter(m => !m.o); FMODS = mods.filter(m => m.o === 1); BY = Object.fromEntries([...mods, ...VEIL, ...HID, ...BEAST].map(m => [m.k, m])); memo.clear(); };
  // 野獸祝福：獸獵工藝直接加的後綴，自然洗不出來；是一般詞綴，不算工藝詞綴。3.30 起配方不再需要黃獸，只算指定的紅獸
  const BEAST = [['Spider', 'Spider', '毒蛛', '初始之夜菲恩絲'], ['Cat', 'Cat', '傲貓', '初始之地費爾羅'], ['Bird', 'Avian', '飛羽', '初始之天斯卡沃'], ['Crab', 'Crab', '蟹將', '初始之潭奎爾珊']].flatMap(([k, e, z, b]) => [20, 30].map(n => ({ k: `Grants${k}AspectCrafted${n > 20 ? 30 : ''}`, p: 0, l: 20, y: `Grants${k}Aspect`, g: ['GrantedSkill'], a: [], s: ['skill'], z: `賦予等級 ${n} 的${z}祝福`, e: `Grants Level ${n} Aspect of the ${e}`, bst: 1, o: [[b, 1], ...(n > 20 ? [['黑色莫里根', 1]] : [])] })));
  // 還沒揭露的隱匿詞綴：佔 1 個位置，沒有效果
  const HID = [1, 0].map(p => ({ k: p ? 'VeiledPrefix' : 'VeiledSuffix', p, l: 1, y: 'Veiled', g: [p ? 'VeiledPrefix' : 'VeiledSuffix'], a: [], s: [], z: p ? '隱匿前綴' : '隱匿後綴', e: p ? 'Veiled Prefix' : 'Veiled Suffix', hid: 1 }));
  const cap = it => it.r === 0 ? 0 : it.r === 1 ? 1 : isJewel(it.b) ? 2 : 3;
  const count = (it, p) => it.m.reduce((n, x) => n + (x.d.p === p ? 1 : 0), 0);
  const open = (it, p) => cap(it) - count(it, p);

  function firstWeight(list, tags) { for (const [t, v] of list) if (tags.has(t)) return v; return null; }

  // 這個底材、物品等級、勢力所有可能出現的詞綴
  const dynamic = new Set(), memo = new Map();
  // 物品：b 底材, l 物品等級, inf 勢力, k 星團小天賦的標籤, r 稀有度, m 詞綴
  function cands(it) {
    const key = [it.b.e, it.l, it.inf.join(), it.k || ''].join('|');
    let c = memo.get(key);
    if (!c) { if (memo.size > 60) memo.clear(); memo.set(key, c = candidates(MODS, it.b, it.l, it.inf, it.k)); }
    return c;
  }
  function candidates(mods, base, ilvl, inf, skill) {
    if (!dynamic.size) for (const m of mods) for (const t of m.a) dynamic.add(t);
    const tags = new Set(base.g);
    if (skill) tags.add(skill);
    for (const i of inf) if (base.f[i]) tags.add(base.f[i]);
    const list = [];
    for (const m of mods) {
      if (m.d !== base.d || m.l > ilvl || m.u) continue;
      const dyn = m.w.some(([t]) => dynamic.has(t) && !tags.has(t)) || m.x.some(([t]) => dynamic.has(t) && !tags.has(t));
      const w = (firstWeight(m.w, tags) || 0) * (m.x.length ? (firstWeight(m.x, tags) ?? 100) / 100 : 1);
      if (w > 0 || (dyn && m.w.some(([t, v]) => v > 0 && dynamic.has(t)))) list.push({ m, w, dyn });
    }
    return { list, tags };
  }

  let free = false;   // 花園重鑄不理會「不能骰出攻擊／法術詞綴」
  const metaOf = (it, off) => {
    const o = { off, P: false, S: false, nP: 0, nS: 0, noA: false, noC: false, multi: false };
    for (const x of it.m) {
      if (!x.c) continue;
      const e = x.d.e;
      if (e === 'Prefix Modifiers cannot be changed') o.P = true;
      else if (e === 'Suffix Modifiers cannot be changed') o.S = true;
      else if (/^\d Prefix Modifiers? cannot be changed$/.test(e)) o.nP = +e[0];
      else if (/^\d Suffix Modifiers? cannot be changed$/.test(e)) o.nS = +e[0];
      else if (e === 'Cannot roll Attack Modifiers') o.noA = true;
      else if (e === 'Cannot roll Caster Modifiers') o.noC = true;
      else if (e === 'Can have up to 3 Crafted Modifiers') o.multi = true;
    }
    return o;
  };

  // 目前狀態下，下一條詞綴的候選與權重
  function pool(it, only) {
    const base = cands(it), cand = fx && fx.add.length ? { tags: base.tags, list: base.list.concat(candidates(FMODS, it.b, it.l, it.inf, it.k).list.filter(c => fx.add.includes(c.m.k))) } : base, notes = it.m.filter(x => x.d.a.includes('has_affliction_notable'));
    // 星團大天賦上限：大型 3（後綴最多 1）、中型 2、小型 1
    const noNote = it.b.mx && notes.length >= it.b.mx, noSufNote = noNote || notes.some(x => !x.d.p);
    const used = new Set(), extra = new Set();
    for (const x of it.m) { x.d.g.forEach(g => used.add(g)); x.d.a.forEach(t => extra.add(t)); }
    const mt = metaOf(it, free), oP = open(it, 1) > 0, oS = open(it, 0) > 0;
    let tags = null, total = 0;
    const out = [];
    for (const c of cand.list) {
      const m = c.m;
      if (m.p ? !oP : !oS) continue;
      if (used.size && m.g.some(g => used.has(g))) continue;
      if (only && !only(m)) continue;
      if (it.b.mx && m.a.includes('has_affliction_notable') && (m.p ? noNote : noSufNote)) continue;
      if (mt.noA && !mt.off && m.s.includes('attack')) continue;
      if (mt.noC && !mt.off && m.s.includes('caster')) continue;
      let w = c.w;
      if (c.dyn && extra.size) {
        tags = tags || new Set([...cand.tags, ...extra]);
        w = (firstWeight(m.w, tags) || 0) * (m.x.length ? (firstWeight(m.x, tags) ?? 100) / 100 : 1);
      }
      if (fx) w *= fx.mul(m);
      if (w > 0) { out.push([m, w]); total += w; }
    }
    return tilt ? topTiers(out) : { out, total };
  }
  // 穢生通貨：每種詞綴有 T 階時只留最高的 ⌊4(T-1)/7⌋+1 階，留下的權重乘 T/K（poewiki 的規則）
  function topTiers(list) {
    const by = new Map(), out = [];
    let total = 0;
    for (const x of list) { const k = x[0].p + x[0].y; if (!by.has(k)) by.set(k, []); by.get(k).push(x); }
    for (const a of by.values()) {
      const lv = [...new Set(a.map(x => x[0].l))].sort((x, y) => y - x), K = Math.floor(4 * (lv.length - 1) / 7) + 1, low = lv[K - 1];
      for (const [m, w] of a) if (m.l >= low) { const v = w * lv.length / K; out.push([m, v]); total += v; }
    }
    return { out, total };
  }

  function roll(d) {
    const v = [];
    for (const [, a, b] of d.e.matchAll(RANGE)) {
      const dp = Math.max((a.split('.')[1] || '').length, (b.split('.')[1] || '').length), k = 10 ** dp;
      const lo = Math.round(Math.min(+a, +b) * k), hi = Math.round(Math.max(+a, +b) * k);
      v.push(((lo + Math.floor(rnd() * (hi - lo + 1))) / k).toFixed(dp));
    }
    return v;
  }
  // 幸運：骰兩次取數值大的
  const lucky = d => { const a = roll(d), b = roll(d); return a.map((x, i) => Math.abs(+b[i]) > Math.abs(+x) ? b[i] : x); };
  // 中英文的數值順序可能不同，用範圍文字對應
  function text(x, en) {
    const rs = [...x.d.e.matchAll(RANGE)].map(r => r[0]), used = [];
    return (en ? x.d.e : x.d.z).replace(RANGE, r => {
      const i = rs.findIndex((q, j) => q === r && !used[j]);
      if (i < 0) return r;
      used[i] = 1; return x.v[i];
    }).replace(/\+-/g, '-');
  }

  function add(it, only) {
    const { out, total } = pool(it, only);
    if (!total) return null;
    let r = rnd() * total;
    let pick = out[out.length - 1][0];
    for (const [m, w] of out) if ((r -= w) < 0) { pick = m; break; }
    const x = { d: pick, v: fx && fx.lucky ? lucky(pick) : roll(pick), c: 0 };
    it.m.push(x); return x;
  }
  function rolledCount(it) {
    const s = settings;
    if (it.r === 1) return rnd() * 100 < s.magic2 ? 2 : 1;
    if (isJewel(it.b)) return rnd() * 100 < s.j3 ? 3 : 4;
    const r = rnd() * (s.r4 + s.r5 + s.r6);
    return r < s.r4 ? 4 : r < s.r4 + s.r5 ? 5 : 6;
  }
  function shuffled(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function protectedMods(it) {
    const mt = metaOf(it), keep = new Set(it.m.filter(x => x.fr));
    if (!mt.P && !mt.S && !mt.nP && !mt.nS) return keep;
    for (const [all, n, p] of [[mt.P, mt.nP, 1], [mt.S, mt.nS, 0]]) {
      const side = it.m.filter(x => x.d.p === p && !x.fr);
      (all ? side : shuffled(side).slice(0, n)).forEach(x => keep.add(x));
    }
    return keep;
  }
  function reforge(it, first) {
    const keep = protectedMods(it);
    it.m = it.m.filter(x => keep.has(x));
    const n = rolledCount(it);
    if (first) add(it, first);
    while (it.m.length < n && add(it));
  }

  const R = ['普通', '魔法', '稀有'];
  const need = (r) => it => it.r === r ? '' : `只能用在${R[r]}物品`;
  const space = it => open(it, 1) + open(it, 0) > 0 ? '' : '前綴和後綴都滿了';
  const orbs = {
    transmute: { n: '蛻變石', d: '普通 → 魔法', can: need(0), go: it => { it.r = 1; reforge(it); } },
    alt: { n: '改造石', d: '重洗魔法物品', can: need(1), go: it => reforge(it) },
    aug: { n: '增幅石', d: '魔法物品加 1 條', can: it => need(1)(it) || space(it), go: it => add(it) },
    regal: { n: '富豪石', d: '魔法 → 稀有，加 1 條', can: need(1), go: it => { it.r = 2; add(it); } },
    alch: { n: '點金石', d: '普通 → 稀有', can: need(0), go: it => { it.r = 2; reforge(it); } },
    chaos: { n: '混沌石', d: '重洗稀有物品', can: need(2), go: it => reforge(it) },
    exalt: { n: '崇高石', d: '稀有物品加 1 條', can: it => need(2)(it) || space(it), go: it => add(it) },
    annul: { n: '無效石', d: '隨機移除 1 條', can: it => !it.r || !it.m.length ? '物品上沒有詞綴' : removable(it) ? '' : '全部詞綴都被鎖住了',
      go: it => { const keep = protectedMods(it), a = it.m.filter(x => !keep.has(x)); if (a.length) it.m.splice(it.m.indexOf(a[Math.floor(rnd() * a.length)]), 1); } },
    scour: { n: '重鑄石', d: '移除全部詞綴', can: it => !it.r ? '普通物品沒有詞綴可以移除' : '',
      go: it => { const keep = protectedMods(it); it.m = it.m.filter(x => keep.has(x)); if (it.m.every(x => x.fr)) it.r = 0; } },
    divine: { n: '神聖石', d: '重骰詞綴數值', can: it => it.m.some(x => x.v.length) ? '' : '沒有可以重骰的數值',
      go: it => { const keep = protectedMods(it); it.m = it.m.map(x => keep.has(x) ? x : { ...x, v: roll(x.d) }); } },
    dom: { n: '支配之玉', d: '移除 1 條勢力詞綴，升級另 1 條', x: 1, can: it => { if (!ARMOUR.includes(it.b.t)) return '只能用在胸甲、頭部、手套、鞋子'; if (it.r !== 2) return '只能用在稀有物品'; if (it.m.filter(x => isInf(x.d)).length < 2) return '要有 2 條以上勢力詞綴'; return domPairs(it).length ? '' : '勢力詞綴被鎖住了'; },
      go: it => {
        const ps = domPairs(it), ups = [...new Set(ps.map(p => p[0]))], a = ups[Math.floor(rnd() * ups.length)], rs = ps.filter(p => p[0] === a), b = rs[Math.floor(rnd() * rs.length)][1];
        const d = a.d.u ? a.d : BY[nextOf(it, a.d)];
        it.m = it.m.filter(x => x !== b).map(x => x === a ? { d, v: roll(d), c: 0 } : x);
      } },
  };
  const ARMOUR = ['Body Armour', 'Helmet', 'Gloves', 'Boots'];
  const nextOf = (it, d) => { for (const i of it.inf) { const k = d.n && d.n[it.b.f[i]]; if (k) return k; } return null; };
  // 可能的（升級, 移除）組合；兩條都不能被鎖住
  function domPairs(it) {
    const keep = protectedMods(it), a = it.m.filter(x => isInf(x.d) && !keep.has(x)), o = [];
    for (const x of a) if (x.d.u || nextOf(it, x.d)) for (const y of a) if (y !== x) o.push([x, y]);
    return o;
  }
  // 勢力崇高石：沒有勢力的稀有裝，加上勢力和 1 條該勢力的詞綴
  for (const [k, n] of [['shaper', '塑界者的崇高石'], ['elder', '尊師的崇高石'], ['crusader', '聖戰士的崇高石'], ['eyrie', '救贖者的崇高石'], ['basilisk', '狩獵者的崇高石'], ['adjudicator', '總督軍的崇高石']]) {
    const withInf = it => ({ ...it, inf: [k] }), only = it => m => { const w = m.w.find(([t]) => t === it.b.f[k]); return !!w && w[1] > 0; };
    orbs['ex_' + k] = { n, d: '加上勢力和 1 條該勢力詞綴', x: 1, can: it => !it.b.f[k] ? '這個底材不能有勢力' : it.el ? '有異能固定詞綴的物品不能加勢力' : it.r !== 2 ? '只能用在稀有物品' : it.inf.length ? '只能用在沒有勢力的物品' : space(it) || (pool(withInf(it), only(it)).total ? '' : '沒有可以加的勢力詞綴（檢查物品等級和空位）'),
      go: it => { it.inf = [k]; add(it, only(it)); } };
  }
  // 花園重鑄：保證 1 條指定類型，花費來自 poedb Horticrafting
  const W = '野性結晶生靈之力', V = '靈現結晶生靈之力', P = '原始結晶生靈之力', H = '晶化仇怨', Z = '神聖結晶生靈之力';
  for (const [t, z, ...o] of [['minion', '召喚物', [P, 200], [H, 3]], ['life', '生命', [W, 75]], ['defences', '防禦', [P, 75]], ['chaos', '混沌', [V, 100]], ['elemental', '元素', [W, 200], [H, 1]], ['fire', '火焰', [W, 50]], ['cold', '冰冷', [V, 50]], ['lightning', '閃電', [P, 50]], ['physical', '物理', [V, 50]], ['attack', '攻擊', [W, 75]], ['caster', '法術', [P, 75]], ['speed', '速度', [V, 150]], ['critical', '暴擊', [P, 150]], ['attribute', '能力值', [V, 200], [H, 2]], ['mana', '魔力', [P, 200], [H, 2]], ['drop', '掉落', [V, 200], [H, 1]], ['influence_mod', '勢力', [P, 5000], [Z, 1]]]) {
    const only = m => t === 'influence_mod' ? isInf(m) : m.s.includes(t);
    orbs['h_' + t] = { n: '花園重鑄：' + z, d: `重洗稀有物品，保證 1 條${z}詞綴`, h: z, o, can: it => {
      if (it.r !== 2) return '只能用在稀有物品';
      if (t === 'influence_mod' && !it.inf.length) return '只能用在有勢力的物品';
      const mt = metaOf(it), rest = { ...it, m: it.m.filter(x => x.fr || (x.d.p ? mt.P : mt.S)) };
      free = true; const ok = pool(rest, only).total; free = false;
      return ok ? '' : `這件物品洗不出${z}詞綴`;
    }, go: it => { free = true; reforge(it, only); free = false; } };
  }
  // 加 1 條指定類型，再隨機移除另 1 條；沒有勢力的物品才能用
  for (const [t, z, c, n] of [['life', '生命', W, 17500], ['defences', '防禦', P, 17500], ['chaos', '混沌', V, 17500], ['fire', '火焰', W, 15000], ['cold', '冰冷', V, 15000], ['lightning', '閃電', P, 15000], ['physical', '物理', V, 15000], ['attack', '攻擊', W, 17500], ['caster', '法術', P, 17500], ['speed', '速度', V, 20000], ['critical', '暴擊', P, 20000]]) {
    const only = m => m.s.includes(t);
    orbs['a_' + t] = { n: '花園加減：' + z, a: z, o: [[c, n], [Z, 1]], can: it => it.r !== 2 ? '只能用在稀有物品' : it.inf.length ? '不能用在有勢力的物品' : pool(it, only).total ? '' : `沒有可以加的${z}詞綴（該側要有空位）`,
      go: it => {
        const keep = protectedMods(it), old = it.m.filter(x => !keep.has(x));
        add(it, only);
        if (old.length) it.m.splice(it.m.indexOf(old[Math.floor(rnd() * old.length)]), 1);
      } };
  }
  // 換元素：對照表來自 poedb Mod Equivalencies（只收啟用的），數值重骰
  const EL = [['fire', '火焰', W], ['cold', '冰冷', P], ['lightning', '閃電', V]];
  for (const [kind, zk] of [['r', '抗性'], ['d', '傷害']]) for (const [f, zf, cf] of EL) for (const [to, zt, ct] of EL) {
    if (f === to) continue;
    const src = (it, lock) => it.m.filter(x => !x.c && !x.fr && x.d.q && x.d.q.t === kind && x.d.q.f === f && x.d.q.to[to] && !(lock && (x.d.p ? lock.P : lock.S)));
    const ok = (it, x) => { const d = BY[x.d.q.to[to]]; return !it.m.some(y => y !== x && y.d.g.some(g => d.g.includes(g))); };
    orbs[`s_${kind}_${f}_${to}`] = { n: `花園換${zk}：${zf} → ${zt}`, w: `${zf} → ${zt}`, wk: kind, o: [[cf, 300], [ct, 300], ...(kind === 'd' ? [[H, 1]] : [])], can: it => {
      if (it.r !== 2) return '只能用在稀有物品';
      if (!src(it).length) return it.m.some(x => x.c && x.d.s.includes(f) && (kind === 'r') === x.d.s.includes('resistance')) ? '工藝詞綴不能換' : `沒有可以換的${zf}${zk}`;
      const a = src(it, metaOf(it));
      if (!a.length) return `${zf}${zk}被鎖住了`;
      return a.some(x => ok(it, x)) ? '' : `已經有同類的${zt}${zk}`;
    }, go: it => {
      const a = src(it, metaOf(it)).filter(x => ok(it, x)), x = a[Math.floor(rnd() * a.length)], d = BY[x.d.q.to[to]];
      it.m = it.m.map(y => y === x ? { d, v: roll(d), c: 0 } : y);
    } };
  }
  // 精髓和化石：物品上有鎖詞綴就不能用（poedb Metamods）
  const locked = it => { const m = metaOf(it); return m.P || m.S || m.nP || m.nS || m.noA || m.noC ? '有鎖詞綴的物品不能用' : ''; };
  const put = (it, k) => { const d = BY[k]; it.m.push({ d, v: fx && fx.lucky ? lucky(d) : roll(d), c: 0 }); };
  // 破裂詞綴擋住保證詞綴時不能用
  const clash = (it, k) => { const d = BY[k], f = it.m.filter(x => x.fr); return f.some(x => x.d.g.some(g => d.g.includes(g))) || f.filter(x => x.d.p === d.p).length > 2 ? '和破裂詞綴衝突' : ''; };
  const essMod = (it, s = sel.ess) => s && s.m[it.b.c] && BY[s.m[it.b.c]];
  orbs.ess = { n: '精髓', d: '重鑄，保證 1 條', y: 1, get o() { return [[sel.ess.n, 1]]; }, can: it => {
    const s = sel.ess;
    if (!s) return '先選一個精髓';
    if (!essMod(it)) return '這個精髓對這個部位沒有效果';
    if (it.r === 1 || (it.r === 2 && s.r > 0 && s.r < 5)) return s.r > 0 && s.r < 5 ? '這階精髓只能用在普通物品' : '只能用在普通或稀有物品';
    return locked(it) || clash(it, s.m[it.b.c]);
  }, go: it => {
    const s = sel.ess; it.r = 2; it.m = it.m.filter(x => x.fr); put(it, s.m[it.b.c]);
    fx = { add: [], mul: m => s.l && m.l > s.l ? 0 : 1 };
    const n = rolledCount(it); while (it.m.length < n && add(it)); fx = null;
  } };
  // 同一顆化石：先看「沒有／更少」，再看「更多」；多顆的「更多」相加（社群較多人採用，未證實）
  const TAGS = ['fire', 'cold', 'lightning', 'physical', 'chaos', 'life', 'defences', 'bleed', 'poison', 'elemental', 'caster', 'attack', 'mana', 'speed', 'minion', 'aura', 'curse', 'drop', 'critical', 'attribute', 'gem'];
  const glyphs = it => GLY.map(e => e.m[it.b.c]).filter(k => k && !clash(it, k));
  // 糾結化石每次使用才決定：1 類 30 倍、另 1 類不會出現
  function fossilFx(fs, live) {
    if (live && fs.some(f => f.h === 'ta')) { const [a, b] = shuffled(TAGS); fs = [...fs, { p: [[a, 30]], q: [[b, 0]] }]; }
    return { lucky: fs.some(f => f.u), add: fs.flatMap(f => f.a || []), mul: m => {
      let low = 1, more = 1;
      for (const f of fs) {
        for (const [t, v] of f.q) if (m.s.includes(t)) { low *= v; break; }
        for (const [t, v] of f.p) if (m.s.includes(t)) { more += v - 1; break; }
        if (f.x && !m.s.length) low = 0;
        if (f.u) low *= Math.max(0, 1 + (m.l - 40) / 100);
      }
      return low * more;
    } };
  }
  const RESO = ['', '原始混沌鑄新儀', '增幅混沌鑄新儀', '強力混沌鑄新儀', '終極混沌鑄新儀'];
  orbs.fos = { n: '化石', d: '重鑄，改變詞綴權重', y: 1, get o() { return [[RESO[sel.fos.length], 1], ...sel.fos.map(f => [f.n, 1])]; }, can: it => {
    const fs = sel.fos;
    if (!fs.length) return '先選 1～4 顆化石';
    if (it.r !== 2) return '只能用在稀有物品';
    const bad = fs.find(f => f.t && !f.t.some(t => it.b.g.includes(t)));
    if (bad) return `${bad.n}不能用在這個部位`;
    if (it.b.t === 'Flask') return '藥劑不能用化石';
    const has = h => fs.some(f => f.h === h);
    return locked(it) || (has('fr') ? canFrac(it) && '破裂化石' + canFrac(it) : '') || (has('gl') && !glyphs(it).length ? '和破裂詞綴衝突' : '') || fs.flatMap(f => f.f || []).map(k => clash(it, k)).find(Boolean) || '';
  }, go: it => {
    const has = h => sel.fos.some(f => f.h === h);
    it.m = it.m.filter(x => x.fr); fx = fossilFx(sel.fos, true); it.gi = has('gi') ? 1 : it.gi;
    sel.fos.forEach(f => (f.f || []).forEach(k => put(it, k)));
    if (has('gl') || has('ta') && rnd() < .1) { const g = glyphs(it).filter(k => !it.m.some(x => x.d.g.some(q => BY[k].g.includes(q)))); if (g.length) put(it, g[Math.floor(rnd() * g.length)]); }
    const n = rolledCount(it); while (it.m.length < n && add(it)); fx = null;
    if (has('fr')) fracture(it);
    if (has('cor')) { it.x = { t: 'none', imps: [] }; vaalImp(it, {}); }
  } };
  // 喚醒者之玉：sel.don 是會被摧毀的那件，it 是留下來的那件
  const infMods = it => it.m.filter(x => !x.c && isInf(x.d));
  orbs.awa = { n: '喚醒者之玉', d: '摧毀祭品，合成雙勢力稀有裝', x: 1, can: it => {
    const s = sel.don;
    if (!s) return '先放一件祭品';
    if (!it.r) return '先把這件變成魔法或稀有';
    if (s.b.c !== it.b.c) return '兩件要同一種部位';
    if (it.inf.length !== 1) return '這件要剛好有 1 種勢力';
    if (it.m.some(x => x.fr) || s.m.some(x => x.fr)) return '有破裂詞綴的物品先不開放';
    return s.inf[0] === it.inf[0] ? '兩件的勢力要不同' : '';
  }, go: it => {
    const any = l => l[Math.floor(rnd() * l.length)], s = sel.don;
    let keep = [any(infMods(it)), any(infMods(s))].filter(Boolean).map(x => x.d);
    if (keep.length === 2 && keep[0].g.some(g => keep[1].g.includes(g))) keep = [any(keep)];
    it.inf = [it.inf[0], s.inf[0]]; it.r = 2; it.m = keep.map(d => ({ d, v: roll(d), c: 0 }));
    const n = rolledCount(it); while (it.m.length < n && add(it));
    sel.don = null;
  } };
  const canDonate = it => it.x ? '已汙染的物品不能當祭品' : !it.r ? '先把這件變成魔法或稀有' : it.inf.length !== 1 ? '祭品要剛好有 1 種勢力' : '';
  // 插槽：c 顏色（w 白 r 紅 g 綠 b 藍），l 相鄰兩格有沒有連線。3.29 起預設白色，工匠石新增的也是白色
  const BYL = [1, 1, 2, 25, 35, 50], SW = [100, 90, 80, 30, 5, 1], LINK = [1, .97, .7, .32, 1 / 150];
  const maxSock = it => { let n = it.b.so || 0; while (n > 1 && BYL[n - 1] > it.l) n--; return n; };
  const pickW = l => { let r = rnd() * l.reduce((a, b) => a + b, 0), i = 0; while (i < l.length - 1 && (r -= l[i]) >= 0) i++; return i; };
  const longest = l => { let m = 1, c = 1; for (const x of l) { c = x ? c + 1 : 1; if (c > m) m = c; } return m; };
  // 最長連線數：先決定長度，再隨機放位置，其餘空格不能更長
  function linkOf(n, k) {
    if (n < 2) return [];
    const at = Math.floor(rnd() * (n - k + 1));
    for (let t = 0; t < 50; t++) { const l = Array.from({ length: n - 1 }, (_, i) => i >= at && i < at + k - 1 || rnd() < .5); if (longest(l) === k) return l; }
    return Array.from({ length: n - 1 }, (_, i) => i >= at && i < at + k - 1);
  }
  const rollLinks = n => { const p = k => k > n ? 0 : k === 6 ? 1 / Math.max(1, settings.six) : LINK[k - 1], r = rnd(); let k = n; while (k > 1 && r >= p(k)) k--; return linkOf(n, k); };
  const hue = it => 'rgb'[pickW(it.b.q.map(q => q + 10))];
  // 品質會提高有色機率：乘上 1 + 品質%（3.29 公告、poewiki）
  const rollHue = it => rnd() * 100 < settings.col * (1 + (plainQ(it) ? Math.min(30, it.q.v) : 0) / 100) ? hue(it) : 'w';
  const grow = (it, n) => Array.from({ length: n }, (_, i) => it.s.c[i] || 'w');
  const noSock = it => !it.b.so || !it.s ? '這個部位沒有插槽' : '';
  const colored = (it, n) => { const at = new Set(shuffled(it.s.c.map((_, i) => i)).slice(0, n)); return { ...it.s, c: it.s.c.map((_, i) => at.has(i) ? hue(it) : rollHue(it)) }; };
  const nonWhite = it => it.s.c.filter(c => c !== 'w').length;
  Object.assign(orbs, {
    jew: { n: '工匠石', d: '重骰插槽數', sk: 1, can: it => noSock(it) || (it.s.c.length >= maxSock(it) ? '已經是最多插槽' : ''), go: it => {
      const n = pickW(SW.slice(0, maxSock(it)).map((w, i) => i + 1 === it.s.c.length ? 0 : w)) + 1; it.s = { c: grow(it, n), l: rollLinks(n) };
    } },
    fus: { n: '鏈結石', d: '重骰連線', sk: 1, can: it => noSock(it) || (it.s.c.length < 2 ? '至少要 2 個插槽' : it.s.l.every(Boolean) ? '已經全部連線' : ''), go: it => { it.s = { ...it.s, l: rollLinks(it.s.c.length) }; } },
    chr: { n: '幻色石', d: '重骰顏色，至少 1 個有色', sk: 1, can: noSock, go: it => { it.s = colored(it, 1); } },
  });
  // 工藝台的插槽、連線、顏色；已汙染的物品每顆要多付 1 顆瓦爾寶珠
  for (const [n, k] of [[2, 1], [3, 3], [4, 10], [5, 70], [6, 350]]) orbs['ks' + n] = { n: `${n} 個插槽`, sk: 2, o: [['工匠石', k]], can: it => noSock(it) || (it.b.so < n ? `這個底材最多 ${it.b.so} 個插槽` : it.s.c.length === n ? `已經是 ${n} 個插槽` : ''), go: it => { it.s = { c: grow(it, n), l: rollLinks(n) }; } };
  for (const [n, k] of [[2, 1], [3, 3], [4, 5], [5, 150], [6, 1500]]) orbs['kl' + n] = { n: `${n} 連線`, sk: 2, o: [['鏈結石', k]], can: it => noSock(it) || (it.s.c.length < n ? `要先有 ${n} 個插槽` : longest(it.s.l) >= n ? `已經有 ${n} 連線` : ''), go: it => { it.s = { ...it.s, l: linkOf(it.s.c.length, n) }; } };
  for (const [n, k] of [[2, 5], [3, 20], [4, 75]]) orbs['kc' + n] = { n: `至少 ${n} 個有色插槽`, sk: 2, o: [['幻色石', k]], can: it => noSock(it) || (it.s.c.length < n ? `要先有 ${n} 個插槽` : nonWhite(it) >= n ? `已經有 ${n} 個有色插槽` : ''), go: it => { it.s = colored(it, n); } };
  orbs.kw = { n: '全部變成白色插槽', sk: 2, o: [['重鑄石', 1]], can: it => noSock(it) || (nonWhite(it) ? '' : '已經全部是白色'), go: it => { it.s = { ...it.s, c: it.s.c.map(() => 'w') }; } };

  // 穢生通貨：和原版一樣，但低階詞綴不會出現
  const high = f => it => { tilt = true; try { return f(it); } finally { tilt = false; } };
  for (const [k, n, d] of [['aug', '穢生增幅石', '魔法物品加 1 條高階'], ['regal', '穢生富豪石', '魔法 → 稀有，加 1 條高階'], ['exalt', '穢生崇高石', '稀有物品加 1 條高階']]) orbs['f' + k] = { n, d, ve: 1, can: it => orbs[k].can(it) || (k === 'regal' || high(i => pool(i).total)(it) ? '' : '沒有可以加上的詞綴'), go: high(orbs[k].go) };

  // 隱匿：揭露過的詞綴、還沒揭露的、和同款工藝詞綴都算「隱匿類」
  const veiled = x => x.d.hid || x.d.vl || (x.c && x.d.s.includes('unveiled_mod'));
  const veilPool = (it, p) => { const tags = new Set(it.b.g), used = new Set(it.m.filter(x => !x.d.hid).flatMap(x => x.d.g)); return VEIL.filter(m => m.p === p && !m.g.some(g => used.has(g))).map(m => [m, firstWeight(m.w, tags) || 0]).filter(x => x[1] > 0); };
  const noVeil = it => need(2)(it) || (isJewel(it.b) ? '珠寶沒有隱匿詞綴' : '');
  // 只有一側有空位就放那側，兩側都有就各一半
  const putVeil = it => { const s = [1, 0].filter(p => open(it, p) > 0); if (s.length) it.m.push({ d: HID[s[Math.floor(rnd() * s.length)] ? 0 : 1], v: [], c: 0 }); };
  orbs.vcha = { n: '隱匿混沌石', d: '重洗稀有物品，必有 1 條隱匿', ve: 1, can: it => {
    const no = noVeil(it); if (no) return no;
    const mt = metaOf(it), kept = x => x.fr || (x.d.p ? mt.P || mt.nP : mt.S || mt.nS);
    if (it.m.some(x => veiled(x) && kept(x))) return '隱匿類詞綴被鎖住或破裂';
    const rest = { ...it, m: it.m.filter(kept) };
    return open(rest, 1) + open(rest, 0) > 0 ? '' : '留下的詞綴已經佔滿';
  }, go: it => {
    const keep = protectedMods(it); it.m = it.m.filter(x => keep.has(x)); putVeil(it);
    const n = rolledCount(it); while (it.m.length < n && add(it));
  } };
  orbs.vexa = { n: '隱匿崇高石', d: '隨機移除 1 條，加 1 條隱匿', ve: 1, can: it => noVeil(it) || (it.m.some(veiled) ? '已經有隱匿類詞綴（含同款工藝）' : !it.m.length ? '物品上沒有詞綴' : removable(it) ? '' : '全部詞綴都被鎖住了'), go: it => { orbs.annul.go(it); putVeil(it); } };
  // 揭露：同一側的池子依權重抽 3 個，同群組只出現 1 個；選項抽出後固定
  const hidden = it => it.m.find(x => x.d.hid);
  function reveal(it) {
    const x = hidden(it); if (!x) return '物品上沒有隱匿詞綴';
    if (it.x && it.x.gone) return '物品已經被摧毀';
    if (x.of) return '';
    let l = veilPool(it, x.d.p); const of = [];
    if (!l.length) return '沒有可以揭露的詞綴';
    while (of.length < 3 && l.length) { const m = l[pickW(l.map(y => y[1]))][0]; of.push(m.k); l = l.filter(y => !y[0].g.some(g => m.g.includes(g))); }
    it.m = it.m.map(y => y === x ? { ...x, of } : y); return '';
  }
  const taken = (it, k) => it.m.some(y => !y.d.hid && y.d.g.some(g => BY[k].g.includes(g)));
  function unveil(it, k) {
    const x = hidden(it); if (!x || !x.of || !x.of.includes(k)) return '先揭露隱匿詞綴';
    if (taken(it, k)) return '物品上已經有同一類詞綴';
    it.m = it.m.map(y => y === x ? { d: BY[k], v: roll(BY[k]), c: 0, fr: x.fr } : y); return '';
  }
  // 每條詞綴出現在 3 個選項裡的機率（精確列舉）
  function veilOdds(it, p) {
    const l = veilPool(it, p), odds = new Map(l.map(x => [x[0], 0]));
    const go = (a, q, n) => { const t = a.reduce((s, x) => s + x[1], 0); for (const [m, w] of a) { const r = q * w / t; odds.set(m, odds.get(m) + r); if (n > 1) go(a.filter(y => !y[0].g.some(g => m.g.includes(g))), r, n - 1); } };
    go(l, 1, 3); return [...odds].sort((a, b) => b[1] - a[1]);
  }

  // 破裂：1 條詞綴永久固定，之後任何通貨都動不了
  const canFrac = it => it.inf.length ? '不能用在有勢力的物品' : it.m.some(x => x.fr) ? '不能用在已破裂的物品' : '';
  const fracture = it => { const l = it.m.filter(x => !x.c), a = l[Math.floor(rnd() * l.length)]; if (a) it.m = it.m.map(x => x === a ? { ...x, fr: 1 } : x); };
  orbs.frac = { n: '破裂石', d: '隨機固定 1 條詞綴（要有 4 條）', can: it => need(2)(it) || canFrac(it) || (it.m.filter(x => !x.c).length < 4 ? '至少要 4 條詞綴（工藝不算）' : ''), go: fracture };

  // 異能固定詞綴（紅王灼烙總督、藍王吞噬天地）：it.el[0]、it.el[1] = { m, t 強度 1-6, d, v }
  const EN = ['低階', '高階', '宏偉', '卓越', '精緻', '完美'], EC = [1, 2, 3, 4], el = it => it.el || [null, null];
  const eldPool = (it, s, t) => { const g = ARMOUR_TAG[it.b.t], out = []; let total = 0; for (const m of ELD) { const w = m.s === s && m.w[g] ? m.w[g][t - 1] : 0; if (w > 0) { out.push([m, w]); total += w; } } return { out, total }; };
  const ARMOUR_TAG = { 'Body Armour': 'body_armour', Helmet: 'helmet', Gloves: 'gloves', Boots: 'boots' };
  const mkEld = (m, t) => { const d = { e: m.e[t - 1], z: m.z[t - 1] }; return { m, t, d, v: roll(d) }; };
  const setEl = (it, s, x) => { const a = el(it).slice(); a[s] = x; it.el = a[0] || a[1] ? a : null; };
  // 哪一邊支配：強度高的那邊；只有一邊時就是那邊；同強度沒有支配
  const domSide = it => { const [a, b] = el(it); return !a && !b || a && b && a.t === b.t ? -1 : !b || a && a.t > b.t ? 0 : 1; };
  const eldNo = it => !ARMOUR_TAG[it.b.t] ? '只能用在胸甲、頭部、手套、鞋子' : it.inf.length ? '不能用在有勢力的物品' : '';
  for (const s of [0, 1]) for (const t of EC) orbs[`e${s}${t}`] = { n: EN[t - 1] + (s ? '異能靈液' : '異能灰燼'), d: s ? '吞噬天地固定詞綴' : '灼烙總督固定詞綴', el: 1, can: eldNo, go: it => { const { out } = eldPool(it, s, t); it.gi = 0; setEl(it, s, mkEld(out[pickW(out.map(x => x[1]))][0], t)); } };
  // 衝突寶珠：同強度 50%，每差 1 階約差 11%（poewiki）；強的那邊比較難再升
  const conflictUp = it => { const [a, b] = el(it); return Math.min(1, Math.max(0, .5 - .11 * (a.t - b.t))); };
  orbs.conf = { n: '衝突寶珠', d: '一邊升 1 階，另一邊降 1 階', el: 1, can: it => eldNo(it) || (el(it)[0] && el(it)[1] ? '' : '要同時有灼烙總督和吞噬天地固定詞綴'), go: it => {
    const s = rnd() < conflictUp(it) ? 0 : 1, a = el(it)[s], b = el(it)[1 - s];
    if (a.t < 6) setEl(it, s, mkEld(a.m, a.t + 1));
    setEl(it, 1 - s, b.t > 1 ? mkEld(b.m, b.t - 1) : null);
  } };
  const domCan = (it, r) => { const s = domSide(it); return eldNo(it) || (!it.el ? '要先有異能固定詞綴' : s < 0 ? '兩邊強度相同，沒有支配' : r.includes(it.r) ? '' : r.length > 1 ? '只能用在魔法或稀有物品' : '只能用在稀有物品'); };
  const sideOf = it => domSide(it) === 0 ? 1 : 0, loose = it => { const k = protectedMods(it), p = sideOf(it); return it.m.filter(x => x.d.p === p && !k.has(x)); };
  const sideLock = it => { const m = metaOf(it), p = sideOf(it); return (p ? m.P : m.S) ? `${p ? '前綴' : '後綴'}被鎖住了` : ''; };
  orbs.echa = { n: '異能混沌石', d: '重骰支配那側的詞綴', el: 1, can: it => domCan(it, [2]) || sideLock(it), go: it => {
    const p = sideOf(it), out = new Set(loose(it)); it.m = it.m.filter(x => !out.has(x));
    const n = 1 + pickW([45, 45, 10]); while (count(it, p) < n && add(it, m => m.p === p));
  } };
  orbs.eexa = { n: '異能崇高石', d: '支配那側加 1 條', el: 1, can: it => domCan(it, [2]) || (open(it, sideOf(it)) > 0 ? '' : `${sideOf(it) ? '前綴' : '後綴'}滿了`), go: it => { const p = sideOf(it); add(it, m => m.p === p); } };
  orbs.eann = { n: '異能無效石', d: '支配那側移除 1 條', el: 1, can: it => domCan(it, [1, 2]) || (loose(it).length ? '' : '那一側沒有可以移除的詞綴'), go: it => { const a = loose(it); it.m.splice(it.m.indexOf(a[Math.floor(rnd() * a.length)]), 1); } };

  // 藥劑附魔
  const flaskNo = it => it.b.c !== 'UtilityFlask' ? '只能用在功能型藥劑' : '';
  const ench = (it, s) => { const l = ENC.filter(x => x.s === s && x.w), d = l[pickW(l.map(x => x.w))]; it.en = { d, v: roll(d) }; };
  orbs.inst = { n: '滴注石', d: '加上自動使用附魔', fl: 1, can: flaskNo, go: it => ench(it, 0) };
  orbs.enk = { n: '點燃石', d: '加上強化附魔，效果中不充能', fl: 1, can: flaskNo, go: it => ench(it, 1) };
  const canEnch = it => it.b.t !== 'Flask' ? '只能用在藥劑' : '';

  // 汙染：it.x = { t 結果, imps 腐化固定詞綴, tw 汙染兩次, gone 被摧毀, kb 保留原本固定詞綴 }
  function vaalPool(it, skip = []) {
    const d = isJewel(it.b) ? it.b.d === 'abyss_jewel' ? 'abyss_jewel' : 'jewel' : 'item', tags = new Set(it.b.g), out = [];
    let total = 0;
    for (const m of COR) { const w = m.d === d && m.l <= it.l && !m.g.some(g => skip.includes(g)) && firstWeight(m.w, tags); if (w > 0) { out.push([m, w]); total += w; } }
    return { out, total };
  }
  const vaalMod = (it, skip) => { const { out } = vaalPool(it, skip); if (!out.length) return null; const d = out[pickW(out.map(x => x[1]))][0]; return { d, v: roll(d) }; };
  function vaalImp(it, more) {
    const y = vaalMod(it); if (!y) return;
    if (!more && it.gi) { if (!it.b.i || rnd() < .5) { it.gi = 0; if (it.b.i) more = { kb: 1 }; } }
    it.el = null; it.x = { t: 'imp', imps: [y], ...more };
  }
  orbs.vaal = { n: '瓦爾寶珠', d: '汙染物品，之後不能再改', can: it => it.b.t === 'Flask' ? '藥劑不能汙染' : '', go: it => {
    const k = Math.floor(rnd() * 4);
    it.x = { t: 'none', imps: [] };
    if (k === 1) vaalImp(it);
    else if (k === 2) {
      it.x.t = 'rare'; it.r = 2;
      if (isJewel(it.b)) return reforge(it);
      const keep = protectedMods(it); it.m = it.m.filter(x => keep.has(x));
      while (it.m.length < 6 && add(it));
      if (it.s) { const n = 1 + Math.floor(rnd() * maxSock(it)); it.s = { c: Array.from({ length: n }, () => rollHue(it)), l: linkOf(n, 1 + Math.floor(rnd() * n)) }; }
    } else if (k === 3) {
      if (it.b.d === 'jewel') { it.x.t = 'uniq'; it.m = []; }
      else if (it.s) { const w = it.s.c.map((c, i) => c === 'w' ? i : -1).filter(i => i >= 0); if (w.length) { const a = w[Math.floor(rnd() * w.length)]; it.x.t = 'sock'; it.s = { ...it.s, c: it.s.c.map((c, i) => i === a ? hue(it) : c) }; } }
    }
  } };
  // 腐化祭壇（3.30）：第二次汙染。25% 加腐化固定詞綴、25% 白色插槽全變有色、50% 摧毀
  orbs.altar = { n: '腐化祭壇', d: '第二次汙染', al: 1, o: [], can: it => it.b.t === 'Flask' || isJewel(it.b) ? '只能用在裝備' : !it.x ? '要先用瓦爾寶珠汙染' : it.x.tw ? '已經汙染兩次' : '', go: it => {
    const r = rnd(), x = { ...it.x, tw: 1 };
    if (r < .25) {
      const old = x.imps, rep = old.length > 1 ? Math.floor(rnd() * old.length) : -1, rest = old.filter((_, i) => i !== rep), y = vaalMod(it, rest.flatMap(z => z.d.g));
      if (y) { x.imps = [...rest, y]; x.kb = 0; it.el = null; it.gi = 0; } x.t2 = 'imp';
    } else if (r < .5) { x.t2 = 'sock'; if (it.s) it.s = { ...it.s, c: it.s.c.map(c => c === 'w' ? hue(it) : c) }; }
    else { x.t2 = 'gone'; x.gone = 1; }
    it.x = x;
  } };
  // 花園：更容易／更不容易出同類（倍率沒有公布，用設定值）
  for (const [k, z, up] of [['more', '更容易出同類詞綴', 1], ['less', '更不容易出同類詞綴', 0]]) orbs['hl_' + k] = { n: '花園重鑄：' + z, d: '重洗稀有物品', hl: z, o: [[W, 200]], can: it => it.r !== 2 ? '只能用在稀有物品' : it.m.some(x => x.d.s.length) ? '' : '物品上沒有可參考的詞綴類型', go: it => {
    const t = new Set(it.m.filter(x => !x.c).flatMap(x => x.d.s)), k = Math.max(1, settings.like);
    fx = { add: [], mul: m => m.s.some(x => t.has(x)) ? up ? k : 1 / k : 1 }; free = true; reforge(it); free = false; fx = null;
  } };
  // 花園：隨機更換勢力並重洗。假設勢力數量不變、一定換成不同組合；鎖住或破裂的勢力詞綴會擋住
  orbs.hi_rand = { n: '花園：隨機更換勢力', d: '換成其他勢力並重洗詞綴', hi: '隨機更換勢力，並重洗詞綴', o: [[P, 1000]], can: it => {
    if (!it.inf.length) return '只能用在有勢力的物品';
    const k = protectedMods(it); return it.m.some(x => k.has(x) && isInf(x.d)) ? '鎖住的那側有勢力詞綴' : '';
  }, go: it => {
    const all = Object.keys(it.b.f), n = it.inf.length, old = it.inf.slice().sort().join();
    let l; do l = shuffled(all).slice(0, n); while (all.length > n && l.slice().sort().join() === old);
    it.inf = l; if (it.r) { free = true; reforge(it); free = false; }
  } };
  // 花園品質附魔：會蓋掉舊附魔
  const HEN = [], NOQ = { a: ['品質不會增加防禦', 'Quality does not increase Defences'], w: ['品質不會增加物理傷害', 'Quality does not increase Physical Damage'] };
  const isWeapon = b => !(b.t in ARMOUR_TAG) && !['Shield', 'Amulet', 'Ring', 'Belt', 'Quiver', 'Jewel', 'Cluster', 'Flask'].includes(b.t);
  for (const [k, s, c, n, per, z, e, u] of [
    ['life', 'a', W, 3250, 2, '每 2% 品質 +1 最大生命', 'Grants +1 to Maximum Life per 2% Quality', '+# 最大生命'],
    ['mana', 'a', P, 3250, 2, '每 2% 品質 +1 最大魔力', 'Grants +1 to Maximum Mana per 2% Quality', '+# 最大魔力'],
    ['str', 'a', W, 3250, 2, '每 2% 品質 +1 力量', 'Grants +1 to Strength per 2% Quality', '+# 力量'],
    ['dex', 'a', V, 3250, 2, '每 2% 品質 +1 敏捷', 'Grants +1 to Dexterity per 2% Quality', '+# 敏捷'],
    ['int', 'a', P, 3250, 2, '每 2% 品質 +1 智慧', 'Grants +1 to Intelligence per 2% Quality', '+# 智慧'],
    ['fire', 'a', W, 3250, 2, '每 2% 品質 +1% 火焰抗性', 'Grants +1% to Fire Resistance per 2% Quality', '+#% 火焰抗性'],
    ['cold', 'a', V, 3250, 2, '每 2% 品質 +1% 冰冷抗性', 'Grants +1% to Cold Resistance per 2% Quality', '+#% 冰冷抗性'],
    ['light', 'a', P, 3250, 2, '每 2% 品質 +1% 閃電抗性', 'Grants +1% to Lightning Resistance per 2% Quality', '+#% 閃電抗性'],
    ['range', 'w', W, 5000, 10, '每 10% 品質 +0.1 米武器距離', '+0.1 metres to Weapon Range per 10% Quality', '+0.# 米武器距離'],
    ['aoe', 'w', W, 5000, 4, '每 4% 品質增加 1% 範圍效果', 'Grants 1% increased Area of Effect per 4% Quality', '增加 #% 範圍效果'],
    ['acc', 'w', V, 5000, 2, '每 2% 品質增加 1% 命中', 'Grants 1% increased Accuracy per 2% Quality', '增加 #% 命中'],
    ['aspd', 'w', V, 5000, 8, '每 8% 品質增加 1% 攻擊速度', '1% increased Attack Speed per 8% Quality', '增加 #% 攻擊速度'],
    ['crit', 'w', P, 5000, 4, '每 4% 品質增加 1% 暴擊率', '1% increased Critical Strike Chance per 4% Quality', '增加 #% 暴擊率'],
    ['ele', 'w', P, 5000, 2, '每 2% 品質增加 1% 元素傷害', 'Grants 1% increased Elemental Damage per 2% Quality', '增加 #% 元素傷害'],
  ]) {
    const d = { k: 'hen_' + k, z: NOQ[s][0] + '\n' + z, e: NOQ[s][1] + '\n' + e }; HEN.push(d);
    orbs['he_' + k] = { n: '花園附魔：' + z, he: z, per, u, hs: s, q20: u.replace('#', Math.floor(20 / per)), d: NOQ[s][0], o: [[c, n]],
      can: it => s === 'a' ? it.b.t === 'Body Armour' ? '' : '只能用在胸甲' : !isWeapon(it.b) ? '只能用在武器' : k === 'range' && ['Bow', 'Wand'].includes(it.b.t) ? '只能用在近戰武器' : '',
      go: it => { it.en = { d, v: roll(d) }; } };
  }
  // ---------- 品質和催化劑 ----------
  // it.q = { t 種類（n 一般，或催化劑代號）, v 百分比 }
  const qKind = b => b.t in ARMOUR_TAG || b.t === 'Shield' ? 'a' : b.t === 'Flask' ? 'f' : ['Ring', 'Amulet', 'Belt'].includes(b.t) ? 'j' : isWeapon(b) ? 'w' : '';
  const plainQ = it => !!it.q && it.q.t === 'n';
  // 一次加多少只看物品等級：30·e^(-等級/30) - 0.3，最少 1、最多 20，小數部分是多加 1% 的機率（poewiki）
  const qGain = l => Math.max(1, Math.min(30 * Math.exp(-l / 30) - .3, 20));
  const qRoll = l => { const f = qGain(l), n = Math.floor(f); return n + (rnd() < f - n ? 1 : 0); };
  // 催化劑：[代號, 名稱, 增強的詞綴, 對應標籤]；左旋、右旋看前後綴
  const CATA = [['turbulent', '洶湧的催化劑', '元素傷害', ['elemental_damage']], ['imbued', '充能的催化劑', '法術', ['caster']], ['abrasive', '研磨的催化劑', '攻擊', ['attack']], ['tempering', '冶鍊的催化劑', '防禦', ['defences']], ['fertile', '富饒的催化劑', '生命和魔力', ['resource', 'life', 'mana']], ['prismatic', '多稜的催化劑', '抗性', ['resistance']], ['intrinsic', '本質的催化劑', '能力值', ['attribute']], ['noxious', '毒性催化劑', '物理和混沌傷害', ['physical_damage', 'chaos_damage']], ['accelerating', '加速催化劑', '速度', ['speed']], ['unstable', '易變催化劑', '暴擊', ['critical']], ['sinistral', '左旋催化劑', '前綴', 1], ['dextral', '右旋催化劑', '後綴', 0]];
  const qAdd = (it, t) => { const old = it.q && it.q.t === t ? it.q.v : 0; it.q = { t, v: Math.max(old, Math.min(20, old + qRoll(it.l))) }; };
  const qFull = (it, t) => it.q && it.q.t === t && it.q.v >= 20 ? '品質已經 20%' : '';
  for (const [k, n, kind, z] of [['qw', '磨刀石', 'w', '武器'], ['qa', '護甲片', 'a', '護甲'], ['qf', '玻璃彈珠', 'f', '藥劑']]) orbs[k] = { n, d: `${z}加品質`, ql: 1, can: it => qKind(it.b) !== kind ? `只能用在${z}` : qFull(it, 'n'), go: it => qAdd(it, 'n') };
  for (const [k, n, z] of CATA) orbs['c_' + k] = { n, d: `增強${z.replace(/([^綴])$/, '$1詞綴')}`, ql: 2, can: it => qKind(it.b) !== 'j' ? '只能用在戒指、項鍊、腰帶' : qFull(it, k), go: it => qAdd(it, k) };
  // 玷污系列：已汙染的物品才能用，官方只寫隨機、最高 20%，這裡 1～20 機率平均
  const qAny = () => 1 + Math.floor(rnd() * 20), dirty = it => it.x ? '' : '只能用在已汙染的物品';
  for (const [k, n, kind, z] of [['tw', '玷污的磨刀石', 'w', '武器'], ['ta', '玷污的護甲片', 'a', '護甲']]) orbs['q' + k] = { n, d: `隨機重骰已汙染${z}的品質`, ql: 3, can: it => qKind(it.b) !== kind ? `只能用在已汙染的${z}` : dirty(it), go: it => { it.q = { t: 'n', v: qAny() }; } };
  orbs.qtc = { n: '玷汙催化劑', d: '隨機品質種類和數量', ql: 3, can: it => qKind(it.b) !== 'j' ? '只能用在已汙染的戒指、項鍊、腰帶' : dirty(it), go: it => { it.q = { t: CATA[Math.floor(rnd() * 10)][0], v: qAny() }; } };
  // 這條詞綴的倍率。side：1 前綴、0 後綴、undefined 固定詞綴（左旋、右旋不管固定詞綴）
  const qMul = (it, tags, side) => { const c = it.q && CATA.find(c => c[0] === it.q.t); return c && (Array.isArray(c[3]) ? c[3].some(t => (tags || []).includes(t)) : c[3] === side) ? 1 + it.q.v / 100 : 1; };
  // 放大後無條件捨去；每秒回復類以 0.1、偷取以 0.01 為單位（數值在遊戲裡是用更小的單位存）
  const unit = l => /^Regenerate|Leech/.test(l) ? /Leech/.test(l) ? 2 : 1 : 0;
  const scaleN = (s, k, dp) => String(s).replace(/\d+(\.\d+)?/, n => { const d = Math.max(dp, n.includes('.') ? 2 : 0), p = 10 ** d; return String(Math.floor(+n * k * p + 1e-6) / p); });
  // 沒有數值範圍的行只放大第一個數字，技能等級不放大
  function scaled(e, z, k) {
    const el = e.split('\n'), zl = z.split('\n');
    el.forEach((l, i) => {
      if (l.match(RANGE) || /Level \d|cannot be changed/.test(l)) return;
      const n = l.match(/\d+(\.\d+)?/); if (!n) return;
      const v = scaleN(n[0], k, unit(l)); el[i] = l.replace(n[0], v);
      if (zl.length === el.length) zl[i] = zl[i].replace(new RegExp(`(^|[^\\d.])${n[0].replace('.', '\\.')}(?![\\d.]*\\d)`), `$1${v}`);
    });
    return [el.join('\n'), zl.join('\n')];
  }
  // 物品上顯示的文字：算進催化劑品質
  function show(it, x, en, imp) {
    const k = qMul(it, x.d.s, imp ? undefined : x.d.p); if (k === 1) return text(x, en);
    const [e, z] = scaled(x.d.e, x.d.z, k), dp = x.d.e.split('\n').flatMap(l => (l.match(RANGE) || []).map(() => unit(l)));
    return text({ d: { e, z }, v: x.v.map((v, i) => scaleN(v, k, dp[i] || 0)) }, en);
  }
  // 底材固定詞綴沒有骰數值，直接放大範圍的兩端
  function showBase(it, en) {
    const b = it.b, el = b.j.split('\n'), zl = b.i.split('\n'); if (!b.im || !it.q) return en ? b.j : b.i;
    el.forEach((l, i) => {
      const k = qMul(it, b.im[i]); if (k === 1) return;
      const big = s => s.replace(RANGE, r => r.replace(/\d+(\.\d+)?/g, n => scaleN(n, k, unit(l)))), [e, z] = scaled(l, zl[i] ?? '', k);
      el[i] = big(e); if (zl.length === el.length) zl[i] = big(z);
    });
    return (en ? el : zl).join('\n');
  }

  // ---------- 合成器（重組裝置） ----------
  // 一側總共 n 條時留下 0～3 條的機率。1～3 條是 3.30 的玩家實測（每種約 300 次），4 條以上官方說沒變，沿用 poewiki 的表
  const KEEP = [[1, 0, 0, 0], [.53, .47, 0, 0], [.15, .81, .04, 0], [0, .51, .43, .06], [0, .1, .6, .3], [0, 0, .43, .57], [0, 0, .3, .7]];
  const recNo = it => isJewel(it.b) ? '珠寶不能用合成器' : it.b.t === 'Flask' ? '藥劑先不開放' : it.x ? '已汙染的物品不能用合成器' : !it.r ? '普通物品不能用合成器' : !it.m.length ? '物品上沒有詞綴' : '';
  const recPair = (a, b) => recNo(b) || (a.b.c !== b.b.c ? '兩件要同一種部位' : '');
  // 獨佔詞綴：成品最多 1 條。工藝詞綴大多是獨佔，生命、能力值、抗性、「鎖 1／2 條」、戰吼不能增助除外
  const solo = x => x.c ? !(!x.d.s.includes('unveiled_mod') && (x.d.y === 'IncreasedLife' || x.d.s.includes('attribute') || x.d.s.includes('resistance')) || /^\d (Pre|Suf)fix Modifiers? cannot be changed$|^Warcries cannot Exert/.test(x.d.e)) : !!(x.d.hid || x.d.vl || x.d.bst || x.d.u || x.d.o);
  const poolAt = it => cands({ ...it, l: 100 }).list;
  // 這條詞綴能不能出現在選到的底材上（不看物品等級）
  const fits = (x, own, base) => {
    if (x.fr && own !== base) return false;
    if (own.b === base.b && own.inf.join() === base.inf.join()) return true;
    if (x.d.u) return base.inf.some(i => MODS.some(m => m.n && m.n[base.b.f[i]] === x.d.k));
    return !!(x.c || x.d.hid || x.d.vl || x.d.bst || x.d.o) || poolAt(base).some(c => c.m === x.d && (c.w > 0 || c.dyn));
  };
  const recMods = (a, b) => [a, b].flatMap((own, i) => own.m.map(x => ({ x, i, p: x.d.p, ex: solo(x), w: !solo(x) && (poolAt(own).find(c => c.m === x.d) || {}).w || 1000 })));
  // 從一側抽 n 條：依權重、不重複、同群組只留 1 條、獨佔最多 1 條。回傳 [選到的, 機率]
  function draws(l, n, had) {
    let now = new Map([['', [[], 1]]]);
    for (let s = 0; s < n; s++) {
      const next = new Map();
      for (const [set, q] of now.values()) {
        const on = [...had, ...set], can = l.filter(m => !set.includes(m) && !(m.ex && on.some(o => o.ex)) && !on.some(o => o.x.d.g.some(g => m.x.d.g.includes(g))));
        const put = (z, r) => { const k = l.map((m, i) => z.includes(m) ? i : '').join(), o = next.get(k); if (o) o[1] += r; else next.set(k, [z, r]); };
        if (!can.length) { put(set, q); continue; }
        const t = can.reduce((h, m) => h + m.w, 0); for (const m of can) put([...set, m], q * m.w / t);
      }
      now = next;
    }
    return [...now.values()];
  }
  // 隨機合成的所有結果：[{ base 0 或 1, m 留下的詞綴, q 機率 }]
  function recOdds(a, b) {
    const all = recMods(a, b), out = [], it = [a, b];
    for (const base of [0, 1]) {
      const l = all.filter(m => fits(m.x, it[m.i], it[base])), side = p => l.filter(m => m.p === p), P = side(1), S = side(0);
      // 一件只有 1 前綴、另一件只有 1 後綴：三種結果各 1/3
      if (P.length === 1 && S.length === 1 && P[0].i !== S[0].i && all.length === 2 && !(P[0].ex && S[0].ex)) { for (const m of [P, S, [...P, ...S]]) out.push({ base, m, q: 1 / 6 }); continue; }
      const num = z => Math.min(6, z.filter(m => !m.ex).length + (z.some(m => m.ex) ? 1 : 0));
      for (const [f, g] of [[P, S], [S, P]]) KEEP[num(f)].forEach((q1, n1) => { if (q1) for (const [s1, r1] of draws(f, n1, [])) KEEP[num(g)].forEach((q2, n2) => { if (q2) for (const [s2, r2] of draws(g, n2, s1)) out.push({ base, m: [...s1, ...s2], q: q1 * r1 * q2 * r2 / 4 }); }); });
    }
    return out;
  }
  // 成品：底材、勢力、固定詞綴、品質、附魔、插槽跟著選到的底材，詞綴保留階級和數值
  const recMake = (it, l) => {
    const m = l.map(y => y.x), n = p => m.filter(x => x.d.p === p).length;
    return { ...it, im: undefined, m, r: !m.length ? 0 : n(1) > 1 || n(0) > 1 ? 2 : 1 };
  };
  function recRandom(a, b) { const o = recOdds(a, b), z = o[pickW(o.map(x => x.q))]; return { base: z.base, it: recMake([a, b][z.base], z.m) }; }
  // 指定詞綴：成功率由遊戲顯示，公式沒有公布，所以由使用者填。失敗時兩件都沒了
  function recCheck(a, b, base, want) {
    const l = recMods(a, b).filter(m => want.includes(m.x)), it = [a, b];
    if (!l.length) return '先勾選要留的詞綴';
    if (l.some(m => m.ex)) return '獨佔詞綴不能指定';
    if (l.some(m => !fits(m.x, it[m.i], it[base]))) return '有詞綴不能出現在選的底材上';
    for (const p of [1, 0]) if (l.filter(m => m.p === p).length > 3) return `${p ? '前綴' : '後綴'}最多 3 條`;
    return l.some((m, i) => l.some((o, j) => j > i && o.x.d.g.some(g => m.x.d.g.includes(g)))) ? '有兩條是同一類詞綴' : '';
  }
  const recPick = (a, b, base, want, pct) => rnd() * 100 < pct ? recMake([a, b][base], recMods(a, b).filter(m => want.includes(m.x))) : null;

  // 藥劑沒有稀有階級；汙染後只剩工藝台的插槽類、腐化祭壇和玷污品質通貨能用
  // 野獸工藝。兩種對調：先加再移除，加的詞綴看野獸等級、不看物品等級；移除側全鎖時只加不減（poewiki）
  const swapAt = it => ({ ...it, l: Math.max(1, +settings.beast || 83) });
  for (const [k, n, b, p] of [['lynx', '增加 1 個後綴，隨機移除 1 個前綴', '費爾羅山貓幻獸', 0], ['wolf', '增加 1 個前綴，隨機移除 1 個後綴', '費爾羅惡狼幻獸', 1]]) {
    const add1 = m => m.p === p, lose = it => it.m.filter(x => x.d.p !== p && !x.fr);
    orbs['b_' + k] = { n, be: 1, o: [[b, 1]], can: it => it.r !== 2 ? '只能用在稀有物品' : open(it, p) <= 0 ? (p ? '前綴滿了' : '後綴滿了') : !lose(it).length ? (p ? '沒有可以移除的後綴' : '沒有可以移除的前綴') : pool(swapAt(it), add1).total ? '' : '沒有可以加上的詞綴',
      go: it => {
        const keep = protectedMods(it), a = lose(it).filter(x => !keep.has(x));
        add(swapAt(it), add1);
        if (a.length) it.m.splice(it.m.indexOf(a[Math.floor(rnd() * a.length)]), 1);
      } };
  }
  // 強勢詞綴：從現在能直接工藝上去的鎖詞綴類隨機 1 條（機率平均是假設），3.30 起包含鎖 1 條、鎖 2 條
  const metas = it => METAS.filter(b => !addCraft(it, b));
  orbs.b_meta = { n: '增加 1 個強勢詞綴', be: 1, o: [['野性之毛刺看守獸', 1]], can: it => !METAS.some(b => b.c.includes(it.b.c)) ? '這個部位不能用' : !it.r ? '先把物品變成魔法或稀有' : metas(it).length ? '' : it.m.some(x => x.c) && !metaOf(it).multi ? '已經有工藝詞綴，要先移除' : '沒有可以加上的強勢詞綴',
    go: it => { const l = metas(it), d = l[Math.floor(rnd() * l.length)]; it.m.push({ d, v: roll(d), c: 1 }); } };
  // 勢力裝加 1 條：效果和崇高石一樣，不保證是勢力詞綴（Maxroll）
  for (const [k, z, b] of [['shaper', '塑者', '菲恩絲吞噬獸'], ['elder', '尊師', '斯卡沃噬血毒蛇'], ['crusader', '聖戰軍王', '費爾羅巨獸'], ['eyrie', '救贖者', '菲恩絲女皇'], ['basilisk', '狩獵者', '奎爾珊看守者'], ['adjudicator', '總督軍', '菲恩絲搗亂者']])
    orbs['b_' + k] = { n: `增加 1 個詞綴至${z}之物`, be: 1, bi: k, o: [[b, 1], ['奎爾珊裂齒獸', 1]], can: it => it.r !== 2 ? '只能用在稀有物品' : !it.inf.includes(k) ? `只能用在有${z}勢力的物品` : space(it) || (pool(it).total ? '' : '沒有可以加上的詞綴'), go: it => add(it) };
  // 拓印：存下魔法物品的狀態，用一次就消失；插槽不受影響。破裂和汙染的物品不能做也不能還原
  const IMPRINT = [['奎爾珊鳴蛙', 1]];
  const noImp = it => it.x ? (it.x.gone ? '物品已經被摧毀' : '已汙染的物品不能用拓印') : it.m.some(x => x.fr) ? '有破裂詞綴的物品不能用拓印' : '';
  const canImprint = it => noImp(it) || (it.r === 1 ? '' : '只能拓印魔法物品');
  const snap = i => ({ q: i.q, inf: i.inf.slice(), r: i.r, m: i.m.map(x => ({ ...x })), gi: i.gi, en: i.en, el: i.el });
  const imprint = it => { const why = canImprint(it); if (!why) it.im = [...(it.im || []), snap(it)]; return why; };
  const restore = (it, i) => { const why = noImp(it) || (it.im && it.im[i] ? '' : '沒有這個拓印'); if (!why) { Object.assign(it, snap(it.im[i])); it.im = it.im.filter((_, j) => j !== i); } return why; };
  for (const [k, o] of Object.entries(orbs)) {
    const c = o.can;
    o.can = it => it.x && it.x.gone ? '物品已經被摧毀' : it.x && !o.al && o.sk !== 2 && o.ql !== 3 ? '已汙染的物品不能再改' : it.b.t === 'Flask' && (k === 'regal' || k === 'alch') ? '藥劑沒有稀有階級' : c(it);
  }
  // 化石底下的詞綴池，給畫面顯示機率用
  const fossilPool = it => { fx = fossilFx(sel.fos); const r = pool({ ...it, r: 2, m: [] }); fx = null; return r; };
  const costOf = (id, it) => { const o = orbs[id], l = o.o || [[o.n, 1]]; return o.sk && it && it.x ? [...l, ['瓦爾寶珠', l[0][1]]] : l; };
  const removable = it => protectedMods(it).size < it.m.length;

  function use(it, id) {
    const why = orbs[id].can(it);
    if (why) return why;
    if (id === 'aug' || id === 'exalt') { if (!pool(it).total) return '沒有可以加上的詞綴'; }
    orbs[id].go(it); return '';
  }
  function addCraft(it, b) {
    if (it.x) return it.x.gone ? '物品已經被摧毀' : '已汙染的物品不能再改';
    if (!it.r) return '先把物品變成魔法或稀有';
    if (!b.c.includes(it.b.c)) return '這個部位不能用';
    const mt = metaOf(it), n = it.m.filter(x => x.c).length;
    if (n >= (mt.multi ? 3 : 1)) return mt.multi ? '工藝詞綴已經 3 條' : '已經有多條工藝詞綴，要先移除';
    if (open(it, b.p) <= 0) return b.p ? '前綴滿了' : '後綴滿了';
    if (it.m.some(x => x.d.g.some(g => b.g.includes(g)))) return '物品上已經有同一類詞綴';
    return '';
  }
  // 不能直接加、而且身上只有 1 條工藝詞綴時，新的直接取代舊的（多付 1 顆重鑄石，poewiki）
  const swapOut = (it, b) => { const c = it.m.filter(x => x.c); return c.length === 1 && !c[0].fr && c[0].d !== b && addCraft(it, b) && !addCraft({ ...it, m: it.m.filter(x => x !== c[0]) }, b) ? c[0] : null; };
  const canCraft = (it, b) => swapOut(it, b) ? '' : it.m.some(x => x.c && x.d === b) ? '已經是這條工藝詞綴' : addCraft(it, b);
  const craftCost = (it, b) => swapOut(it, b) ? [...b.o, ['重鑄石', 1]] : b.o;
  const craft = (it, b) => { const why = canCraft(it, b); if (why) return why; const old = swapOut(it, b), x = { d: b, v: roll(b), c: 1 }; if (old) it.m = it.m.map(y => y === old ? x : y); else it.m.push(x); return ''; };
  function canBeast(it, d) {
    if (it.x) return it.x.gone ? '物品已經被摧毀' : '已汙染的物品不能再改';
    if (isJewel(it.b) || it.b.t === 'Flask') return '珠寶和藥劑不能加野獸祝福';
    if (!it.r) return '先把物品變成魔法或稀有';
    if (it.l < d.l) return `物品等級要 ${d.l} 以上`;
    if (it.m.some(x => x.d.g.some(g => d.g.includes(g)))) return it.m.some(x => x.d.bst) ? '已經有野獸祝福' : '已經有賦予技能的詞綴';
    return open(it, 0) > 0 ? '' : '後綴滿了';
  }
  const beast = (it, d) => { const why = canBeast(it, d); if (!why) it.m.push({ d, v: [], c: 0 }); return why; };
  const clone = it => ({ ...it, m: it.m.slice() });

  // 目標：{f 詞綴家族, l 最低需求等級, p}
  const hit = (it, t) => it.m.some(x => !x.c && x.d.l >= t.l && (x.d.f || (x.d.f = family(x.d))) === t.f);
  const done = (it, ts, all) => all ? ts.every(t => hit(it, t)) : ts.some(t => hit(it, t));
  // 一步：回傳用掉的通貨 id
  function autoStep(it, how, ts, all) {
    const magic = how === 'alt';
    if (how === 'ess') { if (it.r && use(it, 'ess')) return use(it, 'scour') || it.r ? null : 'scour'; if (it.r) return 'ess'; return use(it, 'ess') ? null : 'ess'; }
    if (it.r === (magic ? 2 : 1)) { const was = it.m.length; if (use(it, 'scour') || (it.r && it.m.length === was) || it.r) return null; return 'scour'; }
    if (it.r === 0) { const id = magic ? 'transmute' : 'alch'; use(it, id); return id; }
    if (magic && it.m.length === 1) {
      const side = it.m[0].d.p ? 0 : 1, got = ts.some(t => hit(it, t));
      const want = ts.some(t => t.p === side && !hit(it, t));
      if (want && (!all || got || ts.length === 1) && !use(it, 'aug')) return 'aug';
    }
    return use(it, how) ? null : how;
  }
  function impossible(ts, all, how, base) {
    if (!ts.length) return '先在下面的詞綴池勾選想要的詞綴';
    if (base.t === 'Flask' && how !== 'alt') return '藥劑只能用改造石洗';
    if (!all) return '';
    const lim = how === 'alt' ? 1 : isJewel(base) ? 2 : 3;
    for (const p of [1, 0]) if (ts.filter(t => t.p === p).length > lim) return `${how === 'alt' ? '魔法' : '稀有'}物品最多 ${lim} 條${p ? '前綴' : '後綴'}，目標太多了`;
    return '';
  }
  return { CATA, qKind, qGain, show, showBase, scaleN, recNo, recPair, solo, fits, recMods, recOdds, recRandom, recCheck, recPick, metas, IMPRINT, canImprint, noImp, imprint, restore, BEAST, canBeast, beast, swapOut, craftCost, HID, hidden, reveal, unveil, taken, veilOdds, veilPool, topTiers, init, sel, infMods, canDonate, vaalPool, eldPool, domSide, conflictUp, mkEld, maxSock, longest, canEnch, HEN, isWeapon, EN, ELD: () => ELD, essMod, fossilPool, cands, costOf, isInf, nextOf, domPairs, settings, orbs, candidates, pool, use, craft, canCraft, clone, text, roll, family, metaOf, cap, count, open, hit, done, autoStep, impossible, isJewel, seed: f => { rnd = f; } };
})();
if (typeof module !== 'undefined') module.exports = Engine;
