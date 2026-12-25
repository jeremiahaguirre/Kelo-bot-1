// every thing of Coastal Beach Gear bought once, on hands-check's clock and ruler
process.argv[2] = 'zz'; const fs = require('fs'), Module = require('module'), f = '/home/user/Kelo-bot-1/scripts/hands-check.cjs';
let src = fs.readFileSync(f, 'utf8'); const parts = `
{ const O = require('/home/user/Kelo-bot-1/scripts/solid-parts-out.cjs'), p0 = O['lado-shop-beachGear'].play.toString();
  for (const id of ['ball','bucket','shades','cap','visor','towel','cooler','umbrella']) { const q = p0.replace("r = await a.run(laWorld)", "r = await laShopVisit('beachGear', 'cb-" + id + "')"); if (q === p0) throw 1; PARTS['zz-' + id] = { play: { toString: () => q }, arg: { acts: ['shop:beachGear'] }, game: 400 }; MINE.push('zz-' + id); } }
if (true) (async`;
src = src.replace('if (require.main === module) (async', parts); const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths('/home/user/Kelo-bot-1/scripts'); m._compile(src, f);
