import json,re,sys
for n in sys.argv[1:]:
    r=json.load(open('/tmp/claude-0/s/784147890303/scratchpad/o/'+n+'.json'))[0]; print('==',n,r['game'],r['errors'],[l['end'][:120] for l in r['log'] if l['end'][:5]=='false'][:3] or 'all done')
    for h in r['hits']:
      if not re.match('seated|lying|boarding',h['how']): print('  ',h['cm'],h['s'],h['how'][:30],h['part'],h['what'][:40],h['at'],h['doing'][:40])
