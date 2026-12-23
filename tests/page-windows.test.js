'use strict';
// index.html: every window (.ui-dialog) and the toasts stand straight in the page. A </form> that should have been a </div> left the skins' preview and
// unlock windows and all toasts inside the hidden settings window: they were never seen (BUG found by Skins #9, on main too)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
it('every tag that is opened is closed by its own, and windows and toasts hang on nothing that is hidden', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), blank = m => m.replace(/[^\n]/g, ' '), s = html.replace(/<!--[\s\S]*?-->/g, blank).replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, blank);
  const OWN = /^(div|form|section|details|aside|main|ul|ol|header|footer|nav|button|label|dialog)$/, open = [], seen = {};
  for (const m of s.matchAll(/<(\/?)([a-z][a-z0-9]*)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>/g)) {
    const [, end, tag, rest] = m, line = s.slice(0, m.index).split('\n').length; if (!OWN.test(tag)) continue;
    if (end) { const last = open.pop(); assert.ok(last && last.tag === tag, `line ${line}: </${tag}> closes <${last ? last.tag : 'nothing'}> of line ${last && last.line}`); continue; }
    const id = (rest.match(/\bid="([^"]+)"/) || [])[1]; if (/\bui-dialog\b(?!-)/.test((rest.match(/\bclass="([^"]*)"/) || [])[1] || '') || id === 'toastContainer') seen[id] = open.map(o => o.id || o.tag);
    if (!/\/\s*$/.test(rest)) open.push({ tag, id, line });
  }
  assert.deepEqual(open.map(o => `${o.tag} of line ${o.line}`), []); assert.ok(seen.skinPreviewDialog && seen.skinBuyDialog && seen.toastContainer);
  for (const id in seen) assert.deepEqual(seen[id], [], `${id} hangs in ${seen[id].join(' > ')}`);
});
