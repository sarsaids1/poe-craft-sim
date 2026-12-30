# 下載遊戲原圖並拼成圖集：site/img/*.webp、site/art.json。用法 python -I img.py <scratchpad>
import json,sys,os,io,re,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
import site;sys.path.append(site.getusersitepackages())
from PIL import Image
sys.stdout.reconfigure(encoding='utf8')
S=sys.argv[1];L=lambda p:json.load(open(S+'/'+p,encoding='utf8'))
B=L('repoe_dl/base_items.json');BASES=json.load(open('site/bases.json',encoding='utf8'))
en={v['name']:v for v in B.values() if v['release_state']=='released'}
for v in B.values():en.setdefault(v['name'],v)
import base64
ZD={}
for g in L('trade/static_tw.json')['result']:
    for e in g['entries']:
        m=re.search(r'/gen/image/([^/]+)/',e.get('image') or '')
        if m:
            j=json.loads(base64.urlsafe_b64decode(m[1]+'==='))
            ZD.setdefault(e['text'],'Art/'+j[2]['f']+'.dds')
used=set(re.findall(r"\bn: '([^']+)'",open('site/engine.js',encoding='utf8').read()))|set(re.findall(r"[WVPHZ] = '([^']+)'",open('site/engine.js',encoding='utf8').read()))|set(re.findall(r"\['\w+', '([^']+崇高石)'\]",open('site/engine.js',encoding='utf8').read()))
used|={c[0] for b in json.load(open('site/bench.json',encoding='utf8')) for c in b['o']}
used|={z for z in ZD if '化石' in z or '混沌鑄新儀' in z or z.endswith('精髓') or '異能' in z or z in('穢生增幅石','穢生富豪石','穢生崇高石') or z in('工匠石','鏈結石','幻色石','滴注石','點燃石','破裂石','衝突寶珠')}
dds=lambda n:en[n]['visual_identity']['dds_file']
def get(d):
    f=S+'/simimg/'+re.sub(r'\W+','_',d)+'.png'
    if os.path.exists(f):return f
    p=d[:-4]
    for u in('https://web.poecdn.com/image/'+p+'.png','https://repoe-fork.github.io/'+p+'.png'):
        for k in range(2):
            try:
                x=urllib.request.urlopen(urllib.request.Request(u.replace(' ','%20'),headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read()
                Image.open(io.BytesIO(x)).load();open(f,'wb').write(x);return f
            except Exception as e:err=e;time.sleep(.5)
    print('FAIL',d,err)
var={}
for b in BASES:
    n=b['e'];v=en.get(n) or en.get(n.split(' (')[0]);var[n]=v
cur={z:ZD[z] for z in used if z in ZD}
if '聖玉' not in cur and 'Sacred Orb' in en:cur['聖玉']=dds('Sacred Orb')
print('no icon:',sorted(z for z in used if z not in cur))
names={b['e']:(json.load and b.get('v') or var[b['e']]['visual_identity']['dds_file']) for b in BASES}
al=sorted(set(names.values())|set(cur.values()));print('images',len(al))
with ThreadPoolExecutor(4) as ex:files=dict(zip(al,ex.map(get,al)))
print('failed',[a for a in al if not files[a]])
os.makedirs('site/img',exist_ok=True);art={'s':{},'b':{},'c':{}}
def flask(i):   # 原圖橫排 3 格：瓶身、玻璃、液體
    w=i.width//3;f=[i.crop((k*w,0,k*w+w,i.height)) for k in range(3)];o=Image.new('RGBA',(w,i.height))
    for k in(2,1,0):o=Image.alpha_composite(o,f[k])
    return o
def sheet(name,ds,mx,q):
    ims=[]
    for d in ds:
        i=Image.open(files[d]).convert('RGBA');i=flask(i) if name=='Flask' else i;bb=i.getbbox();i=i.crop(bb) if bb else i
        if max(i.size)>mx:i.thumbnail((mx,mx),Image.LANCZOS)
        ims.append((d,i))
    ims.sort(key=lambda x:-x[1].height);W=1500;x=y=h=0;pos={}
    for d,i in ims:
        if x+i.width>W:x=0;y+=h+2;h=0
        pos[d]=[x,y,i.width,i.height];x+=i.width+2;h=max(h,i.height)
    o=Image.new('RGBA',(W,y+h));[o.paste(i,pos[d][:2]) for d,i in ims];fn=f'img/{name}.webp'
    o.save('site/'+fn,quality=q,method=6);art['s'][name]=[W,y+h];print(name,len(ds),o.size,os.path.getsize('site/'+fn));return pos
for t in sorted({b['t'] for b in BASES}):
    bs=[b['e'] for b in BASES if b['t']==t];p=sheet(t.replace(' ','-'),sorted({names[e] for e in bs}),312,82)
    for e in bs:art['b'][e]=p[names[e]]
p=sheet('currency',sorted(set(cur.values())),78,86);art['c']={z:p[d] for z,d in cur.items()}
json.dump(art,open('site/art.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'));print(os.path.getsize('site/art.json'))
