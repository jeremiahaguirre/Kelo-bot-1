#!/bin/bash
# OUT=<dir> full-gates.sh <worktree>: full gates, summary in $OUT/<name>.sum
S=${OUT:-/tmp/gates}; mkdir -p $S; d=$1; n=$(basename $d); cd $d || exit 1; o=$S/$n.sum
{ echo "$n $(git rev-parse --short HEAD) dirty=$(git status --porcelain | grep -v node_modules | wc -l)"
bad=0; for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" 2>/dev/null || { bad=1; echo "SYNTAX $f"; }; done; echo "syntax bad=$bad"
echo "dups: [$(grep -ohE '^(function|const|let|var|class) [A-Za-z_$][A-Za-z0-9_$]*' js/*.js | awk '{print $2}' | sort | uniq -d | tr '\n' ' ')]"
npm test > $S/$n.test.log 2>&1; echo "npm test exit $?"; grep -E '^(# |ℹ )(tests|pass|fail|skipped)' $S/$n.test.log
npm run build:web > $S/$n.web.log 2>&1; echo "build:web exit $?"
npm run build:site > $S/$n.site.log 2>&1; echo "build:site exit $?"
npm run smoke > $S/$n.smoke.log 2>&1; echo "smoke exit $?"; tail -4 $S/$n.smoke.log
} > $o 2>&1; echo done >> $o
