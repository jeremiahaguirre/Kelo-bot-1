// flGroundHeight (js/forklift.js) against getIslandGroundHeight at random points over the Workshop's land, the
// campus and round the house (the floor boards): every height must be the same number
const { open } = require('../lib.js');
(async () => {
  const { browser, page, errors } = await open({ w: 640, h: 400 });
  await page.waitForTimeout(16000);
  const r = await page.evaluate(() => {
    const boxes = flGroundBoxes();
    let seed = 5, n = 0, diff = [], inBox = 0;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const areas = [[0, 118, -173, 9], [17, 90, -28, 8]];
    (boxes || []).forEach(b => areas.push([b[0] - 3, b[1] + 3, b[2] - 3, b[3] + 3]));
    for (const [x0, x1, z0, z1] of areas) for (let k = 0; k < 4000; k++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      const a = flGroundHeight(x, z, boxes), b = getIslandGroundHeight(x, z);
      n++; if (boxes && boxes.some(q => x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3])) inBox++;
      if (a !== b) diff.push([x, z, a, b]);
    }
    return { boxes, n, inBox, diff: diff.length, firstDiffs: diff.slice(0, 3) };
  });
  console.log(JSON.stringify(r));
  console.log('errors', errors.length, errors.slice(0, 2));
  await browser.close();
})();
