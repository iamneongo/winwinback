# Store preparation — 2026-12-09

Status: **not yet approved for public release**. Successful compilation and credential setup do not establish real-device behavior or policy compliance.

## Completed

- Apple Developer Individual membership active, team `CGX8JUD58P`.
- App Store Connect app record: `6844854304`, Win-Win Back, Vietnamese, bundle `vn.winwinback.app`, SKU `winwinback-ios`.
- Main App ID and ShareExtension App ID registered; both assigned `group.vn.winwinback.app`.
- APNs key assigned to the matching EAS project and main bundle. Sandbox and Production supported.
- Distribution certificate and separate App Store profiles uploaded to EAS for both targets. Main signed profile has production APNs, app group and Apple Sign In entitlements. Certificate/private-key match verified locally.
- App Store Connect API access approved after the owner accepted Apple's API conditions. A separate Developer-role upload key was created; it has no Admin/Finance role.
- Android production keystore created on EAS. Matching Firebase configuration stored as a secret file variable in the production environment.
- EAS production explicitly produces store builds; Android submission defaults to an internal draft.
- iOS production 1.0.1/build 1 built successfully: [EAS build](https://expo.dev/accounts/neongo/projects/winwin-back/builds/6c2c375f-4c59-4f87-919a-97e2204c83d4).
- Android production 1.0.1/code 3 built successfully. It predates the account-deletion UI; use the replacement build below for final testing.
- iOS 1.0.1/build 2 built successfully and EAS Submit accepted the upload job: [build](https://expo.dev/accounts/neongo/projects/winwin-back/builds/ba2aaa7c-ee39-45cd-80b9-3888301b180e), [submission](https://expo.dev/accounts/neongo/projects/winwin-back/submissions/52aaeb48-b8a5-488a-8e0e-6713b231a9a2). Apple processing and external-beta approval are separate steps.
- Android replacement 1.0.1/code 4 completed successfully: [build](https://expo.dev/accounts/neongo/projects/winwin-back/builds/a89ab0c7-796c-4e03-94ec-b15b25addcf4). The AAB has not been uploaded to Play Console.
- Native Apple sign-in code uses the official iOS button, a random hashed nonce, backend identity-token verification through Better Auth, and short-lived ES256 client secrets generated on access. Backend commit `8125913` deployed successfully; running-container revision, P-256 key and retention-key size verified without exposing secrets.
- Root lint/typecheck and Node 24 production build passed. Nineteen backend regression tests (including seven signing/grant/deletion/redirect cases), four isolated PostgreSQL storage tests, mobile lint/typecheck and 29 mobile tests passed. Both Hermes exports passed. No real Apple auth, push or financial transfer is claimed by these tests.
- Account-deletion UI/API, email OTP, pending-obligation checks, encrypted supporting-record archive, Apple revocation and closed-account guards are implemented. Additive schema and auth provider/account uniqueness preflight were applied inside the production application container; no customer accounts or financial records were deleted.
- A separate zero-balance customer account was provisioned for review. Production email/password login and immediate sign-out were verified; credentials remain outside git.
- Build 2 was submitted to Apple Beta Review and is **Waiting for Review**, assigned to the external iPhone group (one tester, one build). Beta description, contact details, privacy/support URLs and verified demo credentials are saved. Automatic tester notification is off; do not claim that an installable invitation was delivered yet.
- Production HTTP checks confirmed Google/Apple configuration, the demo account's own enabled deletion status, the public deletion page and rejection of an untrusted-origin write. No confirmation email was sent and no account was deleted. Browser login returned to the requested deletion page; DOM width checks at 320/390/430px found no horizontal overflow. The review session was signed out afterwards. Native drawer/device acceptance remains separate.
- The existing exact sending address was registered with Apple Private Email Relay (one address, zero broad domains). Its Resend DKIM DNS record exists; the envelope-sender subdomain has SPF. Actual delivery to an Apple hidden address still requires a real Apple-login test.
- Local `.env.local` points to Neon development storage; production uses private-network Dokploy PostgreSQL. Do not assume a local migration reaches production. One-off production maintenance was explicitly disabled for scheduled execution and removed after its successful manual run.
- Next.js patched to 16.5.1; CLI-only shadcn moved to development dependencies. The production audit reports no high/critical findings; four moderate entries remain in Drizzle Kit's development-tool dependency chain.

## Release gates

| Gate | Evidence still needed |
| --- | --- |
| iOS push | Install signed build on iPhone; allow/deny permission; foreground/background/terminated tap; toggle off; revoke in Settings; logout/account switch; no wrong-account notification |
| Apple login | Test first consent with hidden email and relay delivery, repeat sign-in, cancel/error, existing-email linking and revoked authorization on real iPhone |
| Account deletion | Native OTP/deletion acceptance and real Apple revocation remain. Better Auth deleteUser stays disabled; never hard-delete users and cascade the ledger |
| Retention | Separate personal profile data from legally required records. Determine which actual records are accounting documents and their retention clock. Five/ten-year statutory minima do not justify retaining all customer data indiscriminately |
| TestFlight | Apple Beta Review approval and tester invitation. Build 2 is Waiting for Review. Developer-role upload key remains unchanged; owner UI was used for metadata/submission |
| Google Play | App `4972329914754690962` created after declarations were approved. Alpha targets all 178 countries/regions including Rest of World; `testerbie@googlegroups.com` saved. Data safety saved; store listing draft still lacks native screenshots. Internal code 5 is available to the selected account; Alpha has not been submitted |
| Store listing | Verified screenshots from signed native build, support/privacy/deletion URLs, age/content rating, Data safety/App Privacy, countries and review access |
| Prize feature | New periods use one winning ticket and a published admin-selected award schedule. One existing open legacy period remains and keeps all-ties payouts; do not claim every live promotion has fixed winner count. Country-specific eligibility and platform review remain separate |
| Financial acceptance | Sandbox end-to-end order, cashback, withdrawal/correction and ledger reconciliation; no production money movement in automated smoke checks |

## Data declaration draft (requires final review)

| Data | Existing use |
| --- | --- |
| Name, email, user ID, Google profile image | Account authentication and profile |
| Bank account/holder, withdrawal contact details | Withdrawal processing |
| Product links, orders, cashback and wallet transactions | Cashback attribution, balances and history |
| Mission proof images/links | User-submitted reward verification |
| Notification installation secret and push token | Per-device opt-in, delivery and account isolation |
| Support messages | Customer support |

No advertising/tracking declaration has been submitted. Recheck actual native SDK privacy manifests and all processors before completing store forms. Do not invent a no-collection claim.

## Closed testing and draw rules update

- Google privacy URL, customer reviewer access, no-ads, government/health/financial declarations, Shopping category, public support email and trader terms URL are saved. IARC is completed with cash-reward and purchase-related answers disclosed; ESRB is Adults Only, target age 18+. This is a content rating, not legal approval of the promotion.
- Data safety is completed and saved, pending Google review. It declares account details, financial info, photos, app activity and device IDs; user IDs and user-provided content can be shared for affiliate functionality. Search requests are declared ephemeral; push/device IDs are retained for opt-in delivery and account isolation. Google briefly displayed a deletion-URL warning; the URL independently returned HTTP 200 with the expected public page, and the completed preview lists it.
- User approved separate zero-balance credentials for 12tester; that customer account is provisioned and production login/sign-out verified. Credentials stay outside git. Do not send Play Console credentials. The default 12tester order is 299,000 VND and has not been submitted or paid; spending approval is still needed.
- Official rules are shared between native drawer, web dialog and `/the-le-ky-thuong`. The program is not restricted to Vietnam; actual retailers/banks, VND and applicable local requirements remain disclosed. Apple and Google are not sponsors.
- `winner_selection` is stored per period: existing rows default to `all_ties`; only new creation explicitly uses `single_ticket`. Exact matches take priority; otherwise absolute nearest distance; equal candidates use a uniform server `crypto.randomInt` tie-breaker. Exact payout remains 100%, nearest payout 20%; no tickets means full rollover. Existing periods/results are not rewritten.
- `award_at` is mandatory on new creation, at or after closing, with UTC+7 entry/display. New periods must open in the future. Published schedules lock once the period begins. Drawing before its award time is blocked. Settlement is still triggered by an admin, not an automatic scheduler; no live draw was executed during implementation.
- Additive migration applied to development and production; production reported 6 periods, 1 open legacy period and 1 unscheduled open period. The maintenance job was disabled for scheduled execution and removed after success. The existing “Long An” period closes at 20:00 UTC+7 on 10 December 2026; its schedule and legacy payouts were left untouched.
- Sixteen draw selection/funding/schedule/rules tests, targeted backend lint, root/mobile typechecks and mobile lint passed. Node 24 production build and Android/iOS Hermes exports passed. These are not device acceptance or Google approval. Store binaries code 4/iOS build 2 predate this rules change and need replacement builds.

## References

### Latest release evidence

- Functional commit `7a09f35765fe9080a55abe4d50abbd655fa1c79e` pushed and GitHub deployment run `48262295728` succeeded. Production authenticated read-only check exposes the legacy period's `all_ties` policy; the public full rules page is live. Review and 12tester demo sessions were signed out after verification.
- Android 1.0.1/code 5 [EAS build](https://expo.dev/accounts/neongo/projects/winwin-back/builds/f3198237-a101-4055-b25c-ff8afe479ce6) finished. AAB size 68,764,639 bytes; SHA256 `5ad09a6bcc5ea3b57c7f5636bcdab0034ffeb1e8897cfc33e87f4af8a250d017`; `jarsigner -verify` verified the archive (standard self-signed Android certificate-chain warning). Google accepted and optimized the AAB, target SDK 36, minimum API 24, estimated initial install 14.6 MB.
- Internal release **1.0.1 (5) - Kiểm thử nội bộ** is **Available to internal testers**. The saved list “Win-Win Back nội bộ” contains the owner's `nttantts@gmail.com` account. Install opt-in: https://play.google.com/apps/internaltest/4701388101424516243. Play temporarily shows `vn.winwinback.app (unreviewed)` until listing review. Internal testing does not start the 12-tester/14-day closed-test clock.
- iOS 1.0.1/build 3 [EAS build](https://expo.dev/accounts/neongo/projects/winwin-back/builds/ef3e879b-775b-4c6f-9121-551b1ff2931c) finished and [upload submission](https://expo.dev/accounts/neongo/projects/winwin-back/submissions/50e291a7-8c6e-4c03-9607-6dd10e6169ca) finished. ASC build `a083df9d-1361-4945-a004-2e050877a8ae` is VALID, internal state READY_FOR_BETA_TESTING, external READY_FOR_BETA_SUBMISSION. Apple UI disables selection for external review while build 2 is Waiting for Review; it permits one pending build per version. The old review was not cancelled and build 3 has not been sent to external review or announced to testers.
- Google app setup shows 11/12 complete. Vietnamese store name/short/full descriptions, 512px icon and 1024×500 feature graphic were saved as a draft. At least two actual native phone screenshots remain required; web-fixture screenshots were not substituted. Tablet/foldable/desktop/XR graphics were left blank.
- Alpha still has all 178 countries/regions and `testerbie@googlegroups.com`; no Alpha release or 12tester paid order has been submitted. Next: native device acceptance/screenshots, resolve the existing legacy promotion before claiming full fixed-winner compliance, complete listing, prepare Alpha from code 5, then Google review and 12tester order approval.

- [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [Apple account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/)
- [Google Play deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
- [Apple TestFlight](https://developer.apple.com/testflight/)
- [Accounting law, official gazette](https://congbao.chinhphu.vn/tai-ve-van-ban-so-25-vbhn-vpqh-44457-55466)

Secrets and signing material remain outside the repository. Do not attach private keys, passwords or credentials.json to reviews.
