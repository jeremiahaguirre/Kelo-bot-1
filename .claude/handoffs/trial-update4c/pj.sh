cd /tmp/claude-0/s/0/scratchpad/t; export NODE_PATH=$(npm root -g) RUN="await $(cat $2)" J=probe PREP=${PREP-quarry} JMAX=${JMAX:-300} LATE= MAX=${MAX:-600}; bash run.sh $1 $3 $4 jt jt.cjs >/dev/null 2>&1
python3 -c "
import json;r=json.load(open('/tmp/claude-0/s/0/scratchpad/o/$1.json'))[0]
for l in r['log']:
    if l['what']=='probe': print(str(l['end'])[:5500])
print(r.get('fail'),r['errors'][:2])"
