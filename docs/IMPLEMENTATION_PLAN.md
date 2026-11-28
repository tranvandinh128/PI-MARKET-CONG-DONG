# KẾ HOẠCH TRIỂN KHAI PI MARKET CỘNG ĐỒNG

## 1. Mục tiêu sản phẩm
Xây dựng sàn thương mại điện tử đa nhà bán hàng. Mỗi người bán có gian hàng và trang quản trị riêng; chủ sàn là Super Admin, duyệt nhà bán hàng, duyệt sản phẩm, giám sát chất lượng, đơn hàng, thanh toán, vận chuyển, nội dung và báo cáo.

## 2. Vai trò
- Super Admin (chủ sàn): toàn quyền cấu hình, duyệt/từ chối người bán và sản phẩm, khóa/mở gian hàng, quản lý đơn, khiếu nại, thanh toán, phí, tỷ giá, nội dung, báo cáo và nhật ký.
- Seller (nhà bán hàng): quản lý hồ sơ gian hàng, sản phẩm, tồn kho, đơn hàng, đóng gói, chọn hãng vận chuyển, nhập mã vận đơn, xử lý yêu cầu của khách.
- Customer (người mua): tìm kiếm, đặt hàng, thanh toán, theo dõi, xác nhận nhận hàng, đánh giá và khiếu nại.
- Support/Moderator (tùy chọn): hỗ trợ khách hàng, kiểm duyệt theo phạm vi được cấp, không có quyền tài chính nếu không được cấp.

## 3. Phân hệ chức năng
1. Website công khai: Trang chủ giới thiệu sàn, danh mục, trang sản phẩm, gian hàng, tìm kiếm, tin tức Pi, chính sách, liên hệ.
2. Tài khoản: đăng ký/đăng nhập, hồ sơ, xác minh thông tin; Pi login là phương thức tích hợp cho chức năng Pi.
3. Gian hàng: đăng ký, xét duyệt, hồ sơ, logo/ảnh bìa, địa chỉ lấy hàng, chính sách bán hàng.
4. Sản phẩm: tạo/sửa, ảnh, giá VND, SKU, tồn kho, nguồn gốc, mô tả, thuộc tính; trạng thái draft/pending/approved/rejected/suspended.
5. Kiểm duyệt: hàng chờ duyệt, lý do từ chối, lịch sử duyệt, báo cáo hàng giả/hàng kém chất lượng, ẩn sản phẩm và khóa shop.
6. Giỏ hàng/checkout: tính giá, tồn kho, địa chỉ nhận, phí vận chuyển, khóa tỷ giá và tổng tiền.
7. Đơn hàng: tạo đơn, xác nhận, đóng gói, giao vận, giao thành công, hoàn/hủy, tranh chấp.
8. Vận chuyển: giai đoạn đầu seller chọn hãng và nhập mã vận đơn; người mua xem mã và trạng thái. Giai đoạn sau tích hợp API hãng vận chuyển để đồng bộ tự động.
9. Thanh toán: Pi cho tiền hàng; VND cho phí vận chuyển; COD là lựa chọn thu tiền khi nhận theo chính sách được công bố. Tách rõ trạng thái payment, shipping và order.
10. Ví/đối soát: sổ cái giao dịch bất biến, khoản phải trả seller, phí sàn, hoàn tiền, đối soát COD. Không hiển thị số dư nội bộ như Pi on-chain nếu chưa có giao dịch tương ứng.
11. Tỷ giá: chế độ cố định do admin nhập hoặc tham chiếu PI/USDT từ nguồn cấu hình x USDT/VND. Ghi nguồn, thời điểm lấy, thời hạn hiệu lực và khóa tỷ giá trong đơn.
12. Đánh giá/khiếu nại: đánh giá sau mua, bằng chứng, yêu cầu đổi trả/hoàn tiền, quy trình xử lý.
13. Tin tức Pi: biên tập, phân loại, duyệt và xuất bản; ghi nguồn, ngày cập nhật.
14. Báo cáo: doanh thu, GMV, đơn hàng, seller, sản phẩm chờ duyệt, tỷ lệ hủy/hoàn, phí sàn, khoản phải trả, COD chờ đối soát.
15. Bảo mật: RLS, RBAC, audit log, rate limiting, sao lưu, giám sát, chống gian lận.

## 4. Quy tắc nghiệp vụ đã chốt trong bản thiết kế
- Người bán nhập giá hàng bằng VND.
- Khách xem số tiền hàng bằng Pi; phí vận chuyển được hiển thị và thu riêng bằng VND.
- Chủ sàn chọn chế độ tỷ giá áp dụng thống nhất: FIXED hoặc MARKET_REFERENCE.
- MARKET_REFERENCE: PI/VND = PI/USDT x USDT/VND.
- Pi phải được tính từ giá hàng VND chia cho VND/Pi; làm tròn theo quy tắc công bố.
- Khóa tỷ giá, giá VND, số Pi, phí vận chuyển, hãng vận chuyển và địa chỉ vào snapshot đơn hàng.
- Seller phải được duyệt trước khi mở bán; từng sản phẩm phải được Super Admin duyệt trước khi công khai.
- Seller chịu trách nhiệm về tính hợp pháp, nguồn gốc, mô tả, chất lượng, đóng gói và giao hàng; sàn có quyền kiểm duyệt, tạm ẩn, yêu cầu chứng từ và xử lý vi phạm.
- Người bán nhập hãng vận chuyển và mã vận đơn; đồng bộ trạng thái tự động chỉ khả thi khi có API/đối tác vận chuyển phù hợp.
- COD và Pi là hai luồng thanh toán khác nhau, phải theo dõi và đối soát riêng.

## 5. Thứ tự thực hiện — lộ trình đề xuất

### Giai đoạn 0 — Chốt yêu cầu và pháp lý
- Chốt tên, nhận diện, tên miền, mô hình vận hành.
- Chốt chính sách người bán, hàng hóa bị cấm/hạn chế, đổi trả, khiếu nại, phí sàn, COD.
- Rà soát pháp lý thương mại điện tử, bảo vệ người tiêu dùng, thuế, dữ liệu cá nhân, thanh toán và tài sản số tại Việt Nam.
- Chọn mô hình vận chuyển: nhập mã thủ công trước hay tích hợp API ngay.
**Nghiệm thu:** tài liệu yêu cầu (PRD), quy chế sàn, sơ đồ nghiệp vụ được duyệt.

### Giai đoạn 1 — Nền tảng kỹ thuật
- Tạo GitHub repository riêng.
- Tạo môi trường development/staging/production.
- Tạo Supabase project, schema, migrations, RLS.
- Cấu hình Cloudflare Pages/Functions, secrets và domain.
- Thiết lập CI, lint, typecheck, test và backup.
**Nghiệm thu:** deploy được bản khung; không lộ secret; kiểm thử quyền truy cập đạt.

### Giai đoạn 2 — Tài khoản và gian hàng
- Đăng ký/đăng nhập và hồ sơ.
- Đăng ký gian hàng, tải giấy tờ cần thiết.
- Admin duyệt/từ chối, ghi lý do.
- Seller dashboard và phân quyền theo shop.
**Nghiệm thu:** seller A không đọc/sửa dữ liệu seller B.

### Giai đoạn 3 — Sản phẩm và kiểm duyệt
- CRUD sản phẩm, ảnh, SKU, tồn kho, giá VND.
- Luồng chờ duyệt/duyệt/từ chối/ẩn.
- Nhật ký duyệt và báo cáo vi phạm.
**Nghiệm thu:** sản phẩm chưa duyệt không xuất hiện công khai.

### Giai đoạn 4 — Cửa hàng công khai và mua hàng
- Trang chủ, danh mục, tìm kiếm, chi tiết sản phẩm, gian hàng.
- Giỏ hàng, địa chỉ nhận, kiểm tra tồn kho.
- Checkout và tạo đơn snapshot.
**Nghiệm thu:** khách tạo được đơn đúng giá, đúng tồn kho.

### Giai đoạn 5 — Tỷ giá và thanh toán Pi
- Trang cấu hình tỷ giá cho admin.
- Kết nối nguồn giá PI/USDT và nguồn USDT/VND có kiểm chứng.
- Chế độ cố định và chế độ tham chiếu.
- Tính giá Pi, làm tròn, lưu snapshot.
- Tích hợp Pi SDK và xác minh/approve/complete phía server theo tài liệu chính thức.
- Xử lý idempotency, giao dịch thất bại, giao dịch trùng, hoàn tiền.
**Nghiệm thu:** giao dịch testnet end-to-end; không ghi nhận thanh toán chỉ dựa trên client.

### Giai đoạn 6 — Vận chuyển và COD
- Seller chọn hãng vận chuyển, nhập mã vận đơn, ngày gửi.
- Customer theo dõi mã vận đơn và trạng thái.
- COD: trạng thái thu tiền, tiền thu hộ, phí vận chuyển và đối soát.
- Sau MVP mới tích hợp API hãng vận chuyển đã ký kết.
**Nghiệm thu:** trạng thái đơn, vận chuyển và thanh toán không mâu thuẫn.

### Giai đoạn 7 — Sổ cái, ví và đối soát
- Sổ cái giao dịch, phí sàn, khoản phải trả seller, hoàn tiền.
- Quy trình xác nhận nhận hàng, xử lý tranh chấp và giải ngân.
- Thiết kế custody/escrow chỉ sau khi xác minh khả năng kỹ thuật, điều khoản Pi và pháp lý.
**Nghiệm thu:** đối soát được từng đơn từ đầu đến cuối; có audit log.

### Giai đoạn 8 — Tin tức, đánh giá và quản trị nâng cao
- Tin tức Pi, chuyên mục, biên tập và duyệt.
- Đánh giá người bán/sản phẩm.
- Khiếu nại, đổi trả, cảnh báo hàng vi phạm.
- Dashboard tổng hợp, xuất CSV/PDF.
**Nghiệm thu:** admin theo dõi được hoạt động và truy vết xử lý.

### Giai đoạn 9 — Kiểm thử và khai trương
- Kiểm thử chức năng, tải, bảo mật, RLS, thanh toán, hoàn/hủy, COD.
- Kiểm thử sao lưu/khôi phục và quy trình hỗ trợ.
- Chạy beta với nhóm seller nhỏ, xử lý lỗi rồi mở rộng.
**Nghiệm thu:** checklist production được ký duyệt; có giám sát và phương án xử lý sự cố.

## 6. Việc chủ sàn cần chuẩn bị
1. Tên miền và tài khoản GitHub/Cloudflare.
2. Tài khoản Supabase.
3. Tài khoản Pi Developer/ứng dụng Pi và môi trường Testnet trước.
4. Quyết định phí sàn, chính sách người bán, đổi trả, COD.
5. Danh sách nhóm hàng được phép kinh doanh và nhóm hàng cấm/hạn chế.
6. Chọn đơn vị vận chuyển và phương án tích hợp.
7. Quy định tỷ giá, nguồn dữ liệu, thời gian khóa giá và mức làm tròn.
8. Thông tin pháp nhân/đầu mối vận hành và tư vấn pháp lý cần thiết.

## 7. Rủi ro và lưu ý bắt buộc
- Không được gọi ví nội bộ là ví escrow Pi thực sự nếu chưa có cơ chế giữ tài sản hợp lệ.
- Không lưu private key trong mã nguồn, trình duyệt, GitHub hoặc log.
- Nguồn tỷ giá phải có kiểm tra dữ liệu cũ, mất kết nối, độ lệch bất thường và thời gian cập nhật.
- Đơn hàng phải lưu snapshot giá và tỷ giá, không tính lại theo tỷ giá hiện tại.
- Phí vận chuyển VND cần ghi rõ người thu, cách thu, hoàn phí và đối soát.
- Trạng thái đơn hàng, thanh toán, vận chuyển phải tách biệt.
- Cần xác minh quy định pháp luật Việt Nam trước khi vận hành công khai.

## 8. Phạm vi MVP khuyến nghị
Ra mắt trước với: tài khoản, duyệt seller, gian hàng, duyệt sản phẩm, trang mua hàng, checkout, Pi Testnet, nhập mã vận đơn thủ công, COD theo dõi riêng, dashboard admin cơ bản. Sau khi chạy ổn định mới mở rộng escrow/custody, API vận chuyển, tự động đối soát và phân tích nâng cao.
