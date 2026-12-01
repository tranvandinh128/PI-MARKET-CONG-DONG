# PI MARKET CỘNG ĐỒNG
## Kiến trúc tổng thể, AI Hub, Trung tâm hỗ trợ thông minh và kế hoạch triển khai

**Phiên bản:** 1.2 – Bản hợp nhất nâng cao  
**Ngày:** 30/11/2026  
**Trạng thái:** Tài liệu kiến trúc và kế hoạch. Các nội dung mô tả không mặc nhiên chứng minh đã triển khai, tích hợp, kiểm thử hoặc phát hành.

## 1. Mục đích và quy tắc trạng thái

Đây là tài liệu tổng hợp định hướng sản phẩm, kiến trúc ứng dụng, dữ liệu, bảo mật, AI Hub, Trung tâm AI chăm sóc khách hàng, quản lý khiếu nại, trợ lý AI quản trị cấp cao, báo cáo Email và lộ trình triển khai.

Trạng thái: **Đề xuất** (chưa quyết định cuối cùng); **Đã thống nhất** (được chủ dự án xác nhận); **Đã viết mã** (chưa mặc nhiên đã chạy); **Đã chạy** (có bằng chứng); **Đã kiểm thử** (có kết quả); **Đã phát hành** (đã triển khai và xác minh). Không chuyển trạng thái chỉ dựa vào mô tả.

## 2. Tầm nhìn và phạm vi

Pi Market Cộng Đồng là nền tảng thương mại đa nhà bán kết hợp cộng đồng, giao dịch, tiện ích Pi Network, thiện nguyện, hỗ trợ khách hàng và các mô-đun đăng ký nhu cầu thuộc phạm vi pháp luật cho phép.

Các khu vực chức năng định hướng:
1. Trang chủ, sản phẩm, danh mục, cửa hàng.
2. Giỏ hàng, đơn hàng, thanh toán, vận chuyển.
3. Cộng đồng, nhóm, bài viết, chat, tin nhắn.
4. Thiện nguyện.
5. Mô-đun đăng ký nhu cầu thuộc phạm vi pháp luật cho phép.
6. Tin tức Pi và nội dung.
7. Tài khoản, hồ sơ, quyền.
8. Trung tâm hỗ trợ khách hàng.
9. AI Hub và các khu vực điều hành AI.

Nguyên tắc: ưu tiên di động; quản trị tập trung; dữ liệu giao dịch có dấu vết; bảo vệ dữ liệu; phân mô-đun; không tuyên bố hoàn thành nếu chưa xác minh.

## 3. Tài khoản và phân quyền

Vai trò định hướng: Customer; Seller pending; Seller; Admin/Moderator; Support staff; Super Admin. Xác thực có thể gồm Pi Network, Google, email hoặc số điện thoại, theo phương án được kiểm chứng.

- Phân quyền và xác minh ở server-side.
- Seller được phê duyệt và chỉ truy cập shop thuộc phạm vi.
- Admin/Moderator/Support chỉ có quyền được cấp.
- Super Admin được provision và kiểm soát riêng; không tự cấp từ đăng ký công khai.
- AI không vượt quyền người dùng, seller hoặc nhân viên.
- Thu hồi quyền phải có hiệu lực server-side và audit.

## 4. Commerce, sản phẩm, tỷ giá, thanh toán và đối soát

Quản lý seller, shop, sản phẩm, SKU/variants, media, tồn kho, lịch sử giá, đơn hàng, vận chuyển, COD, payment, reconciliation, ledger, fees và điều chỉnh.

Định hướng tỷ giá:
- **FIXED:** tỷ giá Pi/VND do quản trị viên cấu hình.
- **MARKET_REFERENCE:** tỷ giá tham chiếu từ nguồn được lựa chọn và kiểm soát.

Checkout lưu snapshot tỷ giá, nguồn, thời điểm, giá, số lượng, tổng VND, Pi quy đổi, quy tắc làm tròn, phí và phương thức thanh toán. Snapshot không bị thay đổi bởi cấu hình mới.

Pi payment cần xác minh server-side, idempotency, xử lý lỗi/timeout/duplicate, đối chiếu và audit. Không mặc định custody/escrow hoặc hoàn tiền tự động. COD là luồng riêng có quy tắc thu tiền, giao hàng, đối soát, hủy, trả hàng và điều chỉnh.

Ledger hướng tới ghi nhận tổng giá trị, khoản thu, phí, khoản hoàn/điều chỉnh và nghĩa vụ seller. Giao dịch đã xác nhận không sửa trực tiếp; ưu tiên bản ghi điều chỉnh liên kết giao dịch gốc.

AI hỗ trợ tạo bản nháp sản phẩm từ ảnh/tệp/list nhưng seller kiểm tra, chỉnh sửa và xác nhận trước khi đăng.

## 5. Cộng đồng, thiện nguyện và mô-đun đăng ký

Cộng đồng định hướng nhóm, bài viết, bình luận, reactions, chat, notifications, moderation, chặn/báo cáo và privacy. Nội dung riêng chỉ được truy cập bởi thành viên và nhân sự được ủy quyền. Không tuyên bố E2E encryption nếu chưa xác minh.

Thiện nguyện: quỹ, chiến dịch, khoản đóng góp, khoản chi, chứng từ, đối soát, báo cáo và audit. Đề xuất tỷ lệ đóng góp liên quan đơn hàng **0,001%** chưa được coi là quyết định tài chính cuối cùng; cần chốt cơ sở tính, thời điểm, làm tròn, hoàn/hủy và công khai. Pi/VND tham chiếu không đồng nghĩa thực thu.

Mô-đun đăng ký nhu cầu chỉ phục vụ sản phẩm thuộc phạm vi pháp luật cho phép; cần rà soát pháp lý, thu thập dữ liệu tối thiểu, phân quyền, retention, xóa/ẩn danh và nhật ký. Không tự động tạo quy trình bán/ thanh toán hoặc hướng dẫn sử dụng sản phẩm nguy hiểm.

## 6. Kiến trúc kỹ thuật mục tiêu

- Frontend: Next.js/React hoặc runtime tương thích đã PoC.
- Hosting/runtime: Cloudflare Workers, cần kiểm chứng.
- Database: Cloudflare D1.
- Media: Cloudflare R2.
- Realtime: Durable Objects/WebSocket nếu PoC xác nhận.
- AI: server-side; secrets, limits và cost controls.
- Pi: SDK/API chính thức, xác minh server-side.
- Observability: logs có giới hạn, metrics, error reports, audit.

**Backend mục tiêu là Cloudflare D1.** Supabase là tài liệu lịch sử/đầu vào yêu cầu, không phải backend mục tiêu. Vinext/OpenNext hoặc runtime khác phải qua PoC, không coi là lựa chọn cuối nếu chưa có bằng chứng.

## 7. AI Hub – lớp điều phối AI dùng chung

AI Hub là lớp điều phối AI trung tâm, lựa chọn agent/provider/model theo nhiệm vụ, capability, policy, quyền, khả dụng, chi phí và mức độ phù hợp; thiết kế provider-neutral.

### Nguyên tắc
- Server-side first; provider-neutral.
- Routing theo capability và policy.
- Least privilege.
- Human approval cho hành động rủi ro/tác động bên ngoài.
- Observable: task, routing, delegation, tool, lỗi và review có nhật ký.
- Fail-safe: thiếu quyền, dữ liệu hoặc kết nối thì dừng/báo.
- Data minimization; secrets không xuất hiện trong client/log.
- Giới hạn budget, retry, timeout, steps và vòng lặp.
- Triển khai và nghiệm thu từng module.

### Thành phần
API Gateway/Task Intake; Task Manager; Provider Registry; Model Registry; Agent Registry; Capability Registry; Intelligent Router; Dispatcher/Delegation; Workflow Engine; Supervisor/Quality Review; Recovery/Fallback; Security/Policy Gate; Context & Memory interface; Usage/Cost/Quota; Logs/Audit; Dashboard.

### Luồng
1. Chức năng gửi task.
2. Server xác thực, kiểm tra quyền, dữ liệu và hạn mức.
3. Intake/planner phân tích.
4. Router chọn agent/provider/capability.
5. Dispatcher giao task.
6. Workflow/tool thực thi trong policy gate.
7. Supervisor kiểm tra.
8. Retry/fallback hoặc human review nếu cần.
9. Ghi kết quả, usage và audit.
10. Trả kết quả; action rủi ro cần approval.

Provider, model provider, agent runtime và tool connector phải được phân biệt; năng lực chỉ xác minh khi có test/bằng chứng. AI Hub scaffold/in-memory không được coi là production, API thật hoặc persistence.

## 8. Các AI Assistant theo khu vực

**AI Seller Assistant:** tích hợp trong Seller; phân tích ảnh, list văn bản, Word/Excel, tệp, ảnh chụp; chuẩn hóa và chọn mặt hàng; nghiên cứu nguồn; tạo bản nháp. Seller xác nhận trước khi đăng.

**AI Admin Assistant:** tích hợp theo ngữ cảnh trong màn hình quản trị: tin tức, bài viết, thông báo, FAQ, hướng dẫn, chính sách, SEO, chiến dịch, media. Tạo bản nháp; người có quyền xác nhận trước xuất bản.

**AI User Assistant:** hướng dẫn sử dụng, tìm kiếm/khám phá, giải đáp quy trình dựa trên dữ liệu được phép; không tiết lộ dữ liệu riêng người khác.

**AI Executive Assistant:** truy vấn dữ liệu quản trị theo quyền, tổng hợp tình hình, xu hướng, tồn đọng, rủi ro, case nổi bật và đề xuất cần quyết định. Trả lời trên dữ liệu thực tế, nêu kỳ/nguồn và không bịa số liệu.

## 9. Trung tâm AI chăm sóc khách hàng và quản lý khiếu nại

### Mục tiêu
Trung tâm hỗ trợ là hệ thống tiếp nhận, phân loại, hướng dẫn, kết nối người bán, theo dõi, ghi nhật ký, cảnh báo, điều phối và báo cáo – không chỉ là form liên hệ. AI hỗ trợ 24/7; quản trị viên nắm toàn bộ tình hình.

### Ba tầng
**Tầng 1 – AI Customer Support:** tiếp nhận câu hỏi/yêu cầu/khiếu nại; phân loại; hướng dẫn vấn đề thường; tạo case ID; xác định seller/bộ phận; gửi yêu cầu kết nối và theo dõi phản hồi.

**Tầng 2 – Complaint Operations:** case detail, buyer/seller/transaction, trao đổi, tài liệu, SLA, tiến độ, AI summary/suggestions; nhân viên/admin điều phối và quyết định.

**Tầng 3 – AI Executive Assistant:** tổng hợp toàn hệ thống, theo dõi tồn đọng/quá hạn/rủi ro, báo cáo định kỳ, Email, cảnh báo khẩn và truy vấn quản trị.

### Quy trình case
1. Thành viên gửi yêu cầu, mã giao dịch và tài liệu nếu có.
2. AI phân loại, xác định mức độ và dữ liệu thiếu.
3. Tạo hồ sơ, case ID, timestamp, người gửi và liên kết transaction/shop.
4. AI hướng dẫn hoặc liên hệ seller/bộ phận qua kênh được phép.
5. Ghi phản hồi, nhắc việc và theo dõi SLA.
6. Vụ việc phức tạp chuyển admin.
7. Cảnh báo ngay nếu thuộc tiêu chí nghiêm trọng.
8. Admin quyết định, ghi nhận.
9. Đóng theo quy trình; lưu hồ sơ và audit.

### Phân cấp
- **Mức 1:** hỏi đáp thông thường, AI trả lời từ thông tin được phê duyệt.
- **Mức 2:** hỗ trợ giao dịch, AI liên hệ seller và theo dõi.
- **Mức 3:** khiếu nại/tranh chấp, hồ sơ/bằng chứng/thời hạn, admin giám sát.
- **Mức 4:** nghiêm trọng, cảnh báo ngay và chuyển admin.

Tiêu chí khẩn có thể gồm nghi ngờ gian lận, nguy cơ mất tiền, bảo mật, nhiều người bị ảnh hưởng, khiếu nại lặp lại, quá hạn nghiêm trọng hoặc vượt thẩm quyền. Danh mục/ngưỡng phải được phê duyệt.

AI không tự kết luận vi phạm, xử phạt, khóa tài khoản, hoàn tiền hoặc quyết định tranh chấp cuối cùng nếu chưa có quyền và approval workflow.

### Support Dashboard
Tổng case; mới nhận; đang xử lý; chờ seller/buyer; quá hạn; đã giải quyết; case theo mức/loại; hồ sơ/timeline; liên kết seller/buyer/transaction; SLA; nhắc việc; case nổi bật; thống kê xu hướng/tỷ lệ giải quyết; export theo quyền.

### Case audit
Lưu case ID, người gửi, seller/buyer, transaction, nội dung, phân loại, severity, tài liệu, AI actions, seller contact, replies, admin actions, decision, outcome, timestamps, notifications, acknowledgement và thay đổi. Nhật ký chống sửa tùy tiện, có phân quyền và audit access. Retention/export/redaction cần thiết kế.

### AI Seller Connector
AI tạo yêu cầu liên hệ, thông báo case, yêu cầu phản hồi, deadline và nhắc việc qua kênh tích hợp được phép; chỉ gửi dữ liệu tối thiểu.

## 10. Báo cáo, Email và cảnh báo tức thời

### Báo cáo hàng ngày
Tổng yêu cầu/khiếu nại; đã giải quyết/đang xử lý/chờ seller/chờ buyer; quá hạn/nghiêm trọng; SLA; nguyên nhân phổ biến; seller/transaction đáng chú ý; case nổi bật; đề xuất AI; kỳ báo cáo, nguồn và hạn chế.

### Email
Cấu hình nhiều người nhận cho báo cáo và cảnh báo; lịch gửi; test; lịch sử; theo dõi gửi thất bại và retry giới hạn. Secrets phía server.

### Cảnh báo khẩn
Khi phát hiện:
1. Tạo/đánh dấu case severity.
2. Đưa lên dashboard.
3. Gửi notification/Email.
4. Ghi delivery status, người nhận và thời điểm.
5. Theo dõi acknowledgement.
6. Nhắc hoặc nâng cấp nếu chưa tiếp nhận.
7. Theo dõi cho đến khi người phụ trách nhận và cập nhật.

Cảnh báo không được biến mất chỉ vì Email đã gửi.

## 11. Bảo mật AI, dữ liệu và vận hành

RBAC server-side; data minimization; secrets; tool permission gate; prompt-injection/file validation; rate/budget limits; timeout/bounded retry/max steps/cycle prevention; audit; retention; privacy; provider outage safe-fail; human review; nguồn/căn cứ/độ tin cậy. AI không được truy cập D1 tùy tiện.

## 12. Nhóm dữ liệu dự kiến

Danh mục thiết kế, không chứng minh đã tồn tại/migration:
- Commerce: profiles/roles, sellers/shops, products/variants/media, inventory, orders, payment, shipping, ledger, reviews/support.
- Community: groups, posts, comments, reactions, conversations, private messages, notifications, moderation.
- Charity: funds, campaigns, contributions, expenses, reports, audit.
- Registration: registrations, items, catalog, references, logs.
- AI Hub: provider/model/agent/capability, tasks, events, routing, workflow, reviews, permissions, usage, logs.
- Support: cases, categories/severity, participants, messages, seller contacts, attachments, events, SLA/assignment, AI summaries, decisions, notifications/delivery/acknowledgement, reports, email references, audit.

Schema, indexes, access patterns, retention và migrations phải review trước khi thay đổi D1.

## 13. Roadmap

- **G0:** rà soát nền tảng và bảo toàn trạng thái.
- **G1:** commerce foundation.
- **G2:** rate/payment/ledger.
- **G3:** community.
- **G4:** charity.
- **G5:** registration/legal review.
- **G6:** Support Operations foundation.
- **G7:** AI Hub foundation.
- **G8:** AI Customer Support/Seller Connector.
- **G9:** Risk Monitor, immediate alert, acknowledgement.
- **G10:** AI Executive Assistant.
- **G11:** daily/periodic Email reports.
- **G12:** AI Seller Assistant.
- **G13:** AI Admin Assistant.
- **G14:** AI User Assistant.
- **G15:** security, test, controlled rollout.

Mỗi giai đoạn có scope, test, acceptance gate và review. Không triển khai đồng thời toàn bộ.

## 14. Nghiệm thu

Chỉ xác nhận hoàn thành khi có bằng chứng code, typecheck/lint/build, test chức năng/quyền, migration, provider/tool tests, kiểm tra dữ liệu, logs, recovery, rollback, UI, tài liệu vận hành và trạng thái release. Tách biệt code, migration, test và release.

## 15. Quyết định cần chốt

Runtime/PoC; nguồn và tần suất tỷ giá; stale/anomaly thresholds; quy tắc Pi conversion; payment/refund/legal; custody/escrow; COD/shipping/reconciliation; ledger/fees; charity formula; moderation/privacy/retention; legal scope registration; AI provider/model, budgets, quotas, routing; support severity/SLA/escalation/email recipients/schedule; tool permissions; MVP and rollout.

## 16. Rà soát trạng thái

Trước mỗi bước kỹ thuật xác minh repo/branch/commit, file, runtime, DB/migration, API/test, deploy/environment, backup/rollback bằng bằng chứng.

## 17. Quy tắc cập nhật

Master document và README phải đồng bộ; thay đổi kiến trúc cập nhật lịch sử/decision register; không xóa tài liệu nguồn chỉ vì hợp nhất; không dùng trạng thái hoàn thành chung. D1 changes, API integrations, commit, push, deploy và hành động thực tế cần phê duyệt riêng.

## 18. Lịch sử

- **v1.1:** hợp nhất kiến trúc tổng thể và định hướng AI ban đầu.
- **v1.2:** chuẩn hóa AI Hub, Customer Support, Complaint Operations, Seller Connector, Risk Monitor, Executive Assistant, daily report, Email, immediate alert, audit, dữ liệu và roadmap.

---
**Đây là kiến trúc và kế hoạch, không phải bằng chứng chức năng đã triển khai hoặc phát hành.**
