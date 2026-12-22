# Item Maker

A 3D editor for kids to build hats, wings, swords, pets and more for their own Roblox games. German and English, for the browser and for Android.

- **Computer:** download `ItemMaker-web.zip` from the [latest release](../../releases/latest), unzip it and open `Start Item Maker.bat` (Windows). Everywhere else open `index.html`; items from the Roblox catalogue are then shown as flat pictures.
- **Android 10 or newer:** download `ItemMaker.apk` from the [latest release](../../releases/latest) and open it.
- **Updates:** Settings → Check for updates.

Finished items are saved as `.rbxmx` files that open in Roblox Studio. Everything a kid builds stays on the device. Only the Roblox catalogue goes online: it loads pictures and shapes from Roblox.

The items in the catalogue were made by Roblox and belong to Roblox. This repository holds only their numbers, names and sizes. Use them in your own Roblox games, but do not sell them as your own.

## For developers

Next step: [the plan for the animation maker](docs/animation-maker.md).

There is no build step: plain HTML, CSS and JavaScript with three.js r147 (MIT license) in `vendor/`.

- `js/data.js` shapes, materials, ready-made items
- `js/app.js` the editor
- `js/pictures.js` pixel pictures on the sides of a part
- `js/roblox.js`, `js/catalogue.js` items from Roblox; `python tools/catalogue.py <cache folder>` makes a new list
- `tools/start.ps1` serves the app on this computer and loads Roblox shapes for it
- `js/lang.js` German texts
- `js/exporter.js` the Roblox file
- `android/build.sh` builds the APK (Android SDK, JDK and Python needed)
- `release.sh` publishes a new version

The APK is signed with `android/debug.keystore`, which is not part of this repository.

This is a fan project. It is not made or endorsed by Roblox Corporation.
