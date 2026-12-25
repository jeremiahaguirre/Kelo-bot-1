# sh2.sh key vehicle < tag|js : trials with phases saved, short summary; phases in o/ph-tag.txt
S=/tmp/claude-0/s/754610191338/scratchpad; P=$(tr '\n' ' ' < phase.js); while IFS='|' read -r t m; do echo "$t|$m;$P"; done | FREE=1 ./dtry.sh "$1" "$2" | python3 -c "
import sys,re
s=sys.stdin.read()
for b in re.split(r'(?m)^(?=== )',s):
    if not b.strip(): continue
    if not b.startswith('=='): print(b[:300]); continue
    t=b.split()[1]; open('/tmp/claude-0/s/754610191338/scratchpad/o/ph-'+t+'.txt','w').write(re.sub(r\"[\[\]',]\",' ',b.replace(chr(92)+'n',chr(10))))
    L=b.split(chr(10)); h=L[0]; i=re.search(r' ok (\w+)',h); print(h[:h.index(' ok')]+' ok '+i.group(1)); print('   ',L[-2][:420])
"
