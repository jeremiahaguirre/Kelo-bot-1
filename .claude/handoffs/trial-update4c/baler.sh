# baler.sh <cap> <builds...>: round:farm tractor with baler, traced, two builds at a time; says how each went and the putting back
S=SCRATCH; cd $S; export NODE_PATH=$(npm root -g) CAP=$1; shift
for b in "$@"; do rm -rf ba-$b; done
printf '%s\n' "$@" | xargs -P2 -I{} sh -c 'node t4/all-jobs.cjs --site b/{} --la 1 --touch 1 --jobs 1 --group 1 --known known-{}.json --cap2 $CAP --trace 1 --out ba-{} --only "^round:farm tractor with baler$" > ba-{}.log 2>&1'
python3 - "$@" <<'P'
import json,sys
for n in sys.argv[1:]:
    b=json.load(open(f'ba-{n}/results.json'))['round:farm tractor with baler']['build']; print('##',n,b['r'][:120],b['s'],b['at'],'let',b.get('let'))
    for x in b['trace']['tl'][-6:]: print('   ',x if isinstance(x,str) else ' '.join(map(str,x))[:150])
P

# the KX308's whole round, on the smooth-play build
node t4/all-jobs.cjs --site b/sp1 --la 1 --touch 1 --jobs 1 --group 1 --known known-sp1.json --cap2 2500 --trace 1 --out kx-sp1 --only "^round:KX308 excavator$" > kx-sp1.log 2>&1; python3 -c "
import json;b=json.load(open('kx-sp1/results.json'))['round:KX308 excavator']['build'];print(b['r'][:160],b['s'],b['touch']['he'],b['touch']['veh'],b.get('let'))"
