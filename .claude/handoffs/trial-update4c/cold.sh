# cold.sh <tag> <build>...  (LATE= SLOW= WAIT=): café and bank at 13 h, two at a time
S=SCRATCH; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); G=$1; shift
printf '%s\n' "$@" | xargs -P2 -I{} sh -c 'timeout 280 node SCRATCH/t4/early.cjs SCRATCH/b/{} high SCRATCH/cold/'$G'-{} 13 f-cafe,f-bank,f-cafe2 > SCRATCH/cold-'$G'-{}.out 2>&1'
python3 - $G <<'P'
import sys,glob,numpy as np; from PIL import Image
for f in sorted(glob.glob(f'SCRATCH/cold/{sys.argv[1]}-*/*.jpg')):
  a=np.asarray(Image.open(f).convert('RGB')).astype(int)[270:]; print(f.split('/cold/')[1].ljust(26),'blue %.1f %%'%(100*((a[...,2]>a[...,0]*1.6+15)).mean()))
P
