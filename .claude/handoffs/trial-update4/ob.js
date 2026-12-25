(async () => {
  const out = [], box = new THREE.Box3(), P = [[73.9, -139.9], [68.1, -66.1], [17.4, -2.4], [-41.6, -1.4]];
  scene.updateMatrixWorld(true);
  const hits = P.map(() => []);
  scene.traverse(o => { if (!o.isMesh) return; let q = o; while (q) { if (!q.visible) return; q = q.parent; }
    const chain = []; q = o; while (q && q !== scene) { chain.push(q.name ? q.name : q.type); q = q.parent; }
    if (o.isInstancedMesh) { const M = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const x = M.elements[12] + o.matrixWorld.elements[12], z = M.elements[14] + o.matrixWorld.elements[14]; P.forEach((p, j) => { if (Math.hypot(x - p[0], z - p[1]) < 1.2) hits[j].push('inst ' + chain.join('<') + ' ' + x.toFixed(1) + ',' + z.toFixed(1)); }); } return; }
    box.setFromObject(o); const w = box.max.x - box.min.x, d = box.max.z - box.min.z; if (Math.max(w, d) > 8) return;
    P.forEach((p, j) => { if (box.min.x - 0.4 < p[0]) if (box.max.x + 0.4 > p[0]) if (box.min.z - 0.4 < p[1]) if (box.max.z + 0.4 > p[1]) hits[j].push(chain.slice(0, 4).join('<') + ' ' + [w, box.max.y - box.min.y, d].map(n => n.toFixed(1)).join('x') + ' at ' + ((box.min.x + box.max.x) / 2).toFixed(1) + ',' + ((box.min.z + box.max.z) / 2).toFixed(1)); }); });
  P.forEach((p, j) => { out.push('## ' + p + ' hits ' + hits[j].length); out.push(...hits[j].slice(0, 5)); worldObstacles.filter(o => obstacleProbe(o, p[0], p[1]).d < 0.6).slice(0, 4).forEach(o => out.push('  obstacle ' + JSON.stringify(Object.fromEntries(Object.entries(o).filter(e => typeof e[1] !== 'object').slice(0, 9))))); });
  return out.join('\n');
})()
