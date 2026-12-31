import shutil
S='SCRATCH/'
import glob
for f in glob.glob(S+'j/scripts/all-jobs*.cjs'): shutil.copy(f,S+'t4/')
p=S+'t4/all-jobs.cjs'; s=open(p).read(); a="for (const k of list) { try { if (!page) page = await open("
assert a in s
s=s.replace(a,"for (const k of list) { try { while (process.env.HOLD && fs.existsSync(process.env.HOLD)) await new Promise(r => setTimeout(r, 1000)); if (process.env.HOLD) fs.writeFileSync(process.env.HOLD + '.' + process.pid, k); if (!page) page = await open(")
a="if (page) await page.context().close(); if (!(++n % 10))"; assert a in s
s=s.replace(a,"if (page) await page.context().close(); if (process.env.HOLD) fs.rmSync(process.env.HOLD + '.' + process.pid, { force: true }); if (!(++n % 10))")
open(p,'w').write(s)
