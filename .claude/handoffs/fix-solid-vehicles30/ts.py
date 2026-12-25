import json,re,sys
e=' '.join(l.get('end') or '' for l in json.load(open('../o/w-%s-w-7.json'%sys.argv[1]))[0]['log']).replace('\\\\"','"').replace('\\"','"'); a=json.loads(re.search('TS(.*?)ST"',e).group(1)); seen=set()
for x in a:
    k=re.sub(r'[\d.-]+','',x)[:5]+x.split()[1][:3]
    if k in seen: continue
    seen.add(k); print(x)
