import re,subprocess,json
S='SCRATCH/'; exec(open(S+'mkjob.py').read().split("job('kitchen'")[0])
def play(f,k): return subprocess.run(['node','-e',f"process.stdout.write(require('/home/user/Kelo-bot-1/.claude/handoffs/camera-out8/{f}')['{k}'].run)"],capture_output=True,text=True).stdout
job('wr','',play('wr2.xj.js','wr:1')); job('near','',play('tow.xj.js','p2:near'))
