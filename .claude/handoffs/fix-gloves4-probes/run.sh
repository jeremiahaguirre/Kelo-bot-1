# run.sh out pre
S=${OUT:-/tmp/gloves4}; mkdir -p $S; D=$(git rev-parse --show-toplevel)/.claude/handoffs; echo "$2" > $S/$1.js; cat $D/fix-gloves4-probes/${PB:-weld.js} >> $S/$1.js
SITE=${SITE:-/home/user/Kelo-bot-1/_site} MODE=${MODE:-sls} PORT=$((9000+RANDOM%900)) timeout ${TO:-280} node $D/fix-ws-plasma-probes/look.cjs $S/$1.js $S/$1 > $S/$1.txt 2>&1
python3 - $S/$1.txt <<'P'
import sys,json
s=open(sys.argv[1]).read();i=s.find('\n{')
try:
  d=json.JSONDecoder().raw_decode(s[i+1:])[0]
  print('weld',d.get('weld'),'peak',d.get('peak'),'over20',d.get('over'),'arrive',d.get('arrive'),'far',(d.get('far')or[])[:6],'game',d.get('gameS'),'real',d.get('realS'),'jumps',d.get('jumps'),d.get('gloveJumps'))
  print('\n'.join(x[:330] for x in d.get('events',[])[:40]));print('DETAIL\n'+'\n'.join(x[:330] for x in d.get('detail',[])[:int(__import__('os').environ.get('DN','40'))])); print(' / '.join(d.get('says',[]))[:2500]) if __import__('os').environ.get('SAY') else 0
except Exception as e: print(e,s[-1500:])
print(s[s.find('page errors'):])
P
