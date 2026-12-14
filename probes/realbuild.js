const fs=require('fs');
const { createGameContext, runInCtx, loadScript } = require('/home/user/Kelo-bot-1/tests/harness');
const THREE = require('/home/user/Kelo-bot-1/node_modules/three/build/three.cjs');
const ctx = createGameContext([], { THREE });
const src = fs.readFileSync('/home/user/Kelo-bot-1/js/laloader.js','utf8');
const files = [...src.matchAll(/'\.\/js\/(la[a-z]+\.js)'/g)].map(m=>m[1]);
for (const f of files) { try { loadScript(ctx, 'js/'+f); } catch (e) { console.log('load', f, String(e).slice(0,150)); } }
try { runInCtx(ctx, 'var __W = laBuildWorld();'); console.log('built', runInCtx(ctx,'Object.keys(__W.places||{}).length')); } catch (e) { console.log('build', String(e.stack||e).slice(0,600)); }
