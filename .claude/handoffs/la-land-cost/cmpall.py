import json,subprocess,sys
S='/tmp/claude-0/s/253283726129/scratchpad/'; s=json.load(open(S+'spots2.json')); js=open(S+'cmp.js').read()
for k in sys.argv[1].split(','):
    subprocess.run([S+'ask.sh','low',json.dumps({"at":{k:s[k]},"spots":[k],"rounds":0})],capture_output=True)
    print(k,subprocess.run([S+'ask.sh','low',json.dumps({"jsB":js})],capture_output=True,text=True).stdout.strip(),flush=True)
