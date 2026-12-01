# PI MARKET CỘNG ĐỒNG
## Nền tảng thương mại cộng đồng – AI Hub và Trung tâm hỗ trợ thông minh

**README hợp nhất nâng cao – đồng bộ kiến trúc v1.2 | 30/11/2026**

Pi Market Cộng Đồng định hướng xây dựng nền tảng thương mại đa nhà bán kết hợp cộng đồng, giao dịch, tiện ích Pi Network, thiện nguyện, dịch vụ hỗ trợ và hệ thống AI có khả năng điều phối nhiều Agent/Provider.

> README mô tả kiến trúc và kế hoạch. Không mặc nhiên xác nhận chức năng, API, migration, Provider AI hoặc deployment đã hoàn thành.

## 1. Tầm nhìn

- Thương mại đa nhà bán.
- Cộng đồng và tương tác.
- Cửa hàng, sản phẩm, đơn hàng, vận chuyển.
- Luồng thanh toán và đối soát được xác minh.
- Thiện nguyện và các mô-đun cộng đồng.
- Trung tâm hỗ trợ thông minh.
- AI Hub điều phối AI dùng chung.
- Quản trị có phân quyền, nhật ký và báo cáo.

## 2. Khu vực chức năng

Trang chủ; sản phẩm; danh mục; cửa hàng; giỏ hàng; đơn hàng; thanh toán; vận chuyển; cộng đồng; chat; tin nhắn; thiện nguyện; mô-đun đăng ký nhu cầu hợp pháp; tin tức Pi; tài khoản; Trung tâm hỗ trợ; AI Hub và khu vực điều hành AI.

## 3. Kiến trúc nền tảng

- Frontend: Next.js/React hoặc runtime đã PoC.
- Runtime/hosting: Cloudflare Workers, qua kiểm chứng.
- Database: Cloudflare D1.
- Media: Cloudflare R2.
- Realtime: Durable Objects/WebSocket nếu PoC xác nhận.
- AI: server-side, secrets, limits.
- Pi: SDK/API chính thức và server verification.

**Backend mục tiêu: Cloudflare D1.** Supabase là tài liệu lịch sử/đầu vào yêu cầu, không phải backend mục tiêu hiện tại.

## 4. Quyền và bảo mật

Server-side authentication/authorization; seller approval và tenant isolation; admin/support quyền hạn cụ thể; Super Admin provision riêng; AI không vượt quyền; secrets không ở client/Git/log; dữ liệu riêng chỉ truy cập theo quyền; hành động rủi ro cần approval/audit; validation, rate limits, privacy, retention và recovery.

## 5. Commerce và đối soát

Quản lý seller/shop, sản phẩm/SKU, inventory, order, shipping, COD, payment, reconciliation và ledger. Tỷ giá có FIXED và MARKET_REFERENCE. Checkout snapshot lưu nguồn, thời điểm, giá, quy đổi và thông tin đối chiếu. Pi payment xác minh server-side, idempotency, error handling và audit. Không mặc nhiên có custody/escrow/auto-refund.

## 6. Cộng đồng và các mô-đun

Cộng đồng: groups, posts, comments, chat, notifications, moderation và privacy. Thiện nguyện: funds, campaigns, contributions, expenses, reports, audit. Registration module phải rà soát pháp luật, thu thập tối thiểu, phân quyền và retention.

## 7. AI Hub

AI Hub điều phối task theo capability, policy, quyền, availability, chi phí và suitability; provider-neutral.

### Thành phần
API Gateway/Task Intake; Task Manager; Provider/Model/Agent/Capability Registries; Intelligent Router; Dispatcher/Delegation; Workflow Engine; Supervisor; Recovery/Fallback; Security Gate; Context/Memory; Usage/Cost; Logs/Audit; Dashboard.

### Luồng
Chức năng gửi task → server xác thực/permission/limits → router chọn → dispatcher → workflow/tool trong policy → supervisor → recovery/human review nếu cần → log/usage → trả kết quả. Hành động rủi ro cần approval.

## 8. AI Assistant

- **AI Seller:** phân tích ảnh/list/tệp, chuẩn hóa, nghiên cứu tham khảo, tạo draft; seller xác nhận.
- **AI Admin:** hỗ trợ nội dung, tin tức, thông báo, FAQ, chính sách, SEO, chiến dịch; người có quyền xác nhận trước publish.
- **AI User:** hướng dẫn, khám phá sản phẩm và giải đáp theo quyền.
- **AI Executive:** tổng hợp tình hình, trends, tồn đọng, rủi ro, case và đề xuất; dựa trên dữ liệu thật, có nguồn.

## 9. Trung tâm AI chăm sóc khách hàng

Đây là hệ thống tiếp nhận, phân loại, hướng dẫn, kết nối seller, theo dõi, lưu nhật ký, cảnh báo, điều phối và báo cáo.

### Tầng 1 – AI Customer Support
Tiếp nhận 24/7; phân loại; hướng dẫn thông thường; tạo case ID; xác định seller/bộ phận; kết nối và theo dõi.

### Tầng 2 – Complaint Operations
Case, buyer/seller/transaction, timeline, tài liệu, SLA, AI summary, đề xuất; admin theo dõi và quyết định.

### Tầng 3 – Executive Assistant
Tổng hợp, tồn đọng/quá hạn/rủi ro, daily report, Email, alert và truy vấn quản trị.

### Quy trình
1. Thành viên gửi yêu cầu và tài liệu.
2. AI phân loại và xác định mức.
3. Tạo case, timestamp và liên kết dữ liệu.
4. AI hướng dẫn hoặc liên hệ seller/bộ phận qua kênh được phép.
5. Theo dõi phản hồi, SLA và nhắc việc.
6. Chuyển admin nếu phức tạp.
7. Cảnh báo ngay nếu nghiêm trọng.
8. Admin quyết định và ghi nhận.
9. Đóng theo quy trình; lưu audit.

### Phân cấp
- Mức 1: hỏi đáp thông thường.
- Mức 2: hỗ trợ giao dịch, liên hệ seller.
- Mức 3: khiếu nại/tranh chấp, admin giám sát.
- Mức 4: nghiêm trọng, cảnh báo ngay và chuyển admin.

AI không tự xử phạt, khóa tài khoản, hoàn tiền, kết luận vi phạm hoặc quyết định tranh chấp cuối cùng nếu chưa có quyền/approval.

### Dashboard và nhật ký
Queue; severity; case detail; seller/buyer/transaction; timeline; evidence; SLA; nhắc việc; admin decisions; reports; export có quyền. Case audit lưu case, parties, transaction, content, attachments, AI actions, contacts, replies, admin actions, outcomes, timestamps, notifications và thay đổi. Nhật ký chống sửa tùy tiện, có access control.

## 10. Báo cáo và Email

Daily report: tổng yêu cầu/khiếu nại; đã giải quyết/đang xử lý/chờ; quá hạn/nghiêm trọng; SLA; nguyên nhân; seller/transaction nổi bật; đề xuất AI; kỳ và nguồn dữ liệu.

Email: nhiều người nhận; phân biệt báo cáo/khẩn; lịch gửi; test; lịch sử; theo dõi lỗi và retry giới hạn; secrets phía server.

### Cảnh báo khẩn
Tạo/đánh dấu case → dashboard → gửi notification/Email → ghi delivery/recipient/time → theo dõi acknowledgement → nhắc/nâng cấp nếu chưa tiếp nhận → theo dõi đến khi có người nhận xử lý. Alert không mất khỏi queue chỉ vì đã gửi.

## 11. Nhóm dữ liệu dự kiến

Commerce; community; charity; registration; AI Hub registry/tasks/events/routing/workflows/reviews/permissions/usage/logs; Support cases/messages/participants/contacts/attachments/events/SLA/assignment/AI summaries/decisions/notifications/delivery/acknowledgement/reports/email references/audit.

Đây là nhóm dữ liệu định hướng, không chứng minh bảng hoặc migration đã tồn tại.

## 12. Roadmap

G0 rà soát nền tảng; G1 commerce; G2 rate/payment/ledger; G3 community; G4 charity; G5 registration/legal; G6 Support Operations; G7 AI Hub; G8 AI Customer Support/Seller Connector; G9 Risk Monitor/alert; G10 Executive Assistant; G11 daily Email; G12 AI Seller; G13 AI Admin; G14 AI User; G15 security, test, controlled rollout.

Mỗi giai đoạn có scope, test, acceptance gate và review.

## 13. Nghiệm thu

Có bằng chứng code, typecheck/lint/build, test chức năng/quyền, migration, provider/tool test, kiểm tra dữ liệu, logs, recovery, rollback, UI, tài liệu vận hành và trạng thái release. Tách code, migration, test và release.

## 14. Quy tắc dự án

- Cloudflare D1 là backend mục tiêu.
- AI tuân thủ quyền, policy, limits và approval.
- Secrets không ở client/Git/log.
- Không thay đổi D1, gọi API thật, commit, push hoặc deploy khi chưa có phê duyệt riêng.
- README và master document phải đồng bộ.
- Mọi thay đổi kiến trúc cập nhật lịch sử.
- Rà soát repo/branch/commit/runtime/DB/deploy bằng bằng chứng.

## 15. Tài liệu chuẩn

Tài liệu chi tiết: **PI_MARKET_CONG_DONG_KIEN_TRUC_TONG_THE_VA_KE_HOACH_TRIEN_KHAI_v1.2.md** – kiến trúc, dữ liệu, bảo mật, AI Hub, Customer Support, Email/alert, roadmap và tiêu chí nghiệm thu.

---

**Pi Market Cộng Đồng – kiến trúc thống nhất, có kiểm soát, có thể mở rộng, lấy an toàn dữ liệu, trải nghiệm cộng đồng và minh bạch vận hành làm nền tảng.**
