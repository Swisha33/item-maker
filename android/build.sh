#!/usr/bin/env bash
# Builds ItemMaker.apk from the web app in the folder above. Needs: Android SDK (build-tools + a platform), a JDK, Python.
# Run it from Git Bash:  bash android/build.sh
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$LOCALAPPDATA/Android/Sdk}}"; SDK="${SDK//\\//}"
BT="$(ls -d "$SDK"/build-tools/*/ | sort -V | tail -1)"; BT="${BT%/}"
JAR="$(ls -d "$SDK"/platforms/android-*/ | sort -V | tail -1)android.jar"
rm -rf build && mkdir -p build/assets/www build/classes build/dex
cp ../index.html build/assets/www/ && cp -r ../css ../js ../vendor build/assets/www/
# the version number lives in js/version.js
VER="$(sed -n "s/.*version: '\([0-9.]*\)'.*/\1/p" ../js/version.js)"; CODE="$(sed -n "s/.*code: \([0-9]*\).*/\1/p" ../js/version.js)"
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -I "$JAR" --manifest AndroidManifest.xml --version-code "$CODE" --version-name "$VER" -A build/assets -o build/base.apk build/res.zip
javac -source 8 -target 8 -nowarn -Xlint:-options -cp "$JAR" -d build/classes src/com/itemmaker/app/*.java
java -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --lib "$JAR" --min-api 29 --output build/dex $(find build/classes -name '*.class')
# put the code next to the resources in a clean new zip (appending in place upsets zipalign)
python - <<'PY'
import zipfile
src = zipfile.ZipFile('build/base.apk'); out = zipfile.ZipFile('build/full.apk', 'w')
for i in src.infolist(): out.writestr(i.filename, src.read(i), i.compress_type)
out.write('build/dex/classes.dex', 'classes.dex', zipfile.ZIP_DEFLATED); out.close()
PY
"$BT/zipalign" -f 4 build/full.apk build/aligned.apk
# a key made on this computer signs the app; keep debug.keystore, or updates will not install over the old app
[ -f debug.keystore ] || keytool -genkeypair -keystore debug.keystore -storepass android -keypass android -alias itemmaker -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Item Maker"
java -jar "$BT/lib/apksigner.jar" sign --ks debug.keystore --ks-pass pass:android --key-pass pass:android --out ItemMaker.apk build/aligned.apk
java -jar "$BT/lib/apksigner.jar" verify ItemMaker.apk && echo "Built android/ItemMaker.apk $VER ($CODE)"
