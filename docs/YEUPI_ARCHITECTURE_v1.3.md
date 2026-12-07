# PI MARKET CỘNG ĐỒNG

## Kiến trúc tổng thể, quản trị hệ thống, thương mại, thanh toán và hệ sinh thái AI

**Phiên bản:** 1.3 -- Bản hợp nhất mở rộng\
**Ngày:** 01/12/2026\
**Trạng thái:** Tài liệu kiến trúc và kế hoạch. Nội dung mô tả không mặc
nhiên chứng minh đã triển khai, tích hợp, kiểm thử hoặc phát hành.

------------------------------------------------------------------------

## 1. Mục đích và quy tắc trạng thái

Tài liệu này kế thừa và mở rộng tài liệu kiến trúc v1.2, bổ sung mô hình
tài khoản cá nhân, phân quyền quản trị, quy trình đăng ký người bán, cấu
hình phí, tỷ giá Pi, nghĩa vụ thanh toán, lịch sử thanh toán và Trợ lý
AI quản trị.

Quy ước trạng thái: - **Đề xuất:** chưa được chủ dự án chốt. - **Đã
thống nhất:** chủ dự án đã xác nhận định hướng. - **Đã viết mã:** có mã
nguồn nhưng chưa mặc nhiên chạy đúng. - **Đã chạy:** có bằng chứng chạy
thực tế. - **Đã kiểm thử:** có kết quả kiểm thử. - **Đã phát hành:** đã
triển khai và xác minh trên môi trường đích.

Không chuyển trạng thái chỉ dựa trên mô tả hoặc tài liệu thiết kế.

## 2. Tầm nhìn và phạm vi

Pi Market Cộng Đồng là nền tảng thương mại đa nhà bán kết hợp cộng đồng,
giao dịch, tiện ích Pi Network, thiện nguyện, hỗ trợ khách hàng và các
mô-đun đăng ký nhu cầu thuộc phạm vi pháp luật cho phép.

Các khu vực chức năng: 1. Trang chủ, sản phẩm, danh mục và cửa hàng. 2.
Giỏ hàng, đơn hàng, thanh toán, vận chuyển. 3. Cộng đồng, nhóm, bài
viết, chat và tin nhắn. 4. Thiện nguyện. 5. Mô-đun đăng ký nhu cầu thuộc
phạm vi pháp luật cho phép. 6. Tin tức Pi và nội dung cộng đồng. 7. Tài
khoản cá nhân, hồ sơ và phân quyền. 8. Trung tâm quản trị. 9. Khu vực
người bán. 10. Trung tâm hỗ trợ khách hàng và quản lý khiếu nại. 11. AI
Hub và các trợ lý AI theo vai trò.

Nguyên tắc: ưu tiên di động; quản trị tập trung; dữ liệu giao dịch có
dấu vết; bảo vệ dữ liệu; phân mô-đun; không tuyên bố hoàn thành nếu chưa
xác minh.

## 3. Luồng đăng nhập và tài khoản cá nhân

### 3.1. Cổng đăng nhập chung

Người dùng truy cập trang chủ và đăng nhập bằng phương thức được hệ
thống hỗ trợ, hiện giao diện dự án có email và mật khẩu. Sau khi xác
thực thành công, hệ thống chuyển người dùng đến **Tài khoản cá nhân**.

Luồng tổng quát:

``` mermaid
flowchart TD
    A["Trang chủ Pi Market"] --> B["Đăng nhập"]
    B --> C{"Máy chủ xác thực"}
    C -->|Thất bại| B
    C -->|Thành công| D["Tài khoản cá nhân"]
    D --> E["Quản trị viên"]
    D --> F["Đăng ký bán hàng"]
    D --> G["Thông tin cá nhân"]
    D --> H["Đơn hàng của tôi"]
    D --> I["Lịch sử giao dịch"]
    D --> J["Thông báo"]
```

### 3.2. Thành phần Tài khoản cá nhân

-   Hồ sơ và thông tin cá nhân.
-   Khu vực **Quản trị viên**: chỉ hiển thị hoặc cho phép mở theo quyền
    được cấp; khi truy cập có thể yêu cầu xác thực mật khẩu quản trị bổ
    sung.
-   Khu vực **Đăng ký bán hàng**: thành viên gửi hồ sơ đăng ký trở thành
    người bán.
-   Đơn hàng của tôi.
-   Lịch sử giao dịch.
-   Thông báo.
-   Các chức năng tài khoản khác theo phạm vi được phê duyệt.

### 3.3. Các đường dẫn dự kiến

Các đường dẫn dưới đây là thiết kế đề xuất, chưa xác nhận đã tồn tại
trong mã nguồn:

  Khu vực                         Đường dẫn dự kiến
  ------------------------------- ----------------------------
  Trang chủ                       `/`
  Đăng nhập                       `/login`
  Tài khoản cá nhân               `/account`
  Khu vực quản trị từ tài khoản   `/account/admin`
  Trung tâm quản trị              `/admin`
  Đăng ký bán hàng                `/account/seller/register`
  Khu vực người bán               `/seller`
  Lịch sử thanh toán người bán    `/seller/payments/history`
  Lịch sử thanh toán quản trị     `/admin/payments/history`
  Quản lý tin tức                 `/admin/content`
  Trợ lý AI quản trị              `/admin/ai-assistant`

## 4. Vai trò và phân quyền

Các vai trò định hướng: - **Customer:** khách hàng/thành viên. -
**Seller pending:** đã gửi hồ sơ người bán, đang chờ xét duyệt. -
**Seller:** người bán đã được phê duyệt. - **Admin/Moderator:** quản trị
viên hoặc điều hành viên được Super Admin phê duyệt và cấp quyền. -
**Support staff:** nhân sự hỗ trợ với quyền giới hạn. - **Super Admin:**
chủ hệ thống, quyền cao nhất.

Nguyên tắc bảo mật: 1. Phân quyền và xác minh ở server-side; không dựa
vào việc ẩn nút hoặc đường dẫn ở giao diện. 2. Người bán không được truy
cập trung tâm quản trị chỉ bằng cách biết URL. 3. Seller chỉ truy cập
gian hàng và dữ liệu thuộc phạm vi của mình. 4. Admin/Moderator/Support
chỉ có quyền được cấp. 5. Super Admin được provision và kiểm soát riêng;
không tự cấp từ đăng ký công khai. 6. Quản trị viên cùng cấp không được
tự nâng quyền thành Super Admin, tự phê duyệt quyền của mình hoặc thu
hồi quyền Super Admin. 7. Thu hồi quyền phải có hiệu lực server-side và
có audit. 8. Xác thực mật khẩu quản trị bổ sung là một lớp bảo vệ; không
thay thế kiểm tra vai trò và quyền phía máy chủ. 9. AI không vượt quyền
người dùng, seller hoặc nhân viên.

### 4.1. Quản trị viên cùng cấp trong tương lai

Hệ thống bố trí sẵn quy trình: 1. Super Admin mời hoặc tiếp nhận đề nghị
của người được lựa chọn. 2. Super Admin kiểm tra tài khoản. 3. Super
Admin phê duyệt và chọn nhóm quyền cụ thể. 4. Máy chủ kích hoạt quyền
sau khi xác nhận. 5. Super Admin có thể sửa quyền, tạm đình chỉ hoặc thu
hồi quyền. 6. Nhật ký lưu người cấp quyền, người nhận, phạm vi quyền,
thời điểm và lý do.

Nhóm quyền có thể giao: quản lý thành viên, duyệt người bán, quản lý sản
phẩm, quản lý đơn hàng, hỗ trợ khách hàng, quản lý nội dung hoặc xem báo
cáo. Các quyền nhạy cảm như tỷ giá, cấu hình phí, tài khoản nhận tiền và
quản trị vai trò phải được Super Admin kiểm soát rõ ràng.

## 5. Quy trình đăng ký và quản lý người bán

### 5.1. Đăng ký

Thành viên đăng nhập → Tài khoản cá nhân → Đăng ký bán hàng → khai báo
thông tin → gửi hồ sơ → chờ Super Admin hoặc Admin được giao quyền xét
duyệt.

Hồ sơ có thể gồm: - Thông tin người đăng ký và thông tin liên hệ. - Loại
hình kinh doanh. - Tên cơ sở kinh doanh nếu có. - Địa chỉ và thông tin
liên hệ. - Thông tin bổ sung/chứng từ theo chính sách được phê duyệt.

### 5.2. Xét duyệt

-   Hồ sơ được lưu với trạng thái pending/under_review.
-   Người duyệt xem hồ sơ và lịch sử.
-   Khi duyệt: cấp vai trò Seller, tạo/kích hoạt gian hàng và mở quyền
    bán.
-   Khi từ chối: lưu lý do và thông báo cho người đăng ký.
-   Mọi quyết định được ghi vào nhật ký.

``` mermaid
flowchart TD
    A["Tài khoản cá nhân"] --> B["Đăng ký bán hàng"]
    B --> C["Khai báo hồ sơ"]
    C --> D["Gửi hồ sơ"]
    D --> E["Chờ xét duyệt"]
    E --> F{"Người có quyền xét duyệt"}
    F -->|Đồng ý| G["Cấp vai trò Seller"]
    G --> H["Tạo/kích hoạt gian hàng"]
    H --> I["Mở khu vực người bán"]
    F -->|Từ chối| J["Lưu lý do và thông báo"]
```

## 6. Khu vực người bán

Các chức năng dự kiến: 1. Tổng quan gian hàng. 2. Quản lý sản phẩm, hình
ảnh, biến thể và tồn kho. 3. Lựa chọn đơn vị niêm yết từng sản phẩm: Pi
hoặc VNĐ. 4. Quản lý đơn hàng, xác nhận và cập nhật tiến độ giao hàng.
5. Doanh thu, phí dịch vụ và số tiền thực nhận. 6. Nghĩa vụ thanh toán
và cảnh báo thời hạn. 7. Khai báo đã thanh toán, mã giao dịch và chứng
từ. 8. Lịch sử thanh toán được lưu trữ lâu dài. 9. Theo dõi trạng thái
xác minh của quản trị viên. 10. Trợ lý AI bán hàng. 11. Hồ sơ và thông
tin gian hàng. 12. Hỗ trợ, thông báo và đánh giá.

Seller chỉ được xem/sửa dữ liệu gian hàng thuộc quyền của mình. Người
bán không được đăng tin hệ thống hoặc truy cập khu vực quản trị, trừ khi
có một vai trò quản trị riêng được Super Admin cấp.

## 7. Quản lý tỷ giá Pi và niêm yết sản phẩm

### 7.1. Hai chế độ tỷ giá toàn hệ thống

Super Admin lựa chọn một trong hai chế độ làm tham chiếu chung:

-   **FIXED -- Tỷ giá cố định:** Super Admin nhập tỷ giá quy ước Pi/VNĐ.
    Khi bật, đây là tỷ giá tham chiếu chung toàn hệ thống.
-   **MARKET_REFERENCE -- Giá thị trường:** hệ thống sử dụng giá tham
    chiếu từ OKX theo tích hợp/nguồn dữ liệu được cấu hình và kiểm
    chứng.

Hai chế độ loại trừ nhau: chỉ một chế độ được kích hoạt tại một thời
điểm. Giao diện cần thể hiện chế độ đang hoạt động, giá trị, nguồn, thời
điểm cập nhật và trạng thái dữ liệu. Nếu nguồn thị trường lỗi hoặc dữ
liệu quá cũ, hệ thống phải cảnh báo và áp dụng chính sách an toàn đã
được phê duyệt; không âm thầm dùng giá sai.

### 7.2. Giá tham chiếu và giá bán

-   Tỷ giá do Super Admin chọn là tham chiếu chung cho việc quy đổi/hiển
    thị.
-   Người bán chọn niêm yết sản phẩm bằng Pi hoặc VNĐ.
-   Giá bán thực tế do người bán nhập và xác nhận; không tự ý thay đổi
    giá niêm yết chỉ vì tỷ giá tham chiếu thay đổi.
-   Giao diện có thể hiển thị giá quy đổi tham khảo.
-   Checkout lưu snapshot tỷ giá, nguồn, thời điểm, giá, số lượng, tổng
    tiền, đơn vị thanh toán, quy tắc làm tròn và phí.
-   Snapshot đơn hàng không bị thay đổi bởi cấu hình tỷ giá mới.

### 7.3. Phí theo đơn vị giao dịch

Người bán chọn niêm yết bằng Pi hoặc VNĐ. Phí dịch vụ của đơn hàng được
tính theo đơn vị thanh toán/đơn vị giá trị tương ứng và quy tắc đã được
cấu hình. Nếu có quy đổi, phải dùng snapshot tỷ giá của đơn hàng. Quy
tắc làm tròn và thời điểm xác định giá trị tính phí phải được định nghĩa
rõ.

## 8. Trung tâm quản trị -- Super Admin

Trung tâm quản trị là khu vực điều hành toàn hệ thống. Menu dự kiến:

1.  Tổng quan hệ thống.
2.  Quản lý thành viên.
3.  Duyệt người bán.
4.  Quản lý quản trị viên và phân quyền.
5.  Cấu hình các loại phí.
6.  Quản lý tỷ giá Pi.
7.  Quản lý ví Pi và tài khoản ngân hàng nhận tiền.
8.  Quản lý gian hàng.
9.  Quản lý sản phẩm và danh mục.
10. Quản lý đơn hàng.
11. Nghĩa vụ thanh toán và hồ sơ xác nhận.
12. Lịch sử thanh toán.
13. Báo cáo và đối soát.
14. Quản lý tin tức và bài viết.
15. Thông báo hệ thống.
16. Trợ lý AI quản trị.
17. Trung tâm hỗ trợ và khiếu nại.
18. Cấu hình hệ thống, bảo mật và nhật ký.

Admin được ủy quyền chỉ nhìn thấy và thao tác các chức năng trong phạm
vi quyền được giao.

## 9. Cấu hình phí và tài khoản nhận thanh toán

### 9.1. Các loại phí

Bố trí sẵn cấu hình: - Phí nền tảng. - Khoản thu/ nghĩa vụ Nhà nước (chỉ
bật khi đã xác định đúng căn cứ, chủ thể thu, cách tính và quy trình
pháp lý phù hợp).

Mỗi loại có: - Công tắc bật/tắt. - Ô nhập tỷ lệ phần trăm. - Thời điểm
bắt đầu hiệu lực. - Mô tả/căn cứ và ghi chú. - Lịch sử thay đổi cấu
hình.

Mức phí để trống hoặc tắt khi khởi tạo; Super Admin tự nhập và kích hoạt
khi cần. Không tự đặt tỷ lệ mặc định.

### 9.2. Bốn thông tin nhận tiền

Bố trí sẵn bốn cấu hình độc lập: 1. Địa chỉ ví Pi nhận khoản thu Nhà
nước. 2. Tài khoản ngân hàng nhận khoản thu Nhà nước. 3. Địa chỉ ví Pi
nhận phí nền tảng. 4. Tài khoản ngân hàng nhận phí nền tảng.

Mỗi phương thức có công tắc hiển thị/kích hoạt riêng, thông tin người
thụ hưởng, hướng dẫn thanh toán và trạng thái cấu hình. Khi được bật,
thông tin tương ứng hiển thị trong khu vực nghĩa vụ thanh toán của người
bán. Không hiển thị thông tin chưa được cấu hình hợp lệ.

### 9.3. Nguyên tắc tính và lưu phí

-   Công tắc tắt: không phát sinh khoản thu mới theo cấu hình đó.
-   Công tắc bật: áp dụng cho các đơn hàng/nghĩa vụ đủ điều kiện từ thời
    điểm hiệu lực đã xác định.
-   Mỗi đơn hàng lưu tỷ lệ, cách tính, đơn vị tiền và snapshot cấu hình
    đã áp dụng.
-   Thay đổi cấu hình không tính lại hồi tố các đơn hàng cũ.
-   Chống ghi nhận/thu trùng khi request được gửi lại.
-   Có báo cáo tổng hợp và đối soát theo từng loại phí.
-   Khoản thu Nhà nước phải được phân biệt với phí nền tảng; không mặc
    định nền tảng là cơ quan thu thuế hoặc đơn vị thu hộ nếu chưa có cơ
    sở pháp lý và thỏa thuận phù hợp.

## 10. Nghĩa vụ thanh toán, cảnh báo 10 ngày và khôi phục quyền bán

### 10.1. Thông báo nghĩa vụ

Khi phát sinh nghĩa vụ hợp lệ, người bán nhìn thấy: - Loại khoản phải
thanh toán. - Số tiền và đơn vị tiền. - Căn cứ/kỳ phát sinh. - Ngày
thông báo, ngày đến hạn. - Ví Pi hoặc tài khoản ngân hàng tương ứng đang
được kích hoạt. - Hướng dẫn và nội dung chuyển khoản.

Thời hạn thanh toán được thống nhất là 10 ngày theo chính sách đã chốt.
Hệ thống cần lưu rõ thời điểm bắt đầu và hạn cuối. Cơ chế tính riêng
từng nghĩa vụ cần được thể hiện để các khoản phát sinh ở thời điểm khác
nhau không làm thay đổi hạn của khoản cũ.

### 10.2. Cảnh báo và tạm khóa

-   Nhắc người bán trong thời hạn thanh toán.
-   Cảnh báo trước hạn và khi đến hạn.
-   Khi quá 10 ngày mà nghĩa vụ vẫn chưa được xử lý theo chính sách, tạm
    khóa quyền bán hàng.
-   Không xóa tài khoản, gian hàng, sản phẩm hoặc lịch sử giao dịch.
-   Người bán vẫn được đăng nhập để xem nghĩa vụ, gửi chứng từ, trao đổi
    và theo dõi xác minh.
-   Tạm khóa chỉ ảnh hưởng các chức năng bán hàng/nhận đơn mới theo
    chính sách; không tự động khóa quyền mua hàng.

### 10.3. Khai báo đã thanh toán

Người bán gửi: - Khoản nghĩa vụ tương ứng. - Số tiền đã thanh toán. -
Phương thức Pi hoặc ngân hàng. - Mã giao dịch/nội dung chuyển khoản. -
Ảnh biên lai/chứng từ. - Ghi chú nếu cần.

Sau khi gửi, trạng thái chuyển thành **Chờ quản trị viên xác minh**.
Việc gửi ảnh hoặc khai báo không đồng nghĩa tiền đã được xác nhận.

### 10.4. Email và phê duyệt

-   Hệ thống gửi email cho địa chỉ quản trị viên được cấu hình khi có hồ
    sơ khai báo mới.
-   Email chỉ thông báo và dẫn người quản trị đến trang quản trị đã xác
    thực.
-   Không phê duyệt trực tiếp qua liên kết email.
-   Admin kiểm tra chứng từ và đối chiếu giao dịch.
-   Nếu đạt: xác nhận thanh toán, ghi lịch sử và khôi phục quyền bán nếu
    đang bị khóa.
-   Nếu chưa đạt: yêu cầu bổ sung hoặc từ chối, nêu lý do và lưu nhật
    ký.

### 10.5. Lịch sử thanh toán hai phía

Người bán và quản trị viên đều có khu vực lịch sử thanh toán. Hai khu
vực đọc từ dữ liệu giao dịch được phân quyền.

Mỗi lần thanh toán là một bản ghi mới; không ghi đè hoặc xóa lịch sử cũ.
Mỗi bản ghi cần lưu: - Mã giao dịch nội bộ. - Người bán, gian hàng và
khoản nghĩa vụ. - Số tiền, đơn vị tiền và phương thức. - Mã giao dịch
bên ngoài nếu có. - Chứng từ. - Trạng thái khai báo/xác minh. - Người
xác nhận và thời điểm xác nhận. - Lý do yêu cầu bổ sung/từ chối. - Lịch
sử khóa/mở quyền bán liên quan.

Các trạng thái gợi ý: due, overdue, submitted, under_review, confirmed,
rejected, needs_more_information, cancelled/adjusted theo quy tắc nghiệp
vụ. Giao dịch đã xác nhận không sửa trực tiếp; điều chỉnh phải tạo bản
ghi liên kết giao dịch gốc.

### 10.6. Quy trình

``` mermaid
flowchart TD
    A["Phát sinh nghĩa vụ"] --> B["Thông báo và bắt đầu hạn 10 ngày"]
    B --> C["Nhắc nhở người bán"]
    C --> D{"Đã khai báo thanh toán?"}
    D -->|Chưa| E{"Quá hạn 10 ngày?"}
    E -->|Chưa| C
    E -->|Rồi| F["Tạm khóa quyền bán"]
    F --> G["Người bán thanh toán và gửi chứng từ"]
    D -->|Đã khai báo| H["Lưu hồ sơ chờ xác minh"]
    G --> H
    H --> I["Gửi email thông báo Admin"]
    I --> J["Admin kiểm tra"]
    J --> K{"Kết quả"}
    K -->|Đạt| L["Xác nhận và lưu lịch sử"]
    L --> M["Khôi phục quyền bán nếu đủ điều kiện"]
    K -->|Chưa đạt| N["Yêu cầu bổ sung/từ chối"]
    N --> G
```

## 11. Quản lý tin tức, bài viết và thông báo hệ thống

Trung tâm quản trị có mục **Quản lý tin tức và bài viết**, gồm: - Soạn
bài mới. - Chỉnh sửa bài. - Quản lý chuyên mục và thẻ. - Ảnh bìa, ảnh
minh họa và media. - Lưu bản nháp. - Xem trước. - Đăng, ẩn, gỡ hoặc lưu
trữ theo quyền. - Ghim bài nổi bật trên trang chủ. - Hẹn lịch đăng nếu
hệ thống hỗ trợ scheduler đã kiểm chứng. - Lịch sử chỉnh sửa và người
xuất bản.

Chuyên mục định hướng: 1. Tin tức Pi Network. 2. Tin tức Pi Market Cộng
Đồng. 3. Thông báo từ Ban quản trị. 4. Hướng dẫn mua sắm và giao dịch.
5. Kiến thức bảo mật và an toàn. 6. Giới thiệu sản phẩm và gian hàng. 7.
Tin tức cộng đồng và hoạt động thành viên. 8. Chính sách, quy định và
hướng dẫn sử dụng.

Quản trị viên được giao quyền nội dung có thể soạn/đăng theo phạm vi;
Super Admin có quyền cao nhất. Người bán không được đăng tin hệ thống,
nhưng có thể quản lý nội dung thuộc gian hàng theo quyền.

## 12. Trợ lý AI quản trị và biên tập nội dung

### 12.1. Mục tiêu

Trợ lý AI quản trị được tích hợp trực tiếp trong Trung tâm quản trị,
không phải một website độc lập. Nó hỗ trợ Super Admin và quản trị viên
được cấp quyền chuẩn bị nội dung, tổng hợp thông tin và thực hiện các
tác vụ biên tập.

### 12.2. Chức năng

-   Soạn tin tức Pi Network từ nguồn được cung cấp/được phép truy cập.
-   Viết bài giới thiệu Pi Market, sản phẩm, gian hàng và cộng đồng.
-   Soạn thông báo của Ban quản trị.
-   Viết hướng dẫn mua bán, thanh toán, bảo mật và sử dụng nền tảng.
-   Biên tập, sửa lỗi chính tả, chuẩn hóa văn phong.
-   Đề xuất tiêu đề, mô tả ngắn, từ khóa và SEO metadata.
-   Tạo dàn ý, tóm tắt tài liệu và chuyển tài liệu thành bản nháp.
-   Đề xuất ảnh bìa/hình minh họa hoặc hỗ trợ tạo media theo công cụ
    được tích hợp.
-   Lập kế hoạch nội dung theo tuần/tháng.
-   Hỗ trợ FAQ, chính sách và tài liệu hướng dẫn.
-   Tóm tắt số liệu quản trị theo quyền truy cập và dữ liệu thực tế.

### 12.3. Quy trình biên tập

1.  Quản trị viên mở Trợ lý AI.
2.  Nhập chủ đề, yêu cầu hoặc tải tài liệu.
3.  AI phân tích và đề xuất dàn ý.
4.  AI tạo tiêu đề, nội dung, mô tả và gợi ý media.
5.  Quản trị viên kiểm tra, chỉnh sửa và xác minh thông tin.
6.  Chọn chuyên mục, ảnh và trạng thái.
7.  Xem trước.
8.  Lưu bản nháp; nội dung quản trị chỉ được xuất bản sau quyết định
    cuối cùng của Super Admin.

AI không tự xuất bản nội dung. Admin có thể soạn, kiểm tra và đề xuất;
Super Admin giữ quyết định cuối cùng đối với nội dung quản trị và hành
động có ảnh hưởng hệ thống. Tin tức về giá, chính sách, pháp lý hoặc
thông tin bên ngoài phải có nguồn và thời điểm kiểm chứng; AI không được
bịa sự kiện hoặc số liệu.

### 12.4. Quyền sử dụng

-   Super Admin: quyết định/phê duyệt cuối cùng đối với nội dung quản trị
    và hành động có ảnh hưởng hệ thống.
-   Admin nội dung: dùng AI để soạn, rà soát và đề xuất trong phạm vi
    được giao; không thay thế quyết định cuối của Super Admin.
-   Admin khác: chỉ sử dụng nếu được cấp capability phù hợp.
-   Seller: sử dụng Trợ lý AI bán hàng riêng; không có quyền đăng tin hệ
    thống.
-   Customer: không truy cập AI quản trị.

## 13. AI Seller Assistant

Trợ lý AI được tích hợp trong khu vực tài khoản người bán: - Phân tích
ảnh sản phẩm. - Đọc danh sách hàng hóa từ văn bản, Excel, Word, tệp hoặc
ảnh chụp. - Chuẩn hóa tên, mô tả, danh mục và thuộc tính. - Nghiên cứu
thông tin sản phẩm từ nguồn được phép và nêu nguồn. - Đề xuất nội dung,
giá tham khảo và hình ảnh. - Tạo bản nháp sản phẩm. - Người bán kiểm
tra, sửa và xác nhận trước khi đăng.

AI chỉ tạo đề xuất/bản nháp. Người bán sở hữu gian hàng phải kiểm tra,
chỉnh sửa và xác nhận trước khi đăng hoặc quyết định giá, tồn kho và các
hành động bán hàng của mình. AI không tự đăng sản phẩm, tự thay đổi giá
hoặc thực hiện hành động tác động bên ngoài.

## 14. AI Hub -- lớp điều phối AI dùng chung

AI Hub là lớp điều phối AI trung tâm, lựa chọn agent/provider/model theo
nhiệm vụ, capability, policy, quyền, khả dụng, chi phí và mức độ phù
hợp; thiết kế provider-neutral.

Nguyên tắc: - Server-side first; provider-neutral. - Routing theo
capability và policy. - Least privilege. - Human approval cho hành động
rủi ro/tác động bên ngoài. - Observable: task, routing, delegation,
tool, lỗi và review có nhật ký. - Fail-safe: thiếu quyền, dữ liệu hoặc
kết nối thì dừng/báo. - Data minimization; secrets không xuất hiện trong
client/log. - Giới hạn budget, retry, timeout, steps và vòng lặp. -
Triển khai và nghiệm thu từng module.

Thành phần định hướng: API Gateway/Task Intake; Task Manager; Provider
Registry; Model Registry; Agent Registry; Capability Registry;
Intelligent Router; Dispatcher/Delegation; Workflow Engine;
Supervisor/Quality Review; Recovery/Fallback; Security/Policy Gate;
Context & Memory interface; Usage/Cost/Quota; Logs/Audit; Dashboard.

Provider, model provider, agent runtime và tool connector phải được phân
biệt; năng lực chỉ xác minh khi có test/bằng chứng. AI Hub
scaffold/in-memory không được coi là production, API thật hoặc
persistence.

## 15. Trung tâm hỗ trợ khách hàng và quản lý khiếu nại

Trung tâm hỗ trợ là hệ thống tiếp nhận, phân loại, hướng dẫn, kết nối
người bán, theo dõi, ghi nhật ký, cảnh báo, điều phối và báo cáo.

Ba tầng: - **Tầng 1 -- AI Customer Support:** tiếp nhận câu hỏi/yêu
cầu/khiếu nại; phân loại; hướng dẫn vấn đề thường; tạo case ID; xác định
seller/bộ phận; theo dõi phản hồi. - **Tầng 2 -- Complaint Operations:**
case detail, buyer/seller/transaction, trao đổi, tài liệu, SLA, tiến độ,
AI summary/suggestions; nhân viên/admin điều phối và quyết định. -
**Tầng 3 -- AI Executive Assistant:** tổng hợp toàn hệ thống, theo dõi
tồn đọng/quá hạn/rủi ro, báo cáo định kỳ, Email và cảnh báo khẩn.

AI không tự kết luận vi phạm, xử phạt, khóa tài khoản, hoàn tiền hoặc
quyết định tranh chấp cuối cùng nếu chưa có quyền và approval workflow.

## 16. Báo cáo, Email và cảnh báo

-   Báo cáo hàng ngày: tổng yêu cầu/khiếu nại, đã giải quyết, đang xử
    lý, chờ seller/buyer, quá hạn, SLA, nguyên nhân và case nổi bật.
-   Cấu hình nhiều người nhận Email, lịch gửi, test, lịch sử gửi, thất
    bại và retry giới hạn.
-   Cảnh báo khẩn đưa lên dashboard, gửi notification/email, ghi
    delivery status, người nhận và thời điểm, theo dõi acknowledgement.
-   Cảnh báo không biến mất chỉ vì Email đã gửi.
-   Email thông báo hồ sơ thanh toán chỉ dẫn về trang quản trị; phê
    duyệt phải diễn ra trong phiên đăng nhập có quyền.

## 17. Commerce, thanh toán và đối soát

Quản lý seller, shop, sản phẩm, SKU/variants, media, tồn kho, lịch sử
giá, đơn hàng, vận chuyển, COD, payment, reconciliation, ledger, fees và
điều chỉnh.

Pi payment cần xác minh server-side, idempotency, xử lý
lỗi/timeout/duplicate, đối chiếu và audit. Không mặc định custody/escrow
hoặc hoàn tiền tự động. COD là luồng riêng có quy tắc thu tiền, giao
hàng, đối soát, hủy, trả hàng và điều chỉnh.

Ledger hướng tới ghi nhận tổng giá trị, khoản thu, phí, khoản hoàn/điều
chỉnh và nghĩa vụ seller. Giao dịch đã xác nhận không sửa trực tiếp; ưu
tiên bản ghi điều chỉnh liên kết giao dịch gốc.

## 18. Cộng đồng, thiện nguyện và mô-đun đăng ký

Cộng đồng định hướng nhóm, bài viết, bình luận, reactions, chat,
notifications, moderation, chặn/báo cáo và privacy. Nội dung riêng chỉ
được truy cập bởi thành viên và nhân sự được ủy quyền. Không tuyên bố
E2E encryption nếu chưa xác minh.

Thiện nguyện: quỹ, chiến dịch, khoản đóng góp, khoản chi, chứng từ, đối
soát, báo cáo và audit. Tỷ lệ đóng góp liên quan đơn hàng từng được nêu
trong tài liệu trước là đề xuất, không mặc nhiên là quyết định tài chính
cuối cùng; cần chốt cơ sở tính, thời điểm, làm tròn, hoàn/hủy và công
khai.

Mô-đun đăng ký nhu cầu chỉ phục vụ sản phẩm thuộc phạm vi pháp luật cho
phép; cần rà soát pháp lý, thu thập dữ liệu tối thiểu, phân quyền,
retention, xóa/ẩn danh và nhật ký.

G14 ưu tiên module đăng ký nhu cầu dịp Tết Nguyên Đán 2027. Phạm vi đã
được người dùng rà soát legal/privacy: họ tên, số điện thoại/email, tỉnh,
số lượng và thời gian dự kiến; không thu địa chỉ đường phố, không tạo đơn
hàng hoặc thu tiền; chỉ Super Admin xem/tải dữ liệu định danh. Migration
`0011_fireworks_demand_registration.sql` đã áp dụng lên remote theo hồ sơ
triển khai trước; campaign giữ trạng thái `draft`, retention mặc định 30
ngày sau khi đóng. Mã nguồn hiện có form/API, consent, yêu cầu xóa bằng
token dùng một lần (chỉ lưu hash), audit khi xem/xuất, export CSV theo
trang, purge theo lịch Worker và Cloudflare rate limit cho submission.
Việc cập nhật campaign không đặt lại mốc `closed_at`; khi mở campaign phải
có thời điểm đóng trong tương lai. Chưa xác minh rate-limit namespace
unique/deploy hoặc runtime trên Cloudflare. Không nhận dữ liệu thật cho tới
khi migration/triggers, binding và Worker được triển khai, kiểm tra; không
bật campaign. Charity vẫn chưa được triển khai.

## 19. Kiến trúc kỹ thuật mục tiêu

-   Frontend: Next.js/React hoặc runtime tương thích đã PoC.
-   Hosting/runtime: Cloudflare Workers, cần kiểm chứng.
-   Database: Cloudflare D1.
-   Media: Cloudflare R2.
-   Realtime: Durable Objects/WebSocket nếu PoC xác nhận.
-   AI: server-side; secrets, limits và cost controls.
-   Pi: SDK/API chính thức, xác minh server-side.
-   Observability: logs có giới hạn, metrics, error reports, audit.

Backend mục tiêu là Cloudflare D1. Supabase là tài liệu lịch sử/đầu vào
yêu cầu, không phải backend mục tiêu. Vinext/OpenNext hoặc runtime khác
phải qua PoC, không coi là lựa chọn cuối nếu chưa có bằng chứng.

## 20. Nhóm dữ liệu dự kiến

Đây là danh mục thiết kế, không chứng minh đã tồn tại/migration: -
Commerce: profiles/roles, sellers/shops, products/variants/media,
inventory, orders, payment, shipping, ledger, reviews. - Fees & payment
obligations: fee configurations/versions, payment destinations, seller
obligations, payment declarations, payment evidence, payment
confirmations, payment history, seller restriction history. - Content:
articles, categories, tags, media, drafts, publication history,
announcements. - Community: groups, posts, comments, reactions,
conversations, private messages, notifications, moderation. - Charity:
funds, campaigns, contributions, expenses, reports, audit. -
Registration: registrations, items, catalog, references, logs. - AI Hub:
provider/model/agent/capability, tasks, events, routing, workflow,
reviews, permissions, usage, logs. - Support: cases,
categories/severity, participants, messages, seller contacts,
attachments, events, SLA/assignment, AI summaries, decisions,
notifications/delivery/acknowledgement, reports, email references,
audit. - Governance: admin invitations/approvals, role assignments,
permission scopes, admin audit events.

Schema, indexes, access patterns, retention và migrations phải review
trước khi thay đổi D1. Không tạo trùng bảng đã tồn tại.

## 21. Bảo mật, quyền riêng tư và vận hành

-   RBAC server-side; data minimization; secrets; tool permission gate.
-   Kiểm tra đầu vào, file validation và phòng chống prompt injection.
-   Rate/budget limits; timeout; bounded retry; max steps; cycle
    prevention.
-   Audit và retention; privacy; provider outage safe-fail; human
    review.
-   AI không được truy cập D1 tùy tiện.
-   Lưu lịch sử cấu hình phí, tỷ giá, quyền quản trị và hành động xác
    nhận thanh toán.
-   Các thao tác nhạy cảm cần xác thực quyền ở server-side và ghi audit.

## 22. Roadmap triển khai đề xuất

-   **G0:** rà soát nền tảng, repo, branch, commit, D1 và bảo toàn trạng
    thái.
-   **G1:** hoàn thiện tài khoản cá nhân, auth và RBAC.
-   **G2:** bootstrap Super Admin an toàn và kiểm tra cổng quản trị.
-   **G3:** quy trình đăng ký, duyệt Seller và tạo gian hàng.
-   **G4:** cấu hình tỷ giá Pi và snapshot.
-   **G5:** cấu hình phí, tài khoản nhận tiền, nghĩa vụ và lịch sử thanh
    toán.
-   **G6:** cảnh báo 10 ngày, tạm khóa quyền bán và phê duyệt khôi phục.
-   **G7:** nội dung, tin tức và thông báo hệ thống.
-   **G8:** AI Admin Assistant và trình biên tập.
-   **G9:** AI Seller Assistant.
-   **G10:** Support Operations foundation.
-   **G11:** AI Hub foundation.
-   **G12:** AI Customer Support/Seller Connector.
-   **G13:** Risk Monitor, immediate alert, acknowledgement.
-   **G14:** AI Executive Assistant và báo cáo Email.
-   **G15:** Support Operations theo ưu tiên hiện tại của tracker; community
    và charity vẫn cần scope, chính sách và acceptance riêng.
-   **G16:** security, test, controlled rollout.

Mỗi giai đoạn có scope, test, acceptance gate và review. Không triển
khai đồng thời toàn bộ.

## 23. Nghiệm thu

Chỉ xác nhận hoàn thành khi có bằng chứng code, typecheck/lint/build,
test chức năng/quyền, migration, provider/tool tests, kiểm tra dữ liệu,
logs, recovery, rollback, UI, tài liệu vận hành và trạng thái release.
Tách biệt code, migration, test và release.

## 24. Quyết định đã thống nhất và nội dung còn cần chốt

### Đã thống nhất trong thiết kế

-   Một cổng đăng nhập chung; sau đăng nhập vào Tài khoản cá nhân.
-   Tài khoản cá nhân có lối vào khu vực Quản trị viên và Đăng ký bán
    hàng.
-   Người bán không được vào khu vực quản trị nếu không có quyền quản
    trị riêng.
-   Super Admin kiểm soát việc phê duyệt quản trị viên cùng cấp.
-   Người bán chọn niêm yết bằng Pi hoặc VNĐ.
-   Super Admin chọn một chế độ tỷ giá tham chiếu toàn hệ thống: FIXED
    hoặc MARKET_REFERENCE/OKX.
-   Cấu hình phí có sẵn công tắc và ô nhập tỷ lệ; không tự đặt mức phí.
-   Bố trí bốn phương thức nhận tiền: ví Pi và ngân hàng cho khoản thu
    Nhà nước, ví Pi và ngân hàng cho phí nền tảng.
-   Người bán xem thông tin thanh toán được kích hoạt, khai báo đã thanh
    toán và gửi chứng từ.
-   Thời hạn thanh toán thiết kế là 10 ngày; quá hạn có thể tạm khóa
    quyền bán, không xóa tài khoản/gian hàng/lịch sử.
-   Admin xác minh chứng từ; việc khai báo không tự động xác nhận tiền
    đã nhận.
-   Lịch sử thanh toán được lưu ở cả người bán và quản trị viên; bản ghi
    mới không ghi đè bản ghi cũ.
-   Có email thông báo Admin khi có hồ sơ khai báo thanh toán; phê duyệt
    thực hiện trong trang quản trị.
-   Trung tâm quản trị có Trợ lý AI, mục đăng bài/tin tức và trình biên
    tập; AI tạo bản nháp, người có quyền duyệt trước khi xuất bản.

### Cần xác định chi tiết trước khi lập trình

-   Cơ sở pháp lý, chủ thể thu, cách hạch toán và quy trình đối với
    khoản thu Nhà nước.
-   Thời điểm bắt đầu tính 10 ngày, xử lý ngày nghỉ và ngoại lệ/khiếu
    nại.
-   Cách xác định nghĩa vụ theo từng khoản và quy tắc đối soát.
-   Nguồn OKX, cặp giá, tần suất cập nhật, stale/anomaly thresholds và
    xử lý khi nguồn lỗi.
-   Quy tắc thanh toán Pi/VNĐ, làm tròn, hoàn/hủy và phí giao dịch.
-   Danh sách email nhận thông báo, nhà cung cấp email và cấu hình xác
    thực domain.
-   Phạm vi quyền từng nhóm Admin.
-   Nhà cung cấp AI, model, ngân sách, quota và chính sách dữ liệu.
-   Phạm vi MVP và thứ tự phát hành.
-   G15 có mã nguồn case văn bản, quyền requester/Super Admin, audit,
    retention purge, runtime intake mặc định tắt và giao diện quản trị có
    lọc/phân trang/báo cáo theo trạng thái. Migration `0013` và Worker chưa
    deploy; runtime chưa xác minh. Attachment, email/notification,
    assignment theo vai trò, severity/SLA automation và AI chưa hoạt động.
    AI chỉ hỗ trợ; quyết định cuối cùng thuộc người có thẩm quyền.

## 25. Quy tắc cập nhật tài liệu và thay đổi hệ thống

-   Tài liệu kiến trúc v1.3 là bản master mới; giữ v1.2 làm tài liệu
    lịch sử.
-   README gốc cần ngắn gọn, mô tả sản phẩm, trạng thái, cấu trúc tài
    liệu và liên kết đến master document.
-   Master document và README phải đồng bộ; thay đổi kiến trúc cập nhật
    lịch sử/decision register.
-   Không xóa tài liệu nguồn chỉ vì hợp nhất.
-   Không dùng trạng thái hoàn thành chung nếu chưa có bằng chứng.
-   D1 changes, API integrations, commit, push, deploy và hành động thực
    tế cần phê duyệt riêng.

## 26. Lịch sử phiên bản

-   **v1.1:** hợp nhất kiến trúc tổng thể và định hướng AI ban đầu.
-   **v1.2:** chuẩn hóa AI Hub, Customer Support, Complaint Operations,
    Seller Connector, Risk Monitor, Executive Assistant, daily report,
    Email, immediate alert, audit, dữ liệu và roadmap.
-   **v1.3:** bổ sung tài khoản cá nhân, phân quyền Super
    Admin/Admin/Seller, đăng ký và duyệt người bán, cấu hình phí và tài
    khoản nhận tiền, tỷ giá Pi, nghĩa vụ thanh toán 10 ngày, lịch sử
    thanh toán hai phía, quản lý tin tức và Trợ lý AI quản trị.
-   **G15 implementation update:** ưu tiên policy-gate foundation cho
    Support Operations theo tracker; các tính năng vận hành vẫn disabled
    cho tới khi policy, quyền và hạ tầng được duyệt, triển khai và kiểm thử.

------------------------------------------------------------------------

**Lưu ý:** Đây là tài liệu kiến trúc và kế hoạch. Không phải bằng chứng
chức năng đã được triển khai, kiểm thử hoặc phát hành.
