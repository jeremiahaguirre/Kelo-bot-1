import sys
from PIL import Image
out,*R=sys.argv[1:]
K=('mid','lmove','left','right');W=Image.new('RGB',(8*230,((len(R)+1)//2)*192))
for i,n in enumerate(R):
  a,n=n.split(':')if ':' in n else ('n',n)
  for j,k in enumerate(K):
    try: W.paste(Image.open(f'{a}-{n}-{k}.jpg').resize((230,192)),((i%2*4+j)*230,i//2*192))
    except Exception as e: print(n,k)
W.save(out,quality=82)
