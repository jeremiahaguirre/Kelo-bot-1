import json,sys
d=json.load(open(sys.argv[1]))
for k,v in d.items():
    if len(v)>5000:
        try: s=json.loads(v)
        except: continue
        if 'requestsToUser' not in s: continue
        print(k,len(v))
        print('OPEN',[(r.get('category'),r.get('requestedGear') or r.get('title')) for r in s['requestsToUser'] if not r.get('fulfilled') and not r.get('declined')])
        w=s['workshop']; print('line',w.get('line'),'jobs',w.get('jobs'),'queue',[(q['machine'],q['status'],str(q.get('job'))[:150]) for q in w.get('queue',[])],'cycles',len(w.get('cycles',[])))
        print('cool',s.get('activityCooldowns')); print('know',list(s['knowHow'])[:60]); print('machines',s['workshop'].get('known'))
        print('hobbies',[h['name'] for h in s['hobbies']],'skills',{a:b['sessions'] for a,b in s.get('skills',{}).items()})
        print('orders',[(o['title'],o['status'],o.get('queuedWorkshop')) for o in s['vorders']['open']])
        o=s.get('outcomes') or {}; print('stats',{a:(round(b.get('ok',0),1),round(b.get('fail',0),1),b.get('lastReason')) for a,b in (o.get('stats') or {}).items()})
        print('things',[b['name'] for b in s['belongings']][:60])
        print('goals',[(g['title'],g['status'],(g.get('blocker') or {}).get('label')) for g in ((s.get('goals') or {}).get('list') or [])])
