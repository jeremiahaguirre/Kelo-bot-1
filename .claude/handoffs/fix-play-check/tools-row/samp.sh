# samp.sh <layout>: five tools, two starts each, four pages at a time
O=/tmp/claude-0/s/429704068686/scratchpad; cd /home/user/Kelo-bot-1; L=$1
g(){ node scripts/all-jobs-follow.cjs --site $O/site-$L --out $O/d --key "farm:field nothing" --prep farm --cap 0.1 --eval "$(sed "s#STARTS#$2#" $O/ret.js)" > $O/s-$L-$1.txt 2>&1; }
export -f g; export O L
for t in tiller planter cultivator digger airblast; do echo "$t-a [['$t','compact',630,-113,-1.5708]]"; echo "$t-b [['$t','compact',450,-70,0]]"; done | xargs -P 4 -d '\n' -I{} bash -c 'x="{}"; g ${x%% *} "${x#* }"'
grep -h "IMPLEMENT JUMP" $O/s-$L-*.txt | cut -c1-260
