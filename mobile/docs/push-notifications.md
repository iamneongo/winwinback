# Push notifications

## Implemented behavior

- `Tài khoản → Thông báo trên điện thoại → Nhận thông báo` controls this installation only. Email and the in-app inbox remain independent.
- The first signed-in launch offers opt-in once the backend is configured. Android creates the `updates` channel before requesting OS permission. Denied permanent permission offers a link to system Settings.
- Foreground/resume rechecks permission and synchronizes the device. Opt-out is persisted locally for retry if a network failure interrupts it. The switch reports success only after the server accepts the change.
- Expo tokens are bound to an installation secret, user and live Better Auth session. Session deletion cascades device/delivery deletion. A shared installation detaches the previous account before registering the next.
- Notifications show the recipient's actual inbox title/body (bounded Unicode previews). Navigation data contains only recipient/notification IDs; tapping fetches authenticated detail. Foreign-account payloads and external destinations are ignored.
- Android has a separate white/transparent small notification mark and an inset, single-color brand logo for the large icon. Regenerate with `node scripts/create-notification-icons.mjs` from the repository root. Icon configuration changes require a rebuilt APK.
- Old native builds/Expo Go do not import unavailable native modules; they display an update instruction. Web preview does not ask for browser notification permission.

## Deployment and current status

### iOS setup — 2026-12-09

Apple Developer membership is active: team `CGX8JUD58P` (Individual). App Store Connect Admin invitations do not grant Developer Program signing access on an Individual team. The owner session was used for setup.

The user approved creating the APNs key and storing it in Expo. Apple key `3N7239D65C` (`WinWinBack Expo APNs`) has only APNs service access, Team Scoped / Sandbox & Production. EAS credentials confirmed that this key is assigned to `@neongo/winwin-back`, bundle `vn.winwinback.app`. This verifies credential storage, not iPhone delivery.

The main App ID and `vn.winwinback.app.ShareExtension` are registered; both use `group.vn.winwinback.app`. Main capabilities include Push Notifications and Sign in with Apple. Production builds explicitly use store distribution, disable the development client, generate Android AAB and target physical iOS devices. The app requests iOS alert/sound/badge permission only after opt-in.

Apple Distribution certificate `KHF9RA93XN` was created with separate user approval, expires 2027-12-09. Its public certificate matches the locally generated private key. Apple Sign In key `PVKCY883U9` is restricted to the main App ID; its configuration is saved in the backend environment. Native Apple login and short-lived ES256 client-secret code have been added; backend deployment and native acceptance are still required.

Private keys, certificate bundles and passwords are outside the checkout under the Windows user's `.winwinback/credentials` directory with restricted directory ACLs. Never commit or attach these files.

Both App Store provisioning profiles are installed on EAS and iOS 1.0.1/build 2 is signed successfully. Still required: finish external TestFlight approval, install on iPhone, verify an iOS Expo token and real-device foreground/background/cold-start push, denied/system-revoked permission, opt-out, logout/account-switch and notification taps. No iOS delivery has been claimed.

EAS project: `@neongo/winwin-back`, ID `1153d77f-810d-480c-b70c-d1bcb18a939a`.

Use Google/Firebase account **iamneongo@gmail.com** consistently. Its existing push project is `hello-tho-worker-push`; Win-Win Back now has a separate project under that same account, without modifying Hello Tho. Creation was verified on 2026-12-08: [Win-Win Back Firebase](https://console.firebase.google.com/u/2/project/win-win-back-906e0/overview), project ID `win-win-back-906e0`, Spark/no-cost plan. Android app `vn.winwinback.app` is registered and its matching `google-services.json` is installed locally (ignored by git).

The dedicated sender is `winwin-back-expo-push@win-win-back-906e0.iam.gserviceaccount.com`, with only **Firebase Cloud Messaging API Admin**. Its JSON key was uploaded and assigned to `vn.winwinback.app` in Expo `@neongo/winwin-back`. The key remains outside the repository. Direct FCM `validate_only` verification returned HTTP 200 on 2026-12-08, confirming authentication and sender permission without delivering a notification. This does not prove real-device arrival.

**Both Android and iOS are required** (user reconfirmed on 2026-12-08). Firebase/FCM is the Android transport; Expo uses APNs for iOS, which does not require adding an iOS app to Firebase. Use the same Expo project and email for management. The user explicitly deferred Apple/APNs/signing setup while their Apple Developer application is awaiting approval. Keep iOS permission/toggle/tap code in place; do not claim an installable iOS build or verified iOS device delivery until signing credentials and device testing are complete.

On 2026-12-08 the user explicitly approved registering `vn.winwinback.app`, creating an FCM-only service account/key under the new Firebase project, and storing that key in Expo `@neongo/winwin-back`. Do not ask for the same approval again. Do not use the broad Firebase Admin SDK service-account credential in place of this limited sender account.

1. Android: create/connect the intended Firebase project, register package `vn.winwinback.app`, download its `google-services.json` to `mobile/google-services.json` (ignored by git). Alternatively set `GOOGLE_SERVICES_JSON` to an EAS file environment variable. Upload an FCM v1 service-account credential to this EAS project. Grant only the Firebase Cloud Messaging API role needed to send messages; never embed the private credential in the app/repository.
2. iOS: configure Apple APNs credentials for `vn.winwinback.app` in EAS. Build/sign on macOS or EAS; Windows does not verify an iOS binary.
3. Run `npm run db:migrate-mobile-push` with the deployment database environment. This adds two tables without modifying account/inbox data. The migration was applied to the database configured in local `.env.local` on 2026-12-08.
4. Deploy the backend changes after credentials and builds are ready. Push is available by default for this configured project; every installation still requires explicit user opt-in. `MOBILE_PUSH_ENABLED=false` is the global kill switch; new environments using `.env.example` start disabled until their credentials are configured. Optionally set server-only `EXPO_ACCESS_TOKEN` when Expo enhanced push security is enabled. Keep it out of `EXPO_PUBLIC_*`.
5. The existing long-lived Docker server starts an automatic one-minute worker through `src/instrumentation.ts` unless globally disabled. A database advisory lock coordinates replicas. It recovers missed work and checks provider receipts after 15 minutes; queue state survives restarts. `GET /api/cron/push-notifications` with `x-cron-secret: CRON_SECRET` remains available for manual processing or an external scheduler. If deployment moves to serverless, replace the in-process timer with that external scheduler. No desktop chat automation is used as a production worker.
6. Rebuild/install the native client. On this Windows workspace use `npx expo prebuild --no-clean --platform android --no-install` to retain existing native build caches. Metro refresh/Expo Go cannot add the native dependencies or Firebase resources to the old APK.

Backend commits `74f48c0` and `5061fc1` were deployed through GitHub Actions/Dokploy on 2026-12-08. The initial worker check returned 503; the follow-up added shared additive storage bootstrap, a single database connection and transaction-scoped advisory locking, plus safe error-code/stage logging. Both the standalone artifact and the deployed `https://winwinback.com/api/cron/push-notifications` subsequently returned HTTP 200 with `{enabled:true,processed:0}` using the existing cron secret. Public requests remain unauthorized. No production credentials were printed or changed.

Android ARM64 development APK: `output/winwin-back-push-2026-12-08.apk` (96,461,470 bytes). Its v2 signature was verified and matches the previous APK, so it can be installed over that build. DEX inspection confirmed ExpoCrypto and ExpoPushTokenManager; the merged Android manifest contains POST_NOTIFICATIONS and ExpoFirebaseMessagingService. Firebase resource generation matched `win-win-back-906e0`. This is a development build requiring Metro, not a Play Store release.

Current review sessions (ephemeral): Expo `https://c-neongo-i3v361-mxe6p3pl92pm9jkn.on.expo.app`, APK installer `https://means-photographers-homeland-glow.trycloudflare.com`, QR `output/expo-push-review-2026-12-08.png`. Expo was restarted with a cleared cache. Regenerate these links/QR after a tunnel restart.

## Delivery limits

The inbox is durable; push is a best-effort signal. Provider/network failures retry with bounded exponential backoff for at most 24 hours. Re-enabling skips historical notifications. Invalid credentials and oversize messages fail terminally; `DeviceNotRegistered` disables only the exact token snapshot, never a newly rotated token. An interrupted send can be delivered twice because Expo does not provide an idempotency key. Android force-stop, disabled channels, battery restrictions, and offline devices can delay or suppress OS delivery.

## Checks

- Root `npm run test:mobile` tests the API boundary, gateway payload, tickets/receipts, malformed results and retries with a fake transport. It never sends a real push.
- Mobile `npm run check` includes recipient/tap validation and token/key validation plus native bundle exports.
- `npm run test:mobile:storage` runs the actual outbox SQL against connection-local TEMP tables inside a rolled-back transaction. It verifies opt-out, re-opt-in, shared-device account changes, session expiry and deduplication without reading/writing customer rows.
- 2026-12-08: root lint/typecheck/production build passed; 10 root mobile/gateway tests, 12 mobile tests, 3 PostgreSQL storage/locking tests, 4 HTTP boundary tests and an authenticated HTTP account/device isolation test passed. The authenticated test created only its own temporary fixtures, sent no email/push, and removed its users/sessions/notifications in `finally`. Android/iOS JavaScript exports, Android native prebuild and the new signed Android APK build succeeded. iOS configuration introspection confirmed the APNs entitlement; signing/device tests remain deferred.
- Physical acceptance still required after credentials/deployment: fresh permission allow/deny, app toggle on/off, revocation in system Settings, foreground/background/closed-app tap, account switch, logout, token refresh and offline retry. No real phone delivery has been claimed before that check.

References: [Expo setup](https://docs.expo.dev/push-notifications/push-notifications-setup/), [SDK 58 notifications](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/), [sender receipts](https://docs.expo.dev/push-notifications/sending-notifications/).

## Follow-up: notification content and Android branding

On 2026-12-08 the user confirmed receiving the production self-test on Android for the requested account. This verifies that device registration, FCM credentials and Expo delivery work for that device. Other lifecycle cases and iOS still need physical acceptance.

The server now sends the real inbox title and body, bounded to 100/500 Unicode code points to keep payloads below 4KB. The separate native notification small/large icons use the approved single-color mark with safe insets. A rebuilt APK is needed for these resources; older installations will still display their old icon.

### Android icon safe-area correction (1.0.1 / code 2)

The launcher previously reused a full-bleed rounded-square bitmap as its adaptive foreground, which Android cropped/zoomed. It now uses a transparent, centered 48dp mark on a 108dp foreground and a separate navy background; legacy/installer and notification variants are generated from the same single-color arrow. The generation script also produces the monochrome themed icon. A pixel check found zero visible pixels outside the central 66dp safe circle; circle, rounded-square and squircle mask previews are in output/android-icon-mask-preview.png. The correction requires installing the 1.0.1 APK over the previous native build.
