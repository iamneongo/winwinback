import { PolicySection } from "@/components/policy/PolicyShell";

export type PublicPolicySection = {
  id: string;
  heading: string;
  body: string;
};

export const privacySections: PublicPolicySection[] = [
  {
    id: "du-lieu-thu-thap",
    heading: "Dữ liệu chúng tôi thu thập",
    body: "Thông tin tài khoản (tên, email, ảnh đại diện nếu bạn cho phép nhà cung cấp đăng nhập chia sẻ), thông tin rút tiền (ngân hàng, số tài khoản, chủ tài khoản và thông tin liên hệ), cùng link đã tạo, lượt bấm, đơn hàng và giao dịch ví. Khi bạn gửi bằng chứng nhiệm vụ, chúng tôi xử lý ảnh hoặc đường dẫn bạn chủ động cung cấp. Khi bạn bật thông báo trên điện thoại, chúng tôi lưu mã thiết bị và token thông báo để gửi đúng tài khoản, đúng thiết bị.",
  },
  {
    id: "muc-dich-su-dung",
    heading: "Mục đích sử dụng",
    body: "Để vận hành dịch vụ hoàn tiền: đối soát đơn, ghi nhận hoa hồng, xử lý rút tiền, chống gian lận và gửi thông báo liên quan tới tài khoản của bạn.",
  },
  {
    id: "chia-se-du-lieu",
    heading: "Chia sẻ dữ liệu",
    body: "Chúng tôi không bán dữ liệu cá nhân. Dữ liệu cần thiết được xử lý qua TikTok Shop, Shopee để đối soát đơn; Google hoặc Apple khi bạn chọn đăng nhập tương ứng; nhà cung cấp hạ tầng và email để vận hành dịch vụ; Expo, Apple APNs hoặc Firebase FCM khi bạn bật thông báo điện thoại. Dữ liệu cũng có thể được cung cấp khi pháp luật yêu cầu.",
  },
  {
    id: "bao-mat-luu-tru",
    heading: "Bảo mật & lưu trữ",
    body: "Mật khẩu được băm một chiều; dữ liệu lưu trên hạ tầng có kiểm soát truy cập. Khi đóng tài khoản, hồ sơ cá nhân, thông tin đăng nhập, ngân hàng đã lưu và bằng chứng nhiệm vụ được xóa. Chứng từ giao dịch cần lưu phục vụ đối soát, kế toán được tách sang kho mã hóa, giới hạn truy cập và lưu đến hết 10 năm sau năm có chứng từ mới nhất. Thông tin phục vụ email xác nhận xóa được giữ tối đa 7 ngày; sổ giao dịch đã loại bỏ thông tin cá nhân được giữ để bảo toàn số liệu tổng hợp.",
  },
  {
    id: "quyen-cua-ban",
    heading: "Quyền của bạn",
    body: "Bạn có thể cập nhật hồ sơ, điều chỉnh tùy chọn thông báo và gửi yêu cầu xóa trong Tài khoản → Xóa tài khoản của app, hoặc tại https://winwinback.com/xoa-tai-khoan mà không cần cài app. Yêu cầu được xác nhận bằng mã gửi đến email đã xác minh. Nếu còn số dư hoặc quyền lợi đang đối soát, việc đóng tài khoản chờ xử lý để không làm mất tiền của bạn; bạn có thể hủy yêu cầu trước khi hoàn tất. Hệ thống gửi email khi việc xóa hoàn tất. Bạn cũng có thể liên hệ hỗ trợ để yêu cầu về dữ liệu của mình.",
  },
];

export const termsSections: PublicPolicySection[] = [
  {
    id: "chap-nhan-dieu-khoan",
    heading: "Chấp nhận điều khoản",
    body: "Khi tạo tài khoản và sử dụng Win-Win Back, bạn đồng ý với các điều khoản dưới đây. Nếu không đồng ý, vui lòng ngừng sử dụng dịch vụ.",
  },
  {
    id: "dich-vu",
    heading: "Dịch vụ",
    body: "Win-Win Back là dịch vụ hoàn tiền (cashback): bạn dán link sản phẩm từ TikTok Shop / Shopee, hệ thống tạo link tiếp thị liên kết; khi đơn hoàn tất và sàn ghi nhận hoa hồng, một phần hoa hồng được hoàn về ví của bạn.",
  },
  {
    id: "tai-khoan",
    heading: "Tài khoản",
    body: "Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và mọi hoạt động dưới tài khoản của mình. Mỗi người dùng chỉ nên sở hữu một tài khoản.",
  },
  {
    id: "hoan-tien-thanh-toan",
    heading: "Hoàn tiền & thanh toán",
    body: "Tiền hoàn chỉ được ghi nhận cho các đơn hợp lệ, có thật và được sàn xác nhận hoa hồng. Chi tiết tỷ lệ, mốc thời gian và rút tiền xem tại trang Chính sách hoạt động.",
  },
  {
    id: "hanh-vi-bi-cam",
    heading: "Hành vi bị cấm",
    body: "Nghiêm cấm tạo đơn ảo, tài khoản ảo, thao túng để trục lợi phần thưởng. Vi phạm có thể dẫn tới từ chối hoàn tiền và khoá tài khoản.",
  },
  {
    id: "thay-doi-dieu-khoan",
    heading: "Thay đổi điều khoản",
    body: "Win-Win Back có thể cập nhật điều khoản theo thời gian. Phiên bản mới có hiệu lực kể từ khi được đăng tải trên trang này.",
  },
];

function DashboardPolicyBody({ sections }: { sections: PublicPolicySection[] }) {
  return (
    <>
      {sections.map((section, index) => (
        <PolicySection key={section.id} heading={`${index + 1}. ${section.heading}`}>
          <p>{section.body}</p>
        </PolicySection>
      ))}
      <p className="text-xs text-[#8298b6]">
        Nội dung mang tính tham khảo và cần được rà soát pháp lý trước khi áp dụng chính thức.
      </p>
    </>
  );
}

/** Privacy policy body — shared by the public and in-dashboard pages. */
export function PrivacyBody() {
  return <DashboardPolicyBody sections={privacySections} />;
}

/** Terms of service body — shared by the public and in-dashboard pages. */
export function TermsBody() {
  return <DashboardPolicyBody sections={termsSections} />;
}
