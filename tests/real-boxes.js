'use strict';
// The bundle sandbox's three.js does no sums (tests/bundle-sandbox.js): this gives it vectors and boxes that do, for tests of js/visitlist.js
module.exports = function realBoxes(ctx) {
  const stand = ctx.THREE;
  class V3 { constructor(x = 0, y = 0, z = 0) { this.set(x, y, z); } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }
  class B3 {
    constructor(min = new V3(Infinity, Infinity, Infinity), max = new V3(-Infinity, -Infinity, -Infinity)) { this.min = min; this.max = max; }
    clone() { const c = (a) => new V3(a.x, a.y, a.z); return new B3(c(this.min), c(this.max)); }
    isEmpty() { return this.max.x < this.min.x; }
  }
  ctx.THREE = new Proxy({}, { get: (_, p) => p === 'Vector3' ? V3 : p === 'Box3' ? B3 : stand[p] });
};
