# Open-Link

Open-Link is a cozy tile-matching puzzle game for the web and Android. Match identical tiles with paths of at most two turns across themed, procedurally generated stages.

<p align="center">
  <img src="docs/screenshots/open-link-hero.png" alt="Open-Link cozy puzzle artwork" width="900">
</p>

## Download

**Open-Link 1.0.0 for Android** is available as a direct APK download from the [GitHub Release](https://github.com/onticrelay/open-link/releases/tag/v1.0.0).

- Android 8.0+ (minSdk 26)
- Offline gameplay
- Signed release APK: `Open-Link-1.0.0-android.apk`

## Screenshots

<table>
  <tr><th>Start Screen</th><th>Gameplay</th></tr>
  <tr>
    <td><img src="docs/screenshots/open-link-start.png" alt="Open-Link English start screen"></td>
    <td><img src="docs/screenshots/open-link-gameplay.png" alt="Open-Link English gameplay"></td>
  </tr>
  <tr><th>Pause</th><th>Settings</th></tr>
  <tr>
    <td><img src="docs/screenshots/open-link-pause.png" alt="Open-Link pause menu"></td>
    <td><img src="docs/screenshots/open-link-settings.png" alt="Open-Link settings menu"></td>
  </tr>
</table>

## Gameplay

- Responsive portrait layouts for different phone sizes
- Multiple stages and themed boards
- Hint and Shuffle tools
- Pause and Settings menus
- Local progress saving
- Animated Start Screen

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

## Android build overview

The Android project lives in `android/`. The current Gradle/AGP build chain requires JDK 17.

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 17)
npm run android:sync
cd android
./gradlew :app:assembleDebug
```

`npm run android:sync` builds the web app with Android asset paths and copies the generated bundle into the Android asset source set. That generated directory is intentionally not committed.

Release signing material is private and intentionally excluded from this repository. Signed Android APKs are distributed through GitHub Releases and are not committed to normal Git history.

## Project structure

- `src/` — game logic, UI, themes, audio, and Android runtime bridge
- `tests/` — unit and browser test coverage, including pathfinding
- `public/assets/` — production game artwork, audio, and video
- `android/` — native Android shell and launcher resources
- `prototype/remotion/` — source for maintaining the Start Screen animation
- `design/app-icon/android/` — launcher icon design source

## Credits

### Music

Music used in Open-Link is from the **Minigame Music Pack** by **JDSherbert**.

JDSherbert:
<br>
https://jdsherbert.itch.io

Minigame Music Pack:
<br>
https://jdsherbert.itch.io/minigame-music-pack

The music remains the property of JDSherbert and is used under the license provided with the original asset pack.

The JDSherbert music files are not included in this source repository because the original asset license does not permit redistribution of the raw asset files. To build the complete version of Open-Link with its original music, obtain the Minigame Music Pack directly from JDSherbert and provide the required music assets locally.

Third-party music is not covered by the Open-Link repository license.

## License

This snapshot includes a draft source-availability notice for owner review. It is not an OSI-approved open-source license, and no public distribution permission is granted until the owner approves a final license.
