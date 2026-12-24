#!/bin/bash
# up.sh label prep : build and open afresh
cd /home/user/Kelo-bot-1; for l in "$@"; do touch /tmp/q/${l%%:*}.stop; done; npm run build:site 2>&1 | tail -1; sleep 1
for l in "$@"; do n=${l%%:*}; p=${l#*:}; rm -f /tmp/q/$n.[0-9]* /tmp/q/$n.stop /tmp/q/$n.ready; (PREP=$p DAY=${DAY:-200} nohup node scripts/live.cjs _site $n ${LATE:-0} >/tmp/q/$n.log 2>&1 &); done
