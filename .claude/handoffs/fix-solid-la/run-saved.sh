# run.sh <save> <tag list>: plays side by side, each at most 100 s
cd /home/user/Kelo-bot-1; S=/tmp/claude-0/s/884749054698/scratchpad; sv=$1; shift
for i in "$@"; do (SAVE=$S/saves/$sv.json timeout ${T:-105} node .claude/handoffs/fix-solid-la/dbg.cjs _site $S/w/$i.js > $S/w/$i.all 2>&1; grep -av "pid=\|^ *at \|^$" $S/w/$i.all | cut -c1-${W:-700} > $S/w/$i.out) & done; wait; for i in "$@"; do echo "== $i"; head -${N:-12} $S/w/$i.out; done
