# saves.sh <new build>: live's six saves on it, three at a time; then the bike of BUG-685 on it
S=/tmp/claude-0/s/970415417331/scratchpad; N=$1; cd /home/user/Kelo-bot-1; export NODE_PATH=$(npm root -g); O=$S/sv-$N; mkdir -p $O; L=$S/b/live; B=$S/b/$N
node scripts/live-old-save.cjs $L $B > $O/plain.txt 2>&1 & IN_LA=1 node scripts/live-old-save.cjs $L $B > $O/la.txt 2>&1 & wait; FARM=whole node scripts/live-old-save.cjs $L $B > $O/whole.txt 2>&1 & wait
FARM=half node scripts/live-old-save.cjs $L $B > $O/half.txt 2>&1 & QUARRY=1 node scripts/live-old-save.cjs $L $B > $O/quarry.txt 2>&1 & wait; node scripts/live-old-save-park.cjs $L $B $O/park > $O/park.txt 2>&1 & wait
for f in $O/*.txt; do echo "== $(basename $f)"; tail -8 $f | cut -c1-500; done
