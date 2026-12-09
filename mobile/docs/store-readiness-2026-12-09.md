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
- Android replacement 1.0.1/code 4: [build](https://expo.dev/accounts/neongo/projects/winwin-back/builds/a89ab0c7-796c-4e03-94ec-b15b25addcf4). Check live status before distribution.
- Native Apple sign-in code uses the official iOS button, a random hashed nonce, backend identity-token verification through Better Auth, and short-lived ES256 client secrets generated on access. Backend environment configured; source changes not yet deployed.
- Root lint/typecheck and Node 24 production build passed. Nineteen backend regression tests (including seven signing/grant/deletion/redirect cases), four isolated PostgreSQL storage tests, mobile lint/typecheck and 29 mobile tests passed. Both Hermes exports passed. No real Apple auth, push or financial transfer is claimed by these tests.
- Account-deletion UI/API, email OTP, pending-obligation checks, encrypted supporting-record archive, Apple revocation and closed-account guards are implemented. Additive schema and auth provider/account uniqueness preflight were applied inside the production application container; no customer accounts or financial records were deleted.
- A separate zero-balance customer account was provisioned for review. Production email/password login and immediate sign-out were verified; credentials remain outside git.
- Apple processed build 2 to **Ready to Submit**. Beta description, contact details, support/privacy URLs and the verified demo login were saved through the owner's App Store Connect session (Saved confirmed). An external tester is assigned to the iPhone group; a build still needs beta review before installation.
- Local `.env.local` points to Neon development storage; production uses private-network Dokploy PostgreSQL. Do not assume a local migration reaches production. One-off production maintenance was explicitly disabled for scheduled execution and removed after its successful manual run.
- Next.js patched to 16.5.1; CLI-only shadcn moved to development dependencies. The production audit reports no high/critical findings; four moderate entries remain in Drizzle Kit's development-tool dependency chain.

## Release gates

| Gate | Evidence still needed |
| --- | --- |
| iOS push | Install signed build on iPhone; allow/deny permission; foreground/background/terminated tap; toggle off; revoke in Settings; logout/account switch; no wrong-account notification |
| Apple login | Deploy backend changes, then test first consent with hidden email, repeat sign-in, cancel/error, existing-email linking and revoked authorization on real iPhone |
| Account deletion | Deploy the checked implementation and verify HTTP/UI behavior. Real Apple revocation and native OTP/deletion acceptance remain. Better Auth deleteUser stays disabled; never hard-delete users and cascade the ledger |
| Retention | Separate personal profile data from legally required records. Determine which actual records are accounting documents and their retention clock. Five/ten-year statutory minima do not justify retaining all customer data indiscriminately |
| TestFlight | First external-beta submission and Apple approval. Build 2 is Ready to Submit and beta information is saved. Developer-role upload key remains unchanged; owner UI was used for metadata |
| Google Play | Draft has package availability verified; app creation declarations remain unaccepted. Complete account deletion/policy checks before certifying compliance |
| Store listing | Verified screenshots from signed native build, support/privacy/deletion URLs, age/content rating, Data safety/App Privacy, countries and review access |
| Prize feature | Review official promotional draw rules, eligibility, local requirements and platform non-sponsorship disclosure before submission |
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

## References

- [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [Apple account deletion](https://developer.apple.com/support/offering-account-deletion-in-your-app/)
- [Google Play deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en)
- [Apple TestFlight](https://developer.apple.com/testflight/)
- [Accounting law, official gazette](https://congbao.chinhphu.vn/tai-ve-van-ban-so-25-vbhn-vpqh-44457-55466)

Secrets and signing material remain outside the repository. Do not attach private keys, passwords or credentials.json to reviews.
