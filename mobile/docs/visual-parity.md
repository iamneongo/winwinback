# Đối chiếu mobile app với mobile web

Nguồn chuẩn: mã hiện tại tại `src/app/dashboard`, `src/components/dashboard`, `src/components/detail`, `src/app/globals.css` và ảnh trong `public/images`. Phạm vi: khách hàng, React Native + Expo + TypeScript + NativeWind. Các màn app dùng native components; không nhúng WebView.

## Cập nhật ngày 04/12/2026

| Phần | Đã đồng bộ |
| --- | --- |
| Thành phần chung | Arimo, màu gốc, nút CTA gradient, kích thước chỉ số, link hành động, header và dock trên cả màn chính/màn phụ |
| Tổng quan | Banner nhập link, 4 chỉ số dùng artwork gốc, bảng đơn gần đây, giao dịch và bảng link có tìm kiếm/lọc/sắp xếp/menu thao tác |
| Đơn hàng | Tabs có số lượng, bộ lọc sàn/từ khóa/lịch chọn khoảng ngày, 4 thẻ tóm tắt, đơn chờ sàn ghi nhận, bảng ngang, mẹo mua hàng, phân trang |
| Ví | 4 chỉ số với Lucide circle icons, liên kết cuộn đến lịch sử/rút tiền/ngân hàng, ledger, bộ lọc ngày, tài khoản liên kết và thông tin hữu ích |
| Cài đặt | Thông tin cá nhân, form đổi tên, đổi mật khẩu có hiện/ẩn, 3 tùy chọn email có mô tả và tự lưu, hỗ trợ, thẻ ngân hàng thu gọn và form cập nhật |
| Bài viết | Bảng 5 cột, trạng thái tạo bài, lọc sàn/trạng thái/từ khóa, sắp xếp, phân trang 12 bài, trạng thái rỗng |
| Nhiệm vụ | Icon, phần thưởng dạng badge, tiến độ, banner giới thiệu, thao tác nhận thưởng/gửi bằng chứng |
| Rút thăm | Hero gốc đúng tỷ lệ, countdown, chỉ số, cơ cấu giải, phiếu hiện tại/đã quay và danh sách kết quả có tên người nhận che như web |
| Thông báo | Bell popover, các nhóm lọc, hàng thông báo có icon, đánh dấu đã đọc, màn chi tiết và link nội dung liên quan |
| Liên hệ/chính sách | Kênh liên hệ giống dashboard web; chính sách chia từng mục, nội dung API cùng web |
| Chi tiết | Link sản phẩm, đơn hàng và giao dịch dùng cùng bố cục trường thông tin của web |

Giữ yêu cầu riêng của người dùng: không đưa marketing landing page vào app. Trang bài viết công khai, Shopee/TikTok và các kênh hỗ trợ mở bằng trình duyệt/ứng dụng tương ứng.

## Bằng chứng bản xem thử

Ảnh trong `output/mobile-parity-preview-2026-12-04/index.html`: 9 màn chính, chi tiết link/đơn, menu tài khoản, calendar, rỗng/lỗi và các màn kiểm tra chiều rộng 320/430 px. Đây là React Native Web chạy cùng mã app với dữ liệu mẫu, không phải ảnh Android/iOS thật.

Đã thao tác: chọn khoảng ngày 04–06/12, chọn Shopee, mở Cài đặt từ menu, hiện mật khẩu, mở form sửa ngân hàng, mở chi tiết link/đơn, trạng thái rỗng và lỗi tải. Các màn đơn hàng/liên hệ/rút thăm ở 320/430 px không làm trang tràn ngang; bảng vẫn cuộn ngang bên trong.

Kiểm tra mã: lint + TypeScript mobile/web, production build Next.js, xuất bundle Android/iOS, test API mobile HTTP và các bài kiểm tra request boundary/quỹ rút thăm. API dùng session hiện tại và điều kiện userId trên dữ liệu riêng; thêm kiểm tra 401 cho endpoint chi tiết link.

## Giới hạn xác minh

Chưa xác nhận khớp từng pixel trên thiết bị Android/iPhone. Cần kiểm tra tiếp safe area, font scale hệ điều hành, bàn phím, system Back, hành vi OAuth về development build và các thao tác tài chính thật trên tài khoản kiểm thử. Bản xem thử dùng dữ liệu mẫu và không ghi dữ liệu sản xuất. Không dùng kết quả Expo Web để tuyên bố native giống 100%.
