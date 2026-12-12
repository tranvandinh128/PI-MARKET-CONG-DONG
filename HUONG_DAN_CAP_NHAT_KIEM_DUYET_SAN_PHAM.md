# Cập nhật quy trình kiểm duyệt sản phẩm Pi Market Cộng Đồng

## Quy tắc quyền hạn

- Chỉ tài khoản có ID `4527caaa-054b-4ff5-ae4b-f491e2c7d0ad` được xem hàng chờ và phê duyệt/từ chối sản phẩm.
- Tài khoản được ủy quyền có thể duyệt sản phẩm của chính mình và của mọi người bán khác.
- Người bán thông thường không thể tự duyệt sản phẩm.
- Quyền được kiểm tra ở cả API Worker và trigger D1, không phụ thuộc việc ẩn/hiện nút trên giao diện.

## Thay đổi

1. API kiểm duyệt chỉ chấp nhận đúng tài khoản được ủy quyền, ngoài các điều kiện Super Admin, tài khoản hoạt động và email đã xác minh.
2. Trigger D1 cho phép tài khoản được ủy quyền duyệt sản phẩm của chính mình; các tài khoản khác bị từ chối.
3. Gỡ điều kiện bắt buộc phải có tỷ giá Pi đang hoạt động mới được phê duyệt. Giá niêm yết VND vẫn là giá sản phẩm; giá quy đổi Pi có thể chưa hiển thị cho đến khi cấu hình tỷ giá toàn hệ thống được bật. Điều này tránh việc cấu hình tỷ giá Pi chưa hoàn tất chặn toàn bộ việc công khai sản phẩm.
4. Danh mục công khai vẫn chỉ lấy sản phẩm có `product_status = 'approved'`, gian hàng đang hoạt động và chủ gian hàng hợp lệ.

## Cập nhật D1

Migration mới: `migrations/0020_single_product_review_authority.sql`.

**Không chạy migration trên cơ sở dữ liệu thật trước khi sao lưu D1.** Migration chỉ thay trigger kiểm duyệt sản phẩm; không xóa hoặc sửa dữ liệu sản phẩm hiện có. Sau khi sao lưu, chạy tại thư mục dự án:

```powershell
npx.cmd wrangler d1 execute yeupi-db --remote --file migrations/0020_single_product_review_authority.sql
```

Sau đó triển khai Worker theo quy trình phát hành hiện tại của dự án.

## Kiểm tra đã thực hiện trong gói mã nguồn

- Đã áp dụng migrations 0001–0009 và migration 0020 trên SQLite thử nghiệm.
- Đã xác nhận tài khoản được ủy quyền duyệt được sản phẩm của chính mình.
- Đã xác nhận tài khoản được ủy quyền duyệt được sản phẩm của người bán khác.
- Đã xác nhận người bán thông thường không thể tự duyệt.
- Đã xác nhận sản phẩm dùng tỷ giá Pi toàn hệ thống vẫn có thể được phê duyệt khi tỷ giá chưa bật; trạng thái sản phẩm chuyển thành `approved`.
- Chưa chạy kiểm thử TypeScript/build toàn dự án trong môi trường đóng gói này vì ZIP không chứa `node_modules`; bộ test Node hiện tại cũng không nạp trực tiếp TypeScript bằng Node 22.16.0 mặc định. Cần chạy build bằng môi trường dự án sau khi giải nén.

## Lưu ý bảo mật

ID tài khoản được ủy quyền được cố định trong API và trigger D1 theo tài khoản Super Admin đã xác định từ dữ liệu kiểm tra trước đó. Nếu anh thay tài khoản chủ quản trong tương lai, cần cập nhật đồng thời ID trong `lib/catalog/product-review.ts` và migration tương ứng bằng một bản migration mới.
