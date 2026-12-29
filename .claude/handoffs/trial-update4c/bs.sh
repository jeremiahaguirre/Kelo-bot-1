# bs.sh <name>: build:site to b/<name>, and it says so when it fails
set -o pipefail; S=SCRATCH; cd /home/user/Kelo-bot-1; rm -rf $S/b/$1
if npm run build:site > $S/bs.log 2>&1 && [ -n "$(ls _site/js/kelo.*.js)" ]; then cp -r _site $S/b/$1; echo "BUILT $1"; else echo "BUILD FAILED"; grep -A3 Error $S/bs.log | head; exit 1; fi
