import json,sys,re,os
S='/tmp/claude-0/s/258945514140/scratchpad/runs/'
for n in sys.argv[1:]:
    L=open(S+n+'/log.txt').read().split('\n'); print('==',n,[l for l in open(S+n+'.out').read().split('\n') if 'watched' in l][:1])
    for l in L:
        if re.match(r'^(SIGHT|HELD)',l): print(l[:420])
        if re.search(r'^TOUCH|JUMP|PAGE ERR|LET THR|STOOD|SHUT',l) or ('STEP' in l and re.search(r'error|false|time up|not there|stood',l)): print('  ',l[:210])
    for q in json.load(open(S+n+'/sight.json'))['spells']:
        if q.get('from',0)>25 and (q['k']=='jump' or q['k'] in('head','off','full','near') and q.get('to',0)-q['from']>=0.5): print('   ',json.dumps({k:(round(v,2) if isinstance(v,float) else v) for k,v in q.items() if k!='why'})[:230])
