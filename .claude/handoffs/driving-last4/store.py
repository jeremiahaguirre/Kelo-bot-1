import json
S='/tmp/claude-0/s/437574612153/scratchpad/'
r=json.load(open(S+'o/mk/results.json'))['h:makedrain']['build']['r']; o=json.loads(r); json.dump(o['store'],open(S+'o/half.json','w')); print(o['has'],len(o['store']))
