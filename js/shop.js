// Kelo-bot-1 — js/shop.js
// The script for shop.html, Kelo-1's shop website: his 3D print files and his original paintings. It stands alone (none of the game's scripts load here).
// It shows the things he put up for sale from two places:
//   - his save in this browser (the same storage key the game uses, see BRAIN_KEY in js/agent.js), so
//     the owner sees new listings straight away
//   - shop-data.json next to this page, which the owner downloads with "Export shop" in the game and
//     commits, so everyone else sees the shop too
// There is no payment here. "Contact to buy" goes to the email or https link the owner set in Settings.

const SHOP_BRAIN_KEY = 'kelo1_brain_v4';
const SHOP_CONTACT_STORAGE_KEY = 'kelo1_shop_contact';

function shopEscape(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

// Same rule as the game's Settings (js/shopkeeping.js): only an email, a mailto: link or an https:// link
function shopContactLink(value) {
      const v = String(value || '').trim();
      if (!v) return '';
      if (/^[^\s@:/?]+@[^\s@/?]+\.[a-z]{2,}$/i.test(v)) return 'mailto:' + v;
      if (/^mailto:[^\s@:/?]+@[^\s@/?]+\.[a-z]{2,}(\?[^\s]*)?$/i.test(v)) return v;
      if (/^https:\/\/\S+$/i.test(v)) {
        try { if (new URL(v).protocol === 'https:') return v; } catch (e) {}
      }
      return '';
    }

function readLocalShop() {
      try {
        const mem = (window.keloDesktop && window.keloDesktop.memory && typeof window.keloDesktop.memory.getItem === 'function')
          ? window.keloDesktop.memory
          : localStorage;
        const saved = JSON.parse(mem.getItem(SHOP_BRAIN_KEY) || 'null');
        const shop = saved && saved.shop && typeof saved.shop === 'object' ? saved.shop : null;
        // The game keeps the listing pictures under their own key (see BRAIN_PICTURES_KEY in js/agent.js)
        const pictures = JSON.parse(mem.getItem(SHOP_BRAIN_KEY + '_shop_pictures') || 'null');
        if (shop && pictures && Array.isArray(shop.listings)) shop.listings.forEach(l => { if (l && !l.image && typeof pictures[l.id] === 'string') l.image = pictures[l.id]; });
        return shop;
      } catch (e) {
        return null;
      }
    }

// True when the listings could not be fetched at all (offline), so the page says so instead of "nothing for sale"
let shopLoadFailed = false;
async function readPublishedShop() {
      try {
        let data;
        if (window.location.protocol === 'file:') {
          data = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('GET', './shop-data.json', true);
            xhr.onload = () => {
              if (xhr.status === 0 || xhr.status === 200) {
                try { resolve(JSON.parse(xhr.responseText)); } catch (e) { reject(e); }
              } else {
                resolve(null);
              }
            };
            xhr.onerror = () => reject(new Error('Failed to load shop-data.json'));
            xhr.send();
          });
        } else {
          const res = await fetch('./shop-data.json', { cache: 'no-store' });
          if (!res.ok) return null;
          data = await res.json();
        }
        return data && typeof data === 'object' ? data : null;
      } catch (e) {
        shopLoadFailed = true;
        return null;
      }
    }

const VALID_SHOP_KINDS = new Set(['printfile', 'painting', 'sculpture', 'build', 'made', 'farmgoods', 'quarry']);

const SHOP_KIND_META = {
  printfile: { badge: '3D print file', emoji: '🎁' },
  painting: { badge: 'Original painting', emoji: '🖼️' },
  sculpture: { badge: 'Sculpture', emoji: '🗿' },
  build: { badge: 'Hand-built', emoji: '🪵' },
  made: { badge: 'Workshop-made', emoji: '🛠️' },
  farmgoods: { badge: 'From his farm', emoji: '🌾' },
  quarry: { badge: 'From his quarry', emoji: '🪨' }
};

// Only well-formed listings get shown; pictures must be image data URLs
function cleanListing(l) {
      if (!l || typeof l !== 'object' || typeof l.name !== 'string' || !l.name.trim()) return null;
      const price = Number(l.price);
      const kind = VALID_SHOP_KINDS.has(l.kind) ? l.kind : 'printfile';
      const art = kind === 'painting';
      const pd = l.painting && typeof l.painting === 'object' ? l.painting : null;
      const details = typeof l.details === 'string' ? l.details
        : (l.file && typeof l.file.details === 'string' ? l.file.details
        : (pd && typeof pd.details === 'string' ? pd.details
        : (l.sculpture && typeof l.sculpture.details === 'string' ? l.sculpture.details
        : (l.build && typeof l.build.details === 'string' ? l.build.details
        : (l.made && typeof l.made.details === 'string' ? l.made.details : '')))));
      return {
        kind,
        medium: art ? String((pd && pd.on) || l.medium || '').slice(0, 60) : '',
        size: art ? String((pd && pd.size) || l.size || '').slice(0, 20) : '',
        subject: art ? String((pd && pd.subject) || l.subject || '').slice(0, 80) : '',
        id: String(l.id || l.name).slice(0, 60),
        name: l.name.trim().slice(0, 80),
        description: String(l.description || '').slice(0, 300),
        price: Number.isFinite(price) && price > 0 ? Math.round(price * 100) / 100 : null,
        image: /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(String(l.image || '')) ? l.image : '',
        // "After a reference photo: ..." for a painting made from photos he found (plain text, escaped when shown)
        credit: art ? String((pd && pd.credit) || (typeof l.credit === 'string' ? l.credit : '') || '').slice(0, 600) : '',
        details: String(details || '').slice(0, 120),
        listedAt: l.listedAt && !Number.isNaN(Date.parse(l.listedAt)) ? new Date(l.listedAt) : null
      };
    }

// The reference-photo credit: plain text, escaped, with its https addresses turned into links
function shopCreditHtml(text) {
      return String(text || '').split(/(https:\/\/[^\s,;()]+)/).map((part, i) => {
        if (i % 2 === 0) return shopEscape(part);
        let ok = false;
        try { ok = new URL(part).protocol === 'https:'; } catch (e) {}
        return ok ? `<a href="${shopEscape(part)}" target="_blank" rel="noopener noreferrer" class="underline">${shopEscape(part.replace(/^https:\/\//, '').slice(0, 48))}</a>` : shopEscape(part);
      }).join('');
    }

function priceText(p) {
      if (p === null) return 'Ask for a price';
      try { return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(p) + ' CAD'; } catch (e) { return `$${p.toFixed(2)} CAD`; }
    }

function buyHref(contact, listing) {
      if (!contact) return '';
      if (contact.startsWith('mailto:')) {
        const subject = encodeURIComponent(`Kelo-1's shop: ${listing.name}`);
        const p = priceText(listing.price);
        const bodyByKind = {
          painting: `Hi! I'd like to buy the original painting ${listing.name} (${p}) from Kelo-1's shop. Is it still available, and how would shipping work?`,
          sculpture: `Hi! I'd like to buy the sculpture "${listing.name}" (${p}) from Kelo-1's shop. Is it still available, and how would shipping or pickup work?`,
          build: `Hi! I'd like to buy the hand-built "${listing.name}" (${p}) from Kelo-1's shop. Is it still available, and how would pickup or delivery work?`,
          made: `Hi! I'd like to buy "${listing.name}" (${p}) from Kelo-1's shop. Is it still available, and how would shipping or pickup work?`,
          farmgoods: `Hi! I'd like to buy "${listing.name}" (${p}) from Kelo-1's farm shop. Is it still available, and how would pickup or delivery work?`,
          quarry: `Hi! I'd like to buy "${listing.name}" (${p}) from Kelo-1's quarry. Is it still available at the weighbridge, and how would truck pickup work?`,
          printfile: `Hi! I'd like to buy the 3D print file "${listing.name}" (${p}) from Kelo-1's shop.`
        };
        const body = encodeURIComponent(bodyByKind[listing.kind] || bodyByKind.printfile);
        return `${contact}${contact.includes('?') ? '&' : '?'}subject=${subject}&body=${body}`;
      }
      return contact;
    }

function renderShop(listings, contact, updatedAt) {
      const grid = document.getElementById('shopGrid');
      const empty = document.getElementById('shopEmpty');
      const status = document.getElementById('orderStatus');
      status.innerHTML = contact
        ? '<span class="text-emerald-300">Taking orders</span>'
        : '<span class="text-slate-300">The shop isn\'t taking orders yet. Have a look around!</span>';
      empty.classList.toggle('hidden', listings.length > 0);
      grid.setAttribute('aria-busy', 'false');
      if (!listings.length && shopLoadFailed) {
        empty.innerHTML = '<p class="ui-empty-title">His shop could not be loaded.</p><p>Check your connection and refresh the page.</p>';
        empty.classList.add('ui-error');
      }
      grid.innerHTML = listings.map(l => {
        const href = buyHref(contact, l);
        const external = href.startsWith('https:');
        const art = l.kind === 'painting';
        const meta = SHOP_KIND_META[l.kind] || SHOP_KIND_META.printfile;
        const badge = `<span class="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-slate-950/85 text-white text-2xs font-semibold">${shopEscape(meta.badge)}</span>`;
        return `
        <article class="rounded-2xl bg-slate-800/60 overflow-hidden flex flex-col">
          <div class="relative aspect-square ${art ? 'bg-stone-200' : 'bg-slate-200'} flex items-center justify-center">
            ${l.image ? `<img src="${shopEscape(l.image)}" alt="${shopEscape(l.name)}" class="w-full h-full ${art ? 'object-contain' : 'object-cover'}" loading="lazy">` : `<span class="text-6xl" aria-hidden="true">${meta.emoji}</span>`}
            ${badge}
          </div>
          <div class="p-4 space-y-2 flex-1 flex flex-col">
            <div class="flex items-start justify-between gap-2">
              <h3 class="text-sm font-bold text-white leading-snug">${shopEscape(l.name)}</h3>
              <span class="text-sm tabular-nums font-bold text-white shrink-0">${shopEscape(priceText(l.price))}</span>
            </div>
            ${l.description ? `<p class="font-serif italic text-slate-300 text-sm leading-relaxed flex-1">"${shopEscape(l.description)}"<span class="not-italic text-slate-400 text-xs"> — Kelo-1</span></p>` : '<div class="flex-1"></div>'}
            ${art ? `<div class="text-2xs text-slate-300 space-y-0.5">
              ${l.medium ? `<div>${shopEscape(l.medium)}${l.size ? ` · ${shopEscape(l.size.replace('x', '×'))}` : ''}</div>` : ''}
              ${l.subject ? `<div class="text-slate-300">Subject: ${shopEscape(l.subject)}</div>` : ''}
              ${l.credit ? `<div class="text-slate-400">${shopCreditHtml(l.credit)}</div>` : ''}
              <div>One of a kind, signed</div>
            </div>` : (l.details ? `<div class="text-2xs tabular-nums text-slate-300">${shopEscape(l.details)}</div>` : '')}
            ${l.listedAt ? `<div class="text-2xs tabular-nums text-slate-400">Listed ${shopEscape(l.listedAt.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' }))}</div>` : ''}
            ${href
              ? `<a href="${shopEscape(href)}" ${external ? 'target="_blank" rel="noopener noreferrer"' : ''} class="block text-center px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition">Contact to buy</a>`
              : '<div class="text-center px-4 py-2.5 text-slate-400 text-xs font-semibold">Not taking orders yet</div>'}
          </div>
        </article>`;
      }).join('');
      const updated = document.getElementById('shopUpdated');
      updated.textContent = updatedAt ? `Shop last updated ${updatedAt.toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric' })}` : '';
    }

async function loadShop() {
      const local = readLocalShop();
      const published = await readPublishedShop();
      const soldHere = new Set(((local && Array.isArray(local.sold)) ? local.sold : []).map(s => s && s.id).filter(Boolean));
      // ...and anything he took down since (shopkeeping.js takeDownListing)
      ((local && Array.isArray(local.removed)) ? local.removed : []).forEach(id => { if (typeof id === 'string') soldHere.add(id); });
      const byId = new Map();
      // Published listings first, then this browser's newer save on top (minus anything sold since)
      ((published && Array.isArray(published.listings)) ? published.listings : []).map(cleanListing).filter(Boolean)
        .forEach(l => { if (!soldHere.has(l.id)) byId.set(l.id, l); });
      ((local && Array.isArray(local.listings)) ? local.listings : []).map(cleanListing).filter(Boolean)
        .forEach(l => byId.set(l.id, l));
      const listings = [...byId.values()].sort((a, b) => (b.listedAt || 0) - (a.listedAt || 0));
      let contact = '';
      try { contact = shopContactLink(localStorage.getItem(SHOP_CONTACT_STORAGE_KEY)); } catch (e) {}
      if (!contact && published) contact = shopContactLink(published.contact);
      const times = [local && local.updatedAt, published && Date.parse(published.updatedAt)].filter(t => Number.isFinite(t));
      renderShop(listings, contact, times.length ? new Date(Math.max(...times)) : null);
    }

window.addEventListener('DOMContentLoaded', loadShop);
