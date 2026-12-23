# both.sh tag list branch-site jobs
S=${S:?your scratch folder; S/main/_site: main built, S/ck: a copy of scripts/ with node_modules}; mkdir -p $S/$1-main $S/$1-br; cd $S/ck
for p in $(cat $2); do echo "$S/main/_site main $p"; echo "$3 br $p"; done | xargs -P $4 -L 1 sh -c '[ -s '$S/$1'-$2/$3.json ] || SITE=$1 LOG=1 JOBS=1 TOP=12 node solid-check.cjs $3 '$S/$1'-$2/$3.json > '$S/$1'-$2/$3.log 2>&1' x
