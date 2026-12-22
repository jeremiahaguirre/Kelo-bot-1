# 🤖 Kelo-1 World

**Play it now: https://jeremiahaguirre.github.io/Kelo-bot-1/**

Kelo-1 is a small robot who lives on a 3D island and in the mountains around **Kelowna, BC**. He decides for himself what to do. He builds, farms, drives, digs, paints, reads real Wikipedia articles, keeps a diary and writes you letters when he needs something. You watch, talk to him, send him things and look around. The idea was inspired by *Pino's World*.

- [What he does](#-what-he-does)
- [Ways to play](#-ways-to-play)
- [Looking around](#-looking-around)
- [Talking to him and sending things](#-talking-to-him-and-sending-things)
- [His brain](#-his-brain)
- [Saves and backups](#-saves-and-backups)
- [Windows app](#-windows-app)
- [Phone and tablet apps](#-phone-and-tablet-apps)
- [For developers](#-for-developers)
- [Privacy and credits](#-privacy-and-credits)

## 🌄 What he does

- **Builds things for real.** He finds out how something is made, writes a parts list, asks you for what is missing and puts it together step by step: a go-kart, a canoe, a shed, even an airplane he then learns to fly.
- **Works in his Workshop.** Welding, CNC machines, every kind of 3D printer, electronics, glass blowing, woodworking and a car garage, spread over the Workshop, its hangar and the north yard.
- **Runs the land.** A grain farm, a stone quarry, concrete and asphalt plants, roads, digging and planting.
- **Drives and flies.** Trucks, excavators, tractors, a forklift, boats, a snowmobile, a helicopter and more. They use fuel, wear out and need repairs.
- **Lives his life.** He eats, sleeps, does chores, paints, fishes, plays music, takes up hobbies and has a museum for his art.
- **Goes through the seasons.** One day in his world lasts 12 real hours and a year has 365 of those days, with rain, wind, snow and lake ice.
- **Visits Los Angeles.** With the optional LA Expansion he takes the train through the tunnel to Hollywood, the studio lot, downtown, the pier and the beach.

## 🎮 Ways to play

| Where | How |
|---|---|
| **Browser** | Open the [website](https://jeremiahaguirre.github.io/Kelo-bot-1/). Nothing to install. |
| **Windows** | Install the app, or run the portable version: see [Windows app](#-windows-app). |
| **Android, iPhone, iPad** | Build the apps yourself for now: see [Phone and tablet apps](#-phone-and-tablet-apps). |

Is the game slow? Open **Settings** (the gear button) and choose a lower **Graphics quality**, or a lower setting under **How far he draws the world**.

## 🧭 Looking around

The bar at the top left switches the view:

- **Follow** stays with Kelo-1, over his shoulder.
- **Explore** lets you fly anywhere.
- **Eyes** shows the world through his eyes.
- **Active Job** jumps to where he is working, and **Places** jumps to any building, dig or project.
- The camera button opens photo mode, and **?** shows all the controls.

| Do this | Mouse and keyboard | Touch |
|---|---|---|
| Move | Drag the ground, `W` `A` `S` `D` or the arrow keys | Drag |
| Turn | Right-drag, or `Q` and `E` | Twist two fingers |
| Tilt | `R` and `F` | |
| Zoom | Scroll, or `+` and `−` | Pinch |
| Fly back to Kelo-1 | `K` | **Follow** |
| See through his eyes, or leave | `V` | **Eyes** |

Double-click a spot to fly there. Click the ground once to send Kelo-1 there or to ask what something is. The small map at the bottom left shows him, his vehicles and his projects.

## 📮 Talking to him and sending things

Open the menu at the top right:

| Tab | What is in it |
|---|---|
| **Talk** | Chat with him, suggest something, attach a photo or a gift |
| **Post** | His letters and requests, and sending him tools, materials, toys and photos. Mail waits at the post office until he picks it up. Also his Storehouse, his photo wall and his shop. |
| **Diary** | What he did and how he felt about it, and saving or restoring a backup |
| **Life** | Milestones, his scrapbook, plans and the arcade |
| **Brain** | His thoughts, memories, ideas, hobbies and builds |
| **World** | Nudge him, roofs on or off, camera and sound, companions, skins and the LA Expansion |
| **Map** | Everything he has changed in his world |
| **GitHub** | His code projects, and the features he would like to have |

## 🧠 His brain

He always makes his own decisions, and he works without any key. The first brain that answers decides:

1. **Gemini** (optional), with a key from [Google AI Studio](https://aistudio.google.com/app/apikey)
2. **Claude** (optional), with a key from the [Claude Console](https://platform.claude.com/)
3. **His built-in brain**, which needs no key and always works

Paste a key under **Settings**. It stays on your device and is only sent to the company it belongs to. Using a key can cost money: check the prices of Google or Anthropic first.

> ⚠️ Never put an API key in this repository. It is public, so anyone could copy it.

**He keeps growing while you're away.** Every 6 hours a GitHub Action ([dream.yml](.github/workflows/dream.yml)) lets him read, reflect and form new ideas. They are saved in `brain/growth.json`, and the game adds them the next time it opens. To give these dreams an AI brain, add `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` under **Settings → Secrets and variables → Actions** in the repository.

## 💾 Saves and backups

He saves by himself, on the device you play on. There is no account, so the website and the apps each have their own Kelo-1.

- **In the browser** there is room for about 5 MB. Clearing the browser's data also clears his memory, so make a backup now and then.
- **In the Windows app** there is room for up to 10 GB, in `%APPDATA%\Kelo-1 World\kelo-memory`.
- **To back up or move him**, open **Diary → His memory & backup**. API keys are never part of a backup file.

## 💻 Windows app

1. Open the [newest release](https://github.com/jeremiahaguirre/Kelo-bot-1/releases/latest) and download one of the two files:
   - **Kelo-1-World-Setup**: installs the game with shortcuts.
   - **Kelo-1-World-Portable**: runs without installing, also from a USB stick.
2. Windows may say **"Windows protected your PC"**, because the app isn't code-signed. Click **More info → Run anyway**.

**A newer build than the newest release** is sometimes ready under [Actions → Build Windows app](https://github.com/jeremiahaguirre/Kelo-bot-1/actions/workflows/desktop.yml). Sign in to GitHub, open the newest finished run, download **Kelo-1-World-Windows** at the bottom and unzip it.

**Updates:** the app looks for updates by itself and downloads them over its own connection. When one is ready, choose **Restart to update**. Only a portable copy older than 1.1.5 needs the next version by hand, once. Details: [docs/WINDOWS-UPDATES.md](docs/WINDOWS-UPDATES.md).

**Internet:** the game itself runs offline. Wikipedia, new photos, an AI brain and updates need a connection.

**API keys** are encrypted by Windows and kept apart from his memory.

**To remove it**, use **Settings → Apps → Installed apps** in Windows, or delete the portable file. His memory folder stays until you delete it.

## 📱 Phone and tablet apps

The same game as an app that works offline. Android is a native Kotlin app (`app/`), and iPhone and iPad use [Capacitor](https://capacitorjs.com/) (`ios/`). GitHub builds both under **Actions → Build phone apps**.

How to run them on a phone, sign them and publish them is in [docs/MOBILE.md](docs/MOBILE.md).

## 🛠 For developers

You need [Node.js 22](https://nodejs.org/).

```bash
npm ci
```

| Command | What it does |
|---|---|
| `npm start` | Runs the game as the Windows app, from the plain files |
| `npm run build:site` | Builds the website into `_site/` |
| `npm run build:web` | Builds the offline copy for the phone apps into `www/` |
| `npm run dist:win` | Builds the Windows installer and portable app into `dist/` (run it on Windows) |
| `npm run android:build` | Builds the Android debug app |
| `npm run ios:open` | Opens the iPhone and iPad project in Xcode (Mac only) |
| `npm run test:affected` | Runs only the tests your change can reach |
| `npm test` | Runs all tests (about 10 minutes) |
| `npm run smoke` | Opens the built website in a real browser and looks for errors. Build the website first. |

**Publishing:** every push to `main` builds the website and publishes it ([pages.yml](.github/workflows/pages.yml)). A Windows release is made from a version tag: see [docs/WINDOWS-UPDATES.md](docs/WINDOWS-UPDATES.md).

### Where things are

| Path | What is in it |
|---|---|
| `index.html` | The game's page. The script tags at the end set the order in which `js/` loads. |
| `js/` | The game: plain JavaScript that shares one global scope, with [three.js](https://threejs.org/) for the 3D. The comment at the top of each file says what it does. |
| `css/` | Styles. The rules for the look of the menus are in [DESIGN.md](DESIGN.md). |
| `assets/` | 3D models, textures and sky photos, with their licences in [LICENSES.md](assets/LICENSES.md) |
| `shop.html`, `privacy.html` | His shop page and the privacy policy |
| `brain/growth.json` | His dreams |
| `desktop/` | The Windows app (Electron) |
| `app/`, `ios/` | The Android app, and the iPhone and iPad app |
| `scripts/`, `tools/blender/` | Builds, live checks, measuring tools and the scripts that make the 3D models |
| `tests/` | The tests |

A few good places to start in `js/`:

| Topic | Files |
|---|---|
| His decisions | `agent.js`, `agenda.js`, `goals.js`, `procbrain.js`, `memory.js` |
| The world and the clock | `scene.js`, `sitedata.js`, `worldclock.js`, `seasons.js`, `weather.js`, `lighting.js` |
| His body and movement | `kelo-body.js`, `animations.js`, `kelo-clips.js`, `kelo-ik.js`, `motion.js` |
| Building | `bom.js`, `assembly.js`, `projects.js`, `jobtimes.js` |
| The Workshop | `workshopbuilding.js`, `workshopnorth.js`, `machines.js`, `welding.js`, `cnc.js`, `additive.js`, `electronics.js`, `woodshop.js`, `glassstudio.js`, `garagehall.js` |
| Vehicles | `vehicles.js`, `driving.js`, `kelo-cab.js`, `flight.js`, `maintenance.js` |
| Farm, quarry and roads | `farm.js`, `quarry.js`, `plants.js`, `roadworks.js` |
| Items and materials | `itemmodels.js`, `storehouse.js`, `materials.js` |
| Los Angeles | `laloader.js`, `latrip.js`, `lamap.js`, `lahollywood.js` |
| Camera and menus | `explore.js`, `followcam.js`, `eyecam.js`, `hud.js`, `menuui.js`, `main.js` |

### More reading

- [docs/BUILD.md](docs/BUILD.md): how the website and the apps are built
- [BRAIN.md](BRAIN.md) and [GOALS.md](GOALS.md): how he thinks and what he aims for
- [docs/JOB_TIMES.md](docs/JOB_TIMES.md): how long his jobs take
- [GEMINI.md](GEMINI.md) and [CLAUDE.md](CLAUDE.md): working rules, tests and the current status, for AI helpers

## 🔒 Privacy and credits

There are no accounts, ads or tracking: see the [privacy policy](https://jeremiahaguirre.github.io/Kelo-bot-1/privacy.html).

Kelo-1's walk, run and turns are based on motion capture from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu; created with funding from NSF EIA-0196217). All credits are in [CREDITS.md](CREDITS.md), and the licences of models, photos and textures in [assets/LICENSES.md](assets/LICENSES.md).
