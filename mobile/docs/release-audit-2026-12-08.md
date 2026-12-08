# Kiểm định Release Candidate — Win-Win Back mobile

Ngày: 08/12/2026 (Asia/Bangkok). Baseline Git: **10369dd**. Trong quá trình audit không commit, push, deploy, publish hoặc đổi credentials/hạ tầng bên ngoài. Sau audit, theo yêu cầu riêng của người dùng, bản sửa và báo cáo đã được commit/push lên main tại **b1d9075**; không deploy hoặc phát hành ứng dụng.

## Release verdict: NO-GO cho phát hành chính thức Android + iOS

Đã hoàn tất vòng audit và sửa lỗi trong phạm vi công cụ hiện có. **Chưa đủ bằng chứng để tuyên bố production-ready.** Các lỗi triển khai có thể sửa an toàn đã được xử lý; vẫn cần ký production, kiểm thử bản native trên thiết bị và hoàn tất iOS/APNs sau khi Apple Developer được duyệt. APK release kiểm định hiện ký bằng debug key, không phải artifact để gửi store.

NO-GO là kết luận về điều kiện phát hành, không đồng nghĩa với việc lint/build thất bại. Không đánh đồng browser preview hoặc Hermes export với kiểm thử native.

## Phạm vi và bằng chứng

- Inventory: **62 module nguồn**, **95 hàm component trong 42 module**, gồm App và các component nội bộ. Đây là phạm vi source review, không phải 95 bài kiểm thử component độc lập.
- **16 screen component**: 15 màn hình khách hàng và Auth. Auth có 4 chế độ; Policy có 4 loại nội dung. Startup/configuration/session retry được rà soát tại App/LaunchScreen.
- Layout browser: 11 route × 320/390/430/768 px = **44 tổ hợp**, không page exception hoặc interactive control tràn viewport trong phép kiểm tra này. Ảnh và contact sheet được xem lại; không thay thế phép đo pixel trên native.
- Runtime fixture: lỗi/retry trên **10 màn hình**, **4 trạng thái rỗng**, malformed nested wallet, offline, timeout 25 giây, HTML 401, các drawer/form và luồng chi tiết dưới đây.
- Chỉ dùng fixture cục bộ cho dữ liệu và thao tác ghi. Không tạo đơn/rút tiền/claim/gửi email/push thực tới production trong audit này.
- Chưa có emulator/system image Android hoặc thiết bị USB sẵn dùng trong phiên. Windows không có Xcode/iOS Simulator. Không thay đổi cấu hình hệ thống ngoài dự án để che giới hạn này.

### Ma trận màn hình/luồng

| Màn hình/luồng | Bằng chứng thực thi | Giới hạn |
| --- | --- | --- |
| Startup/session/configuration | Source; initial session failure/retry; HTML 401 trở về đăng nhập; production config tests | Chưa đo cold start trên thiết bị |
| Đăng nhập | Login sai/đúng bằng fixture; Google button/logo hiện; timeout HTTP được cấu hình | Chưa chạy lại Google OAuth thật/native trong audit |
| Đăng ký/xác thực email | Validation; thành công; giữ feedback khi revalidate session; gửi lại xác thực bằng fixture | Không gửi email thật |
| Quên/đặt lại mật khẩu | Validation/success fixture; reset xong vẫn chuyển sang đăng ký được | Không kiểm tra delivery email/provider thật |
| Tổng quan | 4 viewport; lỗi/retry; tạo-link UI source; hiển thị giao dịch ví thật từ endpoint ví hiện có | Không tạo link mua sắm thực |
| Đơn hàng | 4 viewport; lọc status/ngày/search; reset; rỗng; lỗi/retry; pagination source | Dataset fixture không mô phỏng mọi số lượng production |
| Chi tiết đơn | 4 viewport; lỗi/retry; trạng thái không nhận biết có fallback trung tính; Back đúng đích | Chưa kiểm thử hardware Back/edge swipe |
| Bài viết | 4 viewport; rỗng; lỗi/retry; filter/sort/share/retry source | Không khởi tạo bài viết thực |
| Chi tiết link | 4 viewport; lỗi/retry; copy/external-link guards/source | External handoff chưa chạy trên thiết bị |
| Ví | 4 viewport; rỗng; lỗi/retry; dữ liệu nested sai được báo lỗi thay vì crash | Không thực hiện giao dịch tiền thực |
| Chi tiết giao dịch | Điều hướng từ giao dịch fixture, screenshot, Back về ví | Không chứng minh đối soát dữ liệu tài chính production |
| Rút tiền drawer | Mở/đóng; chọn/tìm ngân hàng; không có kết quả; số tiền không hợp lệ | Native confirmation/IME chưa chạy trên điện thoại |
| Chi tiết/bổ sung rút tiền | Notification → request UUID → form correction → Back về ví | Submit tiền/correction thực chưa được thực hiện |
| Tài khoản | 4 viewport; lỗi/retry; hủy bản nháp ngân hàng; password validation/success; double-tap chỉ một request; logout confirm/cancel | Google avatar/native settings cần kiểm tra thiết bị |
| Nhiệm vụ | 4 viewport; lỗi/retry; proof drawer validation; ảnh lớn được tối ưu và submit fixture | Native image picker/camera/permission không được chứng nhận bởi browser |
| Rút thăm | 4 viewport; lỗi/retry; timer, bounds, cleanup, reduced-motion source | Native drag, frame drops và app lifecycle chưa đo |
| Thông báo | 4 viewport; rỗng; lỗi/retry; unread/mark-read source; detail → related content | OS push lifecycle chưa chạy lại đầy đủ |
| Chi tiết thông báo | Đọc, related navigation và correction path bằng fixture; destination/account isolation tests | Background/terminated push cần thiết bị |
| Liên hệ | 4 viewport; source kiểm tra URL/error handling của 4 kênh | Là danh sách kênh, không có form gửi trong phiên bản hiện tại; không gửi tin tới ai |
| 4 chính sách/FAQ | Mở nội dung qua Account và Back; source đối chiếu payload/backend policy | Fixture chứng minh bố cục/điều hướng, không xác nhận pháp lý nội dung |
| Shared components/overlays | Source review; filter/select/calendar/bank/password/proof/withdrawal/confirm; pressed/loading/disabled/error states liên quan | TalkBack/VoiceOver, focus native, Dynamic Type/IME/insets chưa kiểm thử thực |

## Issues & improvements

**21 vấn đề:** P0: **0 được phát hiện trong phạm vi kiểm chứng**; P1: **5**; P2: **13**; P3: **3**. **20 đã sửa**, **1 P2 dependency/toolchain còn lại**. Không coi thiếu kiểm thử thiết bị/signing là bằng chứng không có lỗi.

| ID | Mức | Vấn đề / bản sửa | Bằng chứng |
| --- | --- | --- | --- |
| RC-01 | P1 | “Giao dịch gần đây” lấy lại đơn hàng. Dùng endpoint ví hiện có và TransactionRow chung, mở chi tiết giao dịch đúng loại. | Browser fixture có transaction note; list/detail flow |
| RC-02 | P2 | HTML error/401 mất HTTP status và có thể bỏ qua sign-out. Xử lý 401 trước decode; decoder giữ status và từ chối JSON envelope không hợp lệ. | 3 regression tests; non-JSON 401 runtime |
| RC-03 | P2 | Reset xong bị khóa mode login. Chỉ đánh dấu token đã dùng, giữ các mode auth hiện có. | Reset → login → register runtime |
| RC-04 | P2 | Mở lại bank editor còn bản nháp đã hủy. Khởi tạo từ tài khoản đã lưu khi mở. | Edit/cancel/reopen runtime |
| RC-05 | P2 | Header fixed-height và brand không co có thể đẩy action ra ngoài khi chữ lớn. Cho phép chiều cao/wrapping, giữ chỗ cho hai action. | Narrow viewport; source; font scaling native vẫn chưa xác minh |
| RC-06 | P2 | Browser preview gọi SecureStore native để lấy cookie. Web dùng credentialed fetch; native giữ cookie/origin như cũ. | 44 layout checks và fixture flows |
| RC-07 | P1 | Remote release profile không khai báo endpoint; thiếu Firebase file có thể bị bỏ qua. Khai báo HTTPS backend hiện có, fail sớm Android production thiếu file. | 2 release-config tests; production prebuild |
| RC-08 | P2 | HTTP auth không có timeout rõ ràng. Dùng timeout hỗ trợ sẵn 25 giây. | Typecheck và auth fixture flows; không đổi cơ chế auth |
| RC-09 | P2 | Order status lạ dereference metadata undefined. Có fallback trung tính, không giả định đã hoàn tiền. | Source và validation regression scope |
| RC-10 | P2 | Password change chỉ khóa bằng React state bất đồng bộ. Thêm in-flight ref. | Hai click cùng lượt chỉ tạo 1 request fixture |
| RC-11 | P3 | Một số target compact quá thấp. Bổ sung hit slop/tab/pager/button/link; compact input tối thiểu 48px. | Source và drawer/form regression; dense calendar/native hit testing vẫn cần thiết bị |
| RC-12 | P3 | NaN/Infinity/Invalid Date lộ ra UI. Formatter trả em dash cho giá trị không hợp lệ. | Source; malformed resource tests |
| RC-13 | P1 | Nút Back dùng navigate trong React Navigation 7 làm chồng màn hình. Dùng popTo cùng đích cũ. | Trước sửa Back lịch sử trở lại Policy; sau sửa policy/transaction/withdrawal flows đúng |
| RC-14 | P1 | Build release Windows lỗi đường dẫn C++ Reanimated/Ninja. Mở rộng script shorten staging path cho các native project liên quan. | Android release compile/R8/packaging thành công |
| RC-15 | P2 | JSON object thiếu/null nested có thể đi thẳng vào renderer. Guard các trường được dereference theo contract hiện có, không sửa/coerce số dư hoặc loại bỏ dòng lỗi. | 3 regression tests; malformed wallet → error → retry |
| RC-16 | P2 | Async setup push có thể thêm listener sau cleanup khi effect được chạy lại. Thêm cờ disposed theo effect trước setup/sync callback. | Source review; lint/typecheck; native lifecycle chưa chạy lại |
| RC-17 | P2 | Một số badge text thiếu contrast. Chỉnh shade trong cùng palette, không thay brand direction. | Đo sRGB, ví dụ pending 3,69→4,96; confirmed 3,36→4,91; unread 4,40→5,15 |
| RC-18 | P2 | Release manifest mang SYSTEM_ALERT_WINDOW từ dev tooling dù app không cần vẽ ngoài ứng dụng. Block trong production profile, giữ dev profile. | Manifest APK release không còn quyền này; không có CAMERA/RECORD_AUDIO |
| RC-19 | P2 | Expo → fingerprint → minimatch 10.2.6 có 3 audit entries moderate / 2 advisory. | Còn mở: không force downgrade Expo hoặc override major không được chứng minh tương thích |
| RC-20 | P3 | SVG Google gửi accessible=false tới DOM, gây dev warning. Giữ native prop, dùng aria-hidden cho web. | Google button hiện; zero non-boolean SVG warning trong auth fixture check |
| RC-21 | P1 | Revalidate session sau signup tháo AuthScreen và làm mất thông báo xác thực. Chỉ thay màn hình ở lần kiểm tra phiên đầu; giữ form khi anonymous session được revalidate. | Registration success + resend; initial session failure/retry; không tắt lint rule |

Dependency references: [glob amplification advisory](https://github.com/advisories/GHSA-g3hv-75wg-m249), [escape semantics advisory](https://github.com/advisories/GHSA-c859-jr93-m5j4). Npm audit: 0 high/critical, 3 moderate entries; không diễn giải thành 3 lỗ hổng độc lập hoặc chứng nhận bảo mật runtime.

## Verification results

| Kiểm tra | Kết quả / phạm vi |
| --- | --- |
| Mobile lint | Pass, không bỏ qua hoặc vô hiệu hóa rule để qua kiểm tra |
| Mobile TypeScript | Pass |
| Mobile unit/regression | 20/20 pass: decoder, resource shapes, release config, cache/race/cancel, notification destinations/recipient/token validation |
| Backend mobile boundary/gateway unit | 12/12 pass, fake transport, không gửi push thật |
| Dependency compatibility | expo install --check: up to date cho SDK đang dùng |
| Android release | assembleRelease ARM64, R8 và packaging pass; APK 1.0.1/code 2; chữ ký debug được xác nhận; manifest không debuggable/overlay permission |
| iOS | Hermes export pass, khoảng 6,6 MB. Không phải Xcode archive/signing/device test |
| UI/browser | 44 route/viewport checks; 10 error/retry; 4 empty; các form và related navigation như matrix; screenshots dưới output/release-audit |
| Network | Offline retry, timeout 25 giây/retry và non-JSON 401 về login pass bằng fixture |
| Security scan | Targeted scan 66 mobile/shared source/config files không thấy private-key block, Google client secret literal hoặc credential-bearing database URL; không phải pentest/history scan |
| Performance thực đo | Ảnh fixture 18.785.777 byte → 1.487.005 byte, 1 request, chỉ tới fixture. Đây là xác minh optimizer hiện có, không phải cải thiện mới được quy cho audit |
| Startup/FPS/RAM | Chưa đo trên native hardware; không dùng thời gian build/browser dev để suy ra các chỉ số này |

Upstream warnings còn thấy: ImageBackground/React Native/Gradle API deprecations trong dependency/generated code. Build toolchain hiện tại pass; không tắt warning hoặc chỉnh dependency nội bộ chỉ để che chúng. Kiểm tra tương thích trước lần nâng SDK/Gradle tiếp theo.

## Fresh-eyes / regression review

Đã đối chiếu docs refinement trước đó, Git baseline và các captures hiện tại. Giữ nền đăng nhập, Arimo, nhận diện Win-Win Back, button lime có chiều sâu, dock cũ, record list compact, drawer và bong bóng có thể đóng/di chuyển. Không thêm WebView/landing page, animation trang trí, dependency hoặc tính năng mới.

Các thay đổi navigation là sửa cách thực thi Back để đi tới cùng đích đã có; không thiết kế lại navigation/user flow. Logic số dư, đối soát, rút tiền, thưởng, API contract, schema và cơ chế xác thực backend không thay đổi. Native cookie/SecureStore được giữ nguyên. Hai file admin article editor đang sửa riêng và mobile/.claude được giữ nguyên.

Chưa xác minh trên điện thoại: keyboard/IME, safe-area thật, hardware/gesture Back, font scaling/VoiceOver/TalkBack, reduced-motion thực tế, push allow/deny/channel/app toggle, background/cold start, chuyển tài khoản, logout và avatar/provider thật. Việc người dùng đã xác nhận một push trước audit không thay thế ma trận lifecycle này. Dark mode không được bật bởi app hiện tại; không tự thêm theme mới.

## Release checklist còn lại

- [ ] Android device QA trên bản release: các luồng trên, keyboard/insets, font scaling, accessibility, scroll/drag và startup/FPS/RAM thực.
- [ ] E2E nghiệp vụ trên môi trường/tài khoản sandbox được quản lý: tạo link, đơn hàng/hoàn tiền, yêu cầu rút/correction, claim/proof và lỗi network trong thao tác ghi. Audit fixture không chứng minh tiền đã xử lý đúng trên backend production.
- [ ] Chạy lại Google OAuth và push permission/lifecycle trên Android release; kiểm tra account switch/logout/notification tap và cài đè giữ dữ liệu.
- [ ] Production Android signing/AAB và store metadata/privacy declarations; không gửi APK debug-signed của audit lên store.
- [ ] Khi Apple Developer được duyệt: signing/APNs, native iOS archive và iPhone QA. Việc hoãn Apple theo yêu cầu trước đó được bảo toàn; không tạo/đổi credentials.
- [ ] Đánh giá bản vá minimatch/fingerprint/Expo tương thích và chạy lại gates; không dùng npm audit fix --force để hạ SDK.
- [ ] Xác nhận production environment/Google redirect/provider và quyết định vận hành crash reporting/analytics nếu cần. Không tự cài SDK theo dõi mới.
- [ ] Chủ dự án xem diff/báo cáo rồi quyết định bước phát hành riêng. Audit không cấp quyền tự publish.

## Change summary

| Nhóm file | Lý do |
| --- | --- |
| App.tsx, screens/AuthScreen.tsx, auth.ts | Giữ feedback auth khi session revalidate; reset-mode recovery; timeout HTTP |
| api.ts, api-response.ts, resource-response.ts | Phân biệt HTTP/network/JSON; native/web transport; chặn data lỗi trước renderer |
| TransactionRow.tsx, OverviewScreen.tsx, WalletScreen.tsx | Dùng giao dịch ví đúng loại và dùng chung hàng hiển thị hiện có |
| AccountScreen.tsx | Hủy draft đúng trạng thái; khóa password change đồng bộ |
| Orders/Link/Wallet/Support/Notifications screens | Back stack đúng đích cũ, fallback status, contrast |
| Header.tsx, ui.tsx, Filters.tsx, FilterDrawer.tsx, LuckyDrawBubble.tsx, GoogleIcon.tsx, config.ts | Narrow/font layout, target compact, contrast/formatting và web SVG hygiene |
| PushNotifications.tsx | Async effect cleanup guard |
| app.config.ts, eas.json, scripts/android-short-paths.gradle | Release endpoint/Firebase guard, bỏ production overlay permission, build Windows |
| tests/api-response.test.ts, release-config.test.ts, resource-response.test.ts | Regression cho lỗi proxy/JSON, missing Firebase, malformed nested data và backward-compatible response fields |

Bằng chứng chi tiết: output/release-audit gồm source inventory, targeted secret scan, CLI logs, screenshots/contact sheet, build logs, iOS export và metadata/hash của artifact. Các file fixture chỉ phục vụ QA cục bộ và không được import vào app.

## Đối chiếu hoàn tất audit

Đã đối chiếu lại 65 hash nguồn trong artifact-metadata.json với working tree sau push: không có sai lệch. Lint, TypeScript và 20/20 mobile tests được chạy lại trước commit và đều pass. Backend boundary log ghi nhận 12/12 pass. Các log layout, form, lỗi/retry, auth/detail, timeout và tối ưu ảnh đã được đối chiếu lại với các kết quả trong báo cáo; contact sheet được xem lại lần cuối.

APK kiểm định: 35.692.190 byte; SHA-256 `30d983a7492a5ca6a6368491da6d36b7317ad09e89ea5f4d38441708ad624e48`, đã kiểm tra khớp metadata. Artifact này ký debug; không dùng để gửi store.

Các phase 1–8 được bao phủ bởi inventory, ma trận, ledger và verification ở trên; phase 9 và vòng sửa/kiểm tra lại được ghi trong 21 issue cùng bằng chứng hồi quy. Fresh-eyes review, tiêu chí hoàn tất trong phạm vi khả thi và báo cáo cuối nằm trong tài liệu này. Những kiểm tra native/provider/signing chưa thực hiện được ghi rõ là chưa kiểm chứng và giữ verdict NO-GO; hoàn tất audit không đồng nghĩa hoàn tất checklist phát hành.
