// (for --do of views.cjs: a night with northern lights, one winter night in three, at the same hour)
for (let i = 0; i < 3; i++) { const w = worldNow(), n = Math.floor(w.day - (w.hour < 12 ? 1 : 0)); if (((n * 7 + 1) % 3 + 3) % 3 === 0) break; ensureCalendar().epoch -= WORLD_DAY_MS; }
applyTimeOfDay(); await wait(25000); const o = scene.children.find(c => c.name === 'northernLights'); return ['lights', o.visible, o.material.uniforms.glow.value.toFixed(2), 'overcast', SKY_STATE.overcast];
