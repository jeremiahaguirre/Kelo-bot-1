# var.sh tag open way perch hip2 : a variant of the bundle, played
cd /tmp/claude-0/s/955042618968/scratchpad; rm -rf v-$1; cp -rs /tmp/claude-0/s/955042618968/scratchpad/g v-$1 2>/dev/null; F=$(ls /tmp/claude-0/s/955042618968/scratchpad/g/js/kelo.*.js | grep -v kelo-la | head -1); T=v-$1/js/$(basename $F); rm $T; python3 - "$F" "$T" "$2" "$3" "$4" "$5" <<'P'
import sys
s=open(sys.argv[1]).read(); o,w,p,h=sys.argv[3:7]
import re
def r(a,b):
    global s
    n=len(re.findall(a,s)); assert n==1,(a,n); s=re.sub(a,lambda m:b,s)
r(r"rail:\[-\.76,-\.14\],open:\.6","rail:[-.76,-.14],open:"+o); r(r"\[\[0,-1\.03,-1\.29\],[^}]*?\]\]",w); r(r"perch:\[\.355,\.6\],step:1\.17,","perch:"+p+",step:1.17,"); r(r"\{hip:\[-\.63,2\.15,-\.42\][^}]*\}",h)
open(sys.argv[2],'w').write(s)
P
cd /tmp/claude-0/s/955042618968/scratchpad/t; ONLY='A motor grader with a 14 ft moldboard' EXTRA=/home/user/Kelo-bot-1/scripts/solid-cabs.cjs SITE=/tmp/claude-0/s/955042618968/scratchpad/v-$1 timeout 200 node solid-high.cjs one /tmp/claude-0/s/955042618968/scratchpad/o/tryd-$1.json > /tmp/claude-0/s/955042618968/scratchpad/o/$1.txt 2>&1; python3 li.py $1 2>&1 | cut -c1-620
