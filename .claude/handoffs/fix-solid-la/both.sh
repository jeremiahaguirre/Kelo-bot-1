# both.sh tag list branch-site jobs : every part on main and on the branch, main straight before branch
S=/tmp/claude-0/s/325829939907/scratchpad; mkdir -p $S/$1-main $S/$1-br; cd ${CK:-$S/ck3}
for p in $(cat $2); do echo "$S/main/_site main $p"; echo "$3 br $p"; done | xargs -P $4 -L 1 sh -c 'SITE=$1 LOG=1 JOBS=1 TOP=12 node solid-check.cjs $3 '$S/$1'-$2/$3.json > '$S/$1'-$2/$3.log 2>&1' x
