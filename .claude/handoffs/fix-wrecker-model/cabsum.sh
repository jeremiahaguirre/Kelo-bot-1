cd /tmp/claude-0/s/035608879063/scratchpad; for f in "$@"; do grep -o 'CAB.*BAC' r/$f.json | sed 's/\\"/"/g; s/^CAB//; s/BAC$//' | python3 -c "
import json,sys
for l in sys.stdin:
    r=json.loads(l); p=r['past']; print('$f','in %.2f seat %.2f out %.2f'%tuple(p[k][0]/1000 for k in('in','seat','out')),'over 9 cm',[round(p[k][1]/1000,2) for k in p],'door no hand %.2f of %.2f'%(r['door'][1]/1000,r['door'][0]/1000),'sec in/out %.1f/%.1f'%(r['sIn']/1000,r['sOut']/1000),r['free'],r.get('alien'))
    [print('    ',e[0],e[1],round(e[2]/1000,2),e[4]) for e in r['list'][:9]]"; done
