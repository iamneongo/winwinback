# Win-Win Back — ứng dụng khách hàng

React Native, Expo SDK 58, TypeScript strict và NativeWind 4. App native dành cho Android/iOS; backend vẫn là ứng dụng Next.js trong thư mục cha. Không có giao diện quản trị hoặc cổng cộng tác viên.

App chỉ chứa luồng khách hàng: chưa có phiên thì mở form đăng nhập, có phiên thì mở Tổng quan. Không đưa landing marketing, hero giới thiệu, khối quảng bá ba bước hoặc banner tiếp thị của web vào các màn hình app. Giữ hướng dẫn nghiệp vụ cần thiết và các chức năng tài khoản, tạo link, đơn hàng, ví.

## Chạy trên điện thoại

Backend cần được triển khai cùng các API mới và plugin Better Auth Expo. Dùng Node.js 24 trở lên như yêu cầu của repository.

Backend/app đã đồng bộ Better Auth và Expo plugin ở 1.7.29. Bản này bỏ khóa tài khoản theo `issuer` của 1.7.2. **Trước khi triển khai backend mới**, chạy preflight và migration account key theo [hướng dẫn nâng cấp Better Auth](https://better-auth.com/docs/guides/1-7-upgrade-guide):

```powershell
npm run db:migrate-auth-provider-key
# Preflight mặc định chỉ đọc. Trong cửa sổ cutover auth:
npm run db:migrate-auth-provider-key -- --apply
```

Script chặn nếu có account trùng provider/account ID, thay index trong transaction và giữ nguyên dữ liệu issuer. Ngày 03/12/2026, migration đã được áp dụng thành công trên database đang kết nối qua `DATABASE_URL`; preflight sau migration xác nhận `issuer` đã nullable. Các môi trường khác vẫn cần chạy preflight và migration trong lần cutover của chính môi trường đó. Khởi động lại các instance backend sau cutover. Không đưa code mới vào môi trường còn constraint issuer cũ, vì đăng ký mới sẽ thất bại.

```powershell
# Tại thư mục repository
npm ci
npm run dev

# Một terminal khác
cd mobile
npm ci
Copy-Item .env.example .env
# Sửa EXPO_PUBLIC_API_URL trong .env rồi khởi động:
npm start
```

`EXPO_PUBLIC_API_URL` mặc định trong file mẫu là backend cố định `https://winwinback.com`. Google dùng callback `https://winwinback.com/api/auth/callback/google`, không phụ thuộc URL tunnel Metro khi chạy Expo. Chỉ khi kiểm thử backend local mới dùng địa chỉ LAN của máy, không dùng `localhost` trên điện thoại thật; Android Emulator dùng `http://10.0.2.2:3000`. Cần khởi động lại Metro sau khi đổi biến môi trường. Không đặt khóa database, Better Auth secret hoặc API key trong app.

App lưu cookie bằng Expo SecureStore. Email/password dùng chung với web; cần xác thực email trước đăng nhập. Link xác thực email mở trên web, sau đó quay lại app đăng nhập. Đặt lại mật khẩu và Google OAuth dùng scheme `winwinback://`. Nút Google chỉ hiện khi backend có cấu hình provider. Kiểm chứng các callback bằng development build có scheme riêng; Expo Go chỉ dùng để xem nhanh các màn hình tương thích.

Google OAuth: lưu `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET` ở environment của backend, không đưa secret vào app. Trong OAuth client của Google Cloud, thêm `${BETTER_AUTH_URL}/api/auth/callback/google` vào **Authorized redirect URIs**. Khi đổi URL tunnel backend, phải cập nhật URI này. Kiểm thử OAuth bằng development build hoặc APK cài trực tiếp có scheme `winwinback://`; Expo Go không hỗ trợ kiểm thử OAuth theo hướng dẫn Expo. App chặn luồng Google trong Expo Go và giải thích cách dùng thay vì chờ vô hạn. Callback tương đối `/dashboard` được Better Auth chuyển thành deep link của bản cài. App tải lại trạng thái provider khi trở về foreground và kiểm tra phiên sau khi trình duyệt trả kết quả.

## Development build và bản cài thử

Build APK development trên Windows khi đã có Java 17 và Android SDK (đặt `ANDROID_HOME` hoặc `android/local.properties` trỏ tới SDK):

```powershell
cd mobile
npx expo prebuild --platform android --no-install
cd android
.\gradlew.bat :app:assembleDebug -I ../scripts/android-short-paths.gradle -PreactNativeArchitectures=arm64-v8a --max-workers=2 --console=plain
cd ..
npx expo start --dev-client --tunnel
```

APK ở `android/app/build/outputs/apk/debug/app-debug.apk`, dùng chữ ký debug và dành cho thiết bị Android ARM64. Cài APK rồi mở URL development build do Expo in ra; Google trả về scheme `winwinback://`. Bản development cần Metro đang chạy. Thư mục native được sinh lại bằng prebuild và không theo dõi trong Git.

Hoặc dùng EAS:

```powershell
cd mobile
npx eas-cli login
# Dùng tài khoản Expo của chủ dự án và liên kết project khi được hỏi
npx eas-cli build:configure
npx eas-cli build --profile development --platform android
npx expo start --dev-client

# APK phân phối nội bộ
npx eas-cli build --profile preview --platform android
# iOS cần tài khoản/chứng chỉ Apple và provisioning phù hợp
npx eas-cli build --profile production --platform ios
```

Trước khi build EAS, cấu hình `EXPO_PUBLIC_API_URL` trên môi trường EAS với HTTPS. Bản release chủ động hiển thị lỗi cấu hình nếu thiếu HTTPS hoặc địa chỉ backend. Xác nhận application ID `vn.winwinback.app` thuộc dự án trước khi phát hành. Repository có các profile EAS; chưa tạo project cloud, upload source, ký bản phát hành APK/IPA hoặc đưa lên store trong phiên triển khai này.

## Màn hình và nghiệp vụ

| Chức năng | Triển khai |
| --- | --- |
| Đăng nhập/đăng ký/xác thực email/quên mật khẩu | Better Auth + Expo SecureStore; Google khi backend bật |
| Tổng quan, tạo link, dán clipboard, chia sẻ, mua sắm | Native; mua qua `/go/<code>` để giữ tracking hiện tại |
| Đơn hàng và chi tiết | API phân trang, tìm kiếm, lọc trạng thái/sàn/khoảng ngày |
| Bài viết từ link sản phẩm | Trạng thái, tạo lại, chia sẻ có `ref`; trang đọc bài mở bằng trình duyệt |
| Ví, giao dịch, rút tiền, bổ sung thông tin | Dùng lại Server Actions và giao dịch ledger hiện có |
| Tài khoản, ngân hàng, đổi mật khẩu, tùy chọn email | Native, đồng bộ cùng tài khoản web |
| Nhiệm vụ và referral | Nhận thưởng; gửi link hoặc ảnh PNG/JPEG/WebP tối đa 2 MB |
| Rút thăm | Quỹ, countdown, vé cá nhân, kết quả gần đây |
| Thông báo | Phân trang, chưa đọc, đánh dấu đọc, xem chi tiết |
| Liên hệ và chính sách | Form native và nội dung từ backend |

Giao diện lấy màu, font Arimo, logo, ảnh và SVG từ web. `inlineRem: 16` giữ đơn vị Tailwind tương đương web. Hình ảnh nằm trong app để tải offline. Khi cập nhật asset trên web chạy `npm run sync:assets` trong `mobile` và kiểm tra lại app. Không dùng WebView làm shell ứng dụng.

## Kiểm tra

### Nhận chia sẻ từ Shopee / TikTok

Sau khi cài **bản build native mới**, chọn Chia sẻ → Win-Win Back trong Shopee/TikTok. App nhận text hoặc URL, tách link nền tảng được hỗ trợ rồi gọi API `create-link` hiện có trên Tổng quan. Không đọc clipboard để nhận share. Nếu chưa đăng nhập, nội dung được giữ chờ và xử lý sau đăng nhập; mỗi lượt share chỉ được nhận một lần. Link chờ lưu trong SecureStore để giữ qua việc Android đóng process khi OAuth; bản lưu quá 24 giờ không được khôi phục. App hoàn tất xóa trạng thái chờ trước khi gửi request, không tự gửi lại khi mạng lỗi để tránh xử lý trùng. Lỗi/link không đủ điều kiện dùng popup kết quả hiện có.

`expo-sharing` ~58.0.24 đăng ký Android `ACTION_SEND` cho `text/plain` và `text/uri-list`; iOS có extension `vn.winwinback.app.ShareExtension`, App Group `group.vn.winwinback.app` và tên hiển thị Win-Win Back. Không đăng ký nhận ảnh/video/tệp. Các bản cài cũ thiếu native module vẫn mở app được, nhưng chưa xuất hiện trong bảng chia sẻ. Expo Go và chỉ quét lại QR không bổ sung được phần native này.

iOS incoming share hiện được Expo đánh dấu **experimental**: extension chuyển về app chính thay vì xử lý toàn bộ trong extension. Cần kiểm thử trên iPhone sau khi Apple Developer/App Group/signing sẵn sàng; không coi config hoặc Hermes export là chứng nhận iOS hoạt động. Xem [tài liệu Expo Sharing](https://docs.expo.dev/versions/v58.0.0/sdk/sharing/).

Kiểm thử thiết bị: app đã tắt / đang background / đang mở; đã đăng nhập / chưa đăng nhập; link ngắn Shopee/TikTok có mô tả; share hai lần cùng sản phẩm; share khi request trước chưa xong; link sai và mất mạng. Android có thể kiểm tra intent cục bộ bằng:

```powershell
adb shell am start -a android.intent.action.SEND -t text/plain --es android.intent.extra.TEXT 'https://s.shopee.vn/REPLACE_WITH_REAL_PRODUCT' -n vn.winwinback.app/.MainActivity
```

Lệnh trên chỉ kiểm tra nhận intent nếu chưa thay bằng link sản phẩm thật; không tự chứng minh quy trình affiliate thành công. iOS cần kiểm tra thêm tên/icon của extension trong More, app đã tắt và quay lại sau đăng nhập. Không tự tạo App Group hoặc đổi credentials bên ngoài dự án.

```powershell
# Repository
npm run test:mobile
npm run lint
npm run typecheck
npm run build

# HTTP smoke test không đăng nhập, không ghi database
# Chạy backend ở cổng 3101: npx next dev --port 3101
npm run test:mobile:http

# Trong mobile
npm run lint
npm run typecheck
npx expo-doctor
npx expo export --platform android --platform ios
```

API JSON dùng phiên hiện tại, luôn lọc theo user trên server và trả 401 thay vì redirect HTML. Mutations chỉ chấp nhận app origin hoặc web origin được cấu hình; không hỗ trợ credentialed CORS cho website khác. Payload được đọc theo stream có giới hạn; ảnh kiểm tra magic bytes bằng quy tắc trên web. App không tự retry mutation; khi timeout, người dùng được yêu cầu kiểm tra dữ liệu trước khi gửi lại. Số dư luôn do server kiểm tra trong transaction.

## Đối chiếu giao diện trước phát hành

Chưa có ảnh native từ thiết bị/emulator để xác nhận mức giống 100%. Việc bundle thành công không thay thế kiểm thử runtime hoặc kiểm thử end-to-end với dữ liệu staging. Danh sách kiểm tra chi tiết ở [docs/visual-parity.md](docs/visual-parity.md).
