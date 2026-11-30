# BỘ CÔNG NGHỆ CHUẨN CHO CÁC DỰ ÁN WEB

Tài liệu này xác định bộ công nghệ ưu tiên sử dụng khi xây dựng các dự án web mới.

## 1. Bộ công nghệ

- **Visual Studio Code (VS Code):** môi trường chỉnh sửa và quản lý mã nguồn.
- **Node.js:** môi trường chạy JavaScript.
- **npm:** quản lý gói và thư viện dự án.
- **React:** xây dựng giao diện người dùng.
- **TypeScript:** phát triển mã nguồn có kiểu dữ liệu.
- **Vite:** công cụ phát triển và biên dịch ứng dụng web.
- **Vinext:** nền tảng tương thích Next.js được sử dụng trong bộ công nghệ hiện tại.
- **Cloudflare Workers:** chạy ứng dụng và các chức năng máy chủ.
- **Cloudflare D1:** cơ sở dữ liệu SQLite trên Cloudflare.
- **Wrangler:** công cụ dòng lệnh để quản lý, kiểm tra và triển khai Cloudflare.
- **GitHub:** lưu trữ mã nguồn, quản lý phiên bản, đồng bộ và phối hợp phát triển.

## 2. Nguyên tắc áp dụng

1. Ưu tiên bộ công nghệ trên khi xây dựng các dự án web mới.
2. Không tự ý thay đổi framework, cơ sở dữ liệu hoặc nền tảng nếu chưa có lý do kỹ thuật rõ ràng và chưa trao đổi với chủ dự án.
3. Tận dụng các công cụ đã cài đặt và môi trường làm việc hiện có.
4. Thiết kế ứng dụng theo hướng bảo mật, dễ bảo trì, có khả năng mở rộng và triển khai.
5. Các tích hợp bên ngoài như Pi Network, Google Authentication, email, AI hoặc thanh toán có thể cần cấu hình riêng, thông tin xác thực và dịch vụ tương ứng; việc bổ sung này không mặc nhiên yêu cầu thay đổi bộ công nghệ cốt lõi.
6. Khi hướng dẫn thao tác, ưu tiên VS Code, PowerShell và các quy trình làm việc hiện có.

## 3. Yêu cầu khi bắt đầu dự án mới

Khi chủ dự án yêu cầu sử dụng **“Bộ công nghệ chuẩn đã lưu”**, hãy ưu tiên áp dụng bộ công nghệ và các nguyên tắc trong tài liệu này. Trước khi triển khai, kiểm tra cấu trúc dự án và môi trường hiện có; không ghi đè, xóa hoặc thay đổi dữ liệu hay cấu hình quan trọng khi chưa được cho phép.

---
