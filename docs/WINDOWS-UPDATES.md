# Windows app updates

How the Kelo-1 World Windows app keeps itself up to date, and what to do for each kind of update. Which kind a change is (app or game) is decided per change; the rule is in `GEMINI.md`, section 3, "Git and releases".

There are two kinds of update.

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
4. With Jeremiah's explicit approval for this release, push the tag from `main`: `git tag v1.1.5 && git push origin v1.1.5`.
5. **Build Windows app** runs on the tag. It builds the installer and the portable app and creates the GitHub Release with:
   - `Kelo-1-World-Setup-<version>.exe` (the installer);
   - `Kelo-1-World-Setup-<version>.exe.blockmap` (lets apps download only the changed parts);
   - `latest.yml` (what installed apps read to find the new version);
   - `Kelo-1-World-Portable-<version>.exe`.
6. Check the release page lists all four files. Without `latest.yml` the installed apps can't see the release.
7. Installed apps (1.1.0 and later) check 20 seconds after start and every 4 hours. They download in the background, then show **Restart to update**. The portable app can't replace itself: it shows the download page instead.

## The one-time switch from 1.0.0

Apps before 1.1.0 have no updater. Their only link to the website is `brain/growth.json`, which they read at start and show as diary entries.

Before the notice:
1. A release with the updater exists, with all four files above. (Done: v1.1.1–v1.1.4; `releases/latest` points at the newest.)
2. The website has the current `js/growth.js`, which skips the notice so web players never see it. (Published from 5829d08.)
3. The owner has approved the text.

The entry to add to `brain/growth.json` (`entries`, at the end). `at` is the time it is added, in milliseconds, and must be newer than every other entry:

```json
{
  "at": 1796200000000,
  "desktopUpdateNotice": true,
  "topic": "a newer version of my world",
  "title": "A newer home on this computer",
  "text": "Dear Diary, I found out there is a newer version of my world for this computer. This copy can't update itself, but the new one can, and it keeps everything I remember: my diary, my farm, all of it. To get it, open github.com/jeremiahaguirre/Kelo-bot-1/releases/latest in a browser and run the installer. After that, I'll keep myself up to date."
}
```

How it behaves:
- **Old Windows builds:** each shows it once, as a diary entry, because they only take entries newer than their last sync.
- **Current web, phone and desktop code:** skips entries flagged `desktopUpdateNotice`.
- **The dream workflow** (`scripts/dream.mjs`) keeps flagged entries and never trims them or feeds them into his dreams.
- **Old phone app builds** (if any were installed) read the same file and would show it too.

## Installing a current release over 1.0.0

- Same `appId`, `productName` and NSIS settings, so the installer replaces the old app in place.
- The app's data folder (`%APPDATA%\Kelo-1 World`) is not touched: his memory (`kelo-memory\`), the encrypted API keys and the settings stay.
- Checked on Windows by the validation workflow (below), not yet by hand. Worth doing once by hand before the notice goes out:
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
- The portable app's "new version" notice.

Not built:
- Code signing. Windows SmartScreen warns on unsigned installers; signing needs a certificate and a secret in the build.
- Update signatures. The trust is the website (https) and GitHub Releases.
