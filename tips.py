# 產生 site/tip.json：通貨的官方說明（台服文字，來源 poedb.tw 的物品視窗）
# 用法：python -I tips.py <資料夾>，資料夾內要有 simweb2/tw_Stackable_Currency.html 等清單頁
import re,html,json,sys,time,urllib.request,os,hashlib
sys.stdout.reconfigure(encoding='utf8')
S=sys.argv[1];H=os.path.dirname(os.path.abspath(__file__))+'/site/'
NEW={'隱匿混沌石','隱匿崇高石','穢生增幅石','穢生富豪石','穢生崇高石'}
want=set(json.load(open(H+'art.json',encoding='utf8'))['c'])|NEW
url={}
for f in ('Stackable_Currency','Essence','Fossil','Harvest'):
    t=open(f'{S}/simweb2/tw_{f}.html',encoding='utf8',errors='replace').read()
    for h,p,b in re.findall(r'data-hover="([^"]*)" href="([^"]+)"[^>]*>(.*?)</a>',t,re.S):
        n=html.unescape(re.sub('<[^>]+>','',b)).strip()
        if n:url.setdefault(n,h if h.startswith('https://cdn.poedb.tw/') else 'https://poedb.tw/tw/'+p)
os.makedirs(S+'/hov',exist_ok=True)
strip=lambda s:re.sub(r'\s*\n\s*','\n',html.unescape(re.sub('<[^>]+>','',re.sub(r'<br\s*/?>','\n',s))).replace(' — ','-').replace('—','-')).strip()
out={};bad=[]
for n in sorted(want):
    if n not in url:bad.append(n);continue
    p=S+'/hov/'+hashlib.md5(n.encode()).hexdigest()+'.html'
    if not os.path.exists(p):
        b=urllib.request.urlopen(urllib.request.Request(url[n],headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read()
        open(p,'wb').write(b);time.sleep(1)
    t=open(p,encoding='utf8',errors='replace').read()
    i=next((m.start() for m in re.finditer('newItemPopup',t) if f'>{n}<' in t[m.start():m.start()+700]),-1)
    if i<0:bad.append(n);continue
    t=t[i:];t=t[:t.index('itemboximage')]
    st=[strip(x) for x in re.findall(r'<div class="property">(.*?)</div>',t,re.S)]
    use=re.search(r'<div class="default fst-italic">(.*?)</div>',t,re.S)
    use=[l.strip() for l in strip(use[1]).split('\n') if l.strip() and '按住 Shift' not in l] if use else []
    out[n]=[next((x for x in st if x.startswith('堆疊數量')),''),[strip(x) for x in re.findall(r'<div class="explicitMod">(.*?)</div>',t,re.S)],'\n'.join(use)]
json.dump(out,open(H+'tip.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print(len(out),'missing',bad,'no text',[n for n,x in out.items() if not x[1] and not x[2]])
for n in ('混沌石','隱匿混沌石','隱匿崇高石','穢生崇高石','穢生增幅石','穢生富豪石','祝福石','衝突寶珠','原始化石','終極混沌鑄新儀','低階異能灰燼','貪婪之破空精髓','瓦爾寶珠','晶化仇怨'):print(n,out.get(n))
