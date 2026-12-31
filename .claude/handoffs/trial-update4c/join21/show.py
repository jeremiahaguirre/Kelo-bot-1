import json,sys
A,B=[json.load(open(p+'/results.json')) for p in sys.argv[1:3]]
for k in dict.fromkeys(list(A)+list(B)):
    print('##',k)
    for n,R in(('live',A),('ours',B)):
        q=R.get(k,{}).get('build'); 
        print('  ',n, (q['r'][:230]+' | %s s he %s veh %s let %s'%(q['s'],q.get('touch',{}).get('he'),q.get('touch',{}).get('veh'),q.get('let'))) if q else 'not played')
