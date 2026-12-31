# phget.py kind res name... -> ph/<name>/
import urllib.request,json,concurrent.futures as cf,sys,os
H={'User-Agent':'texture-fetch/1.0'}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=90).read()
kind,res,*N=sys.argv[1:]
def g(n):
    try:
        f=json.loads(get(f'https://api.polyhaven.com/files/{n}')); d=f'ph/{n}'; os.makedirs(d,exist_ok=True)
        if kind=='m':
            q=f['gltf'][res]['gltf']; open(f'{d}/{n}.gltf','wb').write(get(q['url'])); t=0
            for p,v in q['include'].items(): 
                p=os.path.normpath(p); assert not p.startswith(('..','/')); os.makedirs(os.path.dirname(f'{d}/{p}') or d,exist_ok=True); b=get(v['url']); t+=len(b); open(f'{d}/{p}','wb').write(b)
            return n,t//1024
        r=[]
        for k,o in (('c',lambda x:x.lower()=='diffuse' or x.lower().startswith('col')),('n',lambda x:x=='nor_gl'),('r',lambda x:x=='Rough')):
            m=[x for x in f if o(x)]
            if m: open(f'{d}/{k}.jpg' if k!='n' else f'{d}/n.png','wb').write(get(f[m[0]][res]['png' if k=='n' else 'jpg']['url'])); r.append(m[0])
        i=json.loads(get(f'https://api.polyhaven.com/info/{n}')); return n,r,i.get('dimensions'),list(i.get('authors',{}))
    except Exception as e: return n,repr(e)[:90]
with cf.ThreadPoolExecutor(8) as x: print(*x.map(g,N),sep='\n')
