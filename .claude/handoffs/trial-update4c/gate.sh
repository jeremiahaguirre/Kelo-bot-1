# gate.sh <base file> <build name>: affected tests, both builds, smoke; the built site to b/<name>
S=/tmp/claude-0/s/468367676099/scratchpad; cd /home/user/Kelo-bot-1; s=$(date +%s); node scripts/affected-tests.mjs $(cat $S/$1) > $S/aff-$2.log 2>&1; echo "tests exit $? in $(( $(date +%s)-s )) s"; grep -E "tests picked|file\(s\) (passed|failed)|FAIL|^ *not ok|^ *✖" $S/aff-$2.log | head -20 | cut -c1-240
npm run build:site 2>&1 | tail -1; npm run build:web 2>&1 | tail -1; npm run smoke 2>&1 | tail -4; rm -rf $S/b/$2; cp -r _site $S/b/$2; git log -1 --format='built %h'
