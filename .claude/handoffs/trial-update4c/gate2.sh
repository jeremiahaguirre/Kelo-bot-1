# gate2.sh <base sha> <name>: affected tests, both builds, smoke; every step says whether it failed
S=/tmp/claude-0/s/970415417331/scratchpad; cd /home/user/Kelo-bot-1; git log -1 --format='gates on %h'; git status --short | head -3
s=$(date +%s); node scripts/affected-tests.mjs $1 > $S/aff-$2.log 2>&1; echo "tests exit $? in $(( $(date +%s)-s )) s"; grep -E "tests picked|file\(s\) (passed|failed)" $S/aff-$2.log | cut -c1-200; grep -aE "✖|^ *not ok|Error:" $S/aff-$2.log | head -30 | cut -c1-240
bash $S/bs.sh $2; npm run build:web > $S/bw.log 2>&1; echo "build:web exit $?"; npm run smoke > $S/smoke.log 2>&1; echo "smoke exit $?"; tail -n 4 $S/smoke.log | cut -c1-240
