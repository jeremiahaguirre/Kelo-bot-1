import json,re,sys
for n in sys.argv[1:]:
    for l in json.load(open('/tmp/claude-0/s/792433598853/scratchpad/o/'+n+'.json'))[0]['log']:
        e=l['end'].split('@he')[0]; o=[]
        for part in e.split('||'):
            q=re.findall(r'climbing (?:in|out) (\w+) ([^;]*?) ([\d.]+)cm ([\d.]+)s@([^;]*)',part); o.append('sum %.2f max %.1f '%(sum(float(x[3]) for x in q),max([float(x[2]) for x in q] or [0]))+' '.join('%s %s %s/%s@%s'%(x[0][:2],x[1].replace('body_','')[:13],x[2],x[3],x[4].strip()) for x in q[:3]))
        print(l['what'][-34:],e[:5],'\n   IN',o[0],'\n   OUT',o[-1])
