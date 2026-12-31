import re
S='SCRATCH/'
k=open(S+'job-kitchen.x.js').read(); f=open(S+'job-barn.x.js').read(); c=open(S+'job-costume.x.js').read()
def home(n,run): t=k.replace('cookAMeal()',run); assert t!=k; open(S+f'job-{n}.x.js','w').write(t)
def farm(n,fn): t=f.replace('farm2Locked(() => farm2HealthCheck())',"farm2Locked(async () => { const F = farmState(); Object.keys(FARM_SUPPLIES).forEach(k => { F.stock[k] = Math.max(F.stock[k] || 0, 5000); }); if (typeof %s !== 'function') return 'not here'; farm2StoreAdd('eggs', 5); farm2StoreAdd('potato', 10); farm2StoreAdd('apple', 60); return %s(); })"%(fn,fn)); assert t!=f; open(S+f'job-{n}.x.js','w').write(t)
farm('fhouse','farmHouseMeal'); farm('coop','farmCoopTend'); farm('milk','farmMilkWash')
home('post','(state.mailbox.push({ id: "j1", name: "A set of screwdrivers", category: "tool", from: "a friend", kind: "item", at: Date.now() }), pickUpMail())')
A=open('/home/user/Kelo-bot-1/scripts/all-jobs-list.cjs').read(); m=re.search(r"takeOutOfMuseum: \['(.*?)'\],",A).group(1); home('museum',m); home('boat','goBoating()')
i=c.index("if (!await enter(false))")
def la(n,run,place): open(S+f'job-{n}.x.js','w').write(c[:i]+"if (!await enter(false)) return 'never in LA'; const W = laWorld; await near('%s'); laLifeNow.at = '%s'; await wait(1500); let r; try { r = await (async () => { %s })(); } catch (e) { r = 'ERROR ' + e.stack; } N('JOB', JSON.stringify(r === undefined ? 'ran' : r), state.moodTitle); setTimeout(() => { window.__over = true; }, 2000); return 'over';"%(place,place,run))
la('casting',"await laGoTo('casting', W, { walkOnly: true }); return laAudition(W);",'costume')
la('arcade',"await laGoTo('arcade', W, { walkOnly: true }); return laPlayArcade(W);",'pierLemonade')
la('shop',"const o = []; for (const id of Object.keys(W.shops).slice(0, 2)) { if (W.places[id]) await laGoTo(id, W, { walkOnly: true }); o.push(id + " " + await laShopVisit(id)); } return o;",'cafe')
