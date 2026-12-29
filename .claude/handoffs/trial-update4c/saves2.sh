# saves2.sh <new build>: live's six saves on it, always two at a time
S=SCRATCH; N=$1; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g) O=$S/sv-$N L=$S/b/live B=$S/b/$N; mkdir -p $O
printf '%s\n' 'IN_LA=1 node scripts/live-old-save.cjs $L $B > $O/la.txt' 'FARM=whole node scripts/live-old-save.cjs $L $B > $O/whole.txt' 'node scripts/live-old-save-park.cjs $L $B $O/park > $O/park.txt' 'FARM=half node scripts/live-old-save.cjs $L $B > $O/half.txt' 'QUARRY=1 node scripts/live-old-save.cjs $L $B > $O/quarry.txt' 'node scripts/live-old-save.cjs $L $B > $O/plain.txt' | xargs -P2 -d '\n' -I{} bash -c '{} 2>&1'
for f in $O/*.txt; do echo "== $(basename $f)"; tail -8 $f | cut -c1-500; done
