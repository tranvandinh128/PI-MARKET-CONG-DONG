# PI MARKET CỘNG ĐỒNG — Source starter

Đây là bộ khung khởi đầu (starter), chưa phải sàn thương mại điện tử hoàn chỉnh và chưa được kết nối tài khoản thật.

## Mục tiêu
Sàn đa nhà bán hàng, người bán có gian hàng riêng; chủ sàn duyệt người bán và duyệt sản phẩm; khách mua hàng, thanh toán hàng hóa bằng Pi, phí vận chuyển bằng VND; người bán nhập mã vận đơn; quản trị theo dõi và đối soát.

## Kiến trúc đề xuất
- Giao diện: Next.js + TypeScript, ưu tiên mobile-first.
- Hosting/API: Cloudflare Pages + Pages Functions.
- Cơ sở dữ liệu: Supabase PostgreSQL + Row Level Security.
- Đăng nhập Pi: Pi SDK; cần xác minh giao dịch ở máy chủ.
- Vận chuyển: giai đoạn đầu nhập hãng vận chuyển + mã vận đơn; giai đoạn sau tích hợp API hãng vận chuyển.
- Ảnh sản phẩm: object storage/CDN.
- Tin tức Pi: hệ thống bài viết có biên tập và duyệt nội dung.

## Quy tắc giá
Người bán nhập giá gốc bằng VND. Chủ sàn chọn một trong hai chế độ:
1. FIXED: admin nhập VND/Pi.
2. MARKET_REFERENCE: lấy PI/USDT từ nguồn thị trường được cấu hình và nhân với USDT/VND.
Công thức: Pi = giá hàng VND / tỷ giá VND cho 1 Pi.
Khóa tỷ giá, số Pi, giá VND và phí vận chuyển vào từng đơn tại thời điểm checkout. Phí vận chuyển là khoản VND riêng, không cộng vào số Pi.

## Quy tắc an toàn
- Không lưu private key/secret của ví trong trình duyệt hoặc repository.
- Không tin số Pi do client gửi lên; máy chủ phải xác minh giao dịch với Pi Platform.
- Không tự nhận hệ thống có escrow thực sự chỉ vì có bảng số dư nội bộ. Việc giữ/giải ngân Pi cần kiểm chứng khả năng API, mô hình ví và rà soát pháp lý.
- COD phải có trạng thái thu tiền/đối soát riêng; không đánh đồng với thanh toán Pi.
- Mọi thao tác duyệt, khóa, hoàn tiền, điều chỉnh số dư phải có audit log.
- Bật RLS và kiểm thử quyền truy cập trước khi đưa dữ liệu thật lên.

## Cấu trúc
- `supabase/schema.sql`: schema khởi đầu cho người dùng, gian hàng, sản phẩm, đơn hàng, vận đơn, thanh toán, audit log.
- `src/lib/pricing.ts`: hàm tính giá Pi thuần, có thể kiểm thử.
- `functions/api/pricing/index.ts`: endpoint mẫu đọc cấu hình tỷ giá.
- `functions/api/orders/tracking.ts`: endpoint mẫu cập nhật mã vận đơn.
- `docs/IMPLEMENTATION_PLAN.md`: thứ tự triển khai và tiêu chí nghiệm thu.

## Chạy tiếp
1. Tạo repository riêng `PI-MARKET-CONG-DONG`.
2. Tạo Supabase project và cấu hình secrets bằng Cloudflare/Supabase dashboard, không đưa secrets vào Git.
3. Triển khai schema sau khi rà soát RLS.
4. Xây dựng giao diện và API theo từng giai đoạn trong kế hoạch.
5. Chạy kiểm thử bảo mật, thanh toán, vận chuyển và đối soát trước khi mở bán thật.

Các endpoint hiện tại là khung tham khảo; cần hoàn thiện xác thực, phân quyền, kiểm tra dữ liệu, xử lý lỗi và tích hợp nhà cung cấp trước khi production.
