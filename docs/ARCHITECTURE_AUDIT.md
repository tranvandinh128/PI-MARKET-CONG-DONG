# BÁO CÁO ĐÁNH GIÁ KIẾN TRÚC PI MARKET CỘNG ĐỒNG

**Phạm vi:** Đánh giá hiện trạng repository tại thời điểm kiểm tra và đề xuất lộ trình triển khai. Đây là báo cáo kiến trúc, không phải xác nhận hệ thống đã được xây dựng hoặc sẵn sàng vận hành.

## Quy ước về mức độ xác thực

- **Đã xác minh:** Nội dung quan sát trực tiếp từ tệp, cấu trúc repository hoặc môi trường đã kiểm tra.
- **Đề xuất:** Hướng kiến trúc hoặc công việc cần thực hiện; chưa được triển khai hay xác nhận.

## 1. Tóm tắt hiện trạng

**Đã xác minh:** Repository hiện là starter nhỏ, gồm sáu tệp được Git quản lý. Có schema SQL nháp, hai endpoint mẫu, một hàm tính giá và tài liệu định hướng. Chưa có ứng dụng Next.js, hệ thống xác thực/phân quyền, database đã triển khai, thanh toán Pi hoặc quy trình vận chuyển hoạt động.

**Đã xác minh:** Worktree sạch tại thời điểm kiểm tra. Không thấy manifest dependencies, cấu hình build/test, migrations, tests, cấu hình Supabase hoặc cấu hình Cloudflare trong danh sách tệp hiện có.

**Đề xuất:** Triển khai theo từng giai đoạn có nghiệm thu, bắt đầu bằng việc chốt runtime Cloudflare/Next.js, thiết lập nền tảng và database có migrations/RLS, sau đó mới phát triển nghiệp vụ. Không triển khai production hoặc xử lý dữ liệu/giao dịch thật khi chưa được chủ dự án cho phép.

## 2. Cấu trúc repository hiện tại

**Đã xác minh:** Cấu trúc mã nguồn và tài liệu được Git quản lý:

```text
PI-MARKET-CONG-DONG/
├── README.md
├── docs/
│   └── IMPLEMENTATION_PLAN.md
├── functions/
│   └── api/
│       ├── orders/
│       │   └── tracking.ts
│       └── pricing/
│           └── index.ts
├── src/
│   └── lib/
│       └── pricing.ts
└── supabase/
    └── schema.sql
```

| Tệp | Nội dung đã xác minh |
|---|---|
| `README.md` | Mô tả starter, định hướng kiến trúc và một số nguyên tắc an toàn |
| `docs/IMPLEMENTATION_PLAN.md` | Vai trò, phân hệ nghiệp vụ, lộ trình tổng quát và các lưu ý |
| `functions/api/orders/tracking.ts` | Endpoint mẫu nhận thông tin vận đơn; chưa ghi database |
| `functions/api/pricing/index.ts` | Endpoint mẫu đọc cấu hình tỷ giá JSON từ biến môi trường |
| `src/lib/pricing.ts` | Hàm tính giá hàng bằng Pi từ giá VND và cấu hình tỷ giá |
| `supabase/schema.sql` | Bản nháp schema PostgreSQL/Supabase và bật RLS cho các bảng được tạo |

Thông tin `.git` là metadata của Git, không được xem là module ứng dụng.

## 3. Công nghệ đã có và còn thiếu

| Hạng mục | Đã xác minh | Chưa có hoặc chưa xác minh |
|---|---|---|
| Ngôn ngữ | Các tệp API và thư viện dùng TypeScript; schema viết bằng SQL | Chưa có `package.json`, lockfile hay `tsconfig.json`; chưa biết phiên bản TypeScript và dependencies của dự án |
| Frontend | Chưa thấy mã giao diện | Chưa có Next.js, React, routing, component, CSS/design system |
| Backend/API | Hai tệp theo dạng Cloudflare Pages Functions | Chưa có API nghiệp vụ hoàn chỉnh, xác thực, persistence hoặc kiểm thử runtime |
| Database | Schema nháp dùng PostgreSQL; tham chiếu `auth.users` và bật RLS | Chưa có migration, policy RLS, cấu hình Supabase hoặc database được xác nhận |
| Cloudflare | Cấu trúc `functions/api/...` và kiểu `PagesFunction` thể hiện ý định dùng Pages Functions | Chưa có cấu hình/deployment hoặc dependency xác nhận typings/runtime |
| Pi Network | Có cột `pi_uid` trong schema; tài liệu đề cập Pi SDK | Chưa có SDK, đăng nhập Pi, xác minh giao dịch hoặc tích hợp thanh toán |
| Kiểm thử/CI | Không tìm thấy test hoặc pipeline CI | Chưa có lint, typecheck, unit/integration test hoặc production build |
| Runtime máy kiểm tra | Node `v26.13.1`, npm `11.20.0` có trên máy kiểm tra | `wrangler`, Supabase CLI, `psql`, `tsc`, ESLint không có trên PATH |

Việc công cụ không có trên PATH chỉ mô tả môi trường kiểm tra; không khẳng định công cụ đó không thể được cấu hình sau này.

## 4. Module hiện có và chưa có

### Đã có

- **Schema khởi đầu:** `profiles`, `user_roles`, `shops`, `products`, `orders`, `order_items`, `shipments`, `payments`, `ledger_entries`, `audit_logs`.
- **Enum:** vai trò `customer`, `seller`, `moderator`, `super_admin`; trạng thái shop, sản phẩm, đơn hàng và thanh toán.
- **RLS:** bật RLS cho các bảng trong schema. Tệp ghi rõ chưa thêm policy; quyền truy cập client cần được thiết kế và kiểm thử.
- **Tính giá:** hàm thuần hỗ trợ `FIXED` và `MARKET_REFERENCE`, dùng công thức PI/USDT × USDT/VND ở chế độ tham chiếu.
- **API tỷ giá:** đọc cấu hình từ biến môi trường và trả JSON.
- **API vận đơn:** kiểm tra một số trường đầu vào và trả `501`; chưa lưu dữ liệu.
- **Tài liệu:** có định hướng đa nhà bán hàng, thanh toán Pi, COD, vận chuyển, ledger, kiểm duyệt và bảo mật.

### Chưa có hoặc mới là khung

- Trang công khai, trang sản phẩm/gian hàng, tìm kiếm, giỏ hàng và giao diện quản trị.
- Đăng ký/đăng nhập, hồ sơ, xác thực server-side, RBAC và policy RLS.
- Quy trình đăng ký/duyệt seller, CRUD sản phẩm, quản lý ảnh, tồn kho và kiểm duyệt.
- API tạo đơn, checkout, xử lý tồn kho, địa chỉ nhận và snapshot giá.
- Tích hợp Pi SDK, đăng nhập Pi hoặc xác minh thanh toán thực/testnet.
- Cấu hình tỷ giá được lưu trữ, kiểm tra nguồn/độ mới/bất thường và khóa giá vào đơn.
- COD, đối soát, hoàn tiền, khiếu nại và ledger có kiểm soát giao dịch.
- Lịch sử sự kiện vận chuyển, tin tức, báo cáo, phân hệ nhu cầu mua pháo hoa hợp pháp.
- Migrations, test tự động, CI, backup/restore test và giám sát vận hành.

## 5. Rủi ro và vấn đề kỹ thuật cần xử lý

1. **RLS/RBAC chưa hoàn thiện:** RLS bật nhưng chưa có policy. Enum thiếu vai trò `support`. Cần kiểm thử cả quyền được phép và bị từ chối, đặc biệt seller A không thể đọc/sửa dữ liệu seller B.
2. **Đơn hàng nhiều shop:** `orders` hiện có một `shop_id`, chưa biểu diễn rõ một checkout chứa sản phẩm từ nhiều seller.
3. **Endpoint tracking chưa phải chức năng thực:** Không xác thực người dùng, không kiểm tra seller sở hữu shop/đơn, không kiểm tra trạng thái đơn, không ghi shipment/audit log và trả `501`. Ép kiểu JSON không thay thế validation runtime.
4. **Endpoint tỷ giá chưa kiểm chứng dữ liệu:** JSON cấu hình chưa được kiểm tra theo schema; chưa có kiểm tra nguồn, độ cũ, giới hạn hoặc giá bất thường.
5. **Độ chính xác tiền:** Hàm giá dùng JavaScript `number`, làm tròn bằng `Math.ceil`, chưa giới hạn tham số `decimals` và chưa có kiểm thử. Cần chốt quy tắc tiền chính xác và làm tròn trước checkout.
6. **Snapshot và trạng thái:** Cần lưu giá VND, số Pi, tỷ giá, phí vận chuyển, địa chỉ, nguồn và thời điểm tỷ giá tại lúc đặt hàng. Trạng thái đơn, thanh toán và vận chuyển cần tách biệt.
7. **Ledger/audit:** Bản nháp chưa quy định đầy đủ tính bất biến, ràng buộc chống ghi trùng, đối soát hoặc hoàn tiền. Không mô tả số dư nội bộ như Pi on-chain hay escrow.
8. **Dữ liệu cá nhân:** Địa chỉ, hồ sơ seller và biểu mẫu nhu cầu cần giới hạn truy cập, thời hạn lưu, lịch sử xử lý và phân quyền export.
9. **Vận hành ứng dụng:** Chưa có quản lý secrets theo môi trường, rate limiting, quy trình ghi nhận lỗi, monitoring, CI hoặc kiểm thử khôi phục backup.
10. **Tích hợp chưa được xác minh:** Chưa có bằng chứng repository đã kết nối Supabase, Cloudflare hoặc Pi Platform. Cần thử nghiệm kỹ thuật trước khi chọn cấu hình production.

## 6. Phương án kiến trúc đề xuất

Các nội dung dưới đây là **đề xuất**, chưa phải cấu hình đã chọn hoặc tích hợp đã xác minh.

| Thành phần | Phương án đề xuất |
|---|---|
| Frontend | Next.js, React, TypeScript, mobile-first; chia khu vực công khai, khách hàng, seller và admin. Xác minh khả năng chạy Next.js trên mục tiêu Cloudflare trước khi chốt adapter/cấu hình build. |
| Backend | Dùng một mô hình API server-side nhất quán cho xác thực, phân quyền và nghiệp vụ. Client không được quyết định giá, tồn kho, quyền seller hoặc trạng thái thanh toán. |
| Supabase | PostgreSQL, migrations có thứ tự, RLS theo user/shop, kiểm thử quyền. Dùng thao tác server-side cho nghiệp vụ nhạy cảm; không đưa service-role key ra trình duyệt. |
| Cloudflare | Chọn Pages Functions trực tiếp hoặc phương án tương thích Next.js sau khi có proof of concept. Tránh duy trì hai backend chồng lấn. Tách dev/staging/production và secrets theo môi trường. |
| Đăng nhập/Pi | Xác minh Pi identity phía server theo tài liệu chính thức và ánh xạ với tài khoản ứng dụng. Không coi `pi_uid` do client gửi là bằng chứng xác thực. |
| Thanh toán Pi | Thực hiện theo luồng SDK/API chính thức đã xác minh; server xác minh giao dịch, chống xử lý lặp và lưu tham chiếu. Testnet trước giao dịch thật. |
| Đơn hàng đa seller | Đề xuất một checkout cha và các nhóm/đơn thực hiện theo shop, để mỗi seller chỉ truy cập phần việc được phân quyền. Chốt mô hình trước khi thiết kế API/schema. |
| Lưu trữ tệp | Chọn object storage sau khi chủ dự án quyết định nhà cung cấp; kiểm soát loại/kích thước tệp và quyền truy cập. |

Không tuyên bố hệ thống có ví escrow hoặc giữ Pi trung gian nếu chưa xác minh cơ chế kỹ thuật, điều khoản nền tảng và yêu cầu pháp lý.

## 7. Danh sách database cần xây dựng

### Bảng đã có trong schema nháp

`profiles`, `user_roles`, `shops`, `products`, `orders`, `order_items`, `shipments`, `payments`, `ledger_entries`, `audit_logs`.

Các bảng này cần được chuyển thành migrations, rà soát ràng buộc và bổ sung RLS/policies. Mô hình vai trò cần bổ sung Support theo yêu cầu. Đây là danh sách bảng trong bản nháp, không có nghĩa database đã được tạo.

### Nhóm bảng/đối tượng đề xuất bổ sung

| Nhóm | Bảng/đối tượng cần xem xét |
|---|---|
| Danh mục | `categories`; thuộc tính/biến thể sản phẩm nếu nghiệp vụ cần |
| Giỏ hàng/địa chỉ | `carts`, `cart_items` nếu cần lưu giỏ server-side; `customer_addresses` |
| Checkout/đơn | Checkout hoặc đơn cha, nhóm đơn theo shop, snapshot địa chỉ/giá/phí, lịch sử trạng thái |
| Tỷ giá | Cấu hình chế độ tỷ giá, bản ghi quote, nguồn, thời gian quan sát và hết hạn |
| Thanh toán | Sự kiện/tham chiếu giao dịch, idempotency key, lịch sử thay đổi trạng thái |
| Vận chuyển | Lịch sử tracking, hãng vận chuyển và sự kiện thay đổi trạng thái |
| Ledger/đối soát | Tài khoản ledger, bút toán có tham chiếu duy nhất, phí sàn, khoản phải trả seller, COD, hoàn tiền |
| Hỗ trợ/khiếu nại | Yêu cầu hủy, đổi trả, hoàn tiền, khiếu nại, bằng chứng và lịch sử xử lý |
| Tin tức | Chuyên mục, bài viết, lịch sử chỉnh sửa và trạng thái duyệt/xuất bản |
| Nhu cầu mua pháo hoa hợp pháp | Đăng ký, consent xử lý dữ liệu, trạng thái, người tiếp nhận, lịch sử xử lý và thời hạn lưu |
| Quản trị | Quyền chi tiết Moderator/Support nếu cần; audit log có actor, hành động và đối tượng |
| Lưu trữ | Metadata ảnh/tệp và chính sách bucket/object storage theo nhà cung cấp được chọn |

Tên bảng, quan hệ và mức chuẩn hóa cần được chốt theo nghiệp vụ; danh sách này chưa phải migration.

## 8. Lộ trình triển khai theo thứ tự

Tất cả tiêu chí nghiệm thu dưới đây **chưa được triển khai hoặc xác nhận**.

| Giai đoạn | Phạm vi | Checklist nghiệm thu |
|---|---|---|
| 0. Chốt kiến trúc và nghiệp vụ | Chọn mô hình Cloudflare/Next.js, đơn đa seller, chính sách vận hành và môi trường | ☐ Chủ dự án duyệt quyết định kỹ thuật/nghiệp vụ ☐ Không giả định cấu hình chưa được cung cấp |
| 1. Nền tảng kỹ thuật | Tạo ứng dụng, cấu hình TypeScript, lint/test/build, CI và môi trường tách biệt | ☐ Build thành công ☐ CI chạy ☐ Không có secrets trong Git |
| 2. Database và tài khoản | Migrations, xác thực, RBAC, RLS, hồ sơ | ☐ Migration chạy trên development ☐ Seller A không truy cập shop B ☐ Policy được kiểm thử cả allow/deny |
| 3. Seller và sản phẩm | Đăng ký/duyệt shop, CRUD sản phẩm, ảnh, tồn kho, kiểm duyệt | ☐ Seller chỉ quản lý dữ liệu có quyền ☐ Sản phẩm chưa duyệt không công khai |
| 4. Cửa hàng và checkout | Trang công khai, tìm kiếm, giỏ, địa chỉ, kiểm tra tồn kho, tạo đơn | ☐ Kiểm tra giá/tồn kho phía server ☐ Lưu snapshot đúng ☐ Checkout đa shop theo mô hình đã duyệt |
| 5. Tỷ giá và thanh toán | Quản trị tỷ giá, Pi Testnet, COD, xử lý lặp/lỗi | ☐ Tỷ giá cũ/bất thường bị xử lý đúng ☐ Thanh toán được xác minh server-side ☐ Không ghi nhận giao dịch giả |
| 6. Vận chuyển và ledger | Tracking thủ công, trạng thái giao hàng, ledger và đối soát COD | ☐ Seller chỉ cập nhật đơn hợp lệ ☐ COD tách khỏi Pi ☐ Có thể đối chiếu bút toán theo đơn |
| 7. Nhu cầu hợp pháp, tin tức, quản trị | Form riêng tư, phân quyền export, biên tập/duyệt, dashboard | ☐ Dữ liệu cá nhân không công khai ☐ Export có phân quyền ☐ Nội dung chưa duyệt không xuất bản |
| 8. Kiểm thử và vận hành | Kiểm thử bảo mật, backup/restore, staging và checklist production | ☐ Unit/integration/RLS tests đạt ☐ Khôi phục backup được thử ☐ Chủ dự án duyệt trước khi triển khai production |

## 9. Thông tin chủ dự án cần cung cấp

- Mục tiêu triển khai Cloudflare cụ thể và yêu cầu runtime.
- Môi trường Supabase development trước; staging/production riêng khi cần tích hợp.
- Pi Developer/App setup và Testnet; luồng đăng nhập/thanh toán mong muốn.
- Mô hình đơn hàng nhiều shop: một checkout tạo đơn cha và các nhóm đơn theo seller hay phương án khác.
- Phí sàn, ai thu phí vận chuyển, chính sách COD, hủy/đổi trả/hoàn tiền, quy tắc làm tròn và giới hạn tỷ giá.
- Đơn vị vận chuyển dự kiến và API/đối tác nếu đã có.
- Quyền cụ thể cho Moderator và Support; ai được xem/xuất dữ liệu đăng ký nhu cầu.
- Chính sách seller, hàng hóa hạn chế, quyền riêng tư, thời hạn lưu dữ liệu và đầu mối rà soát pháp lý.
- Tên miền, thương hiệu, nội dung chính sách và người chịu trách nhiệm duyệt nội dung/sản phẩm.

Không gửi private key, service-role key hoặc bí mật hệ thống vào Git hay mã nguồn phía trình duyệt.

## 10. Checklist đánh giá hiện trạng

- ☑ Kiểm kê các tệp được Git quản lý.
- ☑ Đọc README, kế hoạch, schema, API mẫu và thư viện tính giá.
- ☑ Kiểm tra trạng thái worktree và một số runtime/công cụ có trên máy.
- ☐ Chưa chạy typecheck, lint, test hoặc build: repository chưa có manifest/cấu hình cần thiết.
- ☐ Chưa kiểm thử database/RLS: chưa cấu hình hoặc kết nối database.
- ☐ Chưa kiểm thử Cloudflare/Pi: chưa có runtime hoặc tích hợp tương ứng trong repository.

**Kết luận:** Hiện trạng phù hợp để bắt đầu xây dựng nền tảng, nhưng chưa đáp ứng điều kiện vận hành thương mại điện tử. Cần hoàn thành các giai đoạn, kiểm thử và phê duyệt tương ứng trước khi dùng dữ liệu hoặc giao dịch thật.
