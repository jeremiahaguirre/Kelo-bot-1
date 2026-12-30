# ten.sh <build> <tag> <seeds...>: the lane up to its second crossing of the gate, a play for each seed, two at a time
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g) B=$1 G=$2; shift 2; rm -rf du_$G-*
printf '%s\n' "$@" | XJ=t4/lanelog.js xargs -P2 -I{} sh -c 'timeout 900 node t4/all-jobs.cjs --site b/$B --jobs 1 --group 1 --cap 1000 --cap2 1000 --seed {} --out du_$G-{} --trace 1 --only "^g:lane$" > du_$G-{}.log 2>&1'
for s in "$@"; do python3 -c "
import json;b=json.load(open('du_$G-$s/results.json'))['g:lane']['build'];r=b['r'].split(' ;;; ');print('seed $s',r[0][:110],b['s'],'s at',b['at']);
if 'PASSED' not in r[0]: print('\n'.join('    '+x[:170] for x in r[-9:]))"; done
