**Thêm các hướng dẫn của riêng bạn vào đây**

<!--

Hướng dẫn Hệ thống

Sử dụng file này để cung cấp cho AI các quy tắc và hướng dẫn mà bạn muốn nó tuân theo.
Template này đưa ra một số ví dụ về những gì bạn có thể thêm vào. Bạn có thể thêm các phần của riêng mình và định dạng nó theo nhu cầu của bạn

MẸO: Nhiều ngữ cảnh không phải lúc nào cũng tốt hơn. Nó có thể làm rối LLM. Hãy thử và thêm các quy tắc quan trọng nhất mà bạn cần

# Hướng dẫn chung

Bất kỳ quy tắc chung nào mà bạn muốn AI tuân theo.
Ví dụ:

* Chỉ sử dụng absolute positioning khi cần thiết. Ưu tiên các layout responsive và có cấu trúc tốt sử dụng flexbox và grid theo mặc định
* Refactor code trong quá trình làm để giữ code sạch sẽ
* Giữ kích thước file nhỏ và đặt các hàm helper và components vào các file riêng của chúng.

--------------

# Hướng dẫn về design system
Quy tắc về cách AI nên tạo ra các thứ trông giống design system của công ty bạn

Ngoài ra, nếu bạn chọn một design system để sử dụng trong hộp prompt, bạn có thể tham chiếu
các components, tokens, biến và components của design system của bạn.
Ví dụ:

* Sử dụng font-size cơ bản là 14px
* Định dạng ngày tháng phải luôn ở định dạng "10 Th6"
* Thanh công cụ phía dưới chỉ nên có tối đa 4 mục
* Không bao giờ sử dụng floating action button với thanh công cụ phía dưới
* Chips phải luôn xuất hiện theo nhóm 3 hoặc nhiều hơn
* Không sử dụng dropdown nếu có 2 hoặc ít hơn các tùy chọn

Bạn cũng có thể tạo các phần phụ và thêm các chi tiết cụ thể hơn
Ví dụ:


## Button
Component Button là một phần tử tương tác cơ bản trong design system của chúng ta, được thiết kế để kích hoạt các hành động hoặc điều hướng
người dùng qua ứng dụng. Nó cung cấp phản hồi trực quan và các affordances rõ ràng để nâng cao trải nghiệm người dùng.

### Cách sử dụng
Buttons nên được sử dụng cho các hành động quan trọng mà người dùng cần thực hiện, chẳng hạn như gửi form, xác nhận lựa chọn,
hoặc khởi tạo các quy trình. Chúng truyền đạt tính tương tác và nên có các nhãn rõ ràng, hướng hành động.

### Các biến thể
* Primary Button
  * Mục đích : Được sử dụng cho hành động chính trong một phần hoặc trang
  * Phong cách trực quan : Đậm, được tô bằng màu thương hiệu chính
  * Cách sử dụng : Một primary button cho mỗi phần để hướng dẫn người dùng đến hành động quan trọng nhất
* Secondary Button
  * Mục đích : Được sử dụng cho các hành động thay thế hoặc hỗ trợ
  * Phong cách trực quan : Có viền với màu chính, nền trong suốt
  * Cách sử dụng : Có thể xuất hiện cùng với primary button cho các hành động ít quan trọng hơn
* Tertiary Button
  * Mục đích : Được sử dụng cho các hành động ít quan trọng nhất
  * Phong cách trực quan : Chỉ có text, không có viền, sử dụng màu chính
  * Cách sử dụng : Cho các hành động nên có sẵn nhưng không được nhấn mạnh
-->
