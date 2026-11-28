# PI MARKET CỘNG ĐỒNG

**Sàn thương mại điện tử đa người bán kết hợp mạng xã hội và hệ sinh thái cộng đồng Pi**

- Phiên bản tài liệu: 1.2
- Ngày cập nhật: 29/11/2026
- Trạng thái: Đặc tả kiến trúc và yêu cầu sản phẩm; không đồng nghĩa chức năng đã hoàn thành hoặc phát hành.

## 1. Tầm nhìn

Pi Market Cộng Đồng là nền tảng thống nhất gồm: thương mại điện tử đa người bán; mạng xã hội; nhóm trò chuyện và nhắn tin riêng; thiện nguyện; đăng ký nhu cầu pháo hoa hợp pháp; tin tức Pi Network và hỗ trợ khách hàng.

## 2. Danh mục chức năng trang chủ đã chốt

1. Trang chủ
2. Sản phẩm
3. Danh mục
4. Cửa hàng
5. Cộng đồng
6. Nhóm trò chuyện
7. Tin nhắn
8. **Thiện nguyện**
9. **Đăng ký nhu cầu pháo hoa**
10. Tin tức Pi Network
11. Giỏ hàng
12. Đơn hàng
13. Theo dõi vận chuyển
14. Tài khoản cá nhân
15. Trung tâm hỗ trợ khách hàng

Hai mục Thiện nguyện và Đăng ký nhu cầu pháo hoa là hai mục độc lập trên trang chủ, có trang chức năng riêng và khu vực quản trị Super Admin.

## 3. Tài khoản và phân quyền

Phương thức đăng nhập dự kiến: Pi Network, Google, email/mật khẩu và số điện thoại/mật khẩu. Việc liên kết nhiều phương thức vào một tài khoản chỉ thực hiện sau khi xác minh quyền sở hữu; không tự động gộp tài khoản chỉ vì trùng email hoặc số điện thoại.

Vai trò: `customer`, `seller_pending`, `seller`, `admin`, `super_admin`. Người bán phải được Super Admin phê duyệt. Super Admin được cấp quyền bằng quy trình bảo mật phía máy chủ, không tự đăng ký hoặc tự nâng quyền qua giao diện công khai.

## 4. Thương mại điện tử

- Đăng ký người bán, xét duyệt hồ sơ và quản lý cửa hàng.
- Danh mục nhiều cấp, sản phẩm, SKU, hình ảnh, biến thể và tồn kho.
- Kiểm duyệt sản phẩm, lịch sử thay đổi giá và lịch sử biến động kho.
- AI hỗ trợ gợi ý tên, mô tả, danh mục và thông tin từ ảnh; người bán phải xác nhận.
- Super Admin chọn một chế độ tỷ giá toàn hệ thống: tham chiếu PI/USDT × USDT/VND hoặc tỷ giá Pi/VND cố định.
- Lưu tỷ giá, nguồn, chế độ và thời điểm tại lúc tạo đơn; phân biệt giá quy đổi tham chiếu với giá thanh toán thực tế.
- Người bán quản lý đơn hàng của cửa hàng mình; Super Admin xem tổng thể.
- Theo dõi vận chuyển bằng đơn vị vận chuyển, mã vận đơn, ngày gửi và trạng thái.
- Báo cáo doanh thu, phí và đơn hàng bằng VND/Pi; xuất Excel/PDF.

## 5. Mạng xã hội và trò chuyện

### Quyết định đã chốt
- **Tạo nhóm:** mọi thành viên được gửi yêu cầu; nhóm chỉ hoạt động sau khi Super Admin phê duyệt.
- **Kiểm duyệt:** mô hình kết hợp. Nội dung thông thường có thể đăng ngay; AI hỗ trợ phát hiện spam/rủi ro và thành viên có thể báo cáo. Nội dung rủi ro cao có thể tạm giữ để kiểm tra.
- **Trò chuyện:** có cả chat nhóm và chat riêng.

### Chức năng
- Bảng tin, bài viết, hình ảnh, bình luận, trả lời, cảm xúc và chia sẻ.
- Nhóm công khai, nhóm riêng tư, nhóm theo chủ đề/khu vực và nhóm cửa hàng.
- Quản lý thành viên, lời mời, trưởng nhóm và quản trị viên nhóm.
- Chat nhóm, chat riêng, gửi ảnh/tệp và liên kết sản phẩm.
- Thông báo, báo cáo, chặn và hạn chế tài khoản.
- Tin nhắn riêng chỉ được truy cập bởi thành viên cuộc trò chuyện và người có thẩm quyền hợp lệ. Không tuyên bố mã hóa đầu cuối nếu chưa triển khai và kiểm chứng.

## 6. Phân hệ Thiện nguyện

Có mục riêng trên trang chủ: **THIỆN NGUYỆN – CHUNG TAY VÌ CỘNG ĐỒNG**.

Hiển thị quỹ cộng đồng, chiến dịch, đóng góp bằng Pi và VND tách biệt, khoản thu/chi, số dư và báo cáo.

### Nguồn hình thành quỹ
1. Trích lập 0,001% giá trị đơn hàng đủ điều kiện theo quyết định thiết kế ban đầu.
2. Đóng góp tự nguyện.
3. Tài trợ khác có căn cứ và chứng từ phù hợp.

Khoản trích lập được ghi nhận theo từng đơn hàng, chống ghi trùng và điều chỉnh khi đơn hàng bị hủy/hoàn tiền. Chỉ ghi nhận là tiền thực nhận sau khi xác minh giao dịch. Giá trị quy đổi Pi/VND chỉ là tham chiếu, không cộng gộp với tiền thực nhận.

### Quản lý chiến dịch và thu chi
- Tạo chiến dịch với mục tiêu, đối tượng, địa bàn, thời gian, nội dung, hình ảnh và trạng thái.
- Ghi nhận từng khoản thu/chi, đơn vị tiền tệ, người lập, người phê duyệt và chứng từ.
- Không sửa/xóa lịch sử giao dịch đã xác nhận; điều chỉnh bằng bút toán riêng có nhật ký.
- Báo cáo theo ngày/tháng/năm, chiến dịch, nguồn đóng góp, khoản chi và số dư.
- Bảo vệ dữ liệu cá nhân người thụ hưởng; báo cáo công khai chỉ hiển thị thông tin phù hợp.

## 7. Phân hệ Đăng ký nhu cầu pháo hoa

Có mục riêng trên trang chủ: **ĐĂNG KÝ NHU CẦU PHÁO HOA**.

Giai đoạn đầu chỉ tiếp nhận nhu cầu đối với sản phẩm pháo hoa hợp pháp. Đây không phải đơn đặt hàng, không xác nhận giao dịch và không phát sinh thanh toán. Chỉ triển khai cung cấp/giao nhận khi sản phẩm hợp pháp, đơn vị cung cấp đủ điều kiện và quy trình đáp ứng quy định pháp luật hiện hành.

### Biểu mẫu
- Họ tên, số điện thoại.
- Tỉnh/thành phố, phường/xã và địa chỉ chi tiết.
- Loại sản phẩm hợp pháp, số lượng từng loại.
- Thời gian dự kiến nhận, ghi chú.
- Xác nhận chính sách dữ liệu cá nhân.
- Chỉ thu thập giấy tờ định danh khi thực sự cần thiết và có căn cứ pháp lý.

### Quy trình
1. Người dùng gửi đăng ký và nhận mã tra cứu.
2. Hệ thống lưu hồ sơ và trạng thái.
3. Super Admin kiểm tra, liên hệ và tổng hợp nhu cầu.
4. Bảng giá chỉ thiết lập khi có thông tin hợp lệ từ đơn vị cung cấp đủ điều kiện.
5. Nếu đủ điều kiện pháp lý, đặt hàng được thực hiện qua quy trình riêng có xác nhận rõ ràng.

Quản trị viên tìm kiếm theo mã, tên, số điện thoại; lọc theo địa bàn, sản phẩm, thời gian; tổng hợp số lượng; cập nhật trạng thái; xuất Excel (.xlsx) và Word (.docx). Dữ liệu cá nhân phải được giới hạn quyền truy cập và thời hạn lưu trữ.

Trạng thái đề xuất: mới đăng ký, đã tiếp nhận, đang xác minh, đã liên hệ, chờ thông tin giá, đã chuyển sang quy trình đặt hàng hợp pháp, đã hoàn tất, đã hủy.

## 8. AI và hỗ trợ khách hàng

AI hỗ trợ người bán tạo nội dung sản phẩm, người mua tìm kiếm/so sánh sản phẩm, phân loại yêu cầu hỗ trợ và hỗ trợ chăm sóc khách hàng. Dữ liệu hội thoại phải được xử lý theo chính sách được thông báo; quyền truy cập của nhân sự quản trị phải có căn cứ và được kiểm soát.

## 9. Kiến trúc công nghệ

- Next.js/Vinext và React.
- Cloudflare Workers.
- Cloudflare D1.
- Cloudflare R2 cho ảnh, video và tệp.
- Cloudflare Durable Objects và WebSocket cho chat thời gian thực.
- AI gọi qua tầng dịch vụ máy chủ.
- Quyền Super Admin, phê duyệt người bán/nhóm và phê duyệt chi quỹ phải được kiểm soát phía máy chủ.

## 10. Cấu trúc dữ liệu dự kiến

### Cộng đồng và chat
`community_groups`, `community_group_requests`, `community_group_members`, `community_group_messages`, `community_posts`, `community_comments`, `community_reactions`, `community_follows`, `community_conversations`, `community_conversation_members`, `community_private_messages`, `community_notifications`, `community_reports`, `community_moderation_logs`, `community_media`.

### Thiện nguyện
`charity_funds`, `charity_campaigns`, `charity_contributions`, `charity_expenses`, `charity_transactions`, `charity_order_contributions`, `charity_beneficiaries`, `charity_reports`, `charity_audit_logs`.

### Đăng ký nhu cầu pháo hoa
`fireworks_registrations`, `fireworks_registration_items`, `fireworks_product_catalog`, `fireworks_price_lists`, `fireworks_registration_logs`.

Đây là danh mục thiết kế dự kiến; chỉ xác nhận đã triển khai sau khi migration được tạo, kiểm tra và thực thi thành công.

## 11. Kế hoạch triển khai

1. Tài khoản, xác thực và phân quyền.
2. Hồ sơ người bán và cửa hàng.
3. Danh mục, sản phẩm, hình ảnh, biến thể và tồn kho.
4. Đơn hàng, giá Pi/VND, vận chuyển và báo cáo.
5. Cộng đồng, nhóm và chat.
6. Thiện nguyện và quản lý quỹ.
7. Đăng ký nhu cầu pháo hoa hợp pháp.
8. AI, hỗ trợ khách hàng và thông báo.
9. Kiểm thử bảo mật, quyền truy cập, dữ liệu và hiệu năng.
10. Triển khai và vận hành.

## 12. Trạng thái kỹ thuật tại thời điểm lập tài liệu

- Migration 0001 tài khoản và vai trò: đã thực thi trên D1 từ xa.
- Migration 0002 người bán và cửa hàng: đã thực thi trên D1 từ xa.
- Migration 0003 danh mục/sản phẩm/tồn kho: đã tạo và lưu tệp, chưa thực thi trên D1 từ xa tại thời điểm lập tài liệu.
- Migration 0004 cộng đồng/chat: chưa tạo.
- Migration thiện nguyện và đăng ký nhu cầu pháo hoa: chưa tạo.
- Kết nối D1 từ Worker preview đã được kiểm tra thành công.

Cần xác minh lại trạng thái thực tế trước mỗi lần phát hành hoặc thay đổi cơ sở dữ liệu. Không tự ý dừng hoặc khởi động lại preview server.

## 13. Nguyên tắc triển khai

- Giữ công việc PoC trong thư mục `pi-market-poc`; không sửa nhầm dự án HTS hoặc thư mục gốc.
- Không tác động đến D1 của HTS.
- Rà soát từng migration trước khi chạy trên D1 từ xa.
- Không cấp Super Admin qua đăng ký công khai.
- Không công khai dữ liệu riêng tư hoặc thông tin tài chính nhạy cảm.
- Phân biệt rõ chức năng đã thiết kế, đã viết mã, đã chạy migration, đã kiểm thử và đã phát hành.
