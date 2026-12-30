import json,sys
for f in sys.argv[1:]:
    for l in open(f):
        if l.startswith('[['):
            r=json.loads(l)
            for i in range(0,36,3): print(' | '.join(x[i] for x in r))
        else: print(l[:200].strip())
