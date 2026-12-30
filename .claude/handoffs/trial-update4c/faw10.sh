# faw10.sh <build> <out>: find-a-way's ten plays, two at a time
S=SCRATCH; export NODE_PATH=$(npm root -g) O=$S/$2 S; mkdir -p $O; cd SCRATCH/w-sp
cmp -s _site/index.html $S/b/$1/index.html || { echo "_site is not $1"; exit 1; }
printf '%s\n' outside doorway stairs goes shut vehicle load lastreet lashop kept | xargs -P2 -I{} sh -c 'node scripts/find-a-way.cjs --out $O/{} --play {} > $O/{}.txt 2>&1'
for f in $O/*.txt; do echo "== $(basename $f .txt)"; tail -4 $f | cut -c1-420; done
