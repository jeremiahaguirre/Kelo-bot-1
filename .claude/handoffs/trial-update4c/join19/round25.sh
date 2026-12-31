S=SCRATCH; cd /home/user/Kelo-bot-1; for p in $(pgrep -f "^bash $S/after24.sh"); do tail --pid=$p -f /dev/null; done
F=$(grep -aE "^(#|ℹ) fail" $S/full.log | grep -oE "[0-9]+$"); echo "full: fail $F"; [ "$F" = 0 ] || exit 1; git push origin trial/update4c 2>&1 | tail -1
git merge --ff-only f3cfbf859 | tail -1; H=$(git rev-parse HEAD); for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done
bash $S/fast.sh 0a9eb1b47 j25 > $S/round-j25.txt 2>&1; cut -c1-200 $S/round-j25.txt; bash $S/good.sh j25 && [ "$(git rev-parse HEAD)" = $H ] && git push origin trial/update4c 2>&1 | tail -1; echo $H
