# PI MARKET CỘNG ĐỒNG
## Kiến trúc tổng thể, nguyên tắc thiết kế và kế hoạch triển khai

**Phiên bản:** 1.0 – bản hợp nhất  
**Ngày:** 29/11/2026  
**Trạng thái:** Tài liệu chuẩn đề xuất để quản lý yêu cầu và kế hoạch; chưa tự xác nhận mọi nội dung đã được triển khai, kiểm thử hoặc phát hành.

---

## 1. Mục đích và cách sử dụng

Tài liệu này hợp nhất các tài liệu nguồn gồm đặc tả chức năng v1.2, rà soát kiến trúc, chỉ mục phiên bản tài liệu, kế hoạch triển khai và rà soát nền tảng Giai đoạn 1. Các nội dung lặp được hợp nhất; các nhận định về hiện trạng được giữ theo tính chất lịch sử và cần xác minh lại trước khi ra quyết định kỹ thuật.

Tài liệu này là đầu mối tổng hợp đề xuất cho:
- Định hướng sản phẩm và phạm vi chức năng.
- Kiến trúc ứng dụng, dữ liệu, bảo mật và vận hành.
- Kế hoạch triển khai theo giai đoạn, tiêu chí nghiệm thu.
- Theo dõi quyết định, trạng thái thực hiện và nguồn gốc yêu cầu.

**Quy tắc trạng thái:**  
- **Đề xuất:** nội dung được đề nghị, chưa phê duyệt cuối cùng.
- **Đã thống nhất:** quyết định đã được chủ dự án xác nhận.
- **Đã viết mã:** có mã nguồn, nhưng chưa khẳng định đã chạy.
- **Đã chạy migration:** thao tác migration đã được xác nhận thực hiện trên môi trường nêu rõ.
- **Đã kiểm thử:** có kết quả kiểm thử cụ thể.
- **Đã phát hành:** đã triển khai và xác minh trên môi trường đích.

Không chuyển trạng thái chỉ dựa trên tài liệu, mã nguồn hoặc lời mô tả.

## 2. Tầm nhìn sản phẩm

Pi Market Cộng Đồng là nền tảng thương mại đa nhà bán kết hợp cộng đồng, dịch vụ tương tác, hỗ trợ Pi Network, các hoạt động thiện nguyện và một biểu mẫu đăng ký nhu cầu đối với sản phẩm pháo hoa thuộc phạm vi pháp luật cho phép.

Các nguyên tắc:
1. Trải nghiệm đa thiết bị, ưu tiên thiết bị di động.
2. Kiểm soát tập trung đối với quản trị viên cấp cao, phê duyệt nhà bán và các quyền quản trị.
3. Dữ liệu giao dịch, tỷ giá và trạng thái thanh toán phải có dấu vết.
4. Phân biệt rõ giá tham chiếu, giá quy đổi và giá/giá trị thanh toán thực tế.
5. Tách các mô-đun để triển khai từng giai đoạn, không mở rộng rủi ro quá sớm.
6. Bảo vệ dữ liệu cá nhân, dữ liệu giao dịch và dữ liệu riêng tư trong cộng đồng.
7. Không tuyên bố chức năng đã hoàn thành nếu chưa có bằng chứng.

## 3. Phạm vi mô-đun trên trang chủ

Định hướng trang chủ gồm 15 mô-đun:
1. Trang chủ
2. Sản phẩm
3. Danh mục
4. Cửa hàng
5. Cộng đồng
6. Chat nhóm
7. Tin nhắn
8. Thiện nguyện
9. Đăng ký nhu cầu pháo hoa
10. Tin tức Pi
11. Giỏ hàng
12. Đơn hàng
13. Theo dõi vận chuyển
14. Tài khoản
15. Hỗ trợ khách hàng

Thiện nguyện và đăng ký nhu cầu pháo hoa là các mô-đun độc lập, có trang riêng và khu vực quản trị riêng; quyền truy cập và xử lý dữ liệu phải được phân quyền rõ ràng.

## 4. Tài khoản, xác thực và phân quyền

### 4.1 Phương thức đăng nhập
Các phương thức được xem xét: Pi Network, Google, email/mật khẩu và số điện thoại/mật khẩu. Việc liên kết tài khoản phải có bước xác minh đối với phương thức mới; không tự động hợp nhất chỉ vì email hoặc số điện thoại giống nhau.

### 4.2 Vai trò
- **Customer:** mua hàng, tham gia chức năng cộng đồng được phép, quản lý thông tin cá nhân.
- **Seller pending:** đã đăng ký nhà bán, đang chờ phê duyệt.
- **Seller:** quản lý cửa hàng, sản phẩm, tồn kho và đơn hàng trong phạm vi cửa hàng.
- **Admin/Moderator (nếu được cấp):** phạm vi công việc hạn chế, quyền được cấp cụ thể.
- **Super Admin:** quản trị nền tảng, cấp/thu hồi quyền và phê duyệt theo chính sách.

### 4.3 Kiểm soát
- Super Admin không được tự tạo quyền thông qua đăng ký công khai hoặc thao tác phía trình duyệt.
- Cấp quyền phải được kiểm soát server-side, có nhật ký.
- Nhà bán phải được phê duyệt trước khi hoạt động.
- Phân quyền theo vai trò và phạm vi tài nguyên; nhà bán không truy cập dữ liệu cửa hàng khác.
- Hỗ trợ/moderator không mặc nhiên được xem dữ liệu tài chính hay nội dung riêng tư.
- Thu hồi quyền phải có hiệu lực server-side.

## 5. Nhà bán và cửa hàng

Chức năng dự kiến:
- Đăng ký, hồ sơ, trạng thái xét duyệt.
- Tạo và quản lý cửa hàng.
- Hồ sơ cửa hàng, thông tin liên hệ, chính sách.
- Quản lý sản phẩm, SKU, biến thể, media, tồn kho.
- Quản lý đơn hàng thuộc cửa hàng.
- Theo dõi vận chuyển, phản hồi, báo cáo.
- Lịch sử thay đổi giá, tồn kho và trạng thái.

Nhà bán chịu trách nhiệm về tính hợp pháp, chất lượng, mô tả, đóng gói và giao hàng sản phẩm theo chính sách nền tảng và pháp luật áp dụng.

## 6. Danh mục, sản phẩm và tồn kho

### 6.1 Quản lý sản phẩm
- Danh mục và phân loại.
- Tên, mô tả, hình ảnh, thuộc tính, SKU, biến thể.
- Giá bán VND, tồn kho và trạng thái.
- Media và nội dung cần kiểm duyệt.
- Lịch sử thay đổi giá/tồn kho.
- Trạng thái: nháp, chờ duyệt, được duyệt, bị từ chối, tạm ẩn, hết hàng, ngừng bán (cần chuẩn hóa khi thiết kế).

### 6.2 Hỗ trợ AI
AI có thể đề xuất tiêu đề, mô tả, phân loại, từ khóa và nội dung hình ảnh. Nhà bán phải xem xét/xác nhận; AI không tự quyết định tính hợp pháp hoặc tự xuất bản nội dung có rủi ro.

### 6.3 Kiểm duyệt
Chính sách kiểm duyệt và danh sách sản phẩm bị cấm/hạn chế phải được xác định trước khi mở bán. Có khả năng giữ/ẩn sản phẩm, ghi lý do, lưu nhật ký và quy trình kháng nghị phù hợp.

## 7. Tỷ giá, giá quy đổi và thanh toán Pi

### 7.1 Chế độ tỷ giá
Super Admin lựa chọn một chế độ áp dụng thống nhất tại thời điểm được cấu hình:
- **FIXED:** tỷ giá Pi/VND cố định do quản trị viên cấu hình.
- **MARKET_REFERENCE:** tỷ giá tham chiếu dựa trên Pi/USDT và USDT/VND từ nguồn được chọn, có kiểm soát dữ liệu.

Không mặc định nguồn dữ liệu, tần suất cập nhật hoặc độ tin cậy; các thông số này phải được phê duyệt và xác minh.

### 7.2 Snapshot đơn hàng
Mỗi đơn hàng cần lưu snapshot các giá trị tại thời điểm tạo/checkout, tối thiểu:
- Chế độ tỷ giá.
- Giá trị tỷ giá, thành phần tỷ giá nếu dùng MARKET_REFERENCE.
- Nguồn dữ liệu và thời điểm lấy.
- Giá sản phẩm, số lượng, tổng VND.
- Số Pi quy đổi và quy tắc làm tròn.
- Phí vận chuyển và phương thức thanh toán.
- Các thông tin cần thiết để đối chiếu về sau.

Snapshot không bị thay đổi khi tỷ giá cấu hình mới được cập nhật.

### 7.3 Thanh toán Pi
- Tích hợp Pi SDK chỉ sau khi xác minh hướng dẫn chính thức và môi trường.
- Xác nhận giao dịch ở server-side; không tin dữ liệu xác nhận chỉ từ trình duyệt.
- Xử lý idempotency, giao dịch lặp, giao dịch lỗi, timeout và trạng thái chưa xác định.
- Ghi nhận đối chiếu và xử lý hoàn/điều chỉnh theo quy trình được phê duyệt.
- Không đưa khóa bí mật hoặc thông tin ví nhạy cảm vào client, Git hay log.
- Không tuyên bố custody, escrow, hoàn tiền tự động hoặc cơ chế giữ tiền nếu chưa có thiết kế và kiểm chứng thực tế.

## 8. Giỏ hàng, đơn hàng và vận chuyển

### 8.1 Luồng thương mại
- Khách chọn sản phẩm/biến thể, số lượng.
- Server xác minh giá, trạng thái, tồn kho và điều kiện bán.
- Checkout tạo snapshot.
- Đơn hàng có trạng thái rõ ràng; không chỉ dựa vào giao diện.
- Seller quản lý đơn hàng trong phạm vi shop.
- Super Admin có tổng quan và quyền xử lý theo chính sách.

### 8.2 Vận chuyển
MVP có thể bắt đầu bằng nhập thủ công:
- Đơn vị vận chuyển.
- Mã vận đơn.
- Trạng thái và thời điểm cập nhật.
- Phí vận chuyển, phương thức tính và người chịu phí.
- Bằng chứng giao hàng khi phù hợp.

API hãng vận chuyển chỉ triển khai sau khi lựa chọn đối tác và xác minh hợp đồng/API.

### 8.3 COD
COD là một luồng thanh toán riêng. Cần quy định:
- Trạng thái thu tiền, giao hàng, đối soát.
- Người chịu phí và phí COD.
- Hủy, trả hàng, giao thất bại, hoàn tiền/hoàn hàng.
- Đối soát giữa nền tảng, nhà bán và đơn vị vận chuyển.

## 9. Sổ giao dịch và báo cáo tài chính

Thiết kế cần có sổ ghi nhận giao dịch/điều chỉnh để hỗ trợ:
- Tổng giá trị đơn hàng.
- Phí vận chuyển, phí nền tảng (nếu có).
- Khoản thu, khoản hoàn/điều chỉnh.
- Nghĩa vụ thanh toán với nhà bán.
- Đối soát Pi và VND theo luồng riêng.
- Báo cáo theo thời gian, nhà bán, trạng thái và phương thức.

Các giao dịch đã xác nhận không nên bị sửa trực tiếp; ưu tiên bản ghi điều chỉnh, liên kết giao dịch gốc và nhật ký. Cần xác định rõ mô hình kế toán/đối soát và các nghĩa vụ pháp lý trước khi vận hành.

## 10. Đánh giá, khiếu nại và hỗ trợ

- Đánh giá sản phẩm/đơn hàng theo điều kiện hợp lệ.
- Khiếu nại, yêu cầu hỗ trợ, phân loại và trạng thái xử lý.
- Lưu trao đổi và bằng chứng có giới hạn truy cập.
- Quy trình giải quyết tranh chấp, hoàn/điều chỉnh.
- AI có thể phân loại và đề xuất trả lời; nhân viên có thẩm quyền chịu trách nhiệm quyết định.

## 11. Cộng đồng, bài viết và chat

### 11.1 Nhóm cộng đồng
Có thể gồm nhóm công khai, riêng tư, theo chủ đề, địa phương hoặc cửa hàng. Thành lập nhóm có thể yêu cầu xét duyệt; quyền quản trị nhóm phải được giới hạn và ghi nhật ký.

### 11.2 Bài viết và tương tác
- Bài viết, ảnh, bình luận, trả lời, phản ứng, chia sẻ.
- Theo dõi, thông báo.
- Liên kết sản phẩm và nội dung cộng đồng.
- Báo cáo, chặn, hạn chế và kiểm duyệt.

### 11.3 Chat
- Chat nhóm và tin nhắn riêng.
- Thành viên, quyền và lịch sử phù hợp.
- Media và liên kết.
- Kiểm soát spam, báo cáo, chặn.
- Chỉ người tham gia và nhân sự được ủy quyền hợp lệ mới được truy cập nội dung riêng tư; phải thông báo chính sách. Không tuyên bố mã hóa đầu-cuối nếu chưa triển khai và xác minh.

### 11.4 Kiểm duyệt
Kết hợp tự động phát hiện dấu hiệu rủi ro, báo cáo của người dùng và xử lý nhân sự. Nội dung nguy cơ cao có thể được giữ/ẩn trước khi hiển thị. Lưu quyết định, lý do, bằng chứng và cơ chế xử lý khiếu nại.

## 12. Mô-đun thiện nguyện

Tên định hướng: **THIỆN NGUYỆN – CHUNG TAY VÌ CỘNG ĐỒNG**.

### 12.1 Quỹ và chiến dịch
- Quỹ, chiến dịch, mục tiêu, người/đơn vị hưởng lợi, địa điểm, thời hạn, trạng thái.
- Quyên góp Pi và VND được ghi nhận riêng.
- Tình nguyện, hỗ trợ và các nguồn khác theo chính sách.

### 12.2 Khoản đóng góp
Đề xuất nguồn đóng góp gồm:
- Đóng góp tự nguyện.
- Khoản đóng góp liên quan đơn hàng, theo tỷ lệ đề xuất ban đầu **0,001%** (chưa được coi là quyết định tài chính cuối cùng).
- Nguồn khác được công bố.

Cần phê duyệt cách tính, cơ sở tính, làm tròn, thời điểm ghi nhận, điều chỉnh khi hủy/hoàn, trách nhiệm và công khai trước khi triển khai.

### 12.3 Chi và báo cáo
- Ghi khoản chi, loại tiền, người tạo, người duyệt và chứng từ.
- Đối chiếu số dư theo loại tiền.
- Báo cáo chiến dịch và lịch sử.
- Công khai minh bạch nhưng bảo vệ thông tin cá nhân của người thụ hưởng.
- Giao dịch đã xác nhận được giữ lịch sử; điều chỉnh bằng bản ghi mới.

Pi/VND quy đổi để tham khảo không đồng nghĩa với số tiền thực nhận. Báo cáo phải tách giá trị tham chiếu và thực thu.

## 13. Đăng ký nhu cầu pháo hoa – phạm vi tuân thủ

Mô-đun ở giai đoạn đầu chỉ thu thập đăng ký nhu cầu đối với sản phẩm thuộc phạm vi pháp luật cho phép; không tạo quy trình tự động bán, thanh toán hoặc hướng dẫn sử dụng sản phẩm nguy hiểm.

- Cần rà soát pháp luật hiện hành, nhà cung cấp đủ điều kiện và quy trình hợp pháp trước khi mở.
- Form có thể gồm thông tin liên hệ, khu vực, địa chỉ chi tiết khi thực sự cần, loại nhu cầu theo danh mục hợp pháp, số lượng dự kiến, thời gian dự kiến, ghi chú và đồng ý xử lý dữ liệu.
- Không thu giấy tờ định danh nếu không có căn cứ và nhu cầu pháp lý rõ ràng.
- Quyền xem, xuất và xử lý dữ liệu phải giới hạn cho nhân sự được cấp quyền.
- Có chính sách thời hạn lưu, xóa/ẩn danh và nhật ký truy cập.
- Trạng thái nghiệp vụ dự kiến: mới nhận, đã tiếp nhận, đang xác minh, đã liên hệ, chờ thông tin giá, chuyển sang quy trình hợp pháp, hoàn tất, hủy.
- Danh mục/giá chỉ từ nguồn hợp pháp và được xác minh.
- Xuất báo cáo phải bảo vệ dữ liệu và kiểm soát quyền.

## 14. AI, tin tức Pi và hỗ trợ

AI có thể hỗ trợ:
- Tìm kiếm, phân loại, so sánh sản phẩm.
- Soạn thảo nội dung sản phẩm.
- Phân loại yêu cầu hỗ trợ, đề xuất trả lời.
- Hỗ trợ kiểm duyệt và phát hiện spam/rủi ro.
- Tóm tắt thông tin và quy trình nội bộ.

Tin Pi: nguồn tin cần được kiểm tra, gắn nguồn và thời điểm; tránh coi nội dung chưa xác minh là thông tin chính thức. AI không thay thế quyết định pháp lý, tài chính, kiểm duyệt hoặc phê duyệt.

## 15. Kiến trúc kỹ thuật mục tiêu

### 15.1 Kiến trúc đề xuất
- **Frontend:** Next.js/React hoặc runtime tương thích đã được PoC xác nhận.
- **Runtime/hosting:** Cloudflare Workers; lựa chọn runtime phải qua PoC.
- **Database:** Cloudflare D1 (SQLite).
- **Media:** Cloudflare R2, với quy tắc kiểm soát truy cập và URL phù hợp.
- **Realtime/chat:** Durable Objects/WebSocket nếu PoC và nhu cầu xác nhận.
- **AI:** gọi từ server-side; quản lý secrets, giới hạn và chi phí.
- **Pi integration:** Pi SDK/API theo tài liệu chính thức và kiểm chứng server-side.
- **Observability:** log có giới hạn, metrics, báo cáo lỗi và audit log.

### 15.2 Quyết định nền tảng
Các tài liệu nguồn cũ có đề cập Supabase. Quyết định kiến trúc hiện tại của dự án là **loại bỏ Supabase khỏi kiến trúc mục tiêu và xây dựng trên Cloudflare D1**. Yêu cầu chức năng và các bài học từ tài liệu Supabase vẫn có thể được giữ, nhưng không coi Supabase là backend mục tiêu.

### 15.3 Runtime
Vinext và OpenNext là các phương án cần đánh giá bằng PoC; các nhận định về phiên bản, mức độ ổn định hoặc tương thích trong tài liệu nguồn là nhận định tại thời điểm rà soát và phải cập nhật trước khi cài đặt/triển khai. Chưa coi runtime nào được chọn cuối cùng nếu chưa có quyết định và bằng chứng.

## 16. Dữ liệu và nhóm bảng dự kiến

Các tên bảng dưới đây là **danh mục thiết kế**, không chứng minh đã tồn tại hoặc đã migration.

### 16.1 Tài khoản, shop và thương mại
- profiles, roles/role assignments, auth/linking records (thiết kế cụ thể cần chốt)
- sellers, shops, seller applications
- categories, products, product media, product variants/SKU
- inventory, inventory history, price history
- carts/cart items
- orders, order items, order state history
- rate configurations, rate snapshots
- payment records, payment verification, payment adjustments
- shipping records, tracking history
- COD reconciliation
- reviews, complaints, support requests
- financial ledger, seller payable, platform fees, refund/adjustment records

### 16.2 Cộng đồng
- `community_groups`
- `community_group_requests`
- `community_group_members`
- `community_group_messages`
- `community_posts`
- `community_comments`
- `community_reactions`
- `community_follows`
- `community_conversations`
- `community_conversation_members`
- `community_private_messages`
- `community_notifications`
- `community_reports`
- `community_moderation_logs`
- `community_media`

### 16.3 Thiện nguyện
- `charity_funds`
- `charity_campaigns`
- `charity_contributions`
- `charity_expenses`
- `charity_transactions`
- `charity_order_contributions`
- `charity_beneficiaries`
- `charity_reports`
- `charity_audit_logs`

### 16.4 Đăng ký nhu cầu pháo hoa
- `fireworks_registrations`
- `fireworks_registration_items`
- `fireworks_product_catalog`
- `fireworks_price_lists`
- `fireworks_registration_logs`

## 17. Bảo mật, riêng tư và vận hành

- RBAC server-side; kiểm tra quyền trên mọi API/action.
- Tenant isolation cho shop và nhóm.
- Secrets không được lưu trong client, Git hoặc log.
- Schema validation, rate limiting, CSRF/CORS phù hợp, chống spam.
- Cache không làm lộ dữ liệu người dùng, đơn hàng hoặc nội dung riêng tư.
- Upload kiểm soát loại tệp, kích thước, quét rủi ro, quyền truy cập và thời hạn lưu.
- Audit log cho phê duyệt, thay đổi quyền, tài chính, moderation và xuất dữ liệu.
- Backup, kiểm tra phục hồi, quy trình rollback và quản lý môi trường.
- Dev, staging và production tách biệt.
- Chính sách bảo vệ dữ liệu, retention, xóa/ẩn danh và quyền truy cập.
- Rà soát pháp lý trước khi triển khai các luồng Pi payment, thương mại, thiện nguyện và đăng ký pháo hoa.

## 18. Bảo toàn mã nguồn và tích hợp hệ thống cũ

Trước khi thay đổi API, runtime, cấu trúc hoặc dữ liệu:
1. Xác định chính xác môi trường và nhánh.
2. Kiểm tra backup và khả năng phục hồi.
3. Lập danh mục các API, tiện ích, schema, assets và hợp đồng dữ liệu đang tồn tại.
4. So sánh parity với chức năng mới.
5. Không xóa/ghi đè hệ thống cũ chỉ vì tài liệu đề xuất.
6. Migration có kế hoạch, kiểm tra, rollback và phê duyệt.
7. Cutover chỉ khi có bằng chứng, kiểm thử và phương án phục hồi.

Các tài liệu nguồn đề cập tiện ích giá, API tracking/pricing và schema cũ. Cần xác minh hiện trạng trước khi tích hợp; giữ lại tài sản cũ cho đến khi việc thay thế được chấp thuận.

## 19. Lộ trình G0–G9

### G0 – Chốt chính sách và yêu cầu
- Chốt mô hình nhà bán, chính sách sản phẩm, giao dịch, vận chuyển, tỷ giá.
- Rà soát pháp lý và dữ liệu cá nhân.
- Chốt tiêu chí MVP, môi trường và quản lý nguồn.

**Nghiệm thu:** danh sách quyết định có chủ sở hữu, trạng thái, ngày và nội dung rõ ràng.

### G1 – Nền tảng kỹ thuật và PoC
- Chọn runtime qua PoC.
- Kiểm chứng app routing, layout, metadata, form, API server-side, CSS, responsive, typecheck, build, local runtime.
- Kiểm tra Cloudflare, assets, cache, log, bảo vệ endpoint và rollback.
- Chưa mở chức năng thương mại nếu nền tảng chưa đạt.

**Nghiệm thu:** PoC có kết quả kiểm tra ghi lại; lựa chọn runtime được phê duyệt.

### G2 – Tài khoản và nhà bán
- Xác thực, liên kết tài khoản có kiểm chứng.
- Hồ sơ, đăng ký nhà bán, phê duyệt.
- RBAC và cô lập dữ liệu.
- Kiểm thử quyền seller/customer/admin.

### G3 – Danh mục và sản phẩm
- Danh mục, SKU, biến thể, media, tồn kho.
- Quy trình duyệt, ẩn, từ chối.
- Kiểm thử sản phẩm không được duyệt không hiển thị và shop isolation.

### G4 – Cửa hàng, giỏ hàng, checkout
- Storefront, giỏ, checkout.
- Server-side giá, stock và validation.
- Snapshot đơn hàng.
- Kiểm thử race condition tồn kho, giá và đơn trùng.

### G5 – Tỷ giá và Pi
- Chốt nguồn, tần suất, ngưỡng lỗi, mode và làm tròn.
- Pi Testnet flow và server-side verification.
- Idempotency, lỗi, timeout, trạng thái giao dịch.
- Đối chiếu và quy trình hoàn/điều chỉnh.

**Nghiệm thu:** end-to-end Testnet có bằng chứng, không dựa vào client.

### G6 – Vận chuyển và COD
- Nhập tracking thủ công, trạng thái, COD.
- Đối soát và xử lý giao thất bại, trả hàng, hủy.
- API carrier là bước sau.

### G7 – Sổ giao dịch và tài chính
- Ledger, khoản phải trả, phí, hoàn/điều chỉnh.
- Đối soát và báo cáo.
- Kiểm thử tính toàn vẹn, idempotency và quyền.

### G8 – Cộng đồng, thiện nguyện, đăng ký nhu cầu và hỗ trợ
- Triển khai từng mô-đun theo chính sách đã chốt.
- Moderation, privacy, reporting và audit.
- Không mở luồng đăng ký nhu cầu pháo hoa vượt quá phạm vi pháp luật được xác minh.

### G9 – Kiểm thử, beta và phát hành
- Functional, integration, security, privacy, performance và recovery.
- Kiểm thử giao dịch, hoàn/điều chỉnh, COD, quyền, moderation.
- Backup/restore, rollback, monitoring, support.
- Beta có phạm vi, tiêu chí và quy trình xử lý lỗi.

## 20. Tiêu chí nghiệm thu tổng quát

Một chức năng chỉ được đánh dấu hoàn thành khi:
- Mã nguồn được xác định.
- Kiểm tra type/lint/build (nếu áp dụng) có kết quả.
- Test chức năng và quyền có bằng chứng.
- Migration/DB status xác minh được, nếu có.
- Đã kiểm tra dữ liệu lỗi, duplicate và recovery phù hợp.
- Đã kiểm tra giao diện và trải nghiệm.
- Có tài liệu vận hành, rủi ro và rollback.
- Trạng thái được cập nhật chính xác.

## 21. Danh sách quyết định còn cần chốt

| ID | Quyết định | Trạng thái |
|---|---|---|
| D-01 | Runtime cuối cùng: Vinext/OpenNext hoặc phương án khác | Chưa chốt; cần PoC |
| D-02 | Nguồn và tần suất cập nhật tỷ giá MARKET_REFERENCE | Chưa chốt |
| D-03 | Quy tắc làm tròn Pi, ngưỡng stale/anomaly tỷ giá | Chưa chốt |
| D-04 | Cơ chế Pi payment, server verification, refund/adjustment | Cần xác minh |
| D-05 | Có custody/escrow hay không và điều kiện pháp lý | Không coi là có; cần đánh giá |
| D-06 | Phí vận chuyển, COD, đối soát, hủy/hoàn | Chưa chốt |
| D-07 | Ledger, khoản phải trả nhà bán và phí nền tảng | Chưa chốt |
| D-08 | Cách tính 0,001% đóng góp đơn hàng và điều chỉnh hoàn/hủy | Chưa chốt |
| D-09 | Quy tắc/moderation, retention, access cho chat | Cần chốt |
| D-10 | Phạm vi hợp pháp và quy trình dữ liệu đăng ký nhu cầu pháo hoa | Cần rà soát |
| D-11 | Phạm vi MVP và thứ tự triển khai | Theo roadmap, cần xác nhận |
| D-12 | API/legacy cutover, parity và rollback | Chưa chốt |

## 22. Theo dõi hiện trạng

Các tài liệu nguồn mô tả trạng thái tại những thời điểm khác nhau, bao gồm một starter/PoC, các API mẫu, tiện ích giá, schema SQL và các kế hoạch G1. Những trạng thái này là ghi nhận lịch sử, không phải xác nhận hiện trạng hôm nay.

Trước mỗi bước tiếp theo, thực hiện một rà soát trạng thái có bằng chứng:
- Repo/branch/commit.
- Cấu trúc tệp.
- Runtime/dependency đang dùng.
- DB/migration đã thực sự chạy.
- API và tính năng có kiểm thử.
- Deploy/environment.
- Các backup và trạng thái bảo toàn.

## 23. Quy tắc cập nhật tài liệu

- Tài liệu này là bản hợp nhất đề xuất; chủ dự án xác nhận trước khi coi là chuẩn chính thức.
- Mọi thay đổi kiến trúc phải cập nhật README, master document, decision register và lịch sử thay đổi.
- Không xóa tài liệu nguồn chỉ vì đã hợp nhất.
- Đánh dấu tài liệu cũ là lịch sử/được thay thế khi đã có quyết định, giữ liên kết và ngày.
- Không dùng một trạng thái “hoàn thành” chung cho code, migration, test và release.

## 24. Truy xuất nguồn

Bản hợp nhất dựa trên các phần nguồn:
- Đặc tả chức năng Pi Market v1.2 (xuất hiện hai lần trong tệp tổng hợp; hợp nhất một lần).
- Rà soát kiến trúc.
- Chỉ mục phiên bản tài liệu và quy tắc ưu tiên.
- Kế hoạch triển khai.
- Rà soát nền tảng/Runtime G1 và checklist.

Nội dung Supabase trong các tài liệu cũ được xem là lịch sử/đầu vào yêu cầu; kiến trúc mục tiêu Cloudflare D1 được ưu tiên theo quyết định hiện tại của dự án. Những nội dung không có bằng chứng hiện trạng được giữ ở trạng thái đề xuất hoặc cần xác minh.

---
