# Guitar Forge

Offline Android app for designing an electric guitar: pick the specs, see it rendered live, and get dimensioned
blueprints, full-size 1:1 templates (PDF, tiled on A4), a build guide and a parts list.

- `www/` is the whole app (plain HTML, CSS and JavaScript; open `index.html` through any local web server).
- `android/` is a thin WebView wrapper.
- `build-apk.sh` builds the APK with the Android SDK command-line tools; GitHub Actions runs it on every push to `main`
  and attaches `GuitarForge.apk` to the run as an artifact.
