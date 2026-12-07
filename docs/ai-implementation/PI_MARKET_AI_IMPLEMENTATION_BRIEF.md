# PI MARKET CỘNG ĐỒNG – BẢN CHỈ DẪN TRIỂN KHAI CHO AI CODE

**Căn cứ:** `docs/YEUPI_ARCHITECTURE_v1.3.md` (master), `docs/YEUPI_ARCHITECTURE_v1.2.md` (lịch sử và các yêu cầu AI Hub/Support), `README.md`, `README_YEUPI_v1.2.md`, `README_YEUPI_v1.3.md`, `README_CONG_NGHE_CHUAN.md` và mã nguồn ZIP được cung cấp.

**Mục tiêu:** Hoàn thiện dự án hiện có bằng cách giữ lại và mở rộng mã nguồn đang dùng được; không dựng lại ứng dụng từ đầu.

---

## A. Quy tắc bắt buộc dành cho AI trong VS Code

1. Đọc `docs/YEUPI_ARCHITECTURE_v1.3.md` trước khi lập trình. Đây là tài liệu kiến trúc master. Giữ v1.2 làm tài liệu lịch sử; không tự ý xóa tài liệu nguồn.
2. Trước mỗi thay đổi, đọc các tệp hiện có liên quan, lần theo import, route, API, schema và caller. Không tạo module/bảng/API trùng chức năng.
3. Giữ bộ công nghệ đang sử dụng: React, TypeScript, Vite/Vinext, Cloudflare Workers, Cloudflare D1, Wrangler, GitHub. Backend đích là D1; không đưa Supabase trở lại làm backend hoạt động. Supabase chỉ là tài liệu/di sản cần nhận diện và cô lập.
4. Giữ nguyên các luồng đăng ký, đăng nhập, xác minh email, quên/đổi mật khẩu, đăng xuất, cookie phiên và tích hợp Resend đang có. Chỉ sửa khi có lỗi được chứng minh và phải tránh hồi quy.
5. Không viết lại toàn bộ dự án, không thay framework, không thay DB, không đổi tên bảng/route đang dùng chỉ vì sở thích.
6. Không tự tạo tài khoản Super Admin từ giao diện đăng ký công khai. Super Admin phải được bootstrap/provision phía server theo quy trình an toàn, không dựa vào email hard-code ở client, không cho tự nâng quyền.
7. Mọi kiểm tra quyền phải ở server-side. Ẩn nút/menu chỉ là UX, không phải bảo mật. Seller chỉ được truy cập dữ liệu shop của mình; Admin chỉ được thực hiện quyền và phạm vi được cấp.
8. AI phải kế thừa quyền người đang gọi; không truy cập D1 tùy tiện, không tiết lộ secrets, không tự đăng bài/sản phẩm, tự đổi giá, thanh toán, hoàn tiền, khóa tài khoản hoặc quyết định tranh chấp nếu thiếu quyền và phê duyệt của con người.
9. Không đặt mức phí mặc định. Các loại phí và bốn phương thức nhận tiền phải có cấu hình độc lập, trạng thái bật/tắt, hiệu lực và lịch sử. Khoản thu Nhà nước không được mặc định là phí nền tảng hoặc mặc định nền tảng có quyền thu hộ.
10. Không tự quyết các nội dung tài liệu ghi “cần xác định”: pháp lý khoản thu Nhà nước; cách tính/đối soát; thời điểm bắt đầu hạn 10 ngày và ngoại lệ; nguồn/cặp/tần suất OKX và ngưỡng stale/anomaly; làm tròn, hoàn/hủy, phí giao dịch; danh sách email; phạm vi Admin; provider/model/ngân sách AI; MVP. Đánh dấu BLOCKED và hỏi chủ dự án khi tới điểm đó.
11. Không chạy migration trên D1 thật, không sửa/xóa dữ liệu production, không gọi giao dịch Pi/nhà cung cấp thật, không commit, push, deploy hoặc thay secrets nếu chưa có phê duyệt riêng.
12. Trước khi sửa: tạo kế hoạch tệp sẽ thay đổi và lý do. Sau khi sửa: báo cáo tệp đã thay đổi, migration (nếu có), kiểm thử, kết quả, rủi ro và cách rollback. Không tuyên bố hoàn thành nếu chưa có bằng chứng.
13. Làm từng giai đoạn nhỏ. Không yêu cầu AI triển khai tất cả roadmap trong một lần.
14. Nếu thiếu thông tin hoặc code không nhất quán, không đoán. Nêu bằng chứng, phương án và câu hỏi cần chủ dự án chốt.

## B. Mô hình sản phẩm và luồng xuyên suốt

### B1. Một tài khoản chung

Trang chủ → đăng nhập → xác thực server → Tài khoản cá nhân. Tại đây có hồ sơ cá nhân, đơn hàng, lịch sử giao dịch, thông báo, lối vào Quản trị viên (chỉ khi có quyền), và Đăng ký bán hàng.

### B2. Vòng đời Seller

Customer đăng nhập → gửi hồ sơ → pending/under_review → người có quyền xem hồ sơ/lịch sử → approve hoặc reject (lý do bắt buộc khi từ chối) → khi approve mới cấp role Seller và tạo/kích hoạt shop → Seller quản lý shop/sản phẩm/đơn hàng của chính mình. Mọi quyết định có reviewer, timestamp, lý do và audit. Không cho hồ sơ pending tự có quyền bán.

### B3. Phân quyền

Vai trò định hướng: Customer, Seller pending, Seller, Admin/Moderator, Support staff, Super Admin. Admin là quyền được Super Admin mời/duyệt/cấp scope. Admin không tự cấp quyền cho mình, không tự nâng thành Super Admin và không thu hồi quyền Super Admin. Thu hồi quyền phải có hiệu lực server-side và audit.

### B4. Niêm yết và tỷ giá

Chỉ một chế độ tỷ giá tham chiếu toàn hệ thống hoạt động tại một thời điểm: FIXED hoặc MARKET_REFERENCE. Giá người bán nhập/xác nhận không tự thay đổi khi tỷ giá tham chiếu đổi. Có thể hiển thị giá quy đổi tham khảo. Checkout lưu snapshot bất biến gồm tỷ giá, nguồn, thời điểm, giá, số lượng, tổng tiền, đơn vị thanh toán, quy tắc làm tròn và phí. Dữ liệu thị trường lỗi/cũ phải cảnh báo và theo chính sách fail-safe đã được duyệt; không âm thầm dùng dữ liệu cũ.

### B5. Phí và nghĩa vụ thanh toán

Hai nhóm cấu hình: phí nền tảng và khoản thu/nghĩa vụ Nhà nước (chỉ bật khi có cơ sở pháp lý, chủ thể thu và quy trình phù hợp). Không có tỷ lệ mặc định. Bốn cấu hình nhận tiền độc lập: ví Pi và ngân hàng cho mỗi nhóm. Mỗi nghĩa vụ có kỳ/căn cứ, số tiền/đơn vị, ngày thông báo, hạn cuối, trạng thái, lịch sử và snapshot cấu hình. Hạn thiết kế 10 ngày; ngày bắt đầu và ngoại lệ cần chủ dự án chốt. Quá hạn chỉ tạm khóa quyền bán/nhận đơn mới theo chính sách, không xóa tài khoản/shop/sản phẩm/lịch sử và không khóa quyền mua. Seller vẫn đăng nhập, xem nghĩa vụ, gửi chứng từ và trao đổi.

Seller khai báo thanh toán không đồng nghĩa tiền đã được xác nhận. Admin kiểm tra trong phiên đăng nhập có quyền; xác nhận hoặc yêu cầu bổ sung/từ chối có lý do. Email chỉ thông báo và dẫn về trang quản trị, không phê duyệt bằng link. Mỗi lần thanh toán là bản ghi mới; không sửa giao dịch đã xác nhận, điều chỉnh bằng bản ghi liên kết giao dịch gốc. Lịch sử hiển thị hai phía theo quyền.

### B6. Nội dung và cộng đồng

Admin có CMS tin tức/bài viết: chuyên mục, tags, media, draft, preview, publish/unpublish/archive, featured, lịch sử chỉnh sửa và người xuất bản. Hẹn giờ chỉ làm khi có scheduler đã kiểm chứng. Seller chỉ quản lý nội dung shop theo quyền, không đăng tin hệ thống. Cộng đồng định hướng groups, posts, comments, reactions, chat, private messages, notifications, moderation, block/report và privacy. Không tuyên bố E2E encryption nếu chưa xác minh. Thiện nguyện có funds/campaigns/contributions/expenses/evidence/reconciliation/reports/audit. Mô-đun đăng ký nhu cầu phải qua rà soát pháp lý, data minimization, access control và retention.

### B7. AI Hub và các trợ lý

AI Hub dùng chung, provider-neutral, server-side. Phân biệt Provider, Model, Agent runtime và Tool connector. Thành phần định hướng: API Gateway/Task Intake, Task Manager, Provider/Model/Agent/Capability Registries, Router, Dispatcher, Workflow, Supervisor/Quality Review, Recovery/Fallback, Security/Policy Gate, Context/Memory interface, Usage/Cost/Quota, Logs/Audit, Dashboard. Scaffold/in-memory không được coi là production/persistence.

- AI Seller: đọc ảnh/list/tệp (text/Excel/Word/image), chuẩn hóa sản phẩm, nghiên cứu có nguồn, gợi ý mô tả/giá/hình ảnh, tạo draft; Seller kiểm tra và xác nhận trước đăng.
- AI Admin: tin tức, bài viết, thông báo, FAQ, hướng dẫn, SEO, biên tập và tóm tắt tài liệu/số liệu theo quyền; luôn draft trước, người có quyền duyệt/publish.
- AI User: hướng dẫn, khám phá sản phẩm, trả lời theo quyền.
- AI Customer Support: phân loại yêu cầu, tạo case ID, hướng dẫn và kết nối Seller/bộ phận; theo dõi case/SLA.
- AI Executive: tổng hợp dữ liệu thực, tồn đọng, quá hạn, rủi ro, báo cáo/email/alert có nguồn.

AI không tự xử phạt, khóa tài khoản, hoàn tiền, kết luận vi phạm hay quyết định tranh chấp cuối cùng nếu chưa có quyền và approval workflow.

### B8. Support Operations

Case phải có ID, category/severity, buyer/seller/transaction liên quan, participants, messages, attachments/evidence, timeline/events, SLA, assignment, AI summary/suggestions, admin decisions, notifications/delivery/acknowledgement, reports và audit. Tầng 1 xử lý câu hỏi thường; tầng 2 complaint operations do người có quyền điều phối; tầng 3 executive summary/alert. Mức nghiêm trọng cần cảnh báo ngay. Email gửi thành công không làm case/alert biến mất khỏi queue; theo dõi acknowledgement và escalations.

## C. Thứ tự triển khai có phụ thuộc

### G0 – Baseline và kiểm kê (chỉ đọc)

- Xác nhận branch/commit, cấu trúc source, scripts, bindings, migrations, D1 schema hiện có và deployment state bằng nguồn có thẩm quyền.
- Map từng yêu cầu tài liệu sang: đã có code / có scaffold / thiếu / không xác minh được / cần quyết định.
- Kiểm tra build/typecheck/lint/test hiện có; không dùng production DB để thử.
- Không sửa file hoặc D1 trong G0.

**Gate:** có bảng traceability và danh sách rủi ro/điểm chưa rõ được chủ dự án xem xét.

### G1 – Auth, Account Center và RBAC

- Hoàn thiện `/account` (đường dẫn mục tiêu) và `/me`/session integration; hiển thị role/permissions do server trả về.
- Profile, thông báo, đơn hàng/lịch sử chỉ mở khi module tương ứng sẵn sàng; không tạo UI giả báo có chức năng.
- RBAC server-side, permission scopes, tenant isolation, audit, revoke session/role behavior.
- Kiểm tra session expiry, logout, password reset, CSRF/origin strategy, rate limit, email verification.

**Gate:** kiểm thử user thường không thể truy cập Seller/Admin API bằng URL hoặc request giả; revoked role có hiệu lực ngay.

### G2 – Super Admin bootstrap và Admin governance

- Thiết kế provisioning server-side, one-time/controlled, không public signup; không hard-code secrets hoặc tự gán role.
- Admin invitation/request, Super Admin approval, granular permissions, suspension/revocation, immutable audit.
- Mỗi Admin chỉ thấy menu/API trong scope. Sensitive permissions: pricing, fees, payment destination, role management chỉ do Super Admin cấp rõ ràng.

**BLOCKER:** xác nhận cơ chế bootstrap/identity thực tế trước khi code production.

### G3 – Seller application và shop lifecycle

- Form hồ sơ theo trường được chủ dự án chốt; file validation/secure storage nếu có giấy tờ.
- Application statuses/workflow, reviewer, history, comments, request-more-info nếu được duyệt bổ sung vào nghiệp vụ.
- Approval transaction phải cấp role + create/activate shop nhất quán, tránh cấp quyền một phần.
- Rejection lưu lý do; applicant xem trạng thái và phản hồi.
- Seller shop isolation server-side.

**Gate:** test pending/approved/rejected, double approval, retry, reviewer permissions, cross-shop access.

### G4 – Catalog, product, media, inventory

- Category, product, images, variants/SKU, inventory, movements, price history, moderation, draft/review/publish lifecycle.
- Seller CRUD chỉ trong shop mình; admin moderation theo quyền.
- Inventory reservation/adjustment phải tránh bán vượt tồn; audit mọi movement.
- Media upload cần MIME/size/extension validation, access control, storage policy.

**Gate:** test ownership, status transitions, stock concurrency và media validation.

### G5 – Pricing engine và snapshot

- Quản trị FIXED/MARKET_REFERENCE, chỉ một active mode.
- MARKET_REFERENCE chỉ triển khai sau khi chốt nguồn, cặp, cadence, stale/anomaly thresholds, fallback policy.
- Dùng decimal-safe arithmetic/minor units; cấu hình rounding rõ ràng; không dùng floating point tùy tiện cho tiền.
- Quote endpoint server-side; snapshot ở checkout/order; cấu hình đổi không hồi tố.

**BLOCKER:** không tự chọn OKX pair/nguồn, tần suất hay fallback.

### G6 – Fee configuration, payment destinations, obligations

- Versioned fee configs, effective_at, enabled flag, reason/audit; mức ban đầu null/off.
- Bốn payment destinations độc lập, chỉ hiển thị khi hợp lệ và bật.
- Tạo obligation với snapshot căn cứ, amount, currency, due dates, status.
- 10-day reminder/overdue/restriction state; chỉ chặn bán mới, không khóa mua/đăng nhập.
- Seller declaration + evidence; admin review/confirm/reject/needs-more-info; email notice only; payment history both sides; append-only adjustment.

**BLOCKER:** pháp lý và nghiệp vụ khoản thu Nhà nước; ngày bắt đầu tính 10 ngày; quy tắc tính/đối soát; email recipients; payment details. Không bật khoản thu khi chưa chốt.

### G7 – Orders, shipping, COD, Pi payment, ledger

- Order lifecycle, immutable checkout snapshot, shipping/tracking, COD riêng, cancel/return/refund policy, payment reconciliation.
- Pi payment xác minh server-side bằng Pi SDK/API chính thức, idempotency, duplicate/timeout handling và audit.
- Ledger append-only cho totals/fees/payments/refunds/adjustments/seller obligations; không sửa giao dịch đã confirmed.
- Không giả định custody/escrow hoặc tự động refund.

**BLOCKER:** chính sách thanh toán Pi/VND, rounding, refund/cancel, fee và cơ chế xác minh chính thức. Không gửi giao dịch thật trong môi trường dev.

### G8 – CMS, news, announcements

- Categories/tags/media/drafts/preview/publish/unpublish/archive/featured/history.
- Admin content permissions; Seller chỉ content shop.
- AI content assistant tạo draft, citations/source/time cho nội dung bên ngoài; human approval trước publish.
- Scheduler chỉ khi có runtime phù hợp được kiểm chứng.

### G9 – AI provider foundation và AI Hub

- Provider/model registry có trạng thái cấu hình thật; không báo configured nếu factory/provider chưa kết nối.
- Server-only secrets; capability registry; task schemas; routing/policy; provider adapter; usage/budget/quota; timeout/retry; bounded steps; audit.
- Tách provider, model, agent, tools; không coi in-memory scaffold là persistent.
- Thêm mock provider/test mode để kiểm thử không phát sinh chi phí.

**BLOCKER:** chủ dự án chốt provider/model, ngân sách, quota, retention và chính sách gửi dữ liệu.

### G10 – AI Seller và AI Admin

- AI Seller nằm trong seller workspace; nhận ảnh/tệp theo giới hạn, phân tích và chuẩn hóa thành product draft; seller xác nhận.
- AI Admin nằm trong admin workspace; tạo draft tin/bài/FAQ/SEO; nguồn và timestamp; người có quyền duyệt/publish.
- Tác vụ truy vấn dữ liệu phải dùng service/API có quyền cụ thể, không cho model SQL/D1 tùy ý.

### G11 – Support Operations và AI Customer Support

- Case intake, categories/severity, participants, messages, evidence, events/timeline, SLA, assignment, contact seller, notification, audit.
- AI phân loại/tóm tắt/gợi ý; con người xử lý quyết định rủi ro.
- Không để AI tự khóa, xử phạt, hoàn tiền hoặc kết luận tranh chấp.

### G12 – Risk Monitor, alerts, Executive Assistant, daily email

- Queue cảnh báo, severity, recipient, delivery state, acknowledgement, escalation, retry bounded.
- Daily report dựa dữ liệu thật, có kỳ/thời điểm/nguồn; nhiều email recipients và lịch gửi chỉ sau khi cấu hình.
- Alert không đóng khi email gửi; phải có acknowledgement/resolve action.
- Executive AI chỉ đọc dữ liệu theo scope và dẫn nguồn.

### G13 – Community, charity, lawful registration

- Groups/posts/comments/reactions/conversations/private messages/notifications/moderation/block/report/privacy.
- Charity funds/campaigns/contributions/expenses/evidence/reconciliation/reports/audit.
- Registration module chỉ triển khai sau legal review, data minimization, access, retention/deletion/anonymization.

### G14 – Security, test, rollout

- Security review, abuse cases, RBAC matrix, tenant isolation, upload security, prompt injection, secrets scan, rate/budget limits, observability, privacy/retention.
- Tests: unit/integration/e2e, D1 local/test DB, migration dry-run, rollback/recovery, provider mock, Pi sandbox/testnet nếu áp dụng.
- Build/typecheck/lint/test và manual acceptance checklist.
- Release tách biệt: code → migration approval → staging test → production approval/deploy.

## D. Yêu cầu thiết kế dữ liệu

Trước migration, đối chiếu schema D1 hiện hữu và migrations đã áp dụng. Không tạo bảng trùng. Thiết kế tối thiểu phải cân nhắc các nhóm theo tài liệu v1.3:

- Identity/governance: users/profiles, auth methods, sessions, roles, role assignments, permission scopes, admin invitations/approvals, audit.
- Seller/commerce: seller applications/reviews, shops/staff, products/variants/media, inventory/movements, orders, shipping, payments, reconciliation, ledger, reviews.
- Fees/obligations: fee config versions, payment destinations, seller obligations, declarations, evidence, confirmations, payment history, seller restriction history.
- Content: articles, categories, tags, media, drafts, publication history, announcements.
- Community: groups, posts, comments, reactions, conversations, private messages, notifications, moderation.
- Charity: funds, campaigns, contributions, expenses, evidence, reports, audit.
- Registration: registrations, items, catalog, references, logs (chỉ sau legal review).
- AI Hub: providers/models/agents/capabilities, tasks/events/routing/workflows/reviews/permissions/usage/logs.
- Support: cases/categories/severity/participants/messages/contacts/attachments/events/SLA/assignment/AI summaries/decisions/notifications/delivery/acknowledgement/reports/email references/audit.

Với mọi bảng: xác định primary/foreign keys, indexes, uniqueness/idempotency, status transitions, ownership scope, retention, soft delete vs immutable history, audit strategy và migration rollback. Không thêm cột/bảng chỉ vì tên xuất hiện trong tài liệu; phải có use case và API/UI tương ứng.

## E. Definition of Done cho từng chức năng

Chỉ đánh dấu “đã hoàn thành” khi có đủ:

1. UI thực sự hoạt động, responsive và có trạng thái loading/empty/error/success.
2. API/server logic có validation, authentication, authorization, ownership checks và safe error handling.
3. D1 schema/migration đúng, có index/constraints, migration được review; không tự chạy production.
4. Audit/history cho hành động nhạy cảm và giao dịch.
5. Unit/integration tests cho success, invalid input, unauthorized, cross-tenant, duplicate/retry, concurrency và failure.
6. `npx tsc --noEmit`, build và các test hiện có đạt; lint nếu script được cấu hình.
7. Kiểm tra log không lộ secrets/PII; rate limits, timeout, retry và privacy phù hợp.
8. Tài liệu cập nhật; trạng thái được ghi chính xác: đề xuất/đã viết mã/đã chạy/đã kiểm thử/đã phát hành.
9. Rollback/recovery plan có cho schema và code.

## F. Master prompt dùng cho AI trong VS Code

> Bạn là kỹ sư phần mềm phụ trách hoàn thiện Pi Market Cộng Đồng. Trước tiên đọc toàn bộ `docs/YEUPI_ARCHITECTURE_v1.3.md`, dùng v1.2 làm tài liệu lịch sử và đọc các tệp source liên quan. Đây là dự án đang tồn tại; nhiệm vụ là bảo toàn và hoàn thiện, không viết lại từ đầu.
>
> Hãy làm đúng một giai đoạn được chủ dự án chỉ định. Trước khi sửa, lập bảng: yêu cầu tài liệu → code/schema/API hiện có → phần thiếu → tệp dự kiến thay đổi → rủi ro/phụ thuộc → test. Không sửa nếu chưa có kế hoạch được chấp thuận.
>
> Giữ React/TypeScript/Vite/Vinext/Cloudflare Workers/D1/Wrangler. D1 là backend mục tiêu; không thêm Supabase làm backend. Giữ auth/Resend và các chức năng đang chạy. Không tự thay framework, package, route hoặc schema.
>
> Mọi quyền phải xác minh ở server-side; mọi truy vấn dữ liệu phải giới hạn theo user/shop/permission scope. Super Admin chỉ được provision server-side theo quy trình an toàn, không qua đăng ký công khai. Không tin role/ownerId/permission do client gửi.
>
> Không tự quyết các mục tài liệu đánh dấu cần chốt. Nếu giai đoạn phụ thuộc một quyết định chưa có, dừng tại đó, nêu rõ câu hỏi; không tự đặt mức phí, tỷ giá, ngưỡng stale, ngày hiệu lực, payment policy hoặc provider/model.
>
> Không chạy migration trên production, không thao tác dữ liệu thật, không gọi thanh toán/API thật, không thay secrets, không commit/push/deploy. Chỉ chuẩn bị code và test local theo phạm vi được giao.
>
> Khi hoàn thành, báo cáo chính xác file changed, lý do, API/schema, test đã chạy và kết quả, những việc chưa làm, blocker và rollback. Không tuyên bố chức năng hoàn thành nếu mới có scaffold hoặc UI tĩnh.

## G. Prompt ngắn cho mỗi giai đoạn

Dùng master prompt ở mục F trước, sau đó thêm một trong các yêu cầu dưới đây:

- **G0:** “Chỉ audit read-only. Tạo ma trận traceability cho toàn bộ yêu cầu v1.3/v1.2 và source hiện tại. Không sửa file, không migration, không gọi production.”
- **G1:** “Chỉ triển khai Account Center và RBAC theo G1. Giữ auth hiện tại. Viết test cho anonymous/customer/seller/admin/super_admin và revoked permission.”
- **G2:** “Chỉ thiết kế/triển khai bootstrap Super Admin và governance. Trước khi code production, trình bày phương án provisioning an toàn để chủ dự án duyệt.”
- **G3:** “Chỉ triển khai seller application/review/shop activation. Đối chiếu schema trước; cấp Seller và tạo shop phải nhất quán, idempotent, có audit.”
- **G4:** “Chỉ hoàn thiện catalog/product/media/inventory. Kiểm tra ownership, moderation, tồn kho và concurrency.”
- **G5:** “Chỉ hoàn thiện pricing config/quote/snapshot. Dừng nếu chưa có quyết định về nguồn OKX, pair, cadence, stale/anomaly/fallback.”
- **G6:** “Chỉ triển khai fee/payment destinations/obligations/payment declarations/history. Mức phí ban đầu off/null; không kích hoạt khoản thu Nhà nước khi chưa có căn cứ và phê duyệt.”
- **G7:** “Chỉ triển khai order/shipping/COD/Pi payment/ledger theo chính sách đã chốt. Dùng sandbox/mock; không tạo giao dịch thật.”
- **G8:** “Chỉ triển khai CMS/news/announcements và workflow draft-review-publish có RBAC/audit.”
- **G9:** “Chỉ hoàn thiện provider/model/agent/capability registry, adapters, policy, usage/budget, mock provider. Không gọi provider thật trước khi cấu hình được duyệt.”
- **G10:** “Chỉ triển khai AI Seller và AI Admin trong đúng workspace/permissions; AI chỉ tạo draft, người có quyền xác nhận.”
- **G11:** “Chỉ triển khai Support Operations/case lifecycle/SLA/evidence/assignment/audit; AI gợi ý, người có quyền quyết định.”
- **G12:** “Chỉ triển khai risk alerts/acknowledgement/escalation/daily report/email theo cấu hình được duyệt; retry giới hạn, không làm mất alert khi email gửi.”
- **G13:** “Chỉ triển khai community/charity/lawful registration theo legal/privacy review và module được ưu tiên.”
- **G14:** “Chỉ thực hiện security/test/controlled rollout readiness; không deploy. Xuất checklist nghiệm thu và rollback.”

---

## H. Các quyết định cần chủ dự án chốt trước khi tới giai đoạn tương ứng

1. Bootstrap Super Admin: quy trình nhận diện/provision chính thức và cơ chế khôi phục.
2. Admin scopes: danh sách quyền chi tiết và ai được cấp.
3. Seller application: trường bắt buộc, giấy tờ, điều kiện duyệt, request-more-info và số shop/account.
4. Tỷ giá thị trường: nguồn/endpoint, cặp giá, tần suất, stale/anomaly thresholds, fallback/disable policy.
5. Phí: loại phí, căn cứ, tỷ lệ do Super Admin nhập, đơn vị/cách tính, rounding và effective date.
6. Khoản thu Nhà nước: chủ thể thu, cơ sở pháp lý, hạch toán, quy trình và đối soát; mặc định không bật.
7. Hạn 10 ngày: thời điểm bắt đầu, lịch ngày/giờ, ngày nghỉ, gia hạn, khiếu nại và điều kiện khôi phục.
8. Thanh toán: Pi/VND, ví/tài khoản nhận, xác minh, phí giao dịch, hủy/hoàn/điều chỉnh và reconciliation.
9. Email: người nhận, loại thông báo, lịch gửi, Resend sender/domain và chính sách retry.
10. AI: provider/model, dữ liệu được phép gửi, ngân sách, quota, giới hạn tác vụ, retention và logging.
11. MVP: thứ tự ưu tiên sau G0 và tiêu chí ra mắt từng module.
12. Charity/community/registration: quy chế, legal review, privacy, moderation và retention.

**Không để AI tự trả lời các quyết định này.** Khi cần, AI phải dừng và đưa câu hỏi cho chủ dự án.
