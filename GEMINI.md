# Kelo-bot-1 (Gemini / Antigravity Guide)

## Working Preferences
- Always address the owner as **Jeremiah** in every reply, without exception.
- State only what has been verified (read in the code, run, measured, or seen); never guess or invent results. Say plainly when something is unverified.
- Never push git tags or create GitHub Releases without explicit approval from Jeremiah.
- Never modify `tests/` expectations just to force a pass; fix the underlying code.

## Architecture & Build Rules
- **Script bundling (`scripts/build-lib.mjs`):** All `js/*.js` scripts in `index.html` are concatenated into one global scope (`js/kelo.<hash>.js`), and the 16 LA modules (`js/laloader.js`) into `js/kelo-la.<hash>.js`. Never introduce duplicate top-level `let`/`const`/`class` declarations across files, and never reference a `const`/`let` declared later in the bundle from top-level code or hoisted functions called by earlier scripts.
- **Lazy LA loading:** LA district modules are loaded on demand; use `laOnReady` or guard against `typeof LA_ORIGIN === 'undefined'` when referencing LA globals from Homeworld/core scripts.
- **Wallet state:** `state.wallet` is a structured object (`{ v: 2, balance, ledger, seen, migrated }`) — always use `walletBal` / `walletAdd` (or `ngWalletBal` / `ngWalletAdd`) rather than reading or assigning it as a primitive number.

## Verification Before Merging
- Syntax check:
  `for f in js/*.js desktop/*.js scripts/*.mjs tests/*.js; do node --check "$f" || exit 1; done`
- Unit tests: `npm test` (**104/104 passing across 21 suites** in `tests/*.test.js`)
- Site & mobile bundles: `npm run build:site` (`_site/`) and `npm run build:web` (`www/`)
