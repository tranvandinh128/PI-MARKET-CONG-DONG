# PI MARKET CỘNG ĐỒNG

**Nền tảng thương mại đa nhà bán kết hợp cộng đồng và hệ sinh thái Pi.**

Pi Market Cộng Đồng hướng tới một môi trường mua sắm, giao thương và
chia sẻ, trong đó người dùng có tài khoản cá nhân, người bán được xét
duyệt, quản trị tập trung và các trợ lý AI hỗ trợ theo từng vai trò.

> **Trạng thái:** README giới thiệu dự án và định hướng kiến trúc. Các
> chức năng được mô tả không mặc nhiên đã triển khai hoặc phát hành. Vui
> lòng xem tài liệu kiến trúc để biết phạm vi và trạng thái chi tiết.

## 1. Các khu vực chính

-   Trang chủ, sản phẩm, danh mục và gian hàng.
-   Tài khoản cá nhân, đơn hàng và lịch sử giao dịch.
-   Đăng ký bán hàng và quy trình xét duyệt.
-   Khu vực người bán: sản phẩm, đơn hàng, doanh thu, nghĩa vụ thanh
    toán và lịch sử.
-   Trung tâm quản trị: thành viên, người bán, quản trị viên, phí, tỷ
    giá, thanh toán, đối soát.
-   Tin tức, bài viết và thông báo cộng đồng.
-   Trung tâm hỗ trợ và quản lý khiếu nại.
-   AI Hub, Trợ lý AI quản trị và Trợ lý AI bán hàng.

## 2. Đăng nhập và phân quyền

Người dùng đăng nhập qua một cổng chung và được chuyển đến Tài khoản cá
nhân.

-   **Customer:** mua sắm và sử dụng chức năng thành viên.
-   **Seller pending:** đã gửi hồ sơ đăng ký bán hàng, chờ xét duyệt.
-   **Seller:** người bán đã được phê duyệt.
-   **Admin/Moderator/Support:** chỉ có các quyền được Super Admin cấp.
-   **Super Admin:** chủ hệ thống, kiểm soát quản trị và cấp/thu hồi
    quyền.

Phân quyền phải được xác minh phía máy chủ. Người bán không được truy
cập trang quản trị chỉ bằng cách biết đường dẫn.

## 3. Thương mại, Pi và phí

-   Người bán có thể chọn niêm yết sản phẩm bằng Pi hoặc VNĐ.
-   Super Admin lựa chọn tỷ giá tham chiếu toàn hệ thống: tỷ giá cố định
    hoặc giá thị trường từ nguồn được cấu hình.
-   Cấu hình phí nền tảng và khoản thu khác có công tắc bật/tắt, ô nhập
    tỷ lệ phần trăm.
-   Bố trí thông tin ví Pi và tài khoản ngân hàng nhận từng khoản.
-   Đơn hàng lưu snapshot giá, tỷ giá, phí và đơn vị tiền tại thời điểm
    giao dịch.
-   Không tự đặt mức phí mặc định; quản trị viên cấu hình khi cần.

Khoản thu Nhà nước phải có căn cứ, chủ thể thu và quy trình phù hợp;
không mặc định nền tảng là cơ quan thu thuế hoặc đơn vị thu hộ.

## 4. Nghĩa vụ và lịch sử thanh toán người bán

Người bán xem nghĩa vụ, thông tin thanh toán được kích hoạt, khai báo đã
thanh toán và gửi chứng từ. Thời hạn thiết kế là 10 ngày; quá hạn có thể
tạm khóa quyền bán hàng nhưng không xóa tài khoản, gian hàng hoặc lịch
sử.

Quản trị viên kiểm tra chứng từ và xác nhận. Việc người bán gửi khai báo
không tự động có nghĩa là khoản tiền đã được xác nhận. Lịch sử thanh
toán được lưu ở cả người bán và quản trị viên; mỗi lần phát sinh là một
bản ghi mới, không ghi đè lịch sử cũ. Email thông báo quản trị viên khi
có hồ sơ mới; phê duyệt diễn ra trong trang quản trị đã xác thực.

## 5. Tin tức và Trợ lý AI quản trị

Trung tâm quản trị có khu vực quản lý tin tức/bài viết và Trợ lý AI hỗ
trợ: - Soạn tin tức Pi Network và thông báo Ban quản trị. - Viết, biên
tập và chuẩn hóa bài viết. - Tạo tiêu đề, mô tả, từ khóa và dàn ý. - Tóm
tắt tài liệu, đề xuất nội dung và media. - Chuẩn bị hướng dẫn, FAQ và kế
hoạch nội dung.

AI tạo bản nháp; người có thẩm quyền kiểm tra và phê duyệt trước khi
xuất bản.

## 6. Công nghệ mục tiêu

-   Frontend: Next.js/React hoặc runtime tương thích đã PoC.
-   Hosting/runtime: Cloudflare Workers.
-   Database: Cloudflare D1.
-   Media: Cloudflare R2.
-   AI: xử lý phía server, có kiểm soát quyền, secrets, ngân sách và
    nhật ký.
-   Pi: tích hợp SDK/API phù hợp và xác minh phía server.

Các lựa chọn runtime, tích hợp và tính năng chỉ được coi là hoàn tất sau
khi có bằng chứng kiểm thử và phát hành.

## 7. Tài liệu dự án

Tài liệu kiến trúc và kế hoạch triển khai chi tiết:

-   `docs/PI_MARKET_CONG_DONG_KIEN_TRUC_TONG_THE_VA_KE_HOACH_TRIEN_KHAI_v1.3.md`

Tài liệu phiên bản trước được giữ lại để tra cứu lịch sử, không ghi đè.

## 8. Nguyên tắc phát triển

1.  Rà soát repo, branch, commit, cấu trúc mã nguồn và D1 trước khi thay
    đổi.
2.  Không tạo trùng bảng hoặc migration.
3.  Bảo vệ Super Admin và kiểm tra quyền ở server-side.
4.  Lưu audit cho giao dịch, cấu hình phí, tỷ giá và hành động quản trị.
5.  Không để AI tự thực hiện hành động rủi ro hoặc xuất bản nội dung khi
    chưa có phê duyệt.
6.  Mỗi giai đoạn có kiểm thử và tiêu chí nghiệm thu.
7.  Không tuyên bố chức năng đã hoàn thành nếu chưa có bằng chứng.

------------------------------------------------------------------------

**Pi Market Cộng Đồng -- Kết nối mua sắm, giao thương và chia sẻ.**
