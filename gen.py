import html,json,os,re,csv,itertools,sys,glob
from collections import Counter,defaultdict
sys.stdout.reconfigure(encoding='utf8')
S=sys.argv[1];PC=os.environ.get('POECHARM',os.path.expanduser('~/PoeCharm2')).replace('\\','/').rstrip('/')+'/';PB=PC+'PathOfBuildingCommunity-Portable/Data/'
def L(p):return json.load(open(S+'/'+p,encoding='utf8'))
mods=L('repoe_mods/mods.json');rb=L('repoe_dl/base_items.json');bench=L('repoe_dl/crafting_bench_options.json')
en={e['id']:e['text'] for g in L('trade/stats_en.json')['result'] for e in g['entries']}
tw={e['id']:e['text'] for g in L('trade/stats_now.json')['result'] for e in g['entries']}
# --- translation
official={}
pri={'explicit':0,'crafted':1,'fractured':2,'implicit':3}
for i,t in sorted(en.items(),key=lambda x:pri.get(x[0].split('.')[0],9)):
    if i not in tw or i.startswith('pseudo'):continue
    k=t.replace(' (Local)','').replace(' (Shields)','').strip().lower()
    v=re.sub(r'\s*\((部分|局部|盾牌?)\)','',tw[i]).strip()
    if v.lower()!=k: official.setdefault(k,v)
pc={}
for r in csv.reader(open(PC+'Data/Translate/zh-rTW/statDescriptions.csv',encoding='utf-8-sig')):
    if len(r)>1 and r[1] and r[0]!=r[1]: pc.setdefault(r[0].strip().lower(),r[1])
NUM=re.compile(r'[+-]?(?:\(-?[\d.]+-+-?[\d.]+\)|\d+(?:\.\d+)?)')
def tr1(line):
    toks=list(NUM.finditer(line));n=len(toks)
    if n<=5:
      for lit in itertools.product((0,1,2),repeat=n):   # 0: number only  1: with sign  2: literal
        parts=[];vals=[];p=0
        for t,m in zip(toks,lit):
            s=t.group();parts.append(line[p:t.start()]);p=t.end()
            if m==2:parts.append(s)
            elif m==1:
                if s[0] not in '+-':break
                parts.append('\0');vals.append(s)
            else:
                if s[0] in '+-':parts.append(s[0]);s=s[1:]
                parts.append('\0');vals.append(s)
        else:
            k=(''.join(parts)+line[p:]).lower()
            c=itertools.count();pk=re.sub('\0',lambda _:'{%d}'%next(c),k)
            po=pc.get(pk);o=official.get(k.replace('\0','#'))
            if o and o.count('#')==len(vals):
                order=[int(x) for x in re.findall(r'\{(\d)\}',po)] if po else []
                if len(vals)<2 or not order or sorted(order)!=list(range(len(vals))):order=range(len(vals))
                it=iter(order);return re.sub('#',lambda _:vals[next(it)],o),'official'
            if po:
                try:return re.sub(r'\{(\d)\}',lambda m:vals[int(m[1])],po).replace('【','').replace('】',''),'poecharm'
                except IndexError:pass
    return None,None
FLIP=[('reduced','increased'),('less','more')]
src=Counter();miss=Counter()
def clean(t):return re.sub(r'\[([^\]|]*\|)?([^\]]*)\]',r'\2',t or '')
def tr(text):
    text=clean(text)
    r,s=tr1(text.replace('\n','\\n'))
    if not r:r,s=tr1(text)
    if r:src[s]+=1;return r.replace('\\n','\n')
    out=[]
    for l in text.split('\n'):
        r,s=tr1(l)
        if not r:
            for a,b in FLIP:
                if ' '+a+' ' in l:
                    r,s=tr1(l.replace(a,b))
                    if r:r=r.replace('增加','減少',1) if a=='reduced' else r.replace('更多','更少',1)
                    if r and '減少' not in r and '更少' not in r:r=None
        if not r and re.search(r'(?<![\d(])-\d',l):
            r,s=tr1(re.sub(r'(?<![\d(])-(?=\d)','+',l,count=1));r=r and r.replace('+','-',1)
        if not r and 'fix Modifiers cannot' in l:r,s=tr1(l.replace('Modifiers','Modifier'))
        if not r:miss[l]+=1;src['miss']+=1;r=l
        else:src[s]+=1
        out.append(r)
    return '\n'.join(out)
# --- bases (PoB has the influence tags)
names={}
for f in ['Items_Accessories.txt','Items_Armour.txt','Items_Weapons.txt','Items_Jewels.txt','GUI']:
    for r in csv.reader(open(PC+f'Data/Translate/zh-rTW/{f}.csv',encoding='utf-8-sig')):
        if len(r)>1 and r[1]:names.setdefault(r[0].strip(),r[1])
tradeSet={e['type'] for g in L('trade/items_now.json')['result'] for e in g['entries']}
VAR=dict(Fire='火焰',Cold='冰冷',Lightning='閃電',To='轉',Power='暴擊球',Frenzy='狂怒球',Armour='護甲',Evasion='閃避',**{'Energy Shield':'能量護盾'})
FIX={'Exothermic Tower Shield':'熱氣塔盾','Magmatic Tower Shield':'熔岩塔盾','Heat-attuned Tower Shield':'熱調塔盾','Endothermic Buckler':'熱力輕盾','Polar Buckler':'極地輕盾','Cold-attuned Buckler':'冷調輕盾','Exhausting Spirit Shield':'力竭魔盾','Subsuming Spirit Shield':'靈吸魔盾','Transfer-attuned Spirit Shield':'調和魔盾'}
tradeTw=json.dumps(L('trade/items_now.json'),ensure_ascii=False)
ZT={'Amulet':'項鍊','Belt':'腰帶','Body Armour':'胸甲','Boots':'鞋子','Bow':'弓','Claw':'爪','Dagger':'匕首','Gloves':'手套','Helmet':'頭部','Jewel':'珠寶','One Handed Axe':'單手斧','One Handed Mace':'單手錘','One Handed Sword':'單手劍','Quiver':'箭袋','Ring':'戒指','Sceptre':'權杖','Shield':'盾','Staff':'長杖','Two Handed Axe':'雙手斧','Two Handed Mace':'雙手錘','Two Handed Sword':'雙手劍','Wand':'法杖'}
byname=defaultdict(list)
for k,b in rb.items():byname[k]=b
bases=[];untr=[];notrade=[]
for f in glob.glob(PB+'Bases/*.lua'):
    t=open(f,encoding='utf8').read()
    for n,body in re.findall(r'(?s)itemBases\["([^"]+)"\] = \{\n(.*?)\n\}',t):
        ty=re.search(r'type = "([^"]+)"',body)[1]
        if ty not in ZT or 'Cluster' in n or 'hidden = true' in body:continue
        bid=re.search(r'baseId = "([^"]+)"',body);r=rb.get(bid[1]) if bid else None
        if not r:continue
        if r['release_state']!='released' or n.startswith('Random') or r['domain'] not in('item','misc','abyss_jewel','jewel'):continue
        if 'Timeless' in n or n=='Mycelium Core':continue
        inf=dict(re.findall(r'(\w+) = "([^"]+)"',(re.search(r'influenceTags = \{([^}]*)\}',body) or [0,''])[1]))
        core,_,var=n.partition(' (');var=var.rstrip(')')
        zh=FIX.get(core) or names.get(core)
        if zh and zh not in tradeSet:
            z2=zh.replace('鬆','松').replace('骨制','骨製').replace('復合','複合')
            if z2 in tradeSet:zh=z2
        if zh and var:zh+='（'+re.sub('Energy Shield|[A-Za-z]+',lambda m:VAR.get(m[0],m[0]),var).replace('-To-','→').replace('-轉-','→')+'）'
        if not zh:untr.append(n);zh=n
        elif zh not in tradeTw:notrade.append((n,zh))
        im=re.search(r'implicit = "((?:[^"\\]|\\.)*)"',body)
        req=re.search(r'req = \{([^}]*)\}',body)[1]
        rq=dict(re.findall(r'(\w+) = (\d+)',req))
        so=re.search(r'socketLimit = (\d)',body)
        bases.append(dict(so=int(so[1]) if so else 0,v=r['visual_identity']['dds_file'],n=zh,e=n,t=ty,d=r['domain'],c=r['item_class'],g=r['tags'],f={k:v for k,v in inf.items() if k not in('cleansing','tangle')},i=tr(im[1].replace('\\n','\n')) if im else '',j=clean(im[1].replace('\\n','\n')) if im else '',l=int(rq.get('level',1)),q=[int(rq.get(a,0)) for a in('str','dex','int')]))
        if im and ty in('Ring','Amulet','Belt'):   # tags per implicit line, catalysts need them
            tg=[mods[i]['implicit_tags'] for i in r['implicits'] if i in mods];nl0=im[1].count('\\n')+1
            bases[-1]['im']=tg if len(tg)==nl0 else [sorted({t for x in tg for t in x})]*nl0
# --- flasks
FN=dict(life='恢復 %s 生命',mana='恢復 %s 魔力')
for n,body in re.findall(r'(?s)itemBases\["([^"]+)"\] = \{\n(.*?)\n\}',open(PB+'Bases/flask.lua',encoding='utf8').read()):
    r=rb[re.search(r'baseId = "([^"]+)"',body)[1]]
    if r['release_state']!='released':continue
    zh=names.get(n)
    if not zh:untr.append(n);zh=n
    elif zh not in tradeSet:notrade.append((n,zh))
    fl=re.search(r'(?s)flask = \{(.*?)\},\n',body+',\n')[1];num=lambda k:(re.search(r'\b'+k+r' = ([\d.]+)',fl) or [0,0])[1]
    ls=[z%num(k) for k,z in FN.items() if num(k)]+[tr(x) for x in re.findall(r'"([^"]+)"',fl)]+['持續 %s 秒'%num('duration'),'每次消耗 %s 充能，最多 %s'%(num('chargesUsed'),num('chargesMax'))]
    lv=re.search(r'level = (\d+)',body)
    bases.append(dict(v=r['visual_identity']['dds_file'],n=zh,e=n,t='Flask',d='flask',c=r['item_class'],g=r['tags'],f={},i='\n'.join(ls),j='',l=int(lv[1]) if lv else 1,q=[0,0,0]))
# --- cluster jewels
cx=open(PB+'ClusterJewels.lua',encoding='utf8').read()
for part in re.split(r'\n\t\t\["(?=(?:Small|Medium|Large) Cluster Jewel"\])',cx)[1:]:
    n=part[:part.index('"')];size=n.split()[0]
    lo,hi=(int(re.search(k+r' = (\d+)',part)[1]) for k in('minNodes','maxNodes'))
    so={'Small':0,'Medium':1,'Large':2}[size]
    sk=[]
    for tag,body in re.findall(r'(?s)\["(affliction_\w+)"\] = \{(.*?)\n\t\t\t\t\}',part):
        en1='\n'.join(re.findall(r'"([^"]+)"',re.search(r'(?s)enchant = \{(.*?)\}',body)[1]))
        tg=re.search(r'tag = "([^"]+)"',body)[1]
        sk.append(dict(t=tg,z=tr(en1),e=en1))
    hd=[]
    for c in range(lo,hi+1):
        l=[f'Adds {c} Passive Skills']+([f'{so} Added Passive Skills are Jewel Sockets' if so>1 else '1 Added Passive Skill is a Jewel Socket'] if so else [])
        hd.append([c,tr('\n'.join(l)),'\n'.join(l)])
    r=rb['Metadata/Items/Jewels/JewelPassiveTreeExpansion'+size]
    bases.append(dict(v=r['visual_identity']['dds_file'],n=names[n],e=n,t='Cluster',d=r['domain'],c=r['item_class'],g=r['tags'],f={},i='',j='',l=1,q=[0,0,0],s=sk,h=hd,mx=so+1))
    print(n,names[n],lo,hi,'skills',len(sk),r['tags'])
# --- rollable mods
alltags={t for b in bases for t in b['g']}|{x['t'] for b in bases for x in b.get('s',[])}|{v for b in bases for v in b['f'].values()}
doms={b['d'] for b in bases};out=[]
dyn=set()
for k,m in mods.items():
    if m['domain'] in doms and m['generation_type'] in('prefix','suffix'):dyn|=set(m['adds_tags'])
for k,m in mods.items():
    if m['domain'] not in doms or m['generation_type'] not in('prefix','suffix') or m['is_essence_only']:continue
    if not any(w['weight']>0 and w['tag'] in alltags for w in m['spawn_weights']):continue
    e=clean(m['text']);out.append(dict(k=k,p=int(m['generation_type']=='prefix'),d=m['domain'],l=m['required_level'],y=m['type'],g=m['groups'],
      w=[[w['tag'],w['weight']] for w in m['spawn_weights']],x=[[w['tag'],w['weight']] for w in m['generation_weights']],a=m['adds_tags'],s=m['implicit_tags'],z=tr(m['text']),e=e))
# --- Orb of Dominance upgrades, from poedb's list
def nl(s):return ' / '.join(sorted(re.sub(r'\s+support$','',re.sub(r'\s+',' ',l.replace('—','-').replace('–','-')).strip().lower()) for l in s.split('\n') if l.strip()))
def nt(h):return nl(html.unescape(re.sub(r'<[^>]+>','',re.sub(r'<br\s*/?>','\n',h))))
def mt(m):return nl(clean(m['text']))
up={}
for r in re.findall(r'(?s)<tr>(.*?)</tr>',open(S+'/simweb/Orb_of_Dominance.html',encoding='utf8').read()):
    c=re.findall(r'(?s)<td>(.*?)</td>',r)
    if len(c)!=4:continue
    up.setdefault((nt(c[0]),int(c[1]),nt(re.sub(r'<small>.*?</small>','',c[2]))),set()).add(nt(c[3]))
ARM=('Body Armour','Boots','Gloves','Helmet')
IT={v for b in bases if b['t'] in ARM for v in b['f'].values()}
bytag=defaultdict(list)
for k,m in mods.items():
    if m['domain']=='item' and m['generation_type'] in('prefix','suffix'):
        for w in m['spawn_weights']:
            if w['tag'] in IT and (w['weight']>0 or 'Elevated' in m['name']):bytag[w['tag']].append(k)
idx={m['k']:m for m in out};elev=set();no=[];amb=0;ok=0
for tag,ks in bytag.items():
    for k in ks:
        m=mods[k]
        if k not in idx:continue
        want=up.get((m['name'].lower(),m['required_level'],mt(m)))
        cand=[j for j in ks if want and mt(mods[j]) in want and j!=k and mods[j]['generation_type']==m['generation_type'] and set(mods[j]['groups'])&set(m['groups'])]
        if not cand:   # wording differs: same id stem + 'Maven', only for the highest tier
            st=re.sub(r'\d*_*$','',k);sib=[j for j in ks if re.sub(r'\d*_*$','',j)==st and mods[j]['required_level']>m['required_level']]
            cand=[] if sib else [j for j in ks if re.sub(r'_*$','',j)==st+'Maven']
            if cand:print('  by id:',m['text'].replace('\n',' / '),'=>',mods[cand[0]]['text'].replace('\n',' / '))
        if not cand:no.append((tag,k,m['name'],m['required_level'],m['text'],list(want or [])));continue
        if len(cand)>1:
            amb+=1;cand.sort(key=lambda j:mods[j]['required_level'])
        idx[k].setdefault('n',{})[tag]=cand[0];ok+=1
        if 'Elevated' in mods[cand[0]]['name']:elev.add(cand[0])
idx['AdditionalPierceInfluence1'].setdefault('n',{})['boots_basilisk']='AdditionalPierceInfluence2__'
for k in sorted(elev):
    m=mods[k];out.append(dict(k=k,p=int(m['generation_type']=='prefix'),d='item',l=m['required_level'],y=m['type'],g=m['groups'],w=[],x=[],a=m['adds_tags'],s=m['implicit_tags'],z=tr(m['text']),e=clean(m['text']),u=1))
print('dominance rows',sum(map(len,up.values())),'mapped',ok,'elevated',len(elev),'ambiguous',amb,'unmapped',len(no))
for x in no[:12]:print('   ',x)
AI={v for b in bases for v in b['f'].values()}
for m in out:
    if m.get('u') or any(t in AI and w>0 for t,w in m['w']):m['v']=1
# --- essences and fossils
SL={e['id']:e['text'] for x in L('trade/static_tw.json')['result'] for e in x['entries'] if e.get('text')}
slug=lambda n:n.lower().replace("'",'').replace(' ','-')
have={m['k'] for m in out};ess=[];fos=[]
def put(k,o,d='item'):
    if k in have:return
    m=mods[k];have.add(k);out.append(dict(k=k,p=int(m['generation_type']=='prefix'),d=d,l=m['required_level'],y=m['type'],g=m['groups'],w=[[w['tag'],w['weight']] for w in m['spawn_weights']] if o==1 else [],x=[[w['tag'],w['weight']] for w in m['generation_weights']] if o==1 else [],a=m['adds_tags'],s=m['implicit_tags'],z=tr(m['text']),e=clean(m['text']),o=o))
for k,v in L('repoe_dl/essences.json').items():
    ms={c:i for c,i in v['mods'].items() if i}
    if not ms:continue
    if 'Dagger' in ms:ms['Rune Dagger']=ms['Dagger']
    if 'Staff' in ms:ms['Warstaff']=ms['Staff']
    for i in ms.values():put(i,2)
    ess.append(dict(n=SL[slug(v['name'])],e=v['name'],r=v['level'],l=v['item_level_restriction'] or 0,m=ms))
TZ=dict(fire='火焰',cold='冰冷',lightning='閃電',physical='物理',chaos='混沌',life='生命',defences='防禦',bleed='流血',poison='中毒',elemental='元素',caster='法術',attack='攻擊',mana='魔力',speed='速度',minion='召喚物',aura='光環',curse='詛咒',drop='掉落',critical='暴擊',attribute='能力值',gem='寶石')
FX={'Bloodstained Fossil':('cor','汙染物品，並加上腐化固定詞綴'),'Fractured Fossil':('fr','隨機破裂 1 條詞綴，不能用在有勢力或已破裂的物品'),'Glyphic Fossil':('gl','必有 1 條腐化精髓詞綴'),'Tangled Fossil':('ta','每次隨機大幅增加 1 類詞綴、排除另 1 類'),'Gilded Fossil':('gi','商人收購價大幅提高')}
for k,v in L('repoe_dl/fossils.json').items():
    if 'RandomFossil' in k or not v['name']:continue
    q=[[w['tag'],w['weight']/100] for w in v['positive_mod_weights']];ng=[[w['tag'],w['weight']/100] for w in v['negative_mod_weights']]
    for i in v['added_mods']:put(i,1)
    for i in v['forced_mods']:put(i,2)
    d=[('更多' if n>1 else '更少' if n else '沒有')+'、'.join(TZ[t] for t,m in b if m==n)+'詞綴' for b in(q,ng) for n in sorted({m for t,m in b})]
    f=dict(n=SL[slug(v['name'])],e=v['name'],p=q,q=ng)
    if v['added_mods']:f['a']=v['added_mods']
    if v['forced_mods']:f['f']=v['forced_mods'];d.append('必有 1 個深淵插槽');f['t']=v['allowed_tags']
    if v['rolls_lucky']:f['u']=1;d.append('數值幸運，高階詞綴更常見')
    if 'NoTagless' in json.dumps(v['descriptions']) or v['name']=='Opulent Fossil':f['x']=1;d.append('沒有無標籤的詞綴')
    if v['name'] in FX:f['h']=FX[v['name']][0];d.append(FX[v['name']][1])
    if v['name']=='Glyphic Fossil':f['t']=v['allowed_tags']
    f['d']='，'.join(d);fos.append(f)
print('ess',len(ess),'fossils',len(fos),[(f['n'],f['d']) for f in fos]);print('fossil desc check',[(v['name'],v['descriptions']) for v in L('repoe_dl/fossils.json').values() if v['name'] in('Opulent Fossil','Bound Fossil')])
# --- corrupted implicits
BT={t for b in bases for t in b['g']};cor=[]
for k,m in mods.items():
    if m['generation_type']!='corrupted' or m['domain'] not in('item','jewel','abyss_jewel') or not any(w['weight']>0 and w['tag'] in BT for w in m['spawn_weights']):continue
    cor.append(dict(k=k,d=m['domain'],l=m['required_level'],g=m['groups'],s=m['implicit_tags'],w=[[w['tag'],w['weight']] for w in m['spawn_weights']],z=tr(m['text']),e=clean(m['text'])))
# --- eldritch implicits: 6 tiers per mod, 1 = 低階 ... 6; wording (Presence) from PoB
PT={k:'\n'.join(re.findall(r'"((?:[^"\\\\]|\\\\.)*)"',b)) for k,b in re.findall(r'\["([^"]+)"\] = \{ type = "[^"]+", affix = "", (.*?), statOrder',open(PB+'ModEldritch.lua',encoding='utf8').read())}
PRE=[('While a Unique Enemy is in your Presence, ','在傳奇頭目面前時，'),('While a Pinnacle Atlas Boss is in your Presence, ','在巔峰輿圖頭目面前時，')]
def trp(t):
    t=clean(t);full=tr1(t.replace('\n','\\n'))[0]
    if full:return full.replace('\\n','\n')
    o=[]
    for l in t.split('\n'):
        z=tr1(l)[0]
        for a,b in PRE:
            if not z and l.startswith(a):z=b+tr(l[len(a):])
        o.append(z or tr(l))
    return '\n'.join(o)
eld={};nop=0
for k,m in mods.items():
    if m['generation_type'] not in('searing_exarch_implicit','eater_of_worlds_implicit'):continue
    st=re.sub(r'\d_*$','',k);t=int(re.sub('_+$','',k)[-1])-1
    x=eld.setdefault(st,dict(k=st,s=int(m['generation_type'][0]=='e'),g=m['groups'],w={},z=['']*6,e=['']*6))
    for w in m['spawn_weights']:
        if w['tag'] in('helmet','gloves','boots','body_armour'):x['w'].setdefault(w['tag'],[0]*6)[t]=w['weight']
    e=PT.get(k);nop+=not e;x['e'][t]=e or clean(m['text']);x['z'][t]=trp(x['e'][t])
eld=[x for x in eld.values() if any(any(v) for v in x['w'].values())]
print('eldritch',len(eld),'no PoB text',nop,'untranslated',[z for x in eld for z in x['z'] if not re.search('[\u4e00-\u9fff]',z) or 'Presence' in z][:5]);print([x['z'][5] for x in eld[:40:5]])
# --- flask enchantments
enc=[]
bc={x['actions']['add_enchant_mod']:1 for x in bench if x['actions']['add_enchant_mod']}
for k,m in mods.items():
    if m['generation_type'].startswith('flask_enchantment'):enc.append(dict(k=k,s=int('enkindling' in m['generation_type']),w=m['spawn_weights'][0]['weight'],b=bc.get(k,0),z=tr(m['text']),e=clean(m['text'])))
print('flask enchants',len(enc),'bench',sum(x['b'] for x in enc))
# --- harvest swaps: poedb "Mod Equivalencies", Enabled = 1 only
t=open(S+'/simweb/Harvest_league.html',encoding='utf8').read();t=t[t.index('Lightning</th><th>Enabled') if 'Lightning</th><th>Enabled' in t else re.search(r'Enabled\s*(<[^>]*>\s*)*',t).start():]
t=t[:t.index('</table>')];EL=['fire','cold','lightning'];rows=0;skip=Counter();amb2=[]
key=lambda m:(m['d'],nl(m['e']))
TX={}
for m in out:
    if m.get('o')!=1:TX.setdefault(key(m),[]).append(m)
def std(s,e):return re.sub(e,'@',s,flags=re.I)
for r in re.findall(r'(?s)<tr[^>]*>(.*?)</tr>',t):
    c=re.findall(r'(?s)<td[^>]*>(.*?)(?=<td|</td>|$)',r)
    if len(c)<4:continue
    rows+=1
    if nt(c[3])!='1':skip['off']+=1;continue
    q=[nt(x) for x in c[:3]];s0=next((x for x in q if x),'')
    if re.fullmatch(r'\+\S+% to (maximum )?\w+ resistance|added small passive skills also grant: \+\S+% to \w+ resistance',s0):kind='r'
    elif re.search(r'increased \w+ damage$|^(minions deal )?.*(adds|added|additional) .*damage|^adds .* damage',s0) and not re.search('multiplier|enemies|players|flask|map',s0):kind='d'
    else:skip[re.sub(r'[\d().-]+','#',s0)]+=1;continue
    for i,e in enumerate(EL):
        for d in('item','misc','abyss_jewel','affliction_jewel','jewel'):
            for m in TX.get((d,q[i]),[]) if q[i] else []:
                for j,f in enumerate(EL):
                    if i==j or not q[j]:continue
                    wt=lambda n:{a for a,b in n['w'] if b>0}
                    cs=sorted((n for n in TX.get((d,q[j]),[]) if n['p']==m['p'] and n.get('v')==m.get('v')),key=lambda n:(std(n['k'],f).rstrip('_')!=std(m['k'],e).rstrip('_'),std(n['y'],f)!=std(m['y'],e),not wt(n)&wt(m),abs(n['l']-m['l'])))[:1]
                    if cs:
                        o=m.setdefault('q',{'t':kind,'f':e,'to':{}})['to'];o.setdefault(f,cs[0]['k'])
                        if abs(cs[0]['l']-m['l'])>0:amb2.append((m['k'],cs[0]['k'],m['l'],cs[0]['l']))
lq=next(m['k'] for m in out if m['k'].startswith('AddedLightningDamageQuiver5'))   # same fire text appears in two rows
for m in out:
    if m['k'].rstrip('_') in('AddedFireDamageQuiver5','AddedColdDamageQuiver5'):m['q']['to']['lightning']=lq
Q=[m for m in out if m.get('q')]
print('swap rows',rows,'mods with swaps',len(Q),Counter((m['d'],m['q']['t']) for m in Q),'level differs',len(set(amb2)),list(set(amb2))[:5]);print('  skipped',skip.most_common(40))
print('  one-way only',[m['k'] for m in Q if len(m['q']['to'])<2][:10])
# --- bench
CUR={'CurrencyUpgradeMagicToRare':'富豪石','CurrencyArmourQuality':'護甲片','CurrencyFlaskQuality':'玻璃彈珠','CurrencyGemQuality':'寶石匠的稜鏡','CurrencyModValues':'神聖石','CurrencyUpgradeToMagic':'蛻變石','CurrencyRerollDefences':'聖玉','CurrencyUpgradeToRare':'點金石','CurrencyRerollImplicit':'祝福石','CurrencyAddModToRare':'崇高石','CurrencyRerollRare':'混沌石','CurrencyRerollMagic':'改造石','CurrencyAddModToMagic':'增幅石','CurrencyCorrupt':'瓦爾寶珠','CurrencyRerollSocketNumbers':'工匠石','CurrencyRerollSocketLinks':'鏈結石','CurrencyRerollSocketColours':'幻色石','CurrencyConvertToNormal':'重鑄石','CurrencyInstillingOrb':'滴注石'}
cls={b['c'] for b in bases};bo=[]
for x in bench:
    i=x['actions']['add_explicit_mod']
    if not i or not set(x['item_classes'])&cls:continue
    m=mods[i];cost=[[CUR[c.split('/')[-1]],n] for c,n in x['cost'].items()];assert all(c[0] for c in cost),x
    bo.append(dict(k=i,p=int(m['generation_type']=='prefix'),l=m['required_level'],y=m['type'],g=m['groups'],a=m['adds_tags'],s=m['implicit_tags'],z=tr(m['text']),e=clean(m['text']),c=[c for c in x['item_classes'] if c in cls],o=cost))
# --- unveiled mods: generic pool only, the orbs never give a Syndicate member's veil
vei=[]
for k,m in mods.items():
    if m['domain']!='unveiled' or m['name'] not in('Chosen','of the Order') or not any(w['weight']>0 and w['tag'] in BT for w in m['spawn_weights']):continue
    vei.append(dict(k=k,p=int(m['generation_type']=='prefix'),l=m['required_level'],y=m['type'],g=m['groups'],w=[[w['tag'],w['weight']] for w in m['spawn_weights']],a=m['adds_tags'],s=m['implicit_tags'],z=tr(m['text']),e=clean(m['text']),vl=1))
print('unveiled',len(vei),'untranslated',[m['e'] for m in vei if any(not re.search('[\u4e00-\u9fff]',l) for l in m['z'].split('\n'))])
print('bases',len(bases),'mods',len(out),'bench',len(bo));print('tr',src);print('unmatched',len(miss))
for l,n in miss.most_common(70):print('  ',n,l)
print('untranslated bases',untr);print('not on TW trade',len(notrade),notrade[:20])
print(Counter(b['t'] for b in bases))
for f,d in(('bases',bases),('mods',out),('bench',bo),('ess',ess),('fos',fos),('cor',cor),('eld',eld),('enc',enc),('veil',vei)):
    s='[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in d)+'\n]';open(f'site/{f}.json','w',encoding='utf8').write(s);print(f,len(s.encode()))
# --- cross-check weights with PoB 2.69.1
t=''.join(open(PB+f,encoding='utf8').read() for f in('ModExplicit.lua','ModJewel.lua','ModJewelAbyss.lua','ModJewelCluster.lua','ModCorrupted.lua','ModFlask.lua'))
P={}
for l in t.split('\n'):
    m=re.match(r'\s*\["([^"]+)"\]',l)
    if m:
        a=re.search(r'weightKey = \{([^}]*)\}',l);b=re.search(r'weightVal = \{([^}]*)\}',l)
        if a and b:P[m[1]]=(list(zip(re.findall(r'"([^"]+)"',a[1]),map(int,re.findall(r'-?\d+',b[1])))),int(re.search(r'level = (\d+)',l)[1]))
same=bad=no=0
for m in out:
    if m.get('u') or m.get('o'):continue
    if m['k'] not in P:no+=1;continue
    if P[m['k']]==([tuple(w) for w in m['w']],m['l']):same+=1
    else:
        bad+=1
        if bad<6:print('DIFF',m['k'],m['w'],m['l'],P[m['k']])
print('PoB cross-check same',same,'diff',bad,'absent',no)

bad=[m['k'] for m in cor if m['k'] in P and P[m['k']]!=([tuple(w) for w in m['w']],m['l'])];print('corrupted',len(cor),'diff',len(bad),bad[:5],'absent',sum(m['k'] not in P for m in cor),[m['e'] for m in cor if not re.search('[\u4e00-\u9fff]',m['z'])])

t=open(PB+'ModEldritch.lua',encoding='utf8').read();bad=n=0
for x in eld:
    for i in range(6):
        l=re.search(r'\["'+x['k']+str(i+1)+r'_*"\] = .*',t)
        if not l:bad+=1;continue
        a=re.search(r'weightKey = \{([^}]*)\}',l[0])[1];b=re.search(r'weightVal = \{([^}]*)\}',l[0])[1];p=dict(zip(re.findall(r'"([^"]+)"',a),map(int,re.findall(r'\d+',b))));n+=1
        bad+=any(p.get(g)!=v[i] for g,v in x['w'].items())
print('eldritch weights vs PoB',n,'bad',bad)
