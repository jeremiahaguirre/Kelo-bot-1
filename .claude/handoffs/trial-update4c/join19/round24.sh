S=SCRATCH; cd /home/user/Kelo-bot-1; H=$(git rev-parse HEAD); for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done
bash $S/fast.sh 220840307 j24 > $S/round-j24.txt 2>&1; cut -c1-200 $S/round-j24.txt; bash $S/good.sh j24 && [ "$(git rev-parse HEAD)" = $H ] && git push origin trial/update4c 2>&1 | tail -1; echo $H
