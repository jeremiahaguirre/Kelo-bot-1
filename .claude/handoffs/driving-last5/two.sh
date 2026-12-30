f(){ timeout 100 node lab.js "$2" 2>&1 | python3 -c "
import sys,json;t=sys.stdin.read()
try:
  d=json.loads(t);e=d.get('end') or {};print('$1',d['ms'],d['yields'],d.get('dense'),[(l['b'],l['n'],l['to']) for l in d['legs']],d.get('hair'),{k:round(v,2) for k,v in e.items()})
except Exception: print('$1',t[:300])"; }
