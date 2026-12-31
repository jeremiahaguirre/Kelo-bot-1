import urllib.request,concurrent.futures as cf,zipfile,io,sys
def g(n):
    try:
        b=urllib.request.urlopen(urllib.request.Request(f'https://ambientcg.com/get?file={n}_1K-JPG.zip',headers={'User-Agent':'texture-fetch/1.0'}),timeout=60).read(); z=zipfile.ZipFile(io.BytesIO(b))
        for m in z.namelist():
            for k in ('Color','NormalGL','Roughness'):
                if m.endswith(k+'.jpg'): open(f'{n}_{k}.jpg','wb').write(z.read(m))
        return n,'ok',len(b)
    except Exception as e: return n,repr(e)[:90]
N=['Marble%03d'%i for i in range(1,27)]
with cf.ThreadPoolExecutor(6) as x: print(*x.map(g,N),sep='\n')
