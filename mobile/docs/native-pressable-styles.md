# Pressable style compatibility

The Android screenshot supplied on 2026-12-07 showed the draw bubble stacking its image and copy with no padding while the web preview used a padded row.

In the installed `react-native-css-interop` native runtime, inline styles pass through `collectInlineRules` and `applyRules` in `src/runtime/native/native-interop.ts`. Plain declarations are cloned with `{ ...declaration }`. A Pressable style callback has no enumerable style properties, so its layout declarations are lost before React Native Pressable can evaluate it. The web runtime follows a different path.

Keep Pressable `style` as an object or a static style array in this app. Track interaction with `onPressIn` / `onPressOut` and derive the style object from state. This preserves native layout and pressed feedback without relying on callback-style support in the interop layer.

Applied to the draw bubble and shared Button. A browser screenshot validates web behavior only; a successful native bundle validates compilation, not device rendering. No Android device was attached to adb during this fix.

Validation: mobile ESLint, TypeScript and 10 existing tests passed. Android export passed with `expo export --platform android --max-workers 1`. Full parallel export and the cold web preview were interrupted after resource contention; neither is reported as a completed rendering check.
