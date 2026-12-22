// Writes dist/latest-portable.json next to the portable .exe that electron-builder just built: what the
// portable app reads to fetch its own new version (desktop/portable-updater.js). electron-builder's
// latest.yml lists only the installer.
//   node scripts/portable-manifest.mjs [dist folder]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = process.argv[2] || join(root, 'dist');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const file = 'Kelo-1-World-Portable.exe';   // no version in the name: an update keeps the player's file and shortcuts
const exe = readFileSync(join(dist, file));
const list = { format: 'kelo1-portable', version, file, size: exe.length, sha512: createHash('sha512').update(exe).digest('hex') };
writeFileSync(join(dist, 'latest-portable.json'), JSON.stringify(list, null, 2) + '\n');
console.log(`latest-portable.json: ${file}, ${exe.length} bytes`);
