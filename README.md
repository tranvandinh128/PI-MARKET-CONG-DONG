# Pi Market Cộng Đồng

**Pi Market Cộng Đồng** định hướng xây dựng nền tảng thương mại đa nhà bán kết hợp cộng đồng, chat, thiện nguyện, tin Pi và các mô-đun dịch vụ phù hợp quy định pháp luật.

> Tài liệu kiến trúc và kế hoạch triển khai đầy đủ: [`docs/PI_MARKET_CONG_DONG_KIEN_TRUC_TONG_THE_VA_KE_HOACH_TRIEN_KHAI.md`](docs/PI_MARKET_CONG_DONG_KIEN_TRUC_TONG_THE_VA_KE_HOACH_TRIEN_KHAI.md)

## 1. Mục tiêu

- Marketplace đa nhà bán.
- Hỗ trợ Pi và quy đổi tham chiếu Pi/VND, cùng luồng COD riêng.
- Cộng đồng, bài viết, nhóm và chat.
- Thiện nguyện, báo cáo minh bạch.
- Tin tức Pi và hỗ trợ khách hàng.
- Mô-đun đăng ký nhu cầu chỉ trong phạm vi pháp luật được xác minh.

## 2. Mô-đun chính

1. Trang chủ
2. Sản phẩm và danh mục
3. Cửa hàng
4. Cộng đồng
5. Chat nhóm và tin nhắn
6. Thiện nguyện
7. Đăng ký nhu cầu pháo hoa – tuân thủ pháp luật
8. Tin Pi
9. Giỏ hàng và đơn hàng
10. Theo dõi vận chuyển
11. Tài khoản
12. Hỗ trợ

## 3. Kiến trúc mục tiêu

- Frontend: Next.js/React, lựa chọn runtime sau PoC.
- Runtime/hosting: Cloudflare Workers.
- Database: Cloudflare D1.
- Media: Cloudflare R2.
- Realtime: Durable Objects/WebSocket, nếu PoC xác nhận phù hợp.
- Pi: tích hợp theo tài liệu chính thức; xác nhận thanh toán ở server-side.

**Kiến trúc mục tiêu không sử dụng Supabase.** Các tài liệu hoặc schema Supabase cũ chỉ được giữ làm tài liệu lịch sử/đầu vào khi đánh giá yêu cầu, không phải backend mục tiêu.

## 4. Nguyên tắc

- Quyền được kiểm tra server-side.
- Super Admin không tự nâng quyền qua đăng ký công khai.
- Nhà bán được phê duyệt; dữ liệu cửa hàng được cô lập.
- Snapshot giá/tỷ giá/đơn hàng và nhật ký giao dịch.
- Không lưu secrets trong client, Git hoặc log.
- Bảo vệ dữ liệu cá nhân và nội dung riêng tư.
- Không coi chức năng là hoàn thành khi chưa có bằng chứng code, migration, test và release.
- Bảo toàn hệ thống/API cũ cho đến khi có kế hoạch tích hợp/cutover được phê duyệt.

## 5. Lộ trình

- **G0:** chốt chính sách, yêu cầu, pháp lý và phạm vi MVP.
- **G1:** nền tảng kỹ thuật và PoC runtime.
- **G2:** tài khoản, phân quyền và nhà bán.
- **G3:** danh mục, sản phẩm, tồn kho và kiểm duyệt.
- **G4:** cửa hàng, giỏ hàng, checkout.
- **G5:** tỷ giá và thanh toán Pi (Testnet, xác minh server-side).
- **G6:** vận chuyển và COD.
- **G7:** sổ giao dịch, đối soát và báo cáo.
- **G8:** cộng đồng, thiện nguyện, mô-đun đăng ký nhu cầu và hỗ trợ.
- **G9:** kiểm thử, beta, bảo mật, backup/restore và phát hành.

## 6. Trạng thái

Tài liệu nguồn ghi nhận nhiều trạng thái starter/PoC và kế hoạch ở các thời điểm khác nhau. README này không xác nhận những phần đó đã triển khai hoàn chỉnh. Cần rà soát repo, branch, DB/migration, kiểm thử và môi trường trước khi cập nhật trạng thái.

## 7. Tài liệu

- [Kiến trúc tổng thể và kế hoạch triển khai](docs/PI_MARKET_CONG_DONG_KIEN_TRUC_TONG_THE_VA_KE_HOACH_TRIEN_KHAI.md)

---

*README này là bản hợp nhất đề xuất. Giữ lại tài liệu nguồn và lịch sử; cập nhật trạng thái dự án dựa trên bằng chứng.*
