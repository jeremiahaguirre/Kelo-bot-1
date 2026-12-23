# Kelo-1 World

An autonomous robot living in an open 3D world, set around Kelowna, British Columbia. It runs in the browser and as a Windows app, with Android and iOS builds in this repository.

[Play in the browser](https://jeremiahaguirre.github.io/Kelo-bot-1/) | [Download for Windows](https://github.com/jeremiahaguirre/Kelo-bot-1/releases/latest) | [Privacy policy](https://jeremiahaguirre.github.io/Kelo-bot-1/privacy.html)

## Overview

Kelo-1 is not controlled by the player. He chooses his own goals, plans the work and carries it out in the world: a build is researched, its parts are ordered from the player, and it is assembled one step at a time. The player can talk to him, send him supplies, suggest ideas and follow him around.

The world includes a multi-storey workshop (welding, CNC machining, 3D printing, electronics, glass and wood), a grain farm, a quarry, concrete and asphalt plants, and drivable vehicles that burn fuel and wear out. Time keeps passing at one game day per 12 hours, through four seasons with their own weather. An optional expansion adds a train line to Los Angeles.

The project was inspired by *Pino's World*.

## Installation

### Browser

Open the [website](https://jeremiahaguirre.github.io/Kelo-bot-1/). If the game runs slowly, lower the graphics quality in Settings.

### Windows

Download one of these files from the [latest release](https://github.com/jeremiahaguirre/Kelo-bot-1/releases/latest):

- `Kelo-1-World-Setup`, the installer
- `Kelo-1-World-Portable`, which runs without installing
- `Kelo-1-World-Windows.zip`, both of them in one file

The app is not code-signed, so Windows may show a "Windows protected your PC" message. Select **More info**, then **Run anyway**.

The app downloads its own updates and asks for a restart when one is ready. Portable copies older than 1.1.5 have to be replaced by hand once. See [Windows updates](docs/WINDOWS-UPDATES.md).

Builds newer than the latest release are available to signed-in GitHub users as artifacts of the [Build Windows app](https://github.com/jeremiahaguirre/Kelo-bot-1/actions/workflows/desktop.yml) workflow.

### Android and iOS

The mobile apps are not in the app stores yet. [docs/MOBILE.md](docs/MOBILE.md) covers building, signing and publishing them.

## Controls

| Action | Mouse and keyboard | Touch |
| --- | --- | --- |
| Move | Drag, `WASD` or arrow keys | Drag |
| Turn | Right-drag, `Q` / `E` | Twist two fingers |
| Tilt | `R` / `F` | |
| Zoom | Scroll, `+` / `-` | Pinch |
| Return to Kelo-1 | `K` | Follow button |
| First-person view | `V` | Eyes button |

Double-click a location to fly there. Click the ground to send Kelo-1 to that spot or to identify what is there. Press `?` in the game for the full list.

## AI providers

Kelo-1 works without an API key, using a built-in decision engine. For richer decisions and conversation, add a [Gemini](https://aistudio.google.com/app/apikey) or [Claude](https://platform.claude.com/) API key in Settings. If both are set, Gemini is used first and Claude second. Usage is billed by the provider under your own account.

Keys are stored on your device and sent only to their provider. Do not commit API keys to this repository.

A [scheduled workflow](.github/workflows/dream.yml) also runs every six hours to let Kelo-1 read and reflect while nobody is playing. The results are stored in `brain/growth.json` and merged into the game when it next opens. It uses the `GEMINI_API_KEY` and `ANTHROPIC_API_KEY` repository secrets if they are set.

## Saved data

Progress is saved automatically on the device. There are no accounts, and saves do not sync between the website and the apps. To move or back up a save, use **Diary > His memory & backup**. API keys are not included in backups.

| Platform | Location | Limit |
| --- | --- | --- |
| Browser | Browser storage for the site | About 5 MB |
| Windows | `%APPDATA%\Kelo-1 World\kelo-memory` | 10 GB |

Clearing the browser's site data deletes the save. Uninstalling the Windows app does not.

## Development

Requires [Node.js 22](https://nodejs.org/).

```bash
npm ci
npm start
```

`npm start` opens the game in Electron from the source files. Other commands:

| Command | Purpose |
| --- | --- |
| `npm run build:site` | Build the website into `_site/` |
| `npm run build:web` | Build the offline copy for the mobile apps into `www/` |
| `npm run dist:win` | Build the Windows installer and portable app (on Windows) |
| `npm run android:build` | Build the Android debug app |
| `npm run ios:open` | Open the iOS project in Xcode (on macOS) |
| `npm run test:affected` | Run the tests affected by the current changes |
| `npm test` | Run the full test suite (about 10 minutes) |
| `npm run smoke` | Load the built website in a browser and check for errors |

Every push to `main` publishes the website through [GitHub Actions](.github/workflows/pages.yml).

### Project structure

The game is written in plain JavaScript with [three.js](https://threejs.org/). The files in `js/` are loaded in the order listed in `index.html` and share one global scope, so top-level names must be unique. Each file starts with a comment describing its purpose.

```text
index.html       Game page
js/              Game source
css/             Styles
assets/          Models, textures and sky images
brain/           Output of the scheduled workflow
desktop/         Windows app (Electron)
app/             Android app (Kotlin)
ios/             iOS app (Capacitor)
scripts/         Build scripts, live checks and profiling
tools/blender/   Scripts that generate the 3D models
tests/           Test suite
docs/            Build, release and platform guides
```

### Documentation

- [Build and publishing](docs/BUILD.md)
- [Mobile apps](docs/MOBILE.md)
- [Windows updates and releases](docs/WINDOWS-UPDATES.md)
- [Interface design system](DESIGN.md)
- [Decision making](BRAIN.md) and [long-term goals](GOALS.md)
- [Job times](docs/JOB_TIMES.md)

## Credits

Kelo-1's movement is based on motion capture from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), created with funding from NSF EIA-0196217. See [CREDITS.md](CREDITS.md) for all credits and [assets/LICENSES.md](assets/LICENSES.md) for asset licences.
