// Generates offline CSS, Phosphor icon fonts, and Inter/Newsreader/JetBrains Mono fonts inside
// app/src/main/assets/www/css/ so the Android APK runs 100% offline with zero CDN script/font calls.
// Usage: node scripts/build-android-vendor.mjs
// Optional env: KELO_VENDOR_NM=/path/to/node_modules (defaults to ./node_modules)

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { vendorFonts, vendorPhosphor } from './build-lib.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NM = process.env.KELO_VENDOR_NM || join(ROOT, 'node_modules');
const OUT_CSS = join(ROOT, 'app', 'src', 'main', 'assets', 'www', 'css');
const OUT_VENDOR = join(OUT_CSS, 'vendor');

const require = createRequire(join(NM, '_anchor.js'));

if (!existsSync(NM)) {
  throw new Error(`Missing ${NM}. Run npm install first (or set KELO_VENDOR_NM).`);
}

rmSync(OUT_VENDOR, { recursive: true, force: true });
mkdirSync(OUT_VENDOR, { recursive: true });

vendorPhosphor(NM, OUT_VENDOR, ROOT);
vendorFonts(NM, OUT_VENDOR, ROOT);

// Compile Tailwind CSS scanning shared pages/scripts AND Android-only bridge/graphics scripts
const scratchDir = join(OUT_CSS, '.tw-scratch');
mkdirSync(scratchDir, { recursive: true });
const twConfig = join(scratchDir, 'tailwind.config.cjs');
const twInput = join(scratchDir, 'tailwind.input.css');
const fwd = (p) => p.replace(/\\/g, '/');

const contentGlobs = [
  join(ROOT, '*.html'),
  join(ROOT, 'js', '**', '*.js'),
  join(ROOT, 'app', 'src', 'main', 'assets', 'www', 'js', '**', '*.js')
].map(fwd);

writeFileSync(
  twConfig,
  `module.exports = { content: ${JSON.stringify(contentGlobs)}, theme: { extend: require(${JSON.stringify(fwd(join(ROOT, 'js', 'twtheme.js')))}) } };\n`
);
writeFileSync(twInput, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');

try {
  execFileSync(
    process.execPath,
    [
      require.resolve('tailwindcss/lib/cli.js'),
      '-c', twConfig,
      '-i', twInput,
      '-o', join(OUT_CSS, 'tailwind.css'),
      '--minify'
    ],
    { stdio: ['ignore', 'ignore', 'inherit'] }
  );
} finally {
  rmSync(scratchDir, { recursive: true, force: true });
}

console.log('[android:vendor] bundled tailwind.css, Phosphor icons, and local fonts into app/src/main/assets/www/css/');
