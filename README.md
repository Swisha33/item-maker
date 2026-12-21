# Item Maker

A 3D editor for kids to build hats, wings, swords, pets and more for their own Roblox games. German and English, for the browser and for Android.

- **Computer:** download `ItemMaker-web.zip` from the [latest release](../../releases/latest), unzip it and open `index.html`.
- **Android 10 or newer:** download `ItemMaker.apk` from the [latest release](../../releases/latest) and open it.
- **Updates:** Settings → Check for updates.

Finished items are saved as `.rbxmx` files that open in Roblox Studio. Everything a kid builds stays on the device.

## For developers

There is no build step: plain HTML, CSS and JavaScript with three.js r147 (MIT license) in `vendor/`.

- `js/data.js` shapes, materials, ready-made items
- `js/app.js` the editor
- `js/lang.js` German texts
- `js/exporter.js` the Roblox file
- `android/build.sh` builds the APK (Android SDK, JDK and Python needed)
- `release.sh` publishes a new version

The APK is signed with `android/debug.keystore`, which is not part of this repository.

This is a fan project. It is not made or endorsed by Roblox Corporation.
