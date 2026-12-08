# Win-Win Back launch animation — 08/12/2026

## Final visual direction

The final composition uses a light mint background (`#f2f7ee`), a larger navy logo tile, a navy/green Win-Win Back wordmark and a thin indeterminate loading line. The arrow tip and stem use the same lime green (`#b7e961`) in the animated logo, reduced-motion fallback and native splash image. The launcher icon remains unchanged.

The local Lottie composition draws the brand's single-color green rising arrow once over 1.4 seconds, then holds. Its JSON is about 4 KB, with no remote images/assets. The thin loading line runs with React Native Animated's native driver on devices; it represents pending state, not a percentage. No timer or animation callback gates authentication or navigation. A fast session may skip the introduction entirely.

`app.json` sets the native splash background to the same light mint. Native OS splash remains static; Lottie runs in the existing React Native session-loading screen after fonts are available. `StatusBar` uses dark foreground during this screen and restores the app's existing configuration on unmount.

## Implementation

- `src/LaunchScreen.tsx`: new launch composition, one-shot Lottie, native indeterminate line, foreground lifecycle, reduced-motion handling and fallback.
- `src/LaunchPlayer.ts`: lazy native player (`lottie-react-native` 7.5.1, installed using Expo SDK 58's package installer).
- `src/LaunchPlayer.web.ts`: web player configuration; uses the locally served WASM runtime, without a CDN request. Optional web peer/runtime are declared in package.json.
- `assets/animations/launch-logo.json`: authored vector animation matching the established arrow geometry. `launch-logo.png` is rendered from the same vector paths for the static fallback and OS splash.
- `public/dotlottie-player.wasm` and `dotlottie-LICENSE.txt`: web-only runtime copied from installed `@lottiefiles/dotlottie-web` 0.44.0 with its MIT license. Sync both if upgrading that runtime.
- `app.json`: native splash background only; regenerate via Expo prebuild when building a new binary. No manual native project edits.

Older installed development clients use the static branded fallback when `LottieAnimationView` is unavailable. Native player import is lazy and guarded; player import/animation failure also falls back. Reduce Motion uses a static logo and stationary loading segment. Backgrounding unmounts the player/stops the line; returning can replay the short logo only if startup is still pending. All timers/animations/listeners are cleaned up on exit.

Authentication/session handling, API requests, routes and customer screen behavior are unchanged.

## Verification

React Native Web with local intercepted session fixtures (no production writes):

- Captured distinct Lottie frames, then equal settled frames after playback: one-shot animation verified.
- Reduce Motion produced the static logo, no canvas player.
- Releasing a delayed session transitioned to login immediately; an immediate session reached login in about 1 second in the fixture test, without waiting for the 1.4-second animation.
- Light mint composition checked at 320×568, 390×844 and 430×932; title/loading control stay within bounds.
- Screenshots: `output/mobile-lottie-start.png`, `mobile-lottie-settled.png`, `mobile-lottie-reduced.png`, `mobile-launch-light-green.png`. The offline interactive `output/mobile-launch-preview.html` uses the same Lottie JSON/player and includes a replay button.
- The generated Android resource `splashscreen_background` resolves to `#f2f7ee`.

Full mobile `npm run check` passed after the final visual revision: ESLint, TypeScript, all 10 tests and Android/iOS exports. `git diff --check` passed. The final Android ARM64 development APK built successfully after syncing the light background and single-color logo using `--no-clean` (2m28s incremental build). APK size: 97,202,240 bytes. APK Signature Scheme v2 verified; DEX contains both LottiePackage and LottieDrawable, and generated PackageList registers LottiePackage. The downloadable immutable copy is `output/winwin-back-lottie-2026-12-08.apk`.

ADB has no connected device. Browser canvas verification is not proof of native frame rate or the release-build OS splash transition. The updated native player requires installing the new Android development APK; refreshing an older APK alone cannot add its native view. iOS still needs a new native build on supported infrastructure.

For incremental splash resource sync on SDK 58, use `npx expo prebuild --no-clean --platform android --no-install`; `--no-clean` reuses generated native folders/build caches.

Final color check: all Lottie stroke colors match; PNG head and stem sample pixels are both RGBA `[183,233,97,255]`. Final mobile check passed with the PNG included in exported assets (10 tests, zero failures, Android/iOS bundles).
