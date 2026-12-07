# Update popup proof (fix/update-popup, PR #133)

Screenshots at deviceScaleFactor 2 from a Playwright run of the game (dev page, Chromium, SwiftShader) with
`window.keloDesktop.updates` stubbed. The run's checks: 17/17 passed, page errors: none.

- `1-app-update.png`: installed app, app update downloaded (Restart now / Later).
- `2-game-update.png`: game update downloaded.
- `2b-game-restart-failed.png`: the same after a restart that did not happen (the stub returned false).
- `3-portable.png`: portable app, new version out (Open download page / Later).
- `full-*.png`: the whole window with the game behind each popup.

Not shown: a real packaged app (installed or portable).
