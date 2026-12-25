(async () => { const S = wsGroup.position; let n = 0; const V = new THREE.Vector3();
  keloEveryFrame(() => { if (!hvyRt || !hvyHeld.tug) return; const p = hvyRt.tug.getWorldPosition(new THREE.Vector3()), z = p.z - S.z, x = p.x - S.x; if (Math.abs(z + 7.5) > 1.6 || x < 0 || n++ % 9) return;
    const q = WS_DOOR_LIST.find(q => q.part && (q.part.getWorldPosition(V).x - S.x - 4.49) ** 2 + (V.z - S.z + 7.52) ** 2 < 0.1), d = q ? q.name + ' open ' + q.open.toFixed(2) + ' clear ' + wsDoorClearHeight(q).toFixed(2) : 'no door found';
    window.__say(`TUG z ${z.toFixed(2)} he ${(keloGroup.position.z - S.z).toFixed(2)} ${d}`); });
  return KEY; })()
