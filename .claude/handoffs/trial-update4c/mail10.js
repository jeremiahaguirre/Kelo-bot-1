// m:ten: ten things in the post at once (two letters, food, seven to keep): all taken, none shrinks away, all on their shelves in the end
module.exports = { 'm:ten': { run: `(async () => {
  const T = window.__clock, t0 = T.now, sec = () => Math.round((T.now - t0) / 1000), N = [];
  const P = [['A cordless drill','tool'],['A hand saw','tool'],['A desk lamp','decor'],['A wool blanket','clothes'],['A fresh apple pie','food'],['A chess set','toy'],['A telescope','tool'],['A watering can','tool']];
  state.mailbox = P.map(([name, category], i) => ({ id: 'ten-' + i, kind: 'item', name, category, emoji: '📦', from: 'A friend', at: Date.now() })).concat([0, 1].map(i => ({ id: 'let-' + i, kind: 'message', from: 'A friend', note: 'Hello Kelo, a fine day to you, number ' + i, time: 'Just now', at: Date.now() })));
  keloHand.shrunk = 0; let most = 0; const I = setInterval(() => { most = Math.max(most, jobLaid.filter(l => l.obj.parent).length); }, 250);
  const r = await pickUpMail(); N.push('picked up ' + r + ' at ' + sec() + ' s, left in the post ' + state.mailbox.length + ', lying ' + jobLaid.filter(l => l.obj.parent).map(l => l.name + ' ' + l.obj.position.x.toFixed(1) + ',' + l.obj.position.z.toFixed(1)).join(' / '));
  N.push('in hand then ' + (carriedObject && carriedObject.userData.itemName || 'nothing')); let n = 0; for (let i = 0; i < 420; i++) { await wait(1000); if (keloIsFree() && !state.unstoredItems.length && !jobLaid.some(l => l.obj.parent)) { if (++n > 8) break; } else n = 0; }
  clearInterval(I); N.push('over at ' + sec() + ' s, unstored ' + state.unstoredItems.length + ', still lying ' + jobLaid.filter(l => l.obj.parent).map(l => l.name + ' ' + l.obj.position.x.toFixed(1) + ',' + l.obj.position.z.toFixed(1)).join('/') + ', most at once ' + most + ', shrunk ' + keloHand.shrunk + ', in hand ' + (carriedObject && carriedObject.userData.itemName || 'nothing'));
  return (r === true && !state.mailbox.length && !state.unstoredItems.length && !keloHand.shrunk && !jobLaid.some(l => l.obj.parent)) + ' ' + N.join(' ;;; '); })()` },
 // m:three: the first of three will not open: it stays in the post, the other two are opened, and nothing vanishes out of his hands
 'm:three': { run: `(async () => {
  const T = window.__clock, t0 = T.now, sec = () => Math.round((T.now - t0) / 1000), N = [];
  state.mailbox = ['A brass music box', 'A hand saw', 'A desk lamp'].map((name, i) => ({ id: 'tri-' + i, kind: 'item', name, category: 'tool', emoji: '📦', from: 'A friend', at: Date.now() }));
  const own = openParcel, opened = []; openParcel = async function (p) { if (p.id === 'tri-0') { N.push(sec() + ' s will not open: ' + p.name); return false; } const r = await own.apply(this, arguments); opened.push(p.name + ' ' + r); return r; };
  let was = null; const I = setInterval(() => { const n = carriedObject && carriedObject.userData.itemName || 'nothing'; if (n !== was) { was = n; N.push(sec() + ' s in hand: ' + n); } }, 100); keloHand.shrunk = 0;
  const r = await pickUpMail(); openParcel = own; N.push('picked up ' + r + ', left in the post ' + state.mailbox.map(m => m.name).join('/') + ', opened ' + opened.join('/'));
  let n = 0; for (let i = 0; i < 500; i++) { await wait(1000); if (keloIsFree() && !state.unstoredItems.length && !jobLaid.some(l => l.obj.parent)) { if (++n > 8) break; } else n = 0; }
  clearInterval(I); N.push('over at ' + sec() + ' s, unstored ' + state.unstoredItems.length + ', lying ' + jobLaid.filter(l => l.obj.parent).length + ', shrunk ' + keloHand.shrunk);
  return (r === true && state.mailbox.length === 1 && state.mailbox[0].id === 'tri-0' && opened.length === 2 && !state.unstoredItems.length && !keloHand.shrunk) + ' ' + N.join(' ;;; '); })()` } };
