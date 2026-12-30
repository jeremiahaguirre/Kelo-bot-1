// The building's and the lot's files made smaller after tools/blender/studio/shrink.mjs: the corners' colours, there four 16-bit numbers (linear, the fourth always one), here
// three bytes on the scale the eye sees by (the colours were chosen on it: none is lost), extras.srgb8 says so; js/lamotors.js laMotorsColours makes them linear again.
// node tools/blender/la-motors/pack.mjs <file.glb> ...
import fs from 'node:fs';
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = b.subarray(28 + n), out = []; let at = 0, worst = 0;
  if ((j.asset.extras || {}).srgb8) { console.log(f, 'is packed already'); continue; }
  const colours = new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.COLOR_0))), of = new Map(j.accessors.map((a, i) => [a.bufferView, i]));
  const code = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), line = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  j.bufferViews = j.bufferViews.map((v, i) => {
    let q = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); const k = of.get(i), A = j.accessors[k];
    if (colours.has(k)) {
      if (A.componentType !== 5123 || A.type !== 'VEC4') throw new Error(f + ': colours of another kind');
      const o = Buffer.alloc(A.count * 4, 255); for (let c = 0; c < A.count; c++) for (let s = 0; s < 3; s++) { const x = q.readUInt16LE(c * 8 + s * 2) / 65535, y = Math.round(code(x) * 255); worst = Math.max(worst, Math.abs(code(x) - y / 255)); o[c * 4 + s] = y; }
      q = o; A.componentType = 5121; delete A.min; delete A.max; delete v.byteStride;
    }
    while (at % 4) { out.push(Buffer.alloc(1)); at++; } const w = { ...v, byteOffset: at, byteLength: q.length }; out.push(q); at += q.length; return w;
  });
  while (at % 4) { out.push(Buffer.alloc(1)); at++; } j.buffers = [{ byteLength: at }]; j.asset.extras = { srgb8: 1 };
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - t.length % 4) % 4, 32)]); const h = Buffer.alloc(20), g = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + t.length + at, 8); h.writeUInt32LE(t.length, 12); h.write('JSON', 16); g.writeUInt32LE(at, 0); g.write('BIN\0', 4);
  fs.writeFileSync(f, Buffer.concat([h, t, g, ...out])); console.log(f.split('/').pop(), b.length >> 10, 'KB ->', fs.statSync(f).size >> 10, 'KB, a colour at most', (worst * 255).toFixed(2), 'of 255 off');
}
