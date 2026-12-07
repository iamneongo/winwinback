# Dropdown, popup và chuyển động mobile — 07/12/2026

Giữ giao diện khách hàng theo mobile web. Đối chiếu dialog web: transition 200 ms, backdrop xanh đậm, bo góc và nội dung cuộn. Mobile dùng native Modal/Animated, không WebView.

## Thay đổi

- Tất cả 8 vị trí modal (menu tài khoản/thông báo, lọc, ngày, ngân hàng, menu link, bằng chứng, quy tắc, tạo link) dùng chung MotionModal. Mở 220 ms, đóng 160 ms, easing cubic-out, fade + dịch nhẹ 8 px hoặc 28 px với sheet. Giữ nội dung trong lúc đóng; ngắt animation cũ khi đảo trạng thái; chỉ unmount sau exit. Native dùng animation driver native cho opacity/transform.
- Reduce Motion bỏ dịch chuyển và dùng thời gian 0. Không thêm delay để giữ splash hoặc popup.
- Dropdown có tiêu đề, nút đóng, hàng đang chọn nền xanh nhạt + check, danh sách cuộn, chạm ngoài để đóng.
- Notice thành công/lỗi có icon cùng hệ Lucide và căn chữ theo nội dung dài.
- Màn chờ đăng nhập có logo, tên app và hiệu ứng xuất hiện 420 ms; splash native fade 250 ms; không giữ màn chờ khi phiên đăng nhập đã sẵn sàng.
- Tab chuyển bằng fade; native stack giữ chuyển màn hệ thống, Reduce Motion dùng fade. Giữ skeleton và cache/revalidation đã kiểm tra ở đợt trước.

## Kiểm tra

React Native Web với fixture local, không ghi dữ liệu sản xuất:
- Mở/đóng menu tài khoản, chuông thông báo, dropdown sàn, lịch, ngân hàng, modal bằng chứng, quy tắc và menu link: thao tác được, không pageerror.
- Dropdown 320/430 px không tràn ngang, chọn giá trị đóng modal đúng.
- Chờ get-session: hiện LaunchScreen rồi tự chuyển vào nội dung khi trả kết quả.
- Reduce Motion: menu mở/đóng và không bị kẹt lớp phủ.
- Kiểm tra hồi quy lỗi/retry, pending chống gửi hai lần, chuông đọc thông báo, inbox skeleton và ô link vẫn dùng được khi tải chỉ số.

Ảnh tại `output/mobile-motion-2026-12-07/index.html`.

Giới hạn: kiểm tra bằng preview và xuất bundle; chưa đo FPS trên thiết bị Android/iPhone thật. Không tuyên bố native đạt 60 FPS hoặc khớp pixel 100%.
