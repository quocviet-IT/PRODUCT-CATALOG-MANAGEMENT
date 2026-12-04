# Link catalogue: nút "Ảnh gửi kèm" — thiết kế

Ngày: 04/12/2026. Người duyệt: QV (duyệt trong buổi trao đổi 04/12/2026).

> **04/12 chiều:** đã thử đổi nút sang **chép ảnh vào clipboard** ("Chép ảnh", bản f0332e1 — xem
> `2026-12-04-chep-anh-gui-kem-design.md`) rồi **quay lại đúng thiết kế dưới đây** ngay trong ngày:
> khung chat của hệ thống sale dùng để gửi tin chỉ nhận chữ, không dán được ảnh; sale đính kèm ảnh
> bằng nút đính kèm (chọn tệp), nên cần tệp ảnh tải về.

## Mục tiêu

Tin SMS chỉ có link `hpcatalogue.app` bị nhà mạng Mỹ từ chối. Ngày 03/12 sale gửi thử link
**kèm 1 ảnh sản phẩm** thì cả link lẫn ảnh đều tới nơi (tin có tệp đính kèm thành MMS, nhà mạng
lọc theo cách khác). Nút **"Ảnh gửi kèm"** đưa cho sale đúng một ảnh của catalogue để đính kèm
trong Dialpad, khỏi phải tự đi tìm ảnh. Ảnh đó cũng làm hình xem trước của link.

## Hiện trạng

- Nút "Chép tin nhắn" (`NutChepTinNhan`, `src/app/admin/catalogue/nut-chep.tsx`) có ở hai chỗ:
  màn hình vừa tạo catalogue (`src/app/catalogue/tao/tao-catalogue.tsx`) và từng dòng của
  danh sách `/admin/catalogue`. Nút chép `tinNhanGuiKhach(duongDanCatalogue(goc, slug))`.
- Trang khách `/catalogue/[slug]` công khai; `generateMetadata` chỉ khai `title`, nên link chưa
  có hình xem trước.
- Ảnh sản phẩm phục vụ qua `/api/anh-drive/<fileId>?w=600|1400`, dạng **WebP**. JPEG là dạng
  mọi máy và mọi nhà mạng nhận trong MMS; WebP thì không chắc, nên ảnh gửi kèm phải là JPEG.
- Ảnh chính của một mẫu là `noiDung.muc[i].anh[0]`: thứ tự ảnh do sale xếp lúc tạo và đóng băng
  trong `noi_dung`.
- `src/proxy.ts` bỏ qua mọi đường dẫn kết thúc bằng `.jpg`, nên tuyến ảnh mới không đi qua bước
  gia hạn phiên.

## Quyết định đã chốt

| # | Quyết định | Ai, khi nào |
|---|---|---|
| 1 | Ảnh gửi kèm là **1 ảnh sản phẩm có sẵn của chính catalogue đó**, không dựng ảnh mới (bỏ phương án ảnh có logo + 4 ảnh, nên không cần font). | QV, 04/12 |
| 2 | Tự lấy **ảnh chính của mẫu đầu tiên** theo thứ tự trình bày; không có bước chọn ảnh. | QV, 04/12 |
| 3 | Cùng ảnh đó làm **hình xem trước** (og:image) của link. | QV, 04/12 |
| 4 | Link đã khoá hoặc hết hạn: không có ảnh, không hiện nút. | QV, 04/12 |

## Thiết kế

### 1. Chọn ảnh — model thuần

`src/modules/catalogue-share/anh-gui-kem.model.ts`:

- `anhGuiKem(noiDung: NoiDungCatalogue): string | null` — duyệt `noiDung.muc` theo thứ tự, trả
  `fileId` của `anh[0]` ở mẫu **đầu tiên có ảnh**. Không mẫu nào có ảnh thì `null`.
- `tenTepAnhGuiKem(slug)` → `hung-phat-<slug>.jpg`.
- `duongDanAnhGuiKem(slug)` → `/catalogue/<slug>/anh-gui-kem.jpg` (đường tương đối; nút và hình
  xem trước dùng chung).
- Hằng số `CANH_DAI_ANH_GUI_KEM = 1200` và `CHAT_LUONG_ANH_GUI_KEM = 82` cũng nằm ở đây: tệp
  `route.ts` của Next 16 chỉ được export hàm HTTP và cấu hình tuyến.

### 2. Tuyến ảnh — `GET /catalogue/[slug]/anh-gui-kem.jpg`

`src/app/catalogue/[slug]/anh-gui-kem.jpg/route.ts`. Công khai như trang khách: không import
`@/auth/guard`.

1. Slug sai dạng → 404. Tìm catalogue đúng như trang khách: khớp nguyên slug, không thì tìm theo
   mã cuối. Hai hàm đang nằm riêng trong `page.tsx` chuyển ra để trang và tuyến dùng chung
   một luật: `slugHopLe` (hàm thuần) sang `src/modules/catalogue-share/chia-se.model.ts`,
   `timCatalogue` sang `src/modules/catalogue-share/tim-catalogue.service.ts`.
2. Không thấy, đã khoá, đã hết hạn → **cùng một kiểu 404** (không nói lý do; cùng luật với trang
   khách, để không ai dò được link nào từng có thật).
3. Catalogue không có ảnh nào → 404.
4. `layAnhSheet(fileId, CANH_DAI_ANH_LON)` (WebP 1400px) → sharp: thu vào khung 1200×1200,
   không phóng to; ảnh có kênh trong suốt thì lót nền trắng; JPEG chất lượng 82 (mozjpeg).
5. Trả 200 với `Content-Type: image/jpeg`, `Content-Length`,
   `Content-Disposition: inline; filename="hung-phat-<slug>.jpg"` (slug **hiện tại** của
   catalogue, kể cả khi yêu cầu đến bằng tên link cũ) và `Cache-Control: private, no-store`. Không cache để khoá link là ảnh dừng ngay; mỗi lần dựng
   chỉ tốn một lần đọc Storage và một lần đổi định dạng.
6. Lỗi khi lấy hoặc đổi ảnh → 502 rỗng, `no-store`, ghi `console.error` kèm slug (cùng cách
   tuyến `/api/anh-drive`).

### 3. Hình xem trước — `generateMetadata` của trang khách

Link còn mở và có ảnh → trả thêm
`openGraph: { title: c.ten, images: [{ url: "<gốc>/catalogue/<slug>/anh-gui-kem.jpg", type: "image/jpeg" }] }`.

Gốc (giao thức + tên miền) lấy từ header của yêu cầu: `x-forwarded-host`, không có thì `host`;
`x-forwarded-proto`, không có thì `http` cho localhost và `https` cho mọi nơi khác. Đây đúng là
cách `src/auth/actions.ts` đang làm; tách thành `src/lib/goc-yeu-cau.ts` để hai nơi dùng chung.
Khách mở link ở tên miền nào thì hình xem trước nằm ở đúng tên miền đó.

Link khoá, hết hạn, hoặc không có ảnh: giữ nguyên như hiện nay (chỉ có `title` mặc định).

**Sửa sau review (04/12):** link còn mở thì khai thêm `description` (và `openGraph.description`)
là câu số mẫu đang hiện trên trang khách (`chia_se.khach_gom`, "{n} mẫu" / "{n} models") theo
ngôn ngữ sale chọn. Không khai thì Next lấy câu mô tả hệ thống nội bộ (tiếng Việt) của layout
gốc điền vào hình xem trước. Không khai `width`/`height` của ảnh: đo 31 ảnh thật thì có 7 cỡ
khác nhau (1200×1200, 1200×801, 800×1200, 512×512…), khai cố định là khai sai. Dung lượng đo
cùng lúc: trung vị 77 KB, lớn nhất 230 KB — dưới ngưỡng khoảng 300 KB, chưa cần ép thêm.

### 4. Nút "Ảnh gửi kèm" — `NutAnhGuiKem({ slug })`

Trong `nut-chep.tsx`, đặt ngay sau `NutChepTinNhan`, cùng kiểu chữ và cỡ icon:

- Là thẻ `<a href={duongDanAnhGuiKem(slug)} download={tenTepAnhGuiKem(slug)}>`: đường tương đối
  nên tải từ đúng tên miền sale đang mở, thuộc tính `download` có tác dụng.
- Khi bấm: chép `tinNhanGuiKhach(link)` giống nút "Chép tin nhắn" (trình duyệt từ chối clipboard
  thì bỏ qua, không báo lỗi). Máy dùng chuột (`pointer: fine`) → để trình duyệt tải tệp về. Màn
  hình cảm ứng (`pointer: coarse`) → mở ảnh ở tab mới để sale nhấn giữ, lưu hoặc chia sẻ.
- Sau khi bấm, nhãn đổi 2 giây thành "Đã chép tin nhắn" (giống nút chép).
- `title` gợi ý cách dùng.
- Danh sách `/admin/catalogue`: chỉ hiện khi `c.trangThai === "mo"`. Màn hình vừa tạo: luôn hiện.
- **Sửa sau review (04/12):** catalogue không có ảnh nào (sale bỏ chọn hết ảnh — 1 trong 60
  catalogue đang mở lúc đo) cũng ẩn nút, vì tuyến ảnh trả 404: máy tính báo tải thất bại, điện
  thoại mở tab trắng, trong khi nhãn vẫn báo "Đã chép tin nhắn". Nút nhận thêm `coAnh` (bắt
  buộc): danh sách truyền `soAnh > 0`; màn hình vừa tạo nhận `coAnh` do `taoCatalogue` trả về,
  tính từ nội dung đã lưu.

### 5. Chữ (vi/en, khối `danh_sach_catalogue`)

- `anh_gui_kem`: "Ảnh gửi kèm" / "Photo to attach".
- `anh_gui_kem_goi_y`: tải một ảnh sản phẩm (JPEG) và chép sẵn tin nhắn; gửi tin kèm ảnh thì
  nhà mạng không chặn link.
- `da_chep_tin_nhan`: "Đã chép tin nhắn" / "Message copied".
- `chep_tin_nhan_goi_y`: thêm một câu nhắc gửi kèm ảnh bằng nút "Ảnh gửi kèm".

## Riêng tư

- Ảnh gửi kèm là ảnh sản phẩm khách vốn thấy trên trang: không có mã hàng, trọng lượng hay
  thông tin nội bộ.
- Mọi trường hợp link đóng đều trả cùng một kiểu 404.
- Ảnh đã gửi qua MMS nằm trong máy khách; khoá link không thu hồi được ảnh đó (như mọi tệp đính
  kèm). Khoá link chỉ dừng đường tải ảnh và hình xem trước từ nay về sau.

## Kiểm thử

- Model: lấy đúng ảnh đầu của mẫu đầu có ảnh, bỏ qua mẫu không có ảnh, `null` khi không có ảnh
  nào; tên tệp; đường dẫn.
- Tuyến: 200 trả JPEG thật (hai byte đầu `FF D8`, cạnh dài không quá 1200, ảnh trong suốt có nền
  trắng); 404 cho slug sai dạng, không thấy, đã khoá, đã hết hạn, không có ảnh; 502 khi lấy ảnh
  lỗi; header đúng; không import `@/auth/guard`.
- Metadata: có og:image khi link mở và có ảnh; không có khi khoá, hết hạn, hoặc không có ảnh;
  gốc lấy đúng từ header.
- Nút: render đúng `href`, `download` và nhãn.
- Chạy thật trước khi đưa lên: mở tuyến với một catalogue thật (chỉ đọc), đo dung lượng ảnh
  (mục tiêu dưới khoảng 300 KB), xem nút trên máy tính và trên khung điện thoại giả lập, chụp
  ảnh gửi QV.

## Ngoài phạm vi

- Cho sale chọn ảnh khác ảnh chính của mẫu đầu.
- Chia sẻ thẳng sang Dialpad bằng Web Share.
- Đổi tên miền của link (việc riêng, xem đề xuất 02/12/2026).
