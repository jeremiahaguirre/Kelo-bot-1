import json,sys
S='/tmp/claude-0/s/354178747480/scratchpad/'
for t in sys.argv[1:]:
  for v in 'AB':
    try:d=json.load(open(S+t.replace('@',v)+'.json'))
    except Exception as e: print(t,v,'none');continue
    print(t,v,'errs',len(d['errs']),'warn',d['warns'][:2],'home',d['home'],'slice',d['buildMs'].get('longestSlice'),'meshes',d['count'])
    ph=['ticket','waiting','boarding','riding-out','tunnel-out','arriving-la','la','shop','riding-back','tunnel-back','arriving','home']
    print('   gaps', {p:d['frameGaps'][p][:4] for p in ph if p in d['frameGaps']})
    print('   js  ', {p:d['jsBlocks'][p][:3] for p in ph if p in d['jsBlocks']})
