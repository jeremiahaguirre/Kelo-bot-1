import sys,json,urllib.request as u
port,js=sys.argv[1:3]
if js.startswith('@'): js=open(js[1:]).read()
print(u.urlopen(u.Request(f'http://localhost:{port}',json.dumps({"eval":js}).encode()),timeout=100).read().decode().strip()[:6000])
