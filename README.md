# Open-Link

Open-Link is a cozy tile-matching link puzzle game built with TypeScript and Vite, with a native Android WebView shell for portrait-phone play.

Match identical tiles that can be connected by a path with at most two turns. The game includes responsive layouts, procedural stages, local progress, themes, music, sound effects, and accessibility-aware visual effects.

## Development

```bash
npm install
npm run dev
```

Useful checks:

```bash
npm run typecheck
npm run test
npm run build
```

`npm run test:e2e` runs the Playwright browser suite. Install its browsers first when needed:

```bash
npx playwright install chromium webkit
```

## Android

The Android project lives in `android/`. The current Gradle/AGP build chain requires JDK 17.

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
npm run android:sync
cd android
./gradlew :app:assembleDebug
```

`npm run android:sync` builds the web app with Android asset paths and copies the generated bundle into the Android asset source set. That generated directory is intentionally not committed.

Release signing material is private and intentionally excluded from this repository.

## Project structure

- `src/` — game logic, UI, themes, audio, and Android runtime bridge
- `tests/` — unit and browser test coverage, including pathfinding
- `public/assets/` — production game artwork, audio, and video
- `android/` — native Android shell and launcher resources
- `prototype/remotion/` — source for maintaining the Start Screen animation
- `design/app-icon/android/` — launcher icon design source

## Releases

Signed Android APKs are intended to be distributed through GitHub Releases. They are not committed to normal Git history.

## Credits

### Music

Music used in Open-Link is from the **Minigame Music Pack** by
**JDSherbert**.

JDSherbert:
https://jdsherbert.itch.io

Minigame Music Pack:
https://jdsherbert.itch.io/minigame-music-pack

The music remains the property of JDSherbert and is used under the license
provided with the original asset pack.

The JDSherbert music files are not included in this source repository because
the original asset license does not permit redistribution of the raw asset
files.

To build the complete version of Open-Link with its original music, obtain the
Minigame Music Pack directly from JDSherbert and provide the required music
assets locally.

Third-party music is not covered by the Open-Link repository license.

## License

This snapshot includes a draft source-availability notice for owner review. It is
not an OSI-approved open-source license, and no public distribution permission is
granted until the owner approves a final license.
