# BÁO CÁO RÀ SOÁT VÀ PHƯƠNG ÁN TRIỂN KHAI GIAI ĐOẠN 1

**Dự án:** PI MARKET CỘNG ĐỒNG  
**Ngày tra cứu tài liệu và registry:** 2026-11-28  
**Trạng thái:** Tài liệu đề xuất để chủ dự án và chuyên gia rà soát. Chưa phê duyệt runtime, chưa thay đổi mã ứng dụng, chưa cài thư viện, chưa chạy migration/build/test, chưa commit/push/deploy.

> **Quy ước:** “Đã xác minh” là thông tin đọc được từ repository, tài liệu chính thức hoặc metadata npm tại ngày nêu trên. “Đề xuất” là phương án cần được duyệt và kiểm chứng trước khi thực hiện. Dữ liệu registry, tài liệu và advisory có thể thay đổi; cần kiểm tra lại ngay trước khi bắt đầu cài đặt.

## 1. Kết luận tóm tắt và quyết định còn mở

### Đã xác minh

- Repository hiện là starter, chưa có `package.json`, lockfile, ứng dụng Next.js, test suite hoặc cấu hình build.
- Có hai Cloudflare Pages Functions mẫu, `src/lib/pricing.ts` và `supabase/schema.sql`. Các tệp này chưa được chuyển thành API của Next.js/Workers và không được xem là backend production.
- Cloudflare hiện ghi rõ **vinext là lựa chọn mặc định được khuyến nghị cho ứng dụng Next.js mới chạy trên Workers**. Tuy vậy, vinext là lớp tương thích Next.js được tái triển khai trên Vite và vẫn ở trạng thái beta.
- OpenNext là adapter trưởng thành hơn cho ứng dụng Next.js, hỗ trợ Next 16, nhưng Cloudflare hiện nêu OpenNext phù hợp khi đang duy trì ứng dụng OpenNext hiện hữu chưa thể chuyển vì thiếu tương thích. Tài liệu OpenNext cho biết Windows chưa được đảm bảo hỗ trợ đầy đủ.
- Bài kiểm tra tương thích công khai gần nhất của vinext tại thời điểm tra cứu chạy với Next.js `16.2.6`, không phải phiên bản ứng viên `16.4.6`. Tỷ lệ test không thay thế kiểm thử ứng dụng PI MARKET.

### Đề xuất

- **Chưa chốt runtime production trong tài liệu này.** Lấy vinext làm phương án ưu tiên cần kiểm chứng theo khuyến nghị Cloudflare, nhưng chỉ chọn sau một proof of concept (PoC) riêng, có đối chiếu OpenNext và kiểm thử đúng các yêu cầu của PI MARKET.
- Không để việc chọn runtime trì hoãn giai đoạn giao diện: có thể xây trang chủ App Router đơn giản, không dùng API/runtime đặc thù, trong nhánh thử nghiệm được duyệt. Tuy nhiên, không tuyên bố đã chọn nền tảng triển khai cuối cùng.
- Giai đoạn 1 chỉ tạo nền tảng kỹ thuật và giao diện trang chủ. Không có tài khoản thật, dữ liệu marketplace, giao dịch, thanh toán Pi, COD, database kết nối hoặc triển khai production.

## 2. Cấu trúc repository hiện tại

### Đã xác minh

Cây tệp ứng dụng trọng tâm được kiểm tra:

```text
PI-MARKET-CONG-DONG/
├── README.md
├── docs/
│   ├── ARCHITECTURE_AUDIT.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── PHASE1_IMPLEMENTATION_PLAN.md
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

`docs/PHASE1_IMPLEMENTATION_PLAN.md` là tài liệu đang được rà soát và thay thế. Các tệp API, tiện ích tính giá và SQL là hiện trạng cần giữ nguyên trong Giai đoạn 1. Không khẳng định các endpoint mẫu đang đáp ứng nghiệp vụ hoàn chỉnh; chúng cần được kiểm tra hợp đồng và trạng thái triển khai riêng trước khi tích hợp.

### Đề xuất

Trước bất kỳ thay đổi mã nào, xác nhận lại `git status` và đọc các phiên bản hiện hành của những tệp sẽ được giữ/sửa. Không ghi đè thay đổi không thuộc công việc đã duyệt.

## 3. So sánh phương án chạy Next.js trên Cloudflare

| Tiêu chí | vinext trên Cloudflare Workers | Next.js + OpenNext trên Cloudflare Workers |
|---|---|---|
| Đường đi công nghệ | Plugin Vite tái triển khai API surface của Next.js; không chạy nguyên Next.js build runtime. | Adapter biến đổi output `next build` để chạy trong Workers với Node.js compatibility. |
| Khuyến nghị Cloudflare | Cloudflare Docs hiện khuyến nghị là mặc định cho ứng dụng Next.js mới. | Vẫn được tài liệu hóa; Cloudflare hướng tới trường hợp đang duy trì OpenNext và chưa thể chuyển vì gap tương thích. |
| Độ trưởng thành | Beta/đang phát triển tích cực; có compatibility dashboard và triển khai test suite. | Hệ sinh thái đã dùng lâu hơn cho Next.js trên Workers; có hướng dẫn triển khai, cấu hình cache và tài liệu vận hành. |
| Phạm vi tương thích | Hỗ trợ phần lớn App Router, Route Handlers, SSR/SSG, RSC, Server Actions, ISR, middleware; một số API/tính năng chỉ tương thích một phần hoặc chưa hỗ trợ. Phải kiểm tra dashboard và `vinext check`. | Tài liệu công bố hỗ trợ Next 16 và minor mới nhất của Next 15; App Router, Route Handlers, SSR/SSG, ISR và các khả năng được adapter hỗ trợ. Không dùng Edge runtime của Next. |
| Bằng chứng tương thích hiện có | Dashboard gần nhất: 2026-11-28, Next `16.2.6`, vinext `main`, 799 test files; 99.7% pass trên bề mặt được phân loại hỗ trợ, 96.3% tổng thể, 93.9% bề mặt được hỗ trợ; 4 test files được phân loại supported còn lỗi. Đây là test framework, không phải benchmark/kiểm thử marketplace. | NPM peer range của adapter `1.20.19` chấp nhận Next `>=16.4.5` trong dòng 16; do đó Next `16.4.6` thỏa peer range đã tra. |
| Cache và hình ảnh | Cloudflare adapter riêng; cấu hình cache/Images có thể khác hành vi Next. Cần xác minh trước khi dùng cache cho dữ liệu cá nhân, giỏ hàng hay quản trị. | Có các lựa chọn adapter/cache riêng; một số cấu hình cần R2/KV/bindings và phải kiểm tra bảo mật/cost trước khi bật. |
| Windows/local development | `vinext` yêu cầu Node `>=22`, nhưng Cloudflare init còn cài CLI `cf`; bản npm hiện tại `1.0.0-rc.6` chỉ nhận Node `^22.23 || ^24.22 || ^26.12`. Vì vậy phải căn cứ giao của các engines, không chỉ engine vinext. Chưa có PoC trên repository này. | OpenNext nói rõ Windows có thể chạy nhưng không cam kết hỗ trợ đầy đủ; khuyến nghị WSL/Linux hoặc CI Linux khi gặp giới hạn. |
| Ưu điểm chính | Theo hướng Cloudflare mới; Vite toolchain; có công cụ kiểm tra tương thích; cách thêm vào ứng dụng hiện hữu được mô tả là không phá hủy. | Giữ nguyên Next.js build toolchain; hỗ trợ phiên bản Next được nêu rõ; tài liệu adapter chi tiết; bằng chứng vận hành lâu hơn. |
| Rủi ro/đánh đổi | Beta, khoảng cách API và thay đổi nhanh; kiểm thử của dự án phải bao phủ auth, middleware, caching và API routes trước production. | Adapter cần theo kịp cả Next lẫn Workers; một số advisory bảo mật liên quan middleware/cache đã có; Windows không được đảm bảo; Pages Functions hiện có không tự nhập vào Worker. |
| Kết luận cho PI MARKET | **Ứng viên ưu tiên để PoC, chưa được chấp thuận làm runtime production.** | **Phương án đối chiếu/đường lui nếu PoC cho thấy vinext thiếu tính năng hoặc không đạt độ ổn định.** |

### Cổng lựa chọn runtime đề xuất

Chỉ chốt sau khi có cả hai PoC hoặc có lý do kỹ thuật được ghi nhận để không làm một trong hai:

1. Dùng nhánh/worktree/thư mục thử nghiệm tách biệt; không tạo ghi đè trên tệp người dùng.
2. Thử App Router, layout, metadata, form giao diện, Route Handler vô hại, CSS/responsive và kiểm thử typecheck/build/local runtime.
3. Chạy `vinext check` ở nơi có ứng dụng Next phù hợp; ghi rõ nó chỉ kiểm tra API usage/compatibility chứ không chứng nhận bảo mật hay production readiness.
4. Đối chiếu compatibility dashboard đúng phiên bản Next và vinext đã pin; không dùng số liệu dashboard như cam kết chất lượng.
5. Kiểm tra Node version, Windows/WSL, output size, cache defaults, asset/image handling, logs, deploy/rollback flow và cách bảo vệ endpoint quản trị.
6. Ghi lại lỗi/gap, versions, cấu hình và kết quả lặp lại được. Chủ dự án/chuyên gia mới quyết định runtime; không tự chuyển production.

## 4. Phiên bản dependencies ứng viên

Các bản dưới đây được tra trên npm registry và/hoặc peer metadata ngày 2026-11-28. Đây là **danh sách ứng viên đề xuất**, chưa cài hoặc kiểm thử tổ hợp end-to-end. Dùng exact pin và commit lockfile khi đã được phê duyệt. Không dùng `latest`, `--force` hoặc `--legacy-peer-deps`.

### 4.1 Dependencies chung

| Package | Phiên bản ứng viên | Phạm vi và ghi chú |
|---|---:|---|
| `react` | `19.3.1` | Runtime React; khớp dòng peer được khai báo bởi các package RSC ứng viên. |
| `react-dom` | `19.3.1` | Đồng phiên bản với React. |
| `typescript` | `5.9.3` (OpenNext) / `6.0.3` (vinext ứng viên) | OpenNext dùng `^5.9.3` trong dev metadata; Cloudflare Vite plugin `1.70.2` dùng TypeScript `6.0.3` trong dev metadata. Đây không phải peer requirement hay bằng chứng typecheck của ứng dụng PI MARKET; phải kiểm tra typecheck ở PoC. TypeScript `7.0.2` là bản registry mới hơn nhưng chưa có bằng chứng tương thích trong tổ hợp này, nên không đề xuất. |
| `eslint` | `9.39.5` | Ứng viên tương thích với `eslint-config-next@16.4.6`; phải xác minh peer metadata lại trước cài. |
| `eslint-config-next` | `16.4.6` | Bộ luật lint tương ứng Next 16; nếu chọn vinext phải xác nhận các rule không cần runtime package Next. Nếu có xung đột, thiết kế ESLint config phù hợp và xin duyệt thay đổi. |
| `@types/node` | `26.6.11` | Type declarations Node; pin chỉ phục vụ typecheck, không xác định Node runtime. |
| `@types/react` | `19.3.3` | Type declarations React 19. |
| `@types/react-dom` | `19.3.0` | Type declarations React DOM 19. |
| `@cloudflare/workers-types` | `5.20261128.1` | Chỉ cân nhắc cho typecheck Pages Functions cũ trong cấu hình TypeScript tách biệt; tránh trộn ambient types Pages với Worker types mới. vinext tạo Worker types trong `.cloudflare/types`; không thay thế hai bộ types cho nhau. |

### 4.2 Nhánh vinext

| Package | Phiên bản ứng viên | Metadata/ghi chú đã kiểm tra |
|---|---:|---|
| `vinext` | `1.4.7` | Engine Node `>=22`; peer Vite `^8.0.0`, React/React DOM `^19.3.1`. Ứng viên theo metadata registry; chưa có kiểm thử tích hợp dự án. |
| `vite` | `8.4.0` | Engine Node `^20.19.0 || >=22.12.0`; peer range của Cloudflare Vite plugin `^6.1 || ^7 || ^8` và React plugin `^8.0.0` cho phép Vite 8. |
| `react`, `react-dom` | `19.3.1` | Vinext peer yêu cầu dòng `^19.3.1`; `react-dom@19.3.1` khai báo peer `react ^19.3.1`. Chọn cùng exact version. |
| `@vitejs/plugin-react` | `6.3.0` | Engine Node `^20.19.0 || >=22.12.0`; peer Vite `^8.0.0`. `vinext init` quản lý package/config; không tự chèn plugin ngoài cấu hình được sinh. |
| `@vitejs/plugin-rsc` | `0.5.39` | **`vinext init` tự cài package này cho App Router; không tự cài, đăng ký hoặc cấu hình plugin thủ công.** Registry peer là Vite/React/React DOM `*`, `react-server-dom-webpack` optional; bản này cao hơn mốc vá RSC `0.5.38`. Sau init chỉ kiểm tra version/lockfile và báo nếu khác ứng viên. |
| `react-server-dom-webpack` | `19.3.1` | `vinext init` tự thêm cho App Router; không tự thêm package/plugin thủ công. React RSC advisory đã tra nêu `19.3.1` là bản vá; vẫn cần kiểm tra lockfile sau init. |
| `@vinext/cloudflare` | `1.5.0` | Engine Node `>=22`; peer `vinext ^1.4.7`; peer `cf` và `@cloudflare/vite-plugin` optional trong npm metadata. Cloudflare initializer cài gói theo cấu hình nền tảng. |
| `@cloudflare/vite-plugin` | `1.70.2` | vinext docs gọi tích hợp này “Cloudflare Vite plugin v2”; npm hiện phân phối package `@cloudflare/vite-plugin` phiên bản `1.70.2`, metadata `workers-sdk.prerelease: true`. Peer Vite `^6.1 || ^7 || ^8`, Wrangler `^4.168.0`; package có dependency Wrangler `4.168.0`. Đây là khác biệt cách gọi phiên bản cần giữ rõ, không tự suy diễn package semver major. |
| `cf` | `1.0.0-rc.6` | vinext docs nói initializer cài CLI này; npm ghi RC. Engine `^22.23.0 || ^24.22.0 || ^26.12.0`. Cần chủ dự án chấp thuận sử dụng prerelease và Node thuộc một trong các nhánh engine này; không cài riêng nếu init quản lý nó. |
| `@cloudflare/workers-response-store` | `1.2.1` (chỉ nếu chọn Response Store service-binding) | vinext Cloudflare docs/package ghi chỉ thêm trong mode service-binding. Đây là lựa chọn cache phụ trợ, không tự bật hoặc thêm trong Phase 1. |
| `wrangler` | Không pin trực tiếp cho nhánh mặc định | Cloudflare native init dùng `cf` và `cloudflare.config.ts`; không yêu cầu tự tạo Wrangler config. `@cloudflare/vite-plugin@1.70.2` khai báo dependency `wrangler@4.168.0` và peer `^4.168.0`. Chỉ thêm Wrangler trực tiếp nếu một yêu cầu đã duyệt chứng minh cần. |

### 4.3 Nhánh OpenNext

| Package | Phiên bản ứng viên | Metadata/ghi chú đã kiểm tra |
|---|---:|---|
| `next` | `16.4.6` | Phiên bản được adapter peer chấp nhận; Next yêu cầu Node `>=20.9.0` theo metadata đã tra trước đó. |
| `@opennextjs/cloudflare` | `1.20.19` | Peer `next >=15.5.29 <16 || >=16.4.5`, `wrangler ^4.148.0`; Next `16.4.6` và Wrangler `4.169.0` thỏa range. |
| `wrangler` | `4.169.0` | Nằm trong peer range OpenNext; engine Node `>=22.12.0`. |

> **Điểm chưa xác minh:** Các bảng là kiểm tra metadata từng package, không phải chứng minh toàn bộ dependency graph cài được hoặc không có lỗ hổng. Cần lockfile mới, `npm ls`, `npm audit` và kiểm thử CI sau khi chủ dự án duyệt chọn nhánh. Các bản React/Next/Vite có thể đổi hoặc nhận advisory mới; kiểm tra lại vào ngày cài.

## 5. Rà soát bảo mật và ổn định

### Đã xác minh qua advisory chính thức

| Thành phần | Kết quả tra cứu | Ý nghĩa cho ứng viên |
|---|---|---|
| Next.js | Các advisory 2026 được mở cho Next `16.4.4` trở xuống đã nêu bản vá `16.4.5`; một advisory RCE `next/og` vá từ `16.3.6`. | Next `16.4.6` vượt các mốc vá cụ thể đã xem, nhưng không đồng nghĩa không có advisory khác hoặc app an toàn. |
| OpenNext Cloudflare | Các advisory middleware/cache và image optimization đã nêu bản vá từ `1.20.2` hoặc `1.20.16`, tùy advisory. | `1.20.19` mới hơn các mốc đó; vẫn phải thiết kế authorization trong route/server thay vì chỉ dựa vào middleware/cache, và kiểm tra cấu hình assets/cache. |
| vinext / `@vinext/cloudflare` | Advisory về collision cache key và callback `unstable_cache` nêu bản vá vinext `1.2.0`, adapter `1.1.1`. | Ứng viên `1.4.7`/`1.5.0` cao hơn mốc vá; cache chưa nên chứa dữ liệu nhạy cảm trước kiểm thử riêng. |
| `@vitejs/plugin-rsc` / React RSC | Advisory RSC nêu `@vitejs/plugin-rsc >=0.5.38` và `react-server-dom-webpack 19.3.1` là mức đã vá đối với các advisory đã kiểm tra. | Ứng viên `0.5.39`/`19.3.1` cao hơn mức đó; đây là bề mặt RCE nghiêm trọng nên cần lockfile, audit và cập nhật khẩn cấp khi có advisory mới. |
| Vite | Advisory RCE được tra ảnh hưởng một số nhánh đến `8.3.6`; mức vá của nhánh 8.3 là `8.3.7`. | Vite `8.4.0` không thuộc khoảng ảnh hưởng được liệt kê trong advisory cụ thể này. Không mở Vite dev server ra mạng công cộng; không suy ra tất cả advisory khác đều đã xử lý. |
| Cloudflare Vite plugin / Wrangler | Advisory lộ secret của Vite plugin đã vá từ `1.6.0`; npm package `1.70.2` vượt mốc đó. Advisory Wrangler `pages deploy` được vá từ `4.59.1`; dependency Wrangler `4.168.0` do plugin khai báo vượt mốc đó. | Cấm chia sẻ dev server có `.env`/`.dev.vars`; secrets không đưa vào Git hoặc client bundle. Vite plugin có metadata `workers-sdk.prerelease: true`, vì vậy vẫn cần kiểm tra cập nhật/advisory tại thời điểm PoC. |
| Cloudflare `cf` CLI | Trang Security Advisories của repository `cloudflare/cf` không liệt kê advisory đã công bố tại thời điểm tra cứu; registry `latest` là `1.0.0-rc.6`. | “Chưa có advisory công bố” không chứng minh package không có rủi ro; RC cần được chủ dự án duyệt và rà soát trong lockfile. |

Không có thao tác khai thác hoặc kiểm thử tấn công nào được thực hiện. Bảng này chỉ ghi lại mức phiên bản vá của các advisory được chọn; nó **không** phải báo cáo kiểm thử xâm nhập, không phải `npm audit`, và không chứng nhận an toàn.

### Rủi ro kỹ thuật/bảo mật cần xử lý trước production

- Vinext beta và có compatibility gaps; không dựa duy nhất vào tỷ lệ pass của test suite.
- Với cả hai nhánh, phân quyền phải được kiểm tra tại từng server action/route/API và database; không dùng middleware hoặc cache làm ranh giới bảo vệ duy nhất.
- Xác định cache policy rõ cho trang công khai, dữ liệu theo tài khoản, đơn hàng, hồ sơ seller, dữ liệu tài chính và dữ liệu đăng ký nhu cầu pháo hoa; tuyệt đối không cache chéo người dùng.
- Không đặt PII hoặc secret trong `public/`, HTML tĩnh, logs, analytics không được duyệt, query URL, browser storage hoặc cache công khai.
- Cấu hình riêng biệt dev/staging/production, secret management, CORS/CSRF, rate limiting, schema validation, audit log, backup/restore và retention trước khi mở endpoint thật.
- Kiểm tra Pages Functions legacy không tự động trở thành routes của Next/OpenNext/vinext. Việc đổi runtime có thể khiến URL cũ ngừng hoạt động nếu không có kế hoạch cutover.
- Tách types và test config cho Pages Functions cũ, tránh ambient type của Pages gây xung đột với Cloudflare Workers/Next.
- Kiểm thử Windows thực tế; nếu adapter/toolchain không ổn định, WSL/Linux/CI là lựa chọn được đề xuất chứ không tự động đổi môi trường.

## 6. Kiến trúc mục tiêu đề xuất

### Frontend và runtime

- Next.js App Router, React, TypeScript, mobile-first và tiếng Việt là ngôn ngữ mặc định.
- Runtime Cloudflare Workers được chọn sau cổng PoC tại Mục 3. Không triển khai lên Pages Functions chỉ vì repository có thư mục `functions/`.
- Tách UI components, domain logic, schema validation, server-only integrations và route handlers. Không để client gọi trực tiếp secrets hoặc quyền admin.
- Trang chủ Giai đoạn 1 chỉ giới thiệu thương hiệu, thanh tìm kiếm giao diện, nhóm danh mục điều hướng, thông tin sàn và footer; chưa thể hiện tồn kho/giá/giao dịch giả hoặc lời khẳng định có backend.

### Backend/API và database mục tiêu

- Dùng server-side routes/Workers để xác thực request, validate payload, áp dụng RBAC, audit và gọi Supabase an toàn.
- Supabase PostgreSQL là nguồn dữ liệu nghiệp vụ đề xuất; mọi thay đổi schema phải đi qua migration review, RLS policy, test quyền và backup plan.
- Cấu hình riêng dev, staging và production; không kết nối database thật trong Giai đoạn 1.
- Storage ảnh phải có policy truy cập riêng theo nội dung công khai/riêng tư; không dùng bucket công khai cho dữ liệu cá nhân.

### Bảo vệ phân hệ nhu cầu mua pháo hoa hợp pháp

Đây là module tương lai, **không nằm trong giao diện/đăng ký giao dịch Giai đoạn 1**. Thiết kế khi triển khai phải đáp ứng:

- Chỉ tiếp nhận nhu cầu đối với sản phẩm pháo hoa hợp pháp, không nổ và nhà cung cấp đủ điều kiện; không tạo luồng đặt mua/phân phối pháo nổ trái phép.
- Form gồm họ tên, số điện thoại, tỉnh/thành, địa chỉ cụ thể, loại sản phẩm hợp pháp, số lượng dự kiến, thời gian dự kiến, ghi chú và consent xử lý dữ liệu cá nhân.
- Sau submit tạo mã tiếp nhận riêng; không trả hoặc render danh sách/thông tin liên hệ cho người dùng khác.
- Lưu dữ liệu trong bảng/khu vực riêng; RLS mặc định deny public reads/writes; API server xác thực, rate-limit và validate consent/dữ liệu.
- Chỉ role được cấp quyền (ví dụ Super Admin và nhân viên được phân quyền) được tìm kiếm, lọc, xem tổng hợp, xuất CSV/Excel và cập nhật trạng thái. Mỗi lần xem/xuất/cập nhật cần audit theo chính sách.
- Có phân quyền trường dữ liệu, lịch sử xử lý, thời hạn lưu giữ/xóa/anonymize, quy trình xử lý yêu cầu chủ thể dữ liệu và tránh ghi PII vào logs/analytics.
- Cần chủ dự án duyệt cơ sở pháp lý, câu chữ consent, thời gian lưu và quyền nhân viên trước khi làm thật.

## 7. Danh sách tệp dự kiến

Không tạo các tệp này trước khi runtime/PoC và phạm vi triển khai được phê duyệt. Những file cấu hình do initializer sinh ra phải được xem xét diff trước khi nhận; không chạy initializer đè lên repository đang có.

### 7.1 Tệp ứng dụng chung cho Giai đoạn 1

| Tệp | Hành động dự kiến | Mục đích |
|---|---|---|
| `package.json` | Tạo | Scripts và dependencies đã pin cho nhánh được chọn; không trộn hai adapter. |
| `package-lock.json` | Tạo bởi npm | Khóa transitive dependencies sau khi kiểm tra/audit. |
| `tsconfig.json` | Tạo | TypeScript App Router/JSX/path alias; không trộn nhầm Pages Worker types. |
| `eslint.config.mjs` | Tạo | Lint config theo stack đã chọn và được xác minh. |
| `.gitignore` | Tạo nếu chưa có | Bỏ qua `node_modules`, output build/cache, `.env*`, `.dev.vars`, local secrets. Nếu đã tồn tại thì chỉ bổ sung có đối chiếu. |
| `README.md` | Sửa | Hướng dẫn runtime, Node/npm, lệnh development/typecheck/lint/build và giới hạn giai đoạn. |
| `src/app/layout.tsx` | Tạo | Root layout, metadata thương hiệu, locale `vi`. |
| `src/app/page.tsx` | Tạo | Homepage phiên bản đầu, không dữ liệu giao dịch/stock giả. |
| `src/app/globals.css` | Tạo | Responsive mobile-first, style thương hiệu. |
| `src/components/site-header.tsx` | Tạo | Header và ô tìm kiếm giao diện. |
| `src/components/category-nav.tsx` | Tạo | Nhãn/liên kết danh mục tĩnh phục vụ điều hướng; không giả làm danh mục lấy từ database. |
| `src/components/market-intro.tsx` | Tạo | Giới thiệu sàn và phạm vi dịch vụ ở mức trung thực. |
| `src/components/site-footer.tsx` | Tạo | Footer và liên kết thông tin hiện có. |

Không bắt buộc thêm icon/UI/CSS framework trong giai đoạn này; ưu tiên CSS thuần để giảm dependency.

### 7.2 Tệp cấu hình riêng nếu chọn vinext

Theo tài liệu vinext Cloudflare hiện hành, `vinext init --platform=cloudflare` cài dependencies, thêm/cập nhật `vite.config.ts`, tạo `cloudflare.config.ts`, cập nhật scripts/package ESM và ignore các thư mục build/types. `cloudflare.config.ts` là nguồn cấu hình triển khai Worker. Tên binding, cache, image optimization và routing phải do initializer sinh theo lựa chọn đã được chủ dự án duyệt; không tự viết lại hoặc đoán schema.

| Tệp/đường dẫn | Hành động dự kiến | Ghi chú |
|---|---|---|
| `vite.config.ts` | Được initializer tạo/cập nhật | Chứa cấu hình Vinext và Cloudflare Vite plugin theo phiên bản được init cài. Không tự đăng ký `@vitejs/plugin-rsc` hoặc thêm adapter/plugin ngoài output đã review. |
| `cloudflare.config.ts` | Được initializer tạo nếu chưa có | Cấu hình Worker có kiểu qua `cf/config`; là deployment source of truth trong luồng native vinext. Nếu file đã tồn tại, docs nói init giữ nguyên; phải đọc diff và xử lý thủ công thay vì giả định nó đã cập nhật. |
| `package.json` và lockfile npm | Được initializer cập nhật/tạo | Dependencies và scripts theo package manager nhận diện; có thể thêm `"type": "module"` và scripts song song `*:vinext` để giữ toolchain Next hiện tại. Rà soát chính xác nội dung trước khi chấp nhận. |
| `.gitignore` | Được initializer cập nhật | Docs nêu `/dist/`, `.vinext/` và `.cloudflare/`; chỉ bổ sung các entry còn thiếu, giữ nguyên nội dung hiện có. |
| `tsconfig.json` | Sửa có review | Thêm `.cloudflare/types` vào `include` theo docs; không thay thế cấu hình typecheck Pages Functions nếu có. |
| `.cloudflare/types/` | Được plugin/CLI sinh | Build/dev sinh binding/runtime declarations; output local được ignore. Docs yêu cầu chạy `cf workers types` trước standalone typecheck không build app. |
| `.dev.vars*` | Không tự tạo trong Phase 1 | Chỉ dùng khi có biến local đã được xác định; không thêm secrets. Docs nêu `.dev.vars*` thay thế nguồn `.env`/shell trong chế độ dev, nên cần cẩn trọng khi cấu hình. |
| `wrangler.jsonc` | **Không tạo cho luồng vinext native mặc định** | Tài liệu vinext hiện dùng `cf` và `cloudflare.config.ts`; Wrangler config chỉ thuộc nhánh OpenNext hoặc một setup legacy riêng đã được xác minh. |

`vinext init` được mô tả là cho một ứng dụng Next.js hiện hữu và giữ lại scripts/source Next; repository hiện chưa có `package.json` hoặc app Next, vì vậy không thể chạy init trực tiếp an toàn lên root. PoC phải ở worktree/bản sao riêng, tạo trước một app App Router tối thiểu hoặc dùng scaffold chính thức được pin, rồi chạy init và kiểm tra diff. Không chạy scaffold/init có thể ghi đè tệp hiện hữu.

### 7.3 Tệp cấu hình riêng nếu chọn OpenNext

| Tệp | Hành động dự kiến | Mục đích |
|---|---|---|
| `next.config.ts` | Tạo | Cấu hình Next; gọi `initOpenNextCloudflareForDev()` cho local bindings khi cần. |
| `wrangler.jsonc` | Tạo | Worker entry `.open-next/worker.js`, assets `.open-next/assets`, `nodejs_compat`, compatibility date/flags và service self-reference theo docs. Không thêm R2/Images binding khi chưa được duyệt. |
| `open-next.config.ts` | Tạo nếu cần | Chỉ cấu hình adapter/cache khi có yêu cầu; không bật incremental cache/R2 theo mặc định. |
| `.dev.vars` | Tạo | Theo OpenNext docs `NEXTJS_ENV=development`; không chứa secret. |
| `public/_headers` | Tạo | Cache header static assets theo hướng dẫn; rà soát header trước khi áp dụng. |
| `cloudflare-env.d.ts` | Tạo bởi `wrangler types` nếu cần | Types cho bindings; chưa có binding production trong Giai đoạn 1. |
| `next-env.d.ts` | Next.js tạo/cập nhật | Type references Next; không chỉnh thủ công ngoài cơ chế được hỗ trợ. |

### 7.4 Tệp giữ nguyên

Không sửa, di chuyển, xóa hoặc ghi đè trong Giai đoạn 1:

- `functions/api/orders/tracking.ts`
- `functions/api/pricing/index.ts`
- `src/lib/pricing.ts`
- `supabase/schema.sql`
- `docs/IMPLEMENTATION_PLAN.md`
- `docs/ARCHITECTURE_AUDIT.md`

Không chạy Supabase migration, không tạo/chỉnh dữ liệu thật, không thêm secret, Pi SDK, payment SDK, shipping SDK hoặc kết nối Supabase trong Phase 1.

## 8. Giữ API hiện có và kế hoạch tích hợp sau

### Đã xác minh

- Hai mẫu Pages Functions nằm dưới `functions/api/`; runtime Next/vinext/OpenNext không tự động thực thi chúng chỉ vì các tệp còn ở repository.
- API tracking hiện là mẫu chưa hoàn thiện; API pricing có endpoint mẫu và `src/lib/pricing.ts` có tiện ích tính giá. Chúng chưa chứng minh có auth/persistence/DB nguồn thật.

### Đề xuất chuyển đổi có kiểm soát

| Giai đoạn | Phạm vi |
|---|---|
| Giai đoạn 1 | Giữ nguyên API Functions và pricing; không đổi route/contract, không khẳng định đang được runtime mới phục vụ. |
| Giai đoạn 2–3 | Lập contract test cho pricing GET và tracking POST: input/output, validation, status code, lỗi và quyền truy cập. Chọn rõ runtime legacy/API riêng hay Next Route Handlers trong thời gian chuyển tiếp. |
| Giai đoạn sau khi có auth/schema | Viết handler tương đương có authentication/authorization, validation, persistence và audit cần thiết. Tracking chỉ cho phép người có quyền đối với đơn/shop liên quan; pricing không cho người dùng thường sửa cấu hình admin. |
| Trước cutover | Chạy kiểm thử parity với fixture không nhạy cảm, kiểm thử quyền/RLS, quan sát logs không PII, rollback route; giữ endpoint cũ trong thời gian được duyệt. |
| Sau xác nhận vận hành | Chỉ khi chủ dự án duyệt mới đổi routing/cutover. Không xóa Functions hay thay đổi URLs trước khi có bằng chứng consumer đã chuyển và rollback được. |

Không dùng dữ liệu giả để báo giao dịch thành công; không dùng `src/lib/pricing.ts` như nguồn tỷ giá nếu chưa xác minh dữ liệu, quy tắc làm tròn, tuổi dữ liệu và trách nhiệm cấu hình.

## 9. Database mục tiêu cần xây dựng

**Đã xác minh:** `supabase/schema.sql` hiện có là schema starter và phải giữ nguyên. Việc liệt kê dưới đây là đề xuất domain design, không có nghĩa migration/schema đã tạo hoặc được phê duyệt. Mỗi mục cần migration riêng, constraints/indexes, RLS, seed policy và tests.

| Nhóm bảng/quan hệ dự kiến | Mục đích và lưu ý quyền |
|---|---|
| `profiles`, `user_roles`, `role_permissions` | Profile và RBAC; Super Admin, Seller, Customer, Moderator, Support; không dựa vào role client gửi lên. |
| `seller_applications`, `shops`, `shop_members`, `shop_status_history` | Duyệt hồ sơ, sở hữu thành viên shop, trạng thái và audit; seller chỉ truy cập shop được cấp quyền. |
| `categories`, `products`, `product_images`, `product_inventory`, `product_moderation_history` | Danh mục, sản phẩm, tồn kho và quy trình draft/pending/approved/rejected; public chỉ đọc hàng đã duyệt/còn hiển thị. |
| `addresses`, `carts`, `cart_items` | Địa chỉ riêng theo user, giỏ và kiểm tra tồn kho; không tin tổng giá/số lượng do client gửi. |
| `orders`, `order_items`, `order_status_history` | Snapshot đơn hàng, giá VND, Pi amount, tỷ giá và source/time lock tại thời điểm đặt; mã đơn duy nhất và trạng thái có kiểm soát. |
| `exchange_rate_settings`, `exchange_rate_snapshots` | Chế độ fixed/reference, nguồn, thời gian, freshness, quy tắc làm tròn và audit cấu hình; cần chính sách dữ liệu đầu vào/nguồn được chủ dự án duyệt. |
| `payments`, `pi_payment_records`, `refunds` | Trạng thái giao dịch và idempotency; xác minh phía server theo tài liệu Pi. Không lưu private keys hoặc tuyên bố escrow. |
| `shipping_methods`, `shipments`, `shipment_events`, `cod_reconciliations` | Mã vận đơn, đơn vị vận chuyển, trạng thái, phí VND và đối soát COD riêng. |
| `ledger_accounts`, `ledger_entries`, `marketplace_fee_rules`, `seller_payouts` | Sổ cái bất biến/ghi bút toán đảo thay vì sửa lịch sử; không cho người dùng thường đọc tài chính. |
| `support_cases`, `disputes`, `returns` | Khiếu nại, hoàn/trả, người xử lý, trạng thái, evidence policy và audit. |
| `fireworks_interest_requests`, `fireworks_request_history` | Dữ liệu yêu cầu mua pháo hoa hợp pháp; private by default, quyền hạn hẹp, consent, history, retention, export audit. Không chứa luồng pháo nổ trái phép. |
| `news_categories`, `news_articles`, `news_revisions` | Tin Pi Network, biên tập/kiểm duyệt/xuất bản có lịch sử và nguồn cập nhật. |
| `audit_logs`, `notifications`, `reports/export_jobs` | Nhật ký hành động, thông báo và tác vụ báo cáo có quyền truy cập, chống rò PII và retention. |

Thứ tự tạo bảng không thay thế thiết kế ERD, threat model, xác định luật áp dụng hoặc review RLS. Bắt buộc test seller A không đọc/sửa seller B, customer không đọc dữ liệu admin/tài chính, và quyền export dữ liệu cá nhân.

## 10. Lộ trình triển khai đề xuất

| Giai đoạn | Phạm vi chính | Điều kiện nghiệm thu/cổng |
|---|---|---|
| 0. Kiểm kê và quyết định nền tảng | Ghi nhận trạng thái Git, xác minh Node/tooling, PoC vinext/OpenNext, kiểm tra license/advisories/compatibility, chọn runtime và quy trình Windows/CI. | Có kết quả lặp lại được, danh sách gap/rủi ro và chủ dự án chấp thuận runtime. |
| 1. Nền tảng kỹ thuật + homepage | App Router + TypeScript, responsive, scripts dev, lint/typecheck/build, cấu hình đúng một runtime đã chọn, giới thiệu thương hiệu. | Homepage render mobile/desktop; tìm kiếm/danh mục chỉ là UI được ghi rõ; typecheck/lint/build/local preview chạy; API/SQL cũ nguyên trạng; không database/transaction thật. |
| 2. Database nền tảng | ERD, migrations, môi trường dev/staging, auth/role tables, RLS/test harness, backup/restore. | Tạo database chỉ trên môi trường được duyệt; test RLS deny-by-default và phân tách seller. |
| 3. Tài khoản và phân quyền | Đăng nhập, profile, session, RBAC Super Admin/Seller/Customer/Moderator/Support, audit cơ bản. | API server-side enforce quyền; test privilege escalation và session lifecycle. |
| 4. Seller/shop | Đăng ký, duyệt hồ sơ, shop membership/settings, khóa/ngừng hoạt động. | Seller cô lập dữ liệu; admin action có audit. |
| 5. Products/moderation | CRUD sản phẩm, media/storage private/public, inventory, kiểm duyệt. | Chỉ APPROVED công khai; test upload, validation, race/stock. |
| 6. Public marketplace | Trang chủ dữ liệu thật, danh mục, search/filter, product detail, shop, legal/help pages. | Không hiển thị sản phẩm không duyệt; SEO/accessibility/performance checks. |
| 7. Cart/order | Giỏ, địa chỉ, tồn kho, snapshot VND, order state/history, cancellation/complaints. | Idempotency, concurrent stock, authorization, price consistency tests. |
| 8. Pi FX/payment | Nguồn tỷ giá được duyệt hoặc fixed mode, freshness, rounding, rate lock, Pi SDK/verification server-side. | Test không giả giao dịch; idempotency/replay/failure; review pháp lý và security. |
| 9. Shipping/COD | Nhập hãng/mã vận đơn thủ công trước; tracking/status; COD receivable/reconciliation. | Audit cập nhật vận đơn, COD reconcile và quyền xem. |
| 10. Ledger/settlement | Double-entry ledger, fees, refunds, payable seller, reconciliation. | Không sửa lịch sử bút toán; đối soát và phân quyền tài chính. |
| 11. Nhu cầu pháo hoa hợp pháp | Form + consent + private intake + admin search/filter/summary/export/history/retention. | Không PII công khai; RLS/role/export audit/retention/legal copy đã duyệt. |
| 12. Tin tức Pi | Quản lý bài, source/timestamp, revision, review, publish có kiểm duyệt. | AI không tự xuất bản/xóa; mọi thay đổi có history. |
| 13. Dashboard/báo cáo | KPI, date ranges, báo cáo, export CSV/Excel/PDF có role. | Đối chiếu số liệu với ledger/orders; export authorization test. |
| 14. Security/release/operations | Threat model, audit, rate limit, observability, load/accessibility/security tests, backup/restore, staging rehearsal, deployment runbook. | Chủ dự án duyệt production readiness và cấp credentials qua secret manager; không tự deploy. |

## 11. Giai đoạn 1: phạm vi chi tiết và tiêu chí nghiệm thu

### Trong phạm vi

- Tạo nền tảng Next.js App Router + TypeScript và cấu hình đúng nhánh runtime đã được chọn/duyệt.
- Giao diện responsive cho homepage PI MARKET CỘNG ĐỒNG: header, ô tìm kiếm, nhóm liên kết danh mục, giới thiệu sàn, footer.
- Cấu hình scripts development, typecheck, lint, build; local runtime preview chỉ cho môi trường development.
- Cập nhật README về công cụ/commands/giới hạn đã xác minh.

### Ngoài phạm vi

- Kết nối Supabase/database, migration, authentication/RBAC thật, seller/admin dashboard.
- Sản phẩm/tồn kho/giỏ/đơn hàng/tỷ giá production.
- Pi SDK, giao dịch Pi, ví/escrow, COD, thanh toán, refund, shipping carrier API.
- Form thu thập PII hoặc xử lý dữ liệu nhu cầu pháo hoa.
- News CMS, báo cáo thật, storage upload, production bindings, deploy.
- Xóa/di chuyển API Functions, `pricing.ts` hoặc `schema.sql`.

### Checklist nghiệm thu

- [ ] Đã có phê duyệt rõ ràng cho dependencies, runtime và danh sách tệp trước khi sửa code.
- [ ] Không sửa/xóa/di chuyển API Functions, pricing utility hoặc schema hiện tại.
- [ ] Homepage có tiếng Việt, responsive desktop/mobile, navigation có thể dùng bằng bàn phím, nhãn tìm kiếm rõ.
- [ ] Không tạo sản phẩm/đơn hàng/giao dịch giả và không tuyên bố UI đã kết nối dữ liệu.
- [ ] `npm ci` dùng lockfile; typecheck, lint và build chạy, kết quả/exit code được báo chính xác.
- [ ] Local preview chỉ chạy local, không tạo/chỉnh tài nguyên thật và không deploy.
- [ ] Secret/env files và output build bị loại khỏi Git; kiểm tra diff/status không có file ngoài phạm vi.
- [ ] Có báo cáo lỗi còn tồn tại, giới hạn runtime và việc cần chủ dự án làm tiếp.

## 12. Commands, cấu hình và kiểm thử dự kiến

**Chưa chạy.** Chỉ chạy sau khi runtime và danh sách file được duyệt.

### Cài dependencies

Không chạy hai khối lệnh đồng thời. Chỉ cài nhánh đã được chọn, từ thư mục được chủ dự án xác nhận. Không có dependency nào được cài trong lần rà soát này.

**OpenNext (ứng viên, chưa cài):**

```powershell
npm.cmd install --save-exact next@16.4.6 react@19.3.1 react-dom@19.3.1 @opennextjs/cloudflare@1.20.19
npm.cmd install --save-dev --save-exact wrangler@4.169.0 typescript@5.9.3 eslint@9.39.5 eslint-config-next@16.4.6 @types/node@26.6.11 @types/react@19.3.3 @types/react-dom@19.3.0 @cloudflare/workers-types@5.20261128.1
```

**vinext Cloudflare (ứng viên, chưa chạy):**

```powershell
# Chỉ trong PoC/worktree riêng, sau khi có app Next tối thiểu và chủ dự án chọn các tùy chọn Cloudflare:
npx vinext@1.4.7 init --platform=cloudflare
```

Tài liệu init mới yêu cầu chọn cache CDN, data cache và image optimization; trong non-interactive/agent mode phải truyền đủ `--cdn-cache`, `--data-cache` và `--image-optimization`. Có các lựa chọn được tài liệu liệt kê (`none`, `response-store`, `workers-cache`, `static-assets`, `data-cache`; data cache `kv`/`none`; image `cloudflare-images`/`none`) cùng tùy chọn prerender/cache warming. **Báo cáo này không chọn giá trị nào thay chủ dự án.** Chưa chạy init cho đến khi các lựa chọn và khả năng chấp nhận `cf@1.0.0-rc.6` được duyệt.

Initializer tự cài package và cập nhật config/scripts. Không chạy lệnh `npm install` riêng để thêm `@vitejs/plugin-rsc`, `react-server-dom-webpack`, `@vitejs/plugin-react`, `@cloudflare/vite-plugin` hoặc `cf`; sau init kiểm tra các phiên bản và lockfile so với bảng ở Mục 4. Nếu resolver cài bản khác, dừng và đánh giá lại metadata/compatibility trước khi thay đổi pin. Trong App Router, plugin RSC là phần initializer quản lý; không tự import/register plugin này trong `vite.config.ts`.

### Scripts cần có

- Cả nhánh: `typecheck` gọi `tsc --noEmit`; `lint` gọi ESLint trên phạm vi cấu hình; README hướng dẫn `npm ci`.
- OpenNext: `dev` gọi Next dev; `build` gọi `next build`; `preview` chạy OpenNext build và Wrangler local preview; có `cf-typegen` nếu sử dụng bindings.
- vinext: initializer hiện sinh scripts gọi `vite dev`, `vite build`, `vite preview` và `vinext-cloudflare deploy`; trên app Next hiện hữu scripts `*:vinext` được thêm song song để không thay scripts Next. Dùng `vite dev` cho local development và `vite preview` cho local preview theo generated scripts; xác nhận script keys/arguments thực tế sau init. `cf workers types` tạo `.cloudflare/types` trước standalone typecheck. `vinext-cloudflare deploy` dùng `cf` để deploy và bị loại khỏi phạm vi Phase 1.
- Không đưa script `deploy` vào luồng kiểm thử Phase 1; không thực hiện deploy.

### Các yêu cầu cấu hình

- **OpenNext:** `wrangler.jsonc` với `main: ".open-next/worker.js"`, assets `.open-next/assets`, `nodejs_compat`, compatibility date/flags và service self-reference theo docs; `.dev.vars` với `NEXTJS_ENV=development`; `.open-next` trong `.gitignore`; `public/_headers` cho static asset caching; `initOpenNextCloudflareForDev()` cho dev integration khi cần. Chỉ thêm R2/Images/cache bindings khi đã có thiết kế và duyệt.
- **vinext:** để initializer tạo/cập nhật `vite.config.ts` và tạo `cloudflare.config.ts`; file này là nguồn cấu hình Worker cho luồng `cf`. Không tự tạo `wrangler.jsonc`, không tự đăng ký `@vitejs/plugin-rsc`, không tự khai báo binding/cache/image/routing. Sau init, review `cloudflare.config.ts`, `vite.config.ts`, `package.json`, lockfile và `.gitignore`; chỉ chấp nhận cấu hình được sinh phù hợp với lựa chọn đã duyệt. Thêm `.cloudflare/types` vào TypeScript `include` và dùng `cf workers types` theo docs trước standalone typecheck.
- Cả hai: không ghi secrets trong cấu hình/client; `.env*`, `.dev.vars`, output build phải được ignore. Local dev server không mở public network; dùng binding mock/local phù hợp khi cần.
- Ghi riêng typecheck cho ứng dụng và Pages Functions legacy nếu ambient types xung đột; không đổi nội dung endpoint để vượt lỗi type.

### Thứ tự kiểm thử

1. Kiểm tra `git status` và diff, xác nhận chỉ tệp đã duyệt bị tác động.
2. Cài từ manifest/lock đã duyệt; chạy `npm.cmd ci`.
3. `npm.cmd run typecheck`.
4. `npm.cmd run lint`.
5. `npm.cmd run build`.
6. Chạy dev/local preview và kiểm tra trang chủ mobile/desktop, console/runtime errors, keyboard navigation.
7. Với vinext PoC, chạy `npx vinext@1.4.7 check` khi có Next app đầu vào phù hợp; lưu kết quả và gaps. Không dùng kết quả như bằng chứng giao dịch/auth an toàn.
8. Lưu commands, exit codes, log lỗi và trạng thái test. Không báo pass nếu chưa chạy.

## 13. Lỗi, dừng an toàn và khôi phục

| Tình huống | Cách xử lý |
|---|---|
| Peer/engine mismatch hoặc npm không giải được dependencies | Dừng; lưu lỗi và metadata; không `--force`, `--legacy-peer-deps` hoặc tự thay versions. Xin duyệt điều chỉnh. |
| Initializer định ghi đè/xóa file hiện có | Không xác nhận thao tác; dừng và dùng PoC trong worktree/thư mục tách biệt. |
| Build/typecheck/lint lỗi do code mới | Lưu lỗi; chỉ sửa trong tệp đã duyệt; chạy lại kiểm tra tương ứng. Không sửa API/SQL cũ để che lỗi. |
| Lỗi do Windows/adapter | Lưu log; đánh giá WSL/Linux/CI theo phê duyệt. Không tự đổi framework hoặc deploy để né lỗi. |
| Cần đổi runtime, dependency, config ngoài danh sách | Dừng, nêu bằng chứng và tác động; chờ chủ dự án duyệt. |
| Cài đặt dở dang tạo file/thư mục | Không dọn/xóa diện rộng. Liệt kê chính xác; chỉ rollback từng tệp do tác vụ tạo, sau khi xác nhận không có nội dung người dùng thêm. |
| Cần rollback sau khi đã duyệt | Đối chiếu diff/status, chỉ đảo thay đổi thuộc tác vụ và được xác nhận; không dùng `git reset --hard`, `git checkout --`, `git clean` hoặc xóa thư mục gốc. |

Không commit, push, migration hoặc deploy trong quá trình khôi phục.

## 14. Nguồn chính thức và phạm vi bằng chứng

### Cloudflare, vinext và OpenNext

- [Cloudflare Docs: Next.js on Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/) — khuyến nghị vinext, hỗ trợ tính năng, initializer, Cloudflare bindings và các deployment paths; trang có ngày cập nhật 2026-11-05.
- [vinext compatibility dashboard](https://vinext.dev/compatibility) — kết quả test suite; lần gần nhất đọc 2026-11-28 với Next 16.2.6/vinext main.
- [vinext documentation](https://vinext.dev/) và [Cloudflare/vinext](https://github.com/cloudflare/vinext) — kiến trúc Vite plugin, cách tích hợp Cloudflare.
- [OpenNext Cloudflare docs](https://opennext.js.org/cloudflare) — phiên bản Next được hỗ trợ, runtime, Windows limitation và mô hình adapter.
- [OpenNext Get Started](https://opennext.js.org/cloudflare/get-started) — Wrangler config, Node compatibility, `.dev.vars`, scripts, static asset headers và local dev.

### NPM metadata và security advisories

- [npm Registry: Next](https://registry.npmjs.org/next/latest), [React](https://registry.npmjs.org/react/latest), [OpenNext Cloudflare 1.20.19](https://registry.npmjs.org/@opennextjs%2fcloudflare/1.20.19), [vinext 1.4.7](https://registry.npmjs.org/vinext/1.4.7), [@vinext/cloudflare 1.5.0](https://registry.npmjs.org/@vinext%2fcloudflare/1.5.0).
- [npm Registry: Cloudflare Vite plugin 1.70.2](https://registry.npmjs.org/@cloudflare%2fvite-plugin/1.70.2), [Vite](https://registry.npmjs.org/vite/latest), [plugin-rsc 0.5.39](https://registry.npmjs.org/@vitejs%2fplugin-rsc/0.5.39), [TypeScript 6.0.3 metadata](https://registry.npmjs.org/typescript/6.0.3).
- [Next.js Security Advisories](https://github.com/vercel/next.js/security/advisories), [OpenNext Cloudflare Security Advisories](https://github.com/opennextjs/opennextjs-cloudflare/security/advisories), [vinext Security Advisories](https://github.com/cloudflare/vinext/security/advisories), [React Security Advisories](https://github.com/react/react/security/advisories), [Vite Security Advisories](https://github.com/vitejs/vite/security/advisories), [Cloudflare Workers SDK Security Advisories](https://github.com/cloudflare/workers-sdk/security/advisories).

Các advisory nêu trong báo cáo là các mục cụ thể đã mở để đối chiếu mốc vá; danh sách advisory và registry là dữ liệu sống. Kiểm tra lại tất cả versions, engines, peerDependencies, advisory và lockfile khi được phép cài.

## 15. Trạng thái cuối

- [x] So sánh vinext và OpenNext; nêu rõ khuyến nghị Cloudflare, rủi ro và lý do chưa chốt runtime.
- [x] Liệt kê phiên bản ứng viên, peer/engine evidence đã kiểm tra và các giới hạn bảo mật.
- [x] Xác định tệp chung, tệp runtime-specific và tệp hiện có phải giữ nguyên.
- [x] Đưa API tracking/pricing vào lộ trình parity, auth, persistence và cutover riêng.
- [x] Nêu kiến trúc marketplace tương lai và yêu cầu riêng tư cho nhu cầu pháo hoa hợp pháp.
- [x] Giới hạn Giai đoạn 1 ở nền tảng kỹ thuật và homepage, không giao dịch thật.
- [x] Có lộ trình theo thứ tự, tiêu chí nghiệm thu, kiểm thử và phương án khôi phục.
- [ ] Chủ dự án/chuyên gia chọn và phê duyệt runtime sau khi xem kết quả PoC.
- [ ] Chưa triển khai bất kỳ dependency, cấu hình hay mã ứng dụng nào theo tài liệu này.
