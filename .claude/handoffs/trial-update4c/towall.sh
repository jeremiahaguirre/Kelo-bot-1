cd /tmp/claude-0/s/092036002625/scratchpad; export NODE_PATH=$(npm root -g); rm -f tow/D-* tow/U-*
for k in plough disc drill sprayer spreader cart airblast mower tedder rake baler squarebaler balewagon mixer; do echo "D $k 345 100"; echo "U $k 278 345"; done | xargs -P2 -L1 bash -c 'timeout 150 node t4/tow.cjs b/g1 tow/$0 $1 $2 $3 > tow/$0-$1.txt 2>&1'
python3 - <<'P'
import json,glob
for f in sorted(glob.glob('tow/[DU]-*.txt')):
    t=open(f).read()
    try: r=json.loads(t.split('\n')[0]); print(f[4:-4],r['r'],r['s'],'s worst',r['worst'],'at',r['wx'],r['wz'],'pitch',r['wp'],r['wa'],'|',' '.join(n.split(' ')[0]+n.split(' ')[2]+'/'+n.split('pitch ')[1].split(' ')[0] for n in r['notes']))
    except Exception as e: print(f,'??',t[:200])
P
