import type { DrawWinnerSelection } from "./draw-policy";

export const drawRulesVersion = "2026-12-09";
export const drawRulesPath = "/the-le-ky-thuong";

export type DrawRuleSection = { id: string; heading: string; body: string };
export type DrawRulePeriod = { name: string; endAt: string; awardAt?: string | null; winnerSelection?: DrawWinnerSelection };

/** Shared public rules describing the implemented payout and schedule. */
export function drawRuleSections(input: {
  fundRatePercent?: number;
  period?: DrawRulePeriod | null;
} = {}): DrawRuleSection[] {
  const legacy = Boolean(input.period && input.period.winnerSelection !== "single_ticket");
  const rate = input.fundRatePercent;
  const contribution = typeof rate === "number" && Number.isFinite(rate) && rate >= 0 && rate <= 100
    ? `${rate}% hoa hồng từ đơn hàng được Win-Win Back trích vào quỹ tích lũy.`
    : "Một phần hoa hồng từ đơn hàng được Win-Win Back trích vào quỹ tích lũy; tỷ lệ hiện hành được hiển thị trong app.";
  const deadline = input.period ? new Date(input.period.endAt) : null;
  const currentDeadline = deadline && Number.isFinite(deadline.getTime())
    ? ` Kỳ “${input.period!.name}” đóng lúc ${new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
    }).format(deadline)} (giờ Việt Nam, UTC+7).`
    : "";
  const award = input.period?.awardAt ? new Date(input.period.awardAt) : null;
  const currentAward = award && Number.isFinite(award.getTime())
    ? ` Kỳ “${input.period!.name}” có lịch trao thưởng lúc ${new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
    }).format(award)} (UTC+7).`
    : "";
  return [
    { id: "don-vi-to-chuc", heading: "Đơn vị tổ chức và phạm vi", body: "Kỳ thưởng do Win-Win Back tổ chức cho khách hàng sử dụng dịch vụ. Không giới hạn chương trình riêng cho Việt Nam; khả năng ghi nhận đơn, nhận tiền và rút tiền phụ thuộc các sàn, ngân hàng được dịch vụ hỗ trợ và quy định áp dụng tại nơi người dùng cư trú. Tiền thưởng được tính bằng đồng Việt Nam (VND)." },
    { id: "nhan-ve", heading: "Điều kiện nhận vé", body: "Mỗi đơn hàng hợp lệ được hoàn tất và ghi nhận hoàn tiền qua Win-Win Back tạo tối đa một vé. Vé được cấp tự động, không thu phí tham gia, không bán vé, không nhận tiền đặt cược và không trừ số dư ví để mua thêm cơ hội. Việc mua hàng là giao dịch hàng hóa với sàn; không có khoản phụ thu mua vé từ Win-Win Back." },
    { id: "so-ve", heading: "Cách xác định số vé", body: "Hệ thống lấy bốn chữ số cuối trong mã đơn hàng sau khi bỏ các ký tự không phải chữ số. Nếu thiếu bốn chữ số, hệ thống thêm số 0 ở đầu. Người dùng không chọn số vé. Ứng dụng không cung cấp chức năng chuyển nhượng hoặc đổi vé thành tiền trước khi có kết quả." },
    { id: "thoi-han", heading: "Vé tham gia và thời hạn đóng kỳ", body: `Tất cả vé chưa dùng ở kỳ trước, được cấp không muộn hơn giờ đóng kỳ, được đưa vào kỳ quay kế tiếp. Vé có thể được cấp trước ngày mở kỳ. Vé cấp sau giờ đóng chờ kỳ sau. Mỗi vé chỉ được dùng một lần; sau khi kỳ được công bố, cả vé trúng và vé không trúng đều đã được sử dụng.${currentDeadline} Lịch từng kỳ được hiển thị trong mục Kỳ thưởng; các mốc giờ dùng múi giờ Việt Nam (UTC+7).` },
    { id: "quy-thuong", heading: "Nguồn quỹ thưởng", body: `${contribution} Tùy kỳ, quỹ được cộng thêm ngân sách Win-Win Back tài trợ và có thể bao gồm hoặc không bao gồm quỹ tích lũy. Quỹ đang mở là số tạm tính, có thể thay đổi khi đối soát đơn; quỹ dùng để chia thưởng được chốt và lưu cùng kết quả lúc công bố.` },
    { id: "chon-ket-qua", heading: "Cách xác định kết quả", body: `Sau giờ đóng kỳ và không trước lịch trao thưởng, hệ thống sinh ngẫu nhiên một số từ 0000 đến 9999. Nếu có vé trùng đủ bốn số, nhóm trùng số được ưu tiên. Nếu không có vé trùng, hệ thống tính khoảng cách tuyệt đối giữa số vé và số kết quả, lấy nhóm có khoảng cách nhỏ nhất; không tính khoảng cách vòng từ 9999 về 0000. ${legacy ? "Kỳ cũ này giữ quy tắc: tất cả vé trong nhóm cùng thắng." : "Kỳ mới có 1 vé trúng. Khi nhóm có nhiều vé, máy chủ chọn ngẫu nhiên đều một vé trong nhóm; mỗi vé trong nhóm có cơ hội bằng nhau. Xác suất nhận thưởng của từng vé phụ thuộc các số vé hợp lệ, số kết quả và số vé trong nhóm cùng thắng."}` },
    { id: "chia-thuong", heading: "Cách chia tiền thưởng", body: legacy
      ? "Kỳ cũ: các vé trùng đủ bốn số chia đều 100% quỹ; nếu không có vé trùng, các vé gần nhất chia đều 20% quỹ. Tiền mỗi vé làm tròn xuống đến đồng, phần chưa chi cộng dồn. Một tài khoản có nhiều vé trúng được nhận phần của từng vé. Không có vé hợp lệ thì không chi thưởng và toàn bộ quỹ cộng dồn."
      : "Kỳ mới: vé được chọn trùng đủ bốn số nhận 100% quỹ kỳ; nếu không trùng, vé gần nhất được chọn nhận 20% quỹ, làm tròn xuống đến đồng. Phần chưa chi được cộng dồn. Nếu không có vé hợp lệ, không có người nhận giải và toàn bộ quỹ cộng dồn." },
    { id: "so-luong-va-cong-bo", heading: "Số vé trúng và lịch trao thưởng", body: `${legacy ? "Kỳ cũ này giữ số vé trúng theo quy tắc đã công bố, có thể nhiều vé cùng thắng." : "Kỳ mới ấn định 1 vé trúng, thuộc 1 tài khoản nhận giải, khi có ít nhất một vé hợp lệ."} Admin thiết lập ngày/giờ trao thưởng riêng trước khi mở kỳ mới, từ giờ đóng kỳ trở đi. Lịch được hiển thị trong mục Kỳ thưởng và được giữ nguyên khi kỳ đã bắt đầu. Admin thực hiện công bố và ghi Có ví theo lịch này; hệ thống chưa tự quay theo lịch. Kỳ cũ chưa có lịch cần được bổ sung, không tự lấy ngày đóng làm ngày trao thưởng.${currentAward} Kết quả, thời điểm công bố thực tế và số tiền đã chia được hiển thị tại mục Kỳ thưởng.` },
    { id: "ky-cu", heading: "Quy tắc của các kỳ đã tạo", body: "Quy tắc 1 vé trúng chỉ áp dụng cho kỳ mới được tạo với nhãn “1 vé trúng / kỳ”. Kỳ đã tạo theo cách cũ giữ nguyên: tất cả vé trùng chia 100% quỹ, hoặc tất cả vé gần nhất chia 20% quỹ; số lẻ sau chia cộng dồn. Không đổi cách chia của kỳ cũ hoặc quay lại kỳ đã công bố. Vé chưa dùng vẫn tham gia kỳ kế tiếp theo hạn đóng và quy tắc hiển thị của kỳ đó." },
    { id: "nhan-thuong", heading: "Ghi nhận và rút tiền thưởng", body: "Tiền thưởng được cộng tự động vào ví của tài khoản có vé trúng trong cùng giao dịch công bố kết quả; không cần trả phí để nhận giải. Việc rút về ngân hàng tuân theo số dư, hạn mức rút và thông tin ngân hàng đang được hiển thị tại mục Ví. Người nhận cần có tài khoản tại một ngân hàng mà dịch vụ hỗ trợ." },
    { id: "doi-soat", heading: "Đơn bị hủy và đối soát", body: "Đơn bị hủy, hoàn trả hoặc bị xác định không hợp lệ trước lúc quay sẽ bị thu hồi vé chưa sử dụng tương ứng và điều chỉnh phần đóng góp vào quỹ theo đối soát. Hệ thống không quay lại một kỳ đã công bố. Các trường hợp gian lận được xử lý theo điều khoản sử dụng; mọi yêu cầu đối soát cần kèm mã đơn hoặc mã giao dịch." },
    { id: "ho-tro", heading: "Hỗ trợ và bên không tài trợ", body: "Liên hệ qua mục Hỗ trợ trong app hoặc trang winwinback.com/lien-he để yêu cầu kiểm tra vé, kết quả hoặc giao dịch ví. Apple và Google không phải đơn vị tổ chức, tài trợ hoặc quản lý kỳ thưởng này." },
  ];
}
