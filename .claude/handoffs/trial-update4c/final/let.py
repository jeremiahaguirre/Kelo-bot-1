# let.py <results.json> <part list>: was he let through something, in any job on the build? Has to be 0 (js/solid.js solidShut.through). Says too how many of the part's entries were played. Exit 1 when not 0
import json, sys
R = json.load(open(sys.argv[1])); L = [l.rstrip('\n') for l in open(sys.argv[2]) if l.strip()]
T = [(k, r['build']['let']) for k, r in R.items() if r.get('build') and r['build'].get('let')]; n = sum(1 for k in L if R.get(k, {}).get('build'))
print(f'LET THROUGH {sum(len(l) for _, l in T)} (has to be 0), {n} of {len(L)} entries played on the build')
for k, l in T: print('  ', k, 'at', ' '.join(l))
sys.exit(1 if T else 0)
