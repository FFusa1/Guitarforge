#!/usr/bin/env bash
# Builds GuitarForge.apk with the plain Android SDK tools (no Gradle).
# Needs: ANDROID_HOME (with build-tools and a platform installed) and a JDK on PATH.
set -euo pipefail
cd "$(dirname "$0")"
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
JAR=$(ls -d "$ANDROID_HOME"/platforms/android-* | sort -V | tail -1)/android.jar
echo "build-tools: $BT"; echo "platform: $JAR"

rm -rf build && mkdir -p build/classes build/assets build/dex
cp -r www build/assets/www

"$BT/aapt2" compile --dir android/res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest android/AndroidManifest.xml -A build/assets build/res.zip \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "${VERSION_CODE:-1}" --version-name "1.0.${VERSION_CODE:-1}"

javac -source 8 -target 8 -nowarn -classpath "$JAR" -d build/classes $(find android/src -name '*.java')
"$BT/d8" --lib "$JAR" --min-api 24 --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../base.apk classes.dex)

"$BT/zipalign" -f 4 build/base.apk build/aligned.apk
if [ ! -f build/debug.keystore ]; then
  keytool -genkeypair -keystore build/debug.keystore -storepass android -keypass android -alias key -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Guitar Forge"
fi
"$BT/apksigner" sign --ks build/debug.keystore --ks-pass pass:android --key-pass pass:android --out build/GuitarForge.apk build/aligned.apk
"$BT/apksigner" verify build/GuitarForge.apk
ls -l build/GuitarForge.apk
