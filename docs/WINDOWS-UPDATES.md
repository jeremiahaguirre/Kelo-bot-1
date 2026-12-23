# Windows app updates

How the Kelo-1 World Windows app keeps itself up to date, and what to do for each kind of update. Which kind a change is (app or game) is decided per change; the rule is in `GEMINI.md`, section 3, "Git and releases".

There are two kinds of update. The app downloads both itself, over its own connection, installed or portable; it never sends the player to a web browser for one (Jeremiah, 2026-12-22). The one exception cannot be changed any more: a **portable copy from 1.1.0 to 1.1.4** has the old code, so it needs the next version by hand, once (below).

| | Game update | App update |
|---|---|---|
| What changes | The game: anything in `js/`, `css/`, `assets/`, `index.html`, the brain files | The app around the game: `desktop/`, `package.json`, the Electron or electron-builder versions, the updater code |
| How it reaches players | The app downloads it from the website | The app downloads the new installer from a GitHub Release |
| What you do | Nothing beyond merging to `main`: the website publishes it | Bump the version, push a `v*` tag (below) |
| What players see | "An update for Kelo-1 is ready", then **Restart to update** in Settings | The same, then the installer runs and the app reopens |

The updater arrived in app version 1.1.0. The first published release with it is **v1.1.1**; the newest is **v1.1.4** (main's `package.json` is 1.1.4). **Every install from before the updater (1.0.0) must install a current release by hand, once.** From then on both kinds of update arrive by themselves.

## Game updates (most updates)

1. Merge to `main`. The **Publish website** workflow builds the site, and the build writes `content-manifest.json`. That file holds the build id, the oldest app version the game needs (`kelo.minShell` in `package.json`), and every file's SHA-256 and size.
2. Installed apps check the website 15 seconds after the game starts and every 4 hours. **Check for updates** in Settings checks at once.
3. The app copies unchanged files from the copy it runs now and downloads only the changed ones. It checks every file against the manifest and keeps a copy only if it is complete. The new copy is used from the next start.
4. A game that needs a newer app: if a change needs a newer app (a new `desktop/` feature, for example), raise `kelo.minShell` to that app version. Older apps then keep their game and tell the player the app update is needed.

What happens when something goes wrong:
- **Offline, a failed download, or a file that doesn't match its checksum:** the app keeps running the game it has.
- **A downloaded game that doesn't start** (a load error, a crash, an error before the game loop runs, or no start within 2 minutes): the app goes back to the game that came with the installer. That build goes on a list and is never taken again, so the next fix needs a new build id, which any change gives.
- Files come only from `https://jeremiahaguirre.github.io/Kelo-bot-1/`, over https, with no redirects. Saves and settings are the same whichever copy runs: the game keeps the `file://` origin, and his memory is files in the app's folder.

## App updates (rare)

Only for changes to `desktop/`, `package.json`, the Electron or electron-builder versions, or the updater itself.

Checklist:
1. Bump `"version"` in `package.json` (for example 1.1.4 → 1.1.5). Leave `appId` and `productName` alone: changing them would install a separate app instead of updating this one.
2. If the game now needs this app, set `kelo.minShell` to the new version.
3. Merge to `main`.
4. With Jeremiah's explicit approval for this release, push the tag from `main`: `git tag v1.1.5 && git push origin v1.1.5`. A cloud machine can't push tags (refused with 403): Jeremiah runs this on his own computer.
5. **Build Windows app** runs on the tag. It builds the installer and the portable app and creates the GitHub Release with:
   - `Kelo-1-World-Setup-<version>.exe` (the installer);
   - `Kelo-1-World-Setup-<version>.exe.blockmap` (lets apps download only the changed parts);
   - `latest.yml` (what installed apps read to find the new version);
   - `Kelo-1-World-Portable.exe` (no version in the name, so an update can keep the player's file and shortcuts);
   - `latest-portable.json` (what portable apps read: version, file name, size and SHA-512 of the portable .exe; `scripts/portable-manifest.mjs` writes it from the built file);
   - `Kelo-1-World-Windows.zip` (the installer and the portable app together, under a name that never changes, so the showcase page's Download for Windows button can always link to `releases/latest/download/Kelo-1-World-Windows.zip`).
6. Check the release page lists all six files. (A release published any other way, for example by hand on GitHub, gets the zip by itself from **Add Windows zip to the latest release**, which runs when a release is published and can also be run from the Actions tab.) Without `latest.yml` the installed apps can't see the release, without `latest-portable.json` the portable ones can't.
7. Installed apps (1.1.0 and later) check 20 seconds after start and every 4 hours. They download in the background, then show **Restart to update**. Portable apps from 1.1.5 on do the same with their own downloader.

### The portable app (`desktop/portable-updater.js`, from the first release after 1.1.4)

1. It reads `latest-portable.json` from the newest release, then downloads the new .exe to `%APPDATA%\Kelo-1 World\app\Kelo-1-World-Portable-<version>.exe`, first as `.part`. Only GitHub's release addresses over https are allowed, also after a redirect, and never more bytes than the list says.
2. The file gets its real name only when its size and SHA-512 are right. A wrong hash or a cut connection throws it away; the running version stays.
3. **Restart now:** the file is checked again, the game saves, the old app closes, then the new .exe starts from that folder. If Windows refuses to start it, the old one opens again.
4. When the new version's game runs, it takes the old .exe's place: same folder, same name, so shortcuts, pins and a renamed copy keep working. A checked copy is written beside it and replaces it in one rename, so there is a whole .exe at that path at every moment. Only a file that is byte for byte the one that handed over is replaced. The copy in `app\` goes at the next start.
5. If that folder can't be written to (locked USB stick, Program Files) or has no room, the old .exe stays and still starts; the new version runs from `app\`, the popup and Settings say where, and the swap is tried again at every start of the new version.
6. Every start unpacks to a new temporary folder (`portable.unpackDirName: true` in `package.json`; in electron-builder 26.17.0 `false` still means one fixed folder per build). With the fixed folder, a restart of the same .exe could delete the files it was starting from. A normal close removes the folder (the app ends Electron's helper processes first, because they would lock files in it); what a crash leaves behind goes at a later start, once it is 10 minutes old and nothing runs from it.

Why a file of our own and not GitHub's asset digest: it comes the same way as `latest.yml`, needs no API (which has an hourly limit per address), and the test feed can serve it. It protects against damaged downloads; the trust is still GitHub Releases over https.

### When a check or download fails

Settings says why in plain words, **Check for updates** becomes **Try again**, and the app tries again by itself after 5, 20 and 60 minutes, then every 4 hours (`desktop/retry.js`, app and game updates). When the newest game needs a newer app, the app looks for that app update at once.

## The update popup (game code, reaches 1.1.1 and later)

When an update is ready, the game shows a popup (`js/desktopupdate.js`, `#desktopUpdateModal` in `index.html`):
- **App update downloaded:** "Kelo-1 World X is downloaded." **Restart now** saves, installs and reopens; **Later** keeps playing.
- **Game update downloaded:** "A new version of the game is downloaded." **Restart now** saves and reopens on the new game; **Later** keeps playing.
- **Portable app, new version downloaded:** the same, and it says that the new version takes the place of this file, or where it is when it can't. It comes once per start, because an old .exe that is opened again is still the old version.
- **Portable copy from 1.1.0 to 1.1.4, new version out:** "This portable copy is too old to fetch it", what to do by hand that one time, and the address as a link. The button is **OK**; nothing opens unless the player clicks the link.

Rules:
- Once per update: the ones already shown are kept in `localStorage` (`kelo1_update_popup_seen`, newest 20).
- Never while Kelo is away on the LA trip (`laIsAway`), and not while someone is typing in a text box (chat, a name, a search). It waits and looks again every second.
- It doesn't wait for saves: a save runs in one go, and **Restart now** has the app save the game first (`flushPage` in `desktop/main.js`) on both restart paths.
- Focus starts on **Later**, so an Enter meant for something else never restarts the game.
- After **Later**, **Restart to update** stays in Settings.
- Only in the Windows app (it needs `window.keloDesktop.updates`); never on the website or the phone apps.

## 1.0.0 installs: no reminder (Jeremiah, 2026-12-07)

Apps before 1.1.0 have no updater. Their only link to the website is `brain/growth.json`, which they read at start and show as diary entries.

**Jeremiah's decision: no update reminder of any kind for 1.0.0 installs.** He did not want a diary entry, and a popup is impossible on 1.0.0. All four 1.0.0 builds (924b312, efc182e, 07b078e, f9c4e20) were checked:
- they only load their packaged page (`desktop/main.js` `win.loadFile`), with no remote code and no native dialog;
- anything they read from `growth.json` always becomes a diary entry first (`js/growth.js` `mergeDream`).

So:
- Never add a `desktopUpdateNotice` entry (or any update text) to `brain/growth.json`.
- Players on 1.0.0 get the new version only by downloading it themselves from the releases page.
- The skip code for `desktopUpdateNotice` in `js/growth.js` and `scripts/dream.mjs` stays harmless and can remain.

## Installing a current release over 1.0.0

- Same `appId`, `productName` and NSIS settings, so the installer replaces the old app in place.
- The app's data folder (`%APPDATA%\Kelo-1 World`) is not touched: his memory (`kelo-memory\`), the encrypted API keys and the settings stay.
- Checked on Windows by the validation workflow (below), not yet by hand. Worth doing once by hand:
  1. Install 1.0.0.
  2. Play a little.
  3. Run the newest installer.
  4. Check the diary, the farm and the settings are there.

## Where things live (`%APPDATA%\Kelo-1 World`)

| Path | What |
|---|---|
| `kelo-memory\` | His memory and saves (unchanged since 1.0.0) |
| `api-keys.bin` | The AI and photo keys, encrypted by Windows |
| `content\<build>\` | A downloaded game (at most two kept) |
| `content\current.json` | Which downloaded game the next start uses |
| `content\bad-builds.json` | Builds that failed to start here, never taken again |

To go back to the installed game by hand, quit the app and delete `content\`. His memory is not in there.

## What has been tested, and what hasn't

**Portable app, on a Windows Actions runner (22 Dec 2026, `scripts/validate-windows-portable.cjs`, real packaged .exe files, feed on 127.0.0.1), all passed:**
- a wrong hash and a cut connection are thrown away, the running version stays;
- a renamed copy opened by a Windows shortcut: download, popup, **Restart now**, the new version takes the old one's place and name, no web browser started, the same shortcut opens the new version, the save carries over;
- a folder without write rights: started from `%APPDATA%\Kelo-1 World\app\`, the old .exe unchanged and still starting, replaced once the folder is open;
- a game update restarts the same .exe with all its files;
- a normal close leaves nothing in the temp folder; a crash's leftovers go at a later start; a folder in use is kept;
- the published 1.1.4 portable app runs this game and shows the steps by hand.

The installed app's test (below) passed on the same commit, without its game regressions step. The download of a real release file over GitHub's own addresses was tested in Electron on Linux (the 1.1.4 portable .exe, 138 MB, hash checked; the list file was stood in for, no release has one yet).

Not tested: the whole portable update from a real GitHub Release (there is none with `latest-portable.json` yet), a player's own PC with a virus scanner or SmartScreen, a real USB stick, a full disk.


On Windows, by **Validate Windows updater (no release)** (`.github/workflows/validate-windows-updates.yml`). It runs on pushes to `agent/loading-validation`, builds the historical 1.0.0 installer, a 1.1.0 build and a temporary, unpublished 1.1.1 feed on a local server, then runs the packaged app. Its run on a6ab4bd (4 Dec 2026) passed every step:
- "Validate 1.0.0 upgrade, shell updater, and load-failure fallback";
- "Run required game regressions (one at a time)".

That is what GitHub's run record shows; the checks inside `scripts/validate-windows-updates.cjs` are not restated here. The three runs before it failed.

Tested in Electron 44 (on Linux, with a local server standing in for the website):
- A newer game downloads: only changed files, each checked.
- The next start runs it, with an old save intact.
- A wrong checksum is rejected.
- Offline, the app keeps running.
- A game that needs a newer app isn't taken.
- A restart keeps a change made just before it.
- A game that throws at start falls back, goes on the bad list and isn't downloaded again.
- A cut-off manifest is an error.
- Updates are off when not installed.

Not yet tested:
- An app update from a real GitHub Release on a player's machine (the validation uses a local feed).

Not built:
- Code signing. Windows SmartScreen warns on unsigned installers; signing needs a certificate and a secret in the build.
- Update signatures. The trust is the website (https) and GitHub Releases.
