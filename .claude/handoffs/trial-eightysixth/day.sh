cd $(dirname $0); printf '%s\n' "$@" | xargs -P 2 -I{} sh -c 'SEED=$((101+{}*37)) LEVEL=high MAX=1700 JOBS=1 SITE=$PWD/_site node scripts/solid-check.cjs late{} out/{}.json > out/{}.log 2>&1'
