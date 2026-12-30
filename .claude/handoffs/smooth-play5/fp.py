import json,base64,sys
from PIL import Image; import io
S='/tmp/claude-0/s/139822305636/scratchpad'
for h in sys.argv[1:]:
  l=open(f'{S}/fp{h}.txt').read().split('\n')[0]
  try: r=json.loads(json.loads(l)[0])
  except Exception as e: print(l[:300]); continue
  print(h,r['out'])
  I=[Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB') for u in r['all']]
  w,hh=I[0].size; k=2; M=Image.new('RGB',(w*k*2,hh*k*len(I)//2))
  for i,m in enumerate(I): M.paste(m.resize((w*k,hh*k),Image.NEAREST),((i%2)*w*k,(i//2)*hh*k))
  M.save(f'{S}/fp{h}.jpg',quality=88)
