# spr.sh out js build seed la
S=/tmp/claude-0/s/0/scratchpad; cd $S/t; export NODE_PATH=$(npm root -g):/home/user/Kelo-bot-1/node_modules RUN="await $(cat $2)" J=probe PREP=farm DAY=${DAY:-130} JMAX=${JMAX:-1500} LATE= MAX=1500 SEED=$4; bash run.sh $1 $3 $5 jt jt.cjs >/dev/null 2>&1
python3 - $1 <<'P'
import json,sys
S='/tmp/claude-0/s/0/scratchpad/o/'
try: r=json.load(open(S+sys.argv[1]+'.json'))[0]
except Exception as e: print(sys.argv[1],'NO JSON',open(S+sys.argv[1]+'.txt').read()[-400:]); sys.exit()
t=[str(l['end']) for l in r['log'] if l['what']=='probe']; t=t[0] if t else '?'
open(S+sys.argv[1]+'.log','w').write(t); print(sys.argv[1],t.split('\n')[-1][:260],'real',r['real'],r.get('fail'),r['errors'][:1])
P
