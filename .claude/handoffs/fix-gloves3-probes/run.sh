#!/bin/bash
# t.sh out mode... (PRE)
O=${OUT:-/tmp/gloves3}/$1; shift; mkdir -p $O; { echo "$PRE"; cat ${PB:-trace.js}; } > $O/_p.js; D=$(git rev-parse --show-toplevel)/.claude/handoffs/fix-ws-plasma-probes
for k in "$@"; do n=$(echo ${k} | tr -c 'a-zA-Z0-9\n' _); PORT=$((9000+RANDOM%9000)) MODE=$k timeout 170 node $D/look.cjs $O/_p.js $O/$n > $O/$n.txt 2>&1 & done; wait
for f in $O/*.txt; do echo "== $f"; python3 - $f <<'P'
import sys,re,json
s=open(sys.argv[1]).read()
i=s.find('\n{'); 
try:
  d=json.JSONDecoder().raw_decode(s[i+1:])[0]
  print('first',d.get('first'),'collect',d.get('collect'),'peak',d.get('peak'),'slow',d.get('slow'),'game',d.get('gameS'),'real',d.get('realS'));print('\n'.join(d.get('events',[]))[:6000]);print('\n'.join(d.get('detail',[]))[:9000]);print('WELD',d.get('weld'));print('WALKS','\n'.join(d.get('walks') or []));print('SAYS',' / '.join(d.get('says',[]))[:2500]);print('BUB',' / '.join(d.get('bub',[]))[:int(__import__('os').environ.get('BUB','0'))]);print('O',d.get('o'),d.get('pl'));print('GL',d.get('gloves'));print('DG',d.get('dg'),d.get('T1'));print('TARGETS',d.get('targets'),'CARRY',d.get('carry'),'JUMPS',d.get('jumps'),d.get('gloveJumps'));print('hand','\n'.join(d.get('hand',[]))[:1500])
except Exception as e: print(e,s[-1500:])
print(s[s.find('page errors'):])
P
done
