// Costume and make-up for the cereal advert, then (SHOOT) the advert itself, by his own steps and his own camera: things right before the lens (BUG-754)
if (!await enter(false)) return 'never in LA'; await wait(300); const W = laWorld; laJobLeft = () => 0; if (typeof laStreetRooms === 'function') await laStreetRooms(W); const role = LA_ROLES.find(r => r.id === 'cereal'); role.costume = role.costumes[typeof WEAR !== 'undefined' ? WEAR : 0];
if (typeof SHOOT === 'undefined') { await near('costume'); const r = await laMakeup(W, role); N('SUM made up', String(r)); } else { await near('stage2'); const L = laState(); L.role = role; const r = await laShoot(W, role); N('SUM shot', String(r)); }
window.__over = true; return 'over';
