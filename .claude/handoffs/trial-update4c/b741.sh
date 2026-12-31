# b741.sh: BUG-741 on live and ours, two browsers at a time: slow network; one failed wall picture; slow network and slow processor
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g) MAX=900 AFTER=60
printf '%s\n' "NET=2|net2|live" "NET=2|net2|j3" "FAIL=$1 TIMES=9|fail|live" "FAIL=$1 TIMES=9|fail|j3" "NET=2 SLOW=3 MAX=2400|slow|live" "NET=2 SLOW=3 MAX=2400|slow|j3" | xargs -P2 -d '\n' -I{} bash -c 'IFS="|" read -r e t b <<< "{}"; env $e node t4/bug741.cjs b/$b high cold/$t-$b 13 x > b741-$t-$b.txt 2>&1'
for f in b741-*.txt; do echo "== $f"; cut -c1-420 $f | head -30; done
