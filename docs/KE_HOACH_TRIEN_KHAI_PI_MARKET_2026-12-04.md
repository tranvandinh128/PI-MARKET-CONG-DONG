# Kế hoạch triển khai Pi Market Cộng Đồng
**Ngày lập:** 04/12/2026
**Mục đích:** Báo cáo theo dõi các giai đoạn, prompt VS Code AI Gen, lệnh PowerShell, tiêu chí nghiệm thu và rủi ro.
**Trạng thái:** Kế hoạch; chưa triển khai các chức năng, chưa chạy kiểm thử, chưa chạy migration.

## 1. Quy ước và căn cứ

Tài liệu kiến trúc master là [YEUPI_ARCHITECTURE_v1.3.md](./YEUPI_ARCHITECTURE_v1.3.md). Yêu cầu AI Hub, Support và roadmap lịch sử tham khảo [YEUPI_ARCHITECTURE_v1.2.md](./YEUPI_ARCHITECTURE_v1.2.md) và [PI_MARKET_AI_IMPLEMENTATION_BRIEF.md](./ai-implementation/PI_MARKET_AI_IMPLEMENTATION_BRIEF.md). Bộ công nghệ hiện có mô tả trong [README_CONG_NGHE_CHUAN.md](../README_CONG_NGHE_CHUAN.md).

Kế hoạch này bảo toàn ứng dụng hiện hữu; không thay framework, database, package manager hoặc dịch vụ email. D1 là mục tiêu database. Không coi kế hoạch kiến trúc, scaffold hay UI tĩnh là bằng chứng chức năng đã chạy hoặc phát hành.

### Hiện trạng mã nguồn được quan sát

- Auth email, session, verification/reset và Resend có source trong `app/api/auth/`, `app/me/route.ts`, `app/logout/route.ts`, `lib/auth/security.ts` và `lib/email/resend.ts`.
- Migration hiện có: `0001_accounts_and_roles.sql`, `0002_sellers_and_shops.sql`, `0003_catalog_products_inventory.sql`. Chúng bao quát identity, seller/shop, catalog và inventory; cần đối chiếu migrations đã áp dụng trước mọi migration mới.
- Pricing có hàm quote và route trong `src/lib/pricing.ts` và `functions/api/pricing/index.ts`; chưa có đủ bằng chứng về nguồn giá production, stale policy hoặc order snapshot.
- AI core và AI Hub scaffold nằm trong `lib/ai/` và `lib/ai-hub/`; chưa thấy AI API/UI trong source inventory được kiểm tra. In-memory/scaffold không được coi là production.
- `functions/api/orders/tracking.ts` có tracking function; chưa thấy order/cart/payment schema và flow hoàn chỉnh.
- `package.json` có `dev`, `build`, `start`, `deploy`, `deploy:response-store`; không có lint/test/typecheck script tổng quát. Có thể chạy `npx tsc --noEmit`; không được suy ra có test suite tổng quát.
- Tại lần rà soát trước, `git status` có các mục untracked (bao gồm `.github/`, AI brief, SQL backups, PDF và test script). Kiểm tra lại trước mỗi giai đoạn; giữ nguyên mọi thay đổi chưa được yêu cầu xử lý.

### Các mục BLOCKED

Không tự quyết hoặc điền mặc định: cơ chế bootstrap Super Admin; phạm vi quyền Admin; trường/giấy tờ Seller; nguồn/cặp/tần suất tỷ giá và ngưỡng stale/anomaly/fallback; rounding; loại phí/căn cứ pháp lý/khoản thu Nhà nước; thời điểm tính hạn 10 ngày; payment destinations; Pi/VND, COD, hoàn/hủy và đối soát; provider/model AI, ngân sách/quota, dữ liệu và retention; danh sách người nhận/lịch Email; support severity/SLA/escalation; charity rules, moderation/privacy và legal scope của registration.

## 2. Prompt nền dành cho mọi giai đoạn

Dán prompt nền trước prompt riêng của một giai đoạn:

> Bạn đang làm việc trên Pi Market Cộng Đồng hiện có. Chỉ làm đúng một giai đoạn được nêu tiếp theo; không viết lại dự án, không đổi React, TypeScript, Vite/Vinext, Cloudflare Workers, D1 hoặc Resend. Đọc `docs/YEUPI_ARCHITECTURE_v1.3.md`, dùng v1.2 làm lịch sử, đọc `docs/ai-implementation/PI_MARKET_AI_IMPLEMENTATION_BRIEF.md`, rồi lần theo route, API, schema, module và caller liên quan.
>
> Trước khi sửa, lập bảng: yêu cầu → code/API/schema hiện có → phần thiếu → tệp sửa/tạo → migration và căn cứ → phụ thuộc/BLOCKED → test → rủi ro/rollback. Dừng và chờ tôi duyệt bảng này trước khi ghi file. Kiểm tra `git status`; giữ nguyên mọi thay đổi có sẵn.
>
> Tái sử dụng code hiện tại; không tạo API/bảng trùng. Giữ TypeScript strict, SQL parameter binding, kiểm tra auth/RBAC/ownership ở server. Không tin quyền, user ID, shop ID hoặc usage do client gửi. Không tiết lộ secrets/PII; không đưa secrets vào code/log/backup.
>
> Không tự quyết các mục BLOCKED. Nếu thiếu quyết định khiến phần việc không an toàn hoặc không xác định được nghiệp vụ, dừng phần bị chặn và nêu câu hỏi. Không đặt phí, tỷ giá, chính sách pháp lý, provider, ngân sách, hạn mức hoặc payment policy.
>
> Không chạy migration trên D1, không sửa/xóa dữ liệu, không gọi API/email/thanh toán thật, không thay secrets, không deploy, commit hoặc push. Không thêm dependency mới nếu chưa xin phép. Sau khi được duyệt và thực hiện, chạy test khả dụng, TypeScript và build; báo cáo chính xác file, migration, lệnh/kết quả, việc chưa làm, rủi ro và rollback. Không gọi scaffold hay giao diện tĩnh là chức năng hoàn chỉnh.

## 3. PowerShell dùng chung

Chạy tại repo một lần trong terminal PowerShell cho giai đoạn được duyệt. Backup được lưu bên ngoài repo. Không sao lưu `.dev.vars`, credentials, database hoặc thư mục build. Không có lệnh apply migration/deploy/commit/push.

```powershell
Set-Location 'D:\GITHUB\PI_MARKET_CONG_DONG'

git status --short
git rev-parse --show-toplevel
git rev-parse --abbrev-ref HEAD
git rev-parse HEAD

$ProjectRoot = (Get-Location).Path
$BackupRoot = Join-Path $env:USERPROFILE (
    'PI-MARKET-backups\' + (Get-Date -Format 'yyyyMMdd-HHmmss')
)
New-Item -ItemType Directory -Path $BackupRoot -Force | Out-Null

function Backup-Targets {
    param([string[]]$Paths)
    foreach ($RelativePath in $Paths) {
        $Source = Join-Path $ProjectRoot $RelativePath
        if (Test-Path -LiteralPath $Source -PathType Leaf) {
            $Destination = Join-Path $BackupRoot $RelativePath
            New-Item -ItemType Directory -Path (Split-Path -Parent $Destination) -Force | Out-Null
            Copy-Item -LiteralPath $Source -Destination $Destination
            Write-Output "Backed up: $RelativePath"
        } else {
            Write-Output "Not present; no backup: $RelativePath"
        }
    }
}

function Test-Phase {
    git diff --check
    if ($LASTEXITCODE -ne 0) { throw 'git diff --check failed' }

    npx tsc --noEmit
    if ($LASTEXITCODE -ne 0) { throw 'TypeScript check failed' }

    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Build failed' }

    $Package = Get-Content -LiteralPath '.\package.json' -Raw | ConvertFrom-Json
    if ($Package.scripts.lint) {
        npm run lint
        if ($LASTEXITCODE -ne 0) { throw 'Lint failed' }
    } else {
        Write-Output 'SKIP lint: no lint script in package.json'
    }
    if ($Package.scripts.test) {
        npm test
        if ($LASTEXITCODE -ne 0) { throw 'Test script failed' }
    } else {
        Write-Output 'SKIP generic tests: no test script in package.json'
    }
    git status --short
}
```

`npm run build` có thể cập nhật output local. Kiểm tra `git status` trước/sau và không xóa hoặc revert output nếu chưa xác định rõ nguồn gốc.

## 4. Giai đoạn triển khai

Mọi đường dẫn trong “tệp mới” là mục tiêu dự kiến, không phải khẳng định file đang tồn tại. AI phải kiểm tra trước khi tạo để tránh trùng lặp. Migration chỉ được soạn sau schema audit và review; không chạy trên database trong các giai đoạn dưới đây.

### G0 — Baseline và traceability

1. **Mục tiêu:** Kiểm kê repo/source/migrations/scripts; chỉ đọc.
2. **Chức năng:** Traceability toàn bộ phân hệ; phân loại đã có mã, scaffold, thiếu, chưa xác minh, BLOCKED.
3. **Tệp hiện có cần sửa:** Không.
4. **Tệp mới:** Không.
5. **Migration:** Không.
6. **Prompt riêng:**
   > Chỉ audit read-only. Kiểm kê `app/`, `components/`, `functions/`, `lib/`, `migrations/`, `src/`, package scripts và kiến trúc v1.2/v1.3/AI brief. Lập ma trận traceability cho auth/RBAC, Account Center, admin, seller, catalog, cart/order/shipping, pricing/payment, AI Hub và ba assistant, CMS/community, charity/registration, security/reporting. Dẫn đường dẫn source/schema làm bằng chứng; phân biệt code với scaffold; không suy ra runtime/production. Nêu điều không xác minh được. Không đọc secrets, sửa file hoặc chạy migration.
7. **PowerShell:**
   ```powershell
   git status --short
   Get-ChildItem -Force
   Get-ChildItem .\app,.\components,.\functions,.\lib,.\migrations,.\src -Recurse -File | Select-Object -ExpandProperty FullName
   Get-Content .\package.json
   git diff --check
   ```
8. **Nghiệm thu:** Có inventory, phụ thuộc/BLOCKED và baseline; không đổi file.
9. **Rủi ro/rollback:** Chỉ đọc; không cần rollback. Không dùng backup SQL làm bằng chứng production schema.

### G1 — Auth, RBAC nền và Trung tâm thành viên

1. **Mục tiêu:** Account Center kế thừa auth/session hiện hữu.
2. **Chức năng:** Hồ sơ, trạng thái đăng nhập, API `/me`, menu theo quyền server; không hiển thị tính năng giả.
3. **Tệp hiện có:** `app/page.tsx`, `components/AuthModal.tsx`, `app/me/route.ts`, `app/logout/route.ts`, `app/api/auth/*`, `lib/auth/security.ts`.
4. **Tệp mới dự kiến:** `app/account/page.tsx`; shared session/API helper chỉ nếu chưa có.
5. **Migration:** Chưa xác định cần; role/session tables đã có ở `0001`.
6. **Prompt riêng:**
   > Chỉ làm Account Center và tích hợp session. Lần theo AuthModal, trang chủ, `/me`, logout và helpers. Dùng API server; không dựa localStorage hay role client. Không dựng UI/API giả cho order/seller/admin. Dữ liệu nhạy cảm chỉ hiển thị khi API authorization đã có. Test anonymous, authenticated, expired và revoked session theo tooling sẵn có.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('app\page.tsx','components\AuthModal.tsx','app\me\route.ts','app\logout\route.ts','lib\auth\security.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** UI khớp `/me`; hết hạn/revoked không còn authenticated; auth hiện có không hồi quy.
9. **Rủi ro/rollback:** Có thể ảnh hưởng đăng nhập. Khôi phục riêng file đã backup; không reset/checkout toàn repo.

### G2 — Super Admin và Admin governance

1. **Mục tiêu:** RBAC server-side, cấp/thu hồi quyền, audit.
2. **Chức năng:** Scope Admin; giới hạn đặc quyền; hiệu lực thu hồi.
3. **Tệp hiện có:** `migrations/0001_accounts_and_roles.sql`, auth routes, `app/me/route.ts`.
4. **Tệp mới dự kiến:** `lib/auth/authorization.ts`; admin routes chỉ sau khi quyền được chốt.
5. **Migration:** Có thể cần permission scopes/invitations/history; **BLOCKED** cơ chế bootstrap và ma trận quyền.
6. **Prompt riêng:**
   > Chỉ làm governance theo quyết định chủ dự án đã duyệt. Audit roles và session checks. Không cấp Super Admin qua signup, hard-code email, role client hoặc self-escalation. Nếu chưa chốt bootstrap, scopes, approver, thu hồi, chỉ nộp thiết kế/câu hỏi BLOCKED, không tạo code/migration production. Kiểm tra mọi endpoint phía server, ghi audit và kiểm thử quyền/revoke.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('migrations\0001_accounts_and_roles.sql','app\me\route.ts','app\api\auth\register\route.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Quyền được duyệt; test unauthorized, cross-role, revoke, không tự nâng thành Super Admin.
9. **Rủi ro/rollback:** Sai quyền gây khóa/lộ dữ liệu; không thay auth hiện hữu trước khi test và review.

### G3 — Seller application và shop lifecycle

1. **Mục tiêu:** Hoàn thiện đăng ký/xét duyệt seller bằng schema hiện có.
2. **Chức năng:** Application, review history, approve/reject có lý do, cấp role và tạo shop nguyên tử/idempotent.
3. **Tệp hiện có:** `migrations/0002_sellers_and_shops.sql`, `migrations/0001_accounts_and_roles.sql`.
4. **Tệp mới dự kiến:** `app/account/seller/register/page.tsx`, `app/api/seller/applications/route.ts`, `app/api/admin/seller-applications/[id]/route.ts`.
5. **Migration:** Chỉ khi schema audit chứng minh cần; đối chiếu D1 đã áp dụng.
6. **Prompt riêng:**
   > Chỉ triển khai Seller application lifecycle. Tái sử dụng `seller_applications`, `seller_application_reviews`, `shops`, `shop_status_history` và roles. Không tự thêm trường, giấy tờ, tiêu chí duyệt hay request-more-info chưa được chốt. Approval cần quyền server-side, cấp role/tạo shop nhất quán, xử lý retry/double approval và audit reviewer/time. Reject cần lý do. Test pending/approved/rejected, reviewer permission và cross-user access.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('migrations\0002_sellers_and_shops.sql','migrations\0001_accounts_and_roles.sql')
   Test-Phase
   ```
8. **Nghiệm thu:** Không cấp quyền bán khi pending; trạng thái, idempotency và reviewer permission được test.
9. **Rủi ro/rollback:** Cấp role mà thiếu shop hoặc ngược lại; không sửa migration đã áp dụng, chỉ thêm migration được duyệt.

### G4 — Shop, catalog, sản phẩm và inventory

1. **Mục tiêu:** Dùng schema catalog hiện có đúng tenant.
2. **Chức năng:** Shop profile, product, media, variants, stock movements, moderation, price history.
3. **Tệp hiện có:** `migrations/0002_sellers_and_shops.sql`, `migrations/0003_catalog_products_inventory.sql`.
4. **Tệp mới dự kiến:** `app/seller/...`, `app/api/seller/products/route.ts`, `app/api/seller/inventory/route.ts`.
5. **Migration:** Chỉ sau schema audit; không tạo bảng trùng.
6. **Prompt riêng:**
   > Chỉ hoàn thiện shop/catalog/product/inventory. Tái sử dụng schema `0002`–`0003`; seller ownership lấy từ session server-side, không tin `shop_id` client. Validate status, input, media MIME/size/type; mọi thay đổi kho tạo movement; chống bán vượt tồn. Không tự đặt SKU, storage hay moderation policy. Test ownership, invalid input, status và inventory edge cases.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('migrations\0002_sellers_and_shops.sql','migrations\0003_catalog_products_inventory.sql')
   Test-Phase
   ```
8. **Nghiệm thu:** Không cross-shop access; stock không âm/bán vượt; media và status được validate.
9. **Rủi ro/rollback:** Sai stock làm lệch inventory; giữ movement history, không xóa dữ liệu.
10. **Tiến độ mã nguồn:** Đã có API/UI để người bán cập nhật hồ sơ shop của mình và tạo/xem/sửa sản phẩm nháp có kiểm tra quyền sở hữu server-side. Migration nguồn `0009_product_pricing_proposals_and_moderation.sql` bổ sung lựa chọn giá Pi tham chiếu, giá Pi cố định do người bán đề xuất hoặc cả hai; hồ sơ đề xuất được lưu bất biến và chỉ Super Admin đang hoạt động, đã xác minh email mới được duyệt/từ chối với xác thực lại, lý do và audit. Chỉ sản phẩm `approved` thuộc shop/người bán đủ điều kiện mới vào catalog công khai. Thẻ minh họa có CRUD riêng cho Super Admin tại `/admin/catalog-demos`; chúng không có giá hoặc chức năng mua. Migrations `0001`–`0012` đã áp dụng lên Cloudflare remote D1 ngày 2026-12-07 và ledger xác nhận đủ 12 entry. Media/upload và variants vẫn chưa hoàn thiện.

### G5 — Cart, order, shipping và tracking

1. **Mục tiêu:** Bổ sung commerce flow; order/cart schema chưa được xác minh.
2. **Chức năng:** Cart, checkout, order lifecycle, shipping/tracking; COD chỉ theo policy.
3. **Tệp hiện có:** `functions/api/orders/tracking.ts`, catalog/inventory migration `0003`.
4. **Tệp mới dự kiến:** `app/cart/page.tsx`, `app/api/cart/route.ts`, `app/api/orders/route.ts`, `app/api/orders/[id]/route.ts`.
5. **Migration:** Có khả năng cần order/line-item/shipping; thiết kế và duyệt trước.
6. **Prompt riêng:**
   > Chỉ làm cart/order/shipping. Audit tracking và inventory. Xác nhận schema order trước; nếu thiếu, đề xuất schema gồm ownership, constraints, idempotency, status, inventory reservation và history để duyệt. Không tự quyết COD, hủy/hoàn, carrier, phí ship hay thời hạn. Tính checkout server-side; không tin tổng tiền client. Không thanh toán thật.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('functions\api\orders\tracking.ts','migrations\0003_catalog_products_inventory.sql')
   Test-Phase
   ```
8. **Nghiệm thu:** Duplicate checkout, ownership, reservation/release và tracking transitions có test.
9. **Rủi ro/rollback:** Order gắn chặt inventory; rollback không được xóa order/history.
10. **Tiến độ mã nguồn:** Đã bổ sung giỏ hàng theo user trong `shopping_cart_items` bằng migration nguồn `0006_shopping_cart_items.sql`, API `app/api/cart/route.ts`, service `lib/commerce/cart.ts` và UI `app/cart/page.tsx`. Chỉ sản phẩm được duyệt và shop/người bán đang hoạt động mới thêm hoặc đổi số lượng; thao tác lặp không nhân đôi mặt hàng, tổng tiền và tồn kho không được giữ/chốt. Tạo đơn, checkout, hủy/hoàn, shipping và tracking vẫn BLOCKED cho tới khi schema order và các chính sách liên quan được xác nhận; không chạy migration từ xa.

### G6 — Tỷ giá, quote và snapshot

1. **Mục tiêu:** Quản lý FIXED/OKX_REFERENCE và snapshot không hồi tố.
2. **Chức năng:** Một mode active, nguồn/thời điểm, quote, stale/failure state, snapshot checkout.
3. **Tệp hiện có:** `src/lib/pricing.ts`, `functions/api/pricing/index.ts`.
4. **Tệp mới dự kiến:** Pricing service/admin API và version/history nếu thiếu.
5. **Migration:** Migration `0008_global_pricing_settings.sql` đã áp dụng lên remote D1. Theo yêu cầu chủ dự án, mã nguồn hỗ trợ giá cố định VNĐ/Pi hoặc tham chiếu OKX `PI-USDT`. OKX không cung cấp USDT/VNĐ trong luồng này: Super Admin phải nhập riêng tỷ giá quy đổi, thời hạn dữ liệu tối đa và quy tắc làm tròn; không có fallback khi dữ liệu thiếu/cũ. Instrument và API OKX chưa được kiểm chứng bằng gọi live.
6. **Prompt riêng:**
   > Chỉ làm pricing. Audit route/config và precision hiện có. Không chọn OKX pair, nguồn, cadence, threshold hay fallback thay chủ dự án. Không gọi market API thật. Không dùng floating-point tiền nếu chưa có precision policy duyệt. Đảm bảo mode loại trừ nhau và snapshot order không đổi theo config; nếu chưa có order schema thì dừng tích hợp snapshot.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('src\lib\pricing.ts','functions\api\pricing\index.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Test modes, exclusivity, stale/failure fail-safe và snapshot bất biến.
9. **Rủi ro/rollback:** Quote sai ảnh hưởng giao dịch; không bật config/market source production nếu chưa duyệt.
10. **Tiến độ mã nguồn:** Đã thêm trang `/admin/pricing`, API Super Admin có xác thực lại mật khẩu, cấu hình global display `PI`/`VND`/`BOTH`, rate mode, phiên bản chống ghi đè đồng thời và audit nguyên tử. Làm mới market snapshot chỉ chạy theo thao tác chủ động của Super Admin; giá Pi bị ẩn khi chưa cấu hình hoặc snapshot quá hạn. Seller có thể gửi giá Pi tham chiếu/fixed/both để duyệt; công khai giá tham chiếu chỉ được duyệt khi display cần Pi và cấu hình rate còn hợp lệ. Cart hiện chưa có checkout hay lựa chọn thanh toán Pi/VNĐ; order/payment snapshot và đối soát vẫn thuộc G5/G8, chưa được tuyên bố là đã triển khai.

### G7 — Fee, payment destinations và seller obligations

1. **Mục tiêu:** Quản lý nghĩa vụ theo quyết định tài chính/pháp lý; mặc định không bật.
2. **Chức năng:** Config version, effective time, destinations, obligations, declarations, evidence, review/history.
3. **Tệp hiện có:** Seller tables trong `migrations/0002_sellers_and_shops.sql`; chưa thấy fee/obligation schema.
4. **Tệp mới dự kiến:** Fee/obligation service, routes và UI theo scope được duyệt.
5. **Migration:** Có thể cần; **BLOCKED** căn cứ, loại phí, người thụ hưởng, tính toán và payment destination.
6. **Prompt riêng:**
   > Chỉ làm fee/obligation đã được chủ dự án chốt. Trình bày schema/API/history trước. Không đặt tỷ lệ, loại khoản thu, destination, effective date hoặc hạn 10 ngày. Tắt khoản thu Nhà nước cho tới khi có căn cứ và chủ thể thu được xác nhận. Seller khai báo không đồng nghĩa đã nhận tiền; review phải có quyền, lý do và audit; email không phê duyệt thay admin.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('migrations\0001_accounts_and_roles.sql','migrations\0002_sellers_and_shops.sql')
   Test-Phase
   ```
8. **Nghiệm thu:** Default off/null, history không ghi đè, approval có audit và quyền tách biệt.
9. **Rủi ro/rollback:** Tác động tài chính/pháp lý; không tạo nghĩa vụ hay gửi thông báo thật trước approval.

### G8 — Payment, reconciliation và ledger

1. **Mục tiêu:** Payment server-side, idempotent, audit và ledger append-only.
2. **Chức năng:** Payment status, reconciliation, adjustments; COD/Pi/VND theo policy đã chốt.
3. **Tệp hiện có:** Pricing và tracking; chưa thấy payment/ledger implementation đầy đủ.
4. **Tệp mới dự kiến:** Payment/reconciliation/ledger services/routes, mock adapter nếu được duyệt.
5. **Migration:** Khả năng cần; không áp dụng production.
6. **Prompt riêng:**
   > Chỉ làm payment/reconciliation/ledger theo policy đã duyệt. Xác minh API Pi chính thức, sandbox và order schema. Không suy diễn custody/escrow/auto-refund. Dùng idempotency, trạng thái lỗi rõ và audit; không sửa bản ghi đã xác nhận, adjustment phải tham chiếu bản gốc. Chỉ mock/sandbox; không tạo giao dịch thật. Thiếu policy Pi/VND, rounding, fee, cancel/refund thì đánh dấu BLOCKED.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('functions\api\orders\tracking.ts','functions\api\pricing\index.ts','src\lib\pricing.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Test duplicate/timeout/retry, authorization, mismatch và append-only history.
9. **Rủi ro/rollback:** Giao dịch không rollback bằng xóa; chỉ dùng adjustment có kiểm soát.

### G9 — AI Hub foundation

1. **Mục tiêu:** Phân biệt scaffold với core AI có policy, mock và audit.
2. **Chức năng:** Intake, task lifecycle, router, dispatcher, registry, approval gate, usage limits, timeout/recovery.
3. **Tệp hiện có:** `lib/ai/`, `lib/ai-hub/`.
4. **Tệp mới dự kiến:** API route, persistence adapter và tests nếu audit xác nhận cần.
5. **Migration:** Chỉ khi task/usage/audit cần persistence; retention phải chốt.
6. **Prompt riêng:**
   > Chỉ hoàn thiện AI Hub foundation. Trace registry/task/workflow hiện có; nêu rõ in-memory so với persistent. Giữ provider-neutral và tách provider/model/agent/tool. Context, quyền, usage và config phải server-side. Dùng mock provider; không thêm provider thật, gửi dữ liệu ngoài hoặc tool ghi dữ liệu. Có bounded retry/timeout/steps và audit. Thiếu provider/model/budget/retention/policy thì BLOCKED.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('lib\ai\core.ts','lib\ai\types.ts','lib\ai\provider-factory.ts','lib\ai\server-config.ts','lib\ai-hub\types\index.ts','lib\ai-hub\tasks\task-manager.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Mock tests cho policy/routing/limits/failure; không báo configured nếu chưa cấu hình.
9. **Rủi ro/rollback:** Rò dữ liệu/chi phí AI; giữ server-side disable.
10. **Tiến độ mã nguồn:** Đã gia cố task manager in-memory với actor bắt buộc, default fail-safe, kiểm tra capability và giới hạn tối đa 3 lần retry; dispatcher tôn trọng capability/agent/provider được yêu cầu và chặn task cần duyệt khi chưa ở trạng thái approved. Đã bổ sung mock tests cho routing, approval gate và retry. Chưa có API hoặc persistence để xác minh danh tính/quyền của người duyệt; chưa kết nối provider thật, không có execution/publish tool và AI vẫn disabled. Người bán và Super Admin phải giữ quyền quyết định cuối; tích hợp phê duyệt có authorization/audit vẫn thuộc các giai đoạn AI Seller/Admin và governance.

### G10 — AI Seller

1. **Mục tiêu:** AI hỗ trợ Seller nhưng chỉ tạo bản nháp.
2. **Chức năng:** Nghiên cứu có nguồn, đọc file/ảnh được hỗ trợ, chuẩn hóa và draft sản phẩm, phân tích theo quyền.
3. **Tệp hiện có:** `lib/ai/*`; `product_ai_assistance` trong `migrations/0003_catalog_products_inventory.sql`.
4. **Tệp mới dự kiến:** `app/seller/ai/page.tsx`, seller AI API, attachment validation khi cần.
5. **Migration:** Chỉ khi schema audit chứng minh thiếu.
6. **Prompt riêng:**
   > Chỉ tích hợp AI Seller trong Seller workspace. Quyền shop kiểm tra server-side; không cho model truy vấn D1 tự do. Validate file/type/size; lỗi phải rõ. Kết quả là draft, có nguồn/thời điểm cho thông tin ngoài; Seller sở hữu shop xem, chỉnh và quyết định trước lưu/đăng. Không tự publish, đổi giá hoặc stock; không gọi provider thật. Không tuyên bố hỗ trợ định dạng nếu adapter/test chưa chứng minh.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('lib\ai\core.ts','lib\ai\access-control.ts','lib\ai\assistant-config.ts','migrations\0003_catalog_products_inventory.sql')
   Test-Phase
   ```
8. **Nghiệm thu:** Test cross-shop, file lỗi, draft, xác nhận chủ động và provider unavailable.
9. **Rủi ro/rollback:** File có PII/prompt injection; upload/provider phải tắt nếu chưa có policy.
10. **Tiến độ mã nguồn:** Đã thêm trạng thái `/api/seller/ai/status` chỉ cho tài khoản xác thực có shop hoạt động và trang Seller hiển thị rõ tính năng đang tắt; trang không nhận prompt/tệp và không gửi dữ liệu sản phẩm. Bộ kiểm tra output chỉ chấp nhận tên/mô tả, từ chối trường giá/tồn kho và giới hạn độ dài; mock chỉ dùng trong test. Chưa có provider/model, usage quota server-side hoặc retention policy được duyệt nên chưa sinh/lưu draft thật, chưa hỗ trợ ảnh/tệp và chưa bật AI. G10 vẫn BLOCKED cho tới khi các quyết định này được chốt và kiểm tra quyền Seller được nối vào luồng generation.

### G11 — AI Admin

1. **Mục tiêu:** Hỗ trợ admin trong scope, không tự quyết/thi hành hành động trọng yếu.
2. **Chức năng:** Draft nội dung/FAQ/SEO, tóm tắt dữ liệu, moderation/review assist.
3. **Tệp hiện có:** AI core/access-control; chưa thấy admin workspace/route.
4. **Tệp mới dự kiến:** `app/admin/ai/page.tsx`, AI admin API, draft/review integration.
5. **Migration:** Chỉ nếu cần lưu draft/approval history và schema chưa có.
6. **Prompt riêng:**
   > Chỉ triển khai AI Admin capability được duyệt. Kiểm tra role/scope server-side cho mỗi task/dữ liệu. AI chỉ draft/tóm tắt/đề xuất; Admin có thể rà soát nhưng quyết định cuối về nội dung quản trị và hành động hệ thống thuộc Super Admin. AI không tự publish, approve seller/product, đổi phí/tỷ giá, khóa tài khoản, phạt, refund hoặc quyết định dispute. Nội dung ngoài cần source/time; dashboard cần nguồn/kỳ. Thiếu quyền hoặc provider đã duyệt thì không mở endpoint.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('lib\ai\core.ts','lib\ai\access-control.ts','lib\ai\assistant-config.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Test scope khác nhau, không vượt quyền qua AI, publish yêu cầu người có quyền.
9. **Rủi ro/rollback:** Lộ dữ liệu admin hoặc publish nhầm; giữ feature disabled tới khi review.
10. **Tiến độ mã nguồn:** Đã bổ sung trang trạng thái AI Admin và endpoint GET chỉ cho Super Admin xem; endpoint không nhận prompt, không tải dữ liệu quản trị và không gọi provider. System prompt xác định Admin chỉ soạn/đề xuất, Super Admin giữ quyết định cuối. Permission `ai.admin.use` vẫn locked; chưa có CMS scope, provider/model, usage quota server-side hoặc retention policy được duyệt nên chưa có generation API, draft persistence hay publish workflow. G11 vẫn BLOCKED cho tới khi các quyết định và kiểm thử quyền theo scope được hoàn tất.

### G12 — AI User

1. **Mục tiêu:** Hướng dẫn/khám phá cho thành viên với dữ liệu được phép.
2. **Chức năng:** Hỏi đáp, hướng dẫn, tìm kiếm sản phẩm và FAQ.
3. **Tệp hiện có:** `lib/ai` types/config/access-control; chưa thấy UI/API AI.
4. **Tệp mới dự kiến:** `app/api/ai/user/route.ts` và assistant component theo cấu trúc đã kiểm tra.
5. **Migration:** Không nếu không lưu hội thoại; nếu lưu, retention/privacy cần quyết định.
6. **Prompt riêng:**
   > Chỉ làm AI User. Validate assistant type, message length, access và usage ở server; không tin snapshot/role client. Chỉ đưa dữ liệu công khai hoặc dữ liệu của chính user đã được API authorize. Không thao tác order/refund/payment/account. Provider tắt thì trả lỗi, không giả success. Chưa chốt provider/quota/data retention thì mock và giữ production disabled.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('lib\ai\core.ts','lib\ai\guard.ts','lib\ai\access-control.ts','lib\ai\usage-control.ts','lib\ai\assistant-config.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Test anonymous/user, input limit, rate limit, dữ liệu riêng và provider failure.
9. **Rủi ro/rollback:** Prompt injection/context leak; không cấp tool access ngoài scope.
10. **Tiến độ mã nguồn:** Đã thêm trang `/ai` và GET `/api/ai/user/status` chỉ báo AI đang tắt; trang không nhận câu hỏi, không đọc dữ liệu tài khoản và không lưu hội thoại. Bổ sung test cho giới hạn input, ngưỡng rate/day và snapshot usage không hợp lệ. Chưa có usage store phía máy chủ, provider/model, quota/ngân sách hoặc retention policy được duyệt nên chưa mở generation API hay truy cập dữ liệu riêng; G12 vẫn BLOCKED cho tới khi các quyết định này được chốt và luồng provider failure được kiểm thử.

### G13 — CMS, tin tức và cộng đồng

1. **Mục tiêu:** Content workflow và community theo quyền/privacy.
2. **Chức năng:** CMS draft/review/publish/archive/history; community groups/posts/comments/reactions/notifications/moderation/block/report theo phần được ưu tiên.
3. **Tệp hiện có:** Chưa thấy các module trong source inventory.
4. **Tệp mới dự kiến:** `app/admin/content/...`, `app/community/...`, API/service theo module.
5. **Migration:** Cần nếu triển khai; CMS và community tách riêng.
6. **Prompt riêng:**
   > Chỉ làm một lựa chọn được giao: CMS hoặc community. Audit để tránh trùng. CMS phải có permission, draft-preview-review-publish, history và audit; AI chỉ tạo draft. Community cần thiết kế privacy, block/report/moderation, access và retention trước migration. Không tuyên bố E2E, scheduler hoặc realtime nếu chưa có runtime/test. Thiếu moderation/retention policy thì dừng phần liên quan.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('app\page.tsx','app\layout.tsx','lib\ai\core.ts','lib\ai\access-control.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Test quyền, publication transitions, visibility/privacy, moderation access và mobile UI.
9. **Rủi ro/rollback:** Publish/lộ nội dung riêng; rollback bằng tắt route/feature, không xóa history.
10. **Tiến độ mã nguồn:** Đã triển khai slice CMS văn bản thuần chỉ dành cho Super Admin: tạo/chỉnh sửa bản nháp theo phiên bản, xem trước, lịch sử, publish/archive cần xác thực lại, audit append-only và API công khai chỉ trả về phiên bản published. Migration `0010_cms_content.sql` đã áp dụng lên remote D1. Chưa có quyền Admin theo scope, bước review được phân vai riêng, media, scheduler hoặc AI draft; vì vậy G13 là PARTIAL, không tuyên bố hoàn tất toàn bộ CMS/community.

### G14 — Thiện nguyện và registration module

1. **Mục tiêu:** Module tách biệt, chỉ sau legal/privacy review.
2. **Chức năng:** Charity funds/campaigns/contributions/expenses/evidence/reconciliation/reports; registration data minimization và access control.
3. **Tệp hiện có:** Chưa thấy module tương ứng.
4. **Tệp mới dự kiến:** `app/charity/...`, `app/registration/...`, API/services riêng.
5. **Migration:** Có thể cần; schema theo nghiệp vụ và retention được duyệt.
6. **Prompt riêng:**
   > Chỉ triển khai module được chọn: charity hoặc registration. Trước code/migration, trình bày dữ liệu thu thập, mục đích, quyền, retention, xóa/ẩn danh và audit. Không đặt tỷ lệ đóng góp, phương thức thu/chi, quy chế quỹ hay loại sản phẩm/đối tượng pháp lý. Không mở thu tiền. Thiếu legal review hoặc quyết định chính sách thì chỉ lập thiết kế và BLOCKED.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('README.md','docs\YEUPI_ARCHITECTURE_v1.3.md')
   Test-Phase
   ```
8. **Nghiệm thu:** Legal/privacy decisions được ghi nhận; không thu thập dữ liệu ngoài mục đích.
9. **Rủi ro/rollback:** Rủi ro pháp lý/PII; không dùng dữ liệu thật trước approval.
10. **Tiến độ/phạm vi đã chọn:** Người dùng đổi chiến dịch sang Tết 2027, xác nhận đã rà soát legal/privacy và đồng ý phạm vi khởi điểm: chỉ thu họ tên, điện thoại/email, tỉnh, số lượng và thời gian dự kiến; không thu địa chỉ đường phố, không tạo đơn/thu tiền; chỉ Super Admin xem/tải dữ liệu định danh; retention mặc định 30 ngày sau khi đóng chiến dịch và hỗ trợ yêu cầu xóa. Migration `0011_fireworks_demand_registration.sql` đã áp dụng remote theo hồ sơ triển khai trước; campaign vẫn `draft`. Đã có form/API, consent, token xóa một lần chỉ lưu hash, quản trị campaign/dữ liệu có step-up và audit, CSV theo trang, purge theo lịch Worker và Cloudflare rate limit 5 request/phút/IP cho gửi đăng ký. Cập nhật cấu hình campaign không làm mới `closed_at`, tránh kéo dài retention ngoài ý muốn; mở campaign yêu cầu hạn đóng trong tương lai. Chưa xác minh binding namespace uniqueness/deploy hoặc runtime trên Cloudflare; không bật campaign và không nhận dữ liệu thật. G14 phần đăng ký là **CODED / OFF**; charity chưa triển khai.

### G15 — Support Operations, cảnh báo và báo cáo

1. **Mục tiêu:** Case management có người phụ trách, không chỉ chatbot.
2. **Chức năng:** Case ID, severity/category, participants, messages/evidence, timeline, assignment, SLA, AI summaries, decisions, notifications, delivery/ack/escalation, reports/email.
3. **Tệp hiện có:** Resend auth integration; chưa thấy support module hoặc báo cáo email.
4. **Tệp mới dự kiến:** `app/support/...`, `app/admin/support/...`, API/services/email templates.
5. **Migration:** Cần nếu schema case/events/evidence/assignment/notification/audit chưa tồn tại.
6. **Prompt riêng:**
   > Chỉ triển khai Support Operations và phần báo cáo được duyệt. Tách case/event/message/evidence/assignment/SLA/notification/audit; authorize buyer/seller/support/admin server-side. AI chỉ phân loại/tóm tắt/gợi ý. Không tự đặt severity, SLA, recipients, lịch gửi hoặc escalation. Resend chỉ sau khi cấu hình/người nhận được duyệt; không gửi email thật khi test. Email gửi thành công không được đóng/xóa alert; phải ghi delivery/ack state.
7. **PowerShell:**
   ```powershell
   Backup-Targets @('lib\email\resend.ts','lib\ai\core.ts','lib\ai\access-control.ts')
   Test-Phase
   ```
8. **Nghiệm thu:** Test ownership, SLA đã duyệt, attachment access, acknowledgement/retry bounded và email failure.
9. **Rủi ro/rollback:** Case/evidence nhạy cảm; không xóa audit/evidence; test không dùng recipients thật.
10. **Tiến độ mã nguồn:** Policy-gate Super Admin có xác thực lại, lịch sử append-only và audit; migration `0012` đã áp dụng remote theo hồ sơ triển khai trước. Đã bổ sung luồng case văn bản, phân quyền requester/Super Admin, messages và trạng thái, audit sự kiện, retention purge theo lịch Worker, runtime intake mặc định `DISABLED` và chỉ bật khi retention được duyệt. Màn quản trị có báo cáo số case theo trạng thái, lọc và phân trang; thao tác quản trị cần step-up. Migration `0013_support_case_intake.sql` **chưa áp dụng remote**, cron và mã nguồn chưa deploy, chưa có runtime Super Admin để kiểm chứng. Attachments, email/notifications, AI, assignment theo vai trò, severity và SLA automation chưa triển khai và vẫn ngoài phạm vi bật; AI chỉ hỗ trợ, quyết định cuối thuộc người có thẩm quyền. G15 là **CODED / GATED**, chưa nghiệm thu runtime Support Operations.

### G16 — Security, kiểm thử và rollout readiness

1. **Mục tiêu:** Rà soát diff/giai đoạn đã duyệt; không phát hành.
2. **Chức năng:** RBAC, tenant isolation, rate limits, file security, prompt injection, logs/PII, recovery, migration review và acceptance checklist.
3. **Tệp hiện có:** Các tệp của giai đoạn được duyệt; `test-pbkdf2.mjs` nếu thay đổi auth/PBKDF2.
4. **Tệp mới dự kiến:** Test/runbook chỉ khi thiếu và được duyệt.
5. **Migration:** Review offline; không apply.
6. **Prompt riêng:**
   > Chỉ rà soát readiness trên diff đã duyệt. Không thêm feature, deploy hoặc chạy migration. Chạy test khả dụng, `npx tsc --noEmit`, build và lint/test nếu scripts có. Kiểm tra permission matrix, tenant isolation, secrets/PII trong logs, failure paths và rollback. Phân biệt lỗi cũ với lỗi do diff; không sửa ngoài scope. Báo cáo riêng code, migration reviewed, test, runtime staging/production và release; không tuyên bố đã phát hành nếu không có bằng chứng.
7. **PowerShell:**
   ```powershell
   git status --short
   git diff --check
   npx tsc --noEmit
   if ($LASTEXITCODE -ne 0) { throw 'TypeScript check failed' }
   npm run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
   $Package = Get-Content .\package.json -Raw | ConvertFrom-Json
   if ($Package.scripts.lint) { npm run lint }
   if ($Package.scripts.test) { npm test }
   git status --short
   ```
8. **Nghiệm thu:** Có kết quả kiểm thử và checklist; BLOCKED còn lại được ghi; không deploy.
9. **Rủi ro/rollback:** Build có thể cập nhật output local; kiểm tra status, không xóa/revert artifact chưa xác định.
10. **Tiến độ readiness:** Rà soát local G9–G15 hoàn tất; phát hiện và sửa lỗi migration `0004_admin_governance.sql` khiến Super Admin không thể đề cử cấp quyền cho tài khoản khác, có regression assertion trong `tests/governance.test.mjs`. `node --test tests/*.test.mjs` đạt 50/50; `npx.cmd tsc --noEmit`, `npm.cmd run build` và `git diff --check` đạt. Build còn cảnh báo Vite/source map và image optimizer nhưng không thất bại. `package.json` không có script `lint` hoặc `test`. Trước khi ghi D1 đã tạo backup riêng tư; remote D1 có schema nền `0001`–`0003` nhưng ledger rỗng, không có trùng hồ sơ đang chờ và không có active Super Admin. Sau khi xác minh các điều kiện, migrations `0001`–`0012` đã áp dụng; ledger có đủ 12 entry, không còn migration chờ; campaign Tết 2027 vẫn `draft`/30 ngày và mọi policy G15 vẫn chưa duyệt. Chưa có active Super Admin, staging/runtime verification, deploy hoặc release; không tự bootstrap quyền. G16 kiểm tra mã và migration hoàn tất, nhưng phát hành vẫn BLOCKED cho tới khi Super Admin được provision theo quy trình được duyệt, G14/G15 có đủ luồng runtime và kiểm tra vận hành.

## 5. Theo dõi và điều kiện chuyển giai đoạn

Sau mỗi giai đoạn, ghi trạng thái riêng cho code, migration, test, runtime và release: `đề xuất`, `đã viết mã`, `đã chạy`, `đã kiểm thử`, `đã phát hành`. Không gộp thành trạng thái “hoàn thành” khi chưa có bằng chứng.

Chỉ chuyển giai đoạn khi:

1. Chủ dự án đã duyệt scope, tệp dự kiến và migration.
2. Các quyết định BLOCKED của giai đoạn đã được giải quyết hoặc phần phụ thuộc đã bị loại khỏi scope.
3. TypeScript/build và test phù hợp đã chạy; ghi đúng kết quả.
4. Không có thay đổi ngoài phạm vi; các file untracked ban đầu được bảo toàn.
5. Có phương án rollback code/schema. Production migration, external API, transaction, commit, push và deploy cần phê duyệt riêng.