# DOCUMENT VERSION INDEX
# PI MARKET CỘNG ĐỒNG

- Ngày lập: 29/11/2026
- Phiên bản chỉ mục: 1.0
- Phạm vi: Quản lý phiên bản, nguồn gốc, trạng thái và lịch sử tài liệu dự án.

---

## 1. MỤC ĐÍCH

Tài liệu này là danh mục quản lý và kiểm soát phiên bản tài liệu của dự án PI MARKET CỘNG ĐỒNG.

Mục tiêu:

- Xác định tài liệu đặc tả sản phẩm đang được sử dụng.
- Phân biệt tài liệu yêu cầu sản phẩm, kế hoạch triển khai và báo cáo kỹ thuật.
- Theo dõi phiên bản, ngày cập nhật và trạng thái từng tài liệu.
- Bảo tồn các phiên bản cũ để tra cứu lịch sử.
- Tránh sử dụng nhầm tài liệu lỗi thời làm căn cứ triển khai.

## 2. DANH MỤC TÀI LIỆU HIỆN CÓ

| STT | Tên tài liệu | Phiên bản | Ngày tài liệu | Loại tài liệu | Trạng thái |
|---|---|---|---|---|---|
| 1 | README_PI_MARKET_CONG_DONG_v1.2.md | 1.2 | 29/11/2026 | Đặc tả sản phẩm | Bản Markdown chính |
| 2 | DU_THAO_BO_SUNG_CHUC_NANG_PI_MARKET_CONG_DONG.docx | 1.2 | 29/11/2026 | Đặc tả sản phẩm | Bản Word cùng phiên bản |
| 3 | IMPLEMENTATION_PLAN.md | Chưa xác định | Chưa xác định | Kế hoạch triển khai | Tài liệu kế hoạch ban đầu |
| 4 | ARCHITECTURE_AUDIT.md | Chưa xác định | Chưa xác định | Báo cáo kiến trúc | Báo cáo đánh giá hiện trạng lịch sử |
| 5 | PHASE1_IMPLEMENTATION_PLAN.md | Chưa xác định | 28/11/2026 | Báo cáo phương án giai đoạn 1 | Tài liệu đề xuất kỹ thuật |

Lưu ý:

- Tài liệu Markdown và Word số 1, 2 cùng thể hiện phiên bản sản phẩm 1.2. Đây là hai định dạng của cùng một phiên bản, không phải hai lần nâng cấp.
- Không tự suy đoán phiên bản của tài liệu chưa ghi số phiên bản.
- Dung lượng tệp chỉ là thông tin tham khảo, không phải căn cứ xác định phiên bản mới hay cũ.

## 3. VAI TRÒ VÀ THỨ TỰ ƯU TIÊN TÀI LIỆU

### 3.1. Đặc tả sản phẩm

Tài liệu chính:

`README_PI_MARKET_CONG_DONG_v1.2.md`

Bản Word tương ứng:

`DU_THAO_BO_SUNG_CHUC_NANG_PI_MARKET_CONG_DONG.docx`

Đây là căn cứ mô tả yêu cầu sản phẩm phiên bản 1.2, bao gồm:

- Tầm nhìn và danh mục chức năng trang chủ.
- Tài khoản, xác thực và phân quyền.
- Thương mại điện tử đa người bán.
- Mạng xã hội và trò chuyện.
- Phân hệ Thiện nguyện.
- Phân hệ Đăng ký nhu cầu pháo hoa hợp pháp.
- AI và hỗ trợ khách hàng.
- Kiến trúc công nghệ.
- Cấu trúc dữ liệu dự kiến.
- Kế hoạch triển khai và nguyên tắc vận hành.

Trạng thái: Đặc tả kiến trúc và yêu cầu sản phẩm; không đồng nghĩa các chức năng đã hoàn thành hoặc phát hành.

### 3.2. Kế hoạch triển khai

Tài liệu:

`IMPLEMENTATION_PLAN.md`

Vai trò:

- Lưu kế hoạch chức năng và nghiệp vụ ban đầu.
- Tham khảo các giai đoạn triển khai.
- Đối chiếu với đặc tả sản phẩm v1.2 trước khi sử dụng.

Lưu ý:

Tài liệu có một số nội dung kiến trúc cũ, bao gồm định hướng Supabase. Không sử dụng các nội dung này để thay thế quyết định kiến trúc Cloudflare D1 hiện hành.

### 3.3. Báo cáo đánh giá kiến trúc

Tài liệu:

`ARCHITECTURE_AUDIT.md`

Vai trò:

- Lưu kết quả đánh giá repository tại thời điểm kiểm tra.
- Ghi nhận các vấn đề, rủi ro và đề xuất kỹ thuật.
- Làm căn cứ tham khảo lịch sử phát triển.

Trạng thái trong báo cáo không mặc nhiên phản ánh tình trạng mã nguồn hiện tại.

### 3.4. Báo cáo phương án triển khai giai đoạn 1

Tài liệu:

`PHASE1_IMPLEMENTATION_PLAN.md`

Ngày tra cứu được ghi trong tài liệu: 28/11/2026.

Vai trò:

- Rà soát runtime và phương án triển khai.
- Đánh giá vinext và OpenNext.
- Đề xuất kiến trúc, bảo mật, cấu trúc tệp và lộ trình.
- Đưa ra tiêu chí nghiệm thu và phương án khôi phục.

Trạng thái tại thời điểm lập báo cáo:

- Là tài liệu đề xuất để chủ dự án và chuyên gia rà soát.
- Chưa phê duyệt runtime.
- Chưa triển khai mã ứng dụng theo phương án trong báo cáo.

Lưu ý: Đây là trạng thái lịch sử của tài liệu. Khi sử dụng phải đối chiếu với mã nguồn, cấu hình, PoC và kết quả kiểm tra thực tế mới nhất.

## 4. QUY TẮC QUẢN LÝ PHIÊN BẢN

1. Chỉ tăng số phiên bản khi có nội dung thay đổi được xác nhận.
2. Không tự gán phiên bản cho tài liệu không có thông tin phiên bản.
3. Tài liệu mới phải ghi tên, phiên bản, ngày cập nhật và trạng thái.
4. Bản cũ được giữ lại, không ghi đè nếu chưa có quyết định thay thế.
5. Tài liệu Word và Markdown cùng nội dung, cùng phiên bản được ghi nhận là hai định dạng của một phiên bản.
6. Dung lượng tệp không quyết định thứ tự phiên bản.
7. Khi cập nhật tài liệu phải ghi rõ nội dung thay đổi và phiên bản được thay thế.
8. Không coi tài liệu thiết kế là bằng chứng chức năng đã được triển khai.

## 5. QUY TẮC XÁC ĐỊNH TRẠNG THÁI KỸ THUẬT

Mọi chức năng phải được phân biệt theo các trạng thái:

- **Đã thiết kế:** Có mô tả trong tài liệu.
- **Đã viết mã:** Có mã nguồn tương ứng.
- **Đã tạo migration:** Có tệp migration.
- **Đã thực thi migration:** Đã chạy thành công trên đúng cơ sở dữ liệu.
- **Đã kiểm thử:** Có kết quả kiểm thử xác nhận.
- **Đã phát hành:** Đã triển khai lên môi trường tương ứng.

Không được dùng một trạng thái để thay thế cho trạng thái khác.

## 6. CÁC QUYẾT ĐỊNH KIẾN TRÚC PHẢI BẢO TOÀN

- Dự án PI MARKET CỘNG ĐỒNG sử dụng định hướng Cloudflare Workers và Cloudflare D1 theo quyết định hiện hành.
- Không tác động đến cơ sở dữ liệu D1 của dự án HỌC TẬP SỐ (HTS).
- Giữ PoC độc lập trong thư mục `pi-market-poc`.
- Không cấp quyền Super Admin thông qua đăng ký công khai.
- Phải rà soát từng migration trước khi thực thi trên D1 từ xa.
- Không tự ý dừng hoặc khởi động lại preview server.
- Không đưa khóa bí mật hoặc private key vào Git hay mã nguồn phía trình duyệt.
- Phải phân biệt chức năng đã thiết kế, đã viết mã, đã kiểm thử và đã phát hành.

## 7. LỊCH SỬ CẬP NHẬT CHỈ MỤC

| Phiên bản chỉ mục | Ngày | Nội dung |
|---|---|---|
| 1.0 | 29/11/2026 | Tạo danh mục ban đầu; ghi nhận 5 tài liệu chính; xác định đặc tả sản phẩm v1.2 và quy tắc quản lý phiên bản. |

## 8. QUY TRÌNH CẬP NHẬT TRONG TƯƠNG LAI

Khi có tài liệu mới hoặc tài liệu được sửa đổi:

1. Kiểm tra tên, ngày, nội dung và phiên bản.
2. So sánh với tài liệu hiện có.
3. Xác định tài liệu mới, bản sửa đổi hay bản trùng định dạng.
4. Giữ lại bản cũ.
5. Cập nhật bảng danh mục.
6. Ghi lịch sử thay đổi.
7. Kiểm tra lại tên tệp và liên kết tài liệu.

---

**NGUYÊN TẮC CUỐI CÙNG**

DOCUMENT_VERSION_INDEX.md là sổ theo dõi tài liệu của dự án PI MARKET CỘNG ĐỒNG.

Mọi thay đổi phải có căn cứ; không tự suy đoán phiên bản, không làm mất lịch sử và không nhầm lẫn giữa yêu cầu thiết kế với kết quả triển khai thực tế.