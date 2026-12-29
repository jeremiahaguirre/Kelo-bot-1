import json,sys
for o in sys.argv[1:]:
    for s in ['ours','live']:
        import glob
        for f in sorted(glob.glob('/tmp/claude-0/s/707322566509/scratchpad/o/%s-%s/results.json'%(o,'live' if s=='live' else 'a*'))):
            for k,q in json.load(open(f)).items():
                b=q['build']; print(k[:34],'|',f.split('-')[-1].split('/')[0],'|',b['r'][:110],'|',b['s'],'s | veh',(b.get('touch')or{}).get('veh'),'|',str(b.get('at'))[:14],b.get('says','')[:90])
