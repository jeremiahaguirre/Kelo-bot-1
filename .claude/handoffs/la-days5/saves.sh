# saves.sh <out> <site of live> <new site>: live's six saves on it, two at a time
cd /home/user/Kelo-bot-1; export O=$1 L=$2 B=$3 NODE_PATH=$(npm root -g); mkdir -p $O
printf '%s\n' 'IN_LA=1 node scripts/live-old-save.cjs $L $B > $O/la.txt 2>&1' 'FARM=whole node scripts/live-old-save.cjs $L $B > $O/whole.txt 2>&1' 'node scripts/live-old-save-park.cjs $L $B $O/park > $O/park.txt 2>&1' 'FARM=half node scripts/live-old-save.cjs $L $B > $O/half.txt 2>&1' 'QUARRY=1 node scripts/live-old-save.cjs $L $B > $O/quarry.txt 2>&1' 'node scripts/live-old-save.cjs $L $B > $O/plain.txt 2>&1' | xargs -P2 -d '\n' -I{} sh -c '{}; echo "$? {}"'
for f in $O/*.txt; do echo "== $(basename $f)"; tail -6 $f | cut -c1-420; done
