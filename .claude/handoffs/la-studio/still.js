// The whole shoot to its end (three takes): the poster's still goes out as SUM STILL <data url>, what is left of the hall and the set after the wrap, and the clip's set
if (!await enter(false)) return 'never in LA'; await wait(1500); await near('stage2'); const W = laWorld, st = W.studio.stage;
const FS9 = laFilmStill; laFilmStill = (a, b) => { const u = FS9(a, b); for (let i = 0; i < u.length; i += 150) N('STILL ' + u.slice(i, i + 150)); return u; };
const role = LA_ROLES.find(r => r.id === (typeof ROLE !== 'undefined' ? ROLE : 'cereal')); laSetStageCostume(role.costumes[0].wear); const i0 = renderer.info.memory, g0 = i0.geometries, t0 = i0.textures;
const r = await laShoot(W, role); N('SUM shoot', Boolean(r), 'hall left', Boolean(st.hall), st.g.children.filter(o => /^film-/.test(o.name)).length, 'sun', sunLight.intensity.toFixed(2), 'geometries', g0, i0.geometries, 'textures', t0, i0.textures); window.__over = true; return 'over';
