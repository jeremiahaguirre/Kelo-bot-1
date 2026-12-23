#!/bin/bash
# up.sh port : restart a game on the newest _site (own copy)
S=${S:-/tmp/kelo}; cd /home/user/Kelo-bot-1
curl -s -m 5 localhost:$1/quit >/dev/null; sleep 1
rm -rf $S/site$1; cp -r _site $S/site$1
PORT=$1 LEVEL=${2:-balanced} nohup node scripts/hot-look.cjs $S/site$1 > $S/hot$1.log 2>&1 &
for i in $(seq 1 40); do grep -q ready $S/hot$1.log && break; sleep 1.5; done; cat $S/hot$1.log
$S/run.sh $1 'Object.defineProperty(window,"__still",{get:()=>false,set(){}});window.__nodraw=true;window.__log=[];window.__ok=null'
