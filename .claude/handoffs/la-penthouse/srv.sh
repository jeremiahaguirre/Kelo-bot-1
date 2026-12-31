#!/bin/bash
# srv.sh [site] [level]: my two picture servers anew
S=${S:-/tmp/ph}; H=/home/user/Kelo-bot-1/.claude/handoffs/la-penthouse; cd /home/user/Kelo-bot-1
for q in 7301 7302; do [ -f $S/t/p$q ] && kill -9 -- -$(cat $S/t/p$q) 2>/dev/null; done; sleep 1
export TMPDIR=$S/t VW=${VW:-960} VH=${VH:-540}; for q in 7301 7302; do bash $H/up.sh ${1:-_site} $q ${2:-high} & done; wait
