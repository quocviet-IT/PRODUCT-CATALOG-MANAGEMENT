# Chép ảnh gửi kèm thay vì tải về — thiết kế

Ngày 04/12/2026. Nối tiếp `2026-12-04-anh-gui-kem-design.md` (bản 9065940, đã chạy thật). Tuyến ảnh
JPEG `/catalogue/<slug>/anh-gui-kem.jpg` và hình xem trước (og:image) **giữ nguyên**; chỉ đổi
cách nút đưa ảnh cho sale.

> **Đã bỏ cùng ngày (04/12 chiều):** chạy thật thì khung chat của hệ thống sale dùng để gửi tin chỉ
> nhận chữ — không dán được ảnh; sale đính kèm bằng nút đính kèm (chọn tệp). Bản f0332e1 đã được
> hoàn tác, nút quay lại "Ảnh gửi kèm" tải tệp JPEG như `2026-12-04-anh-gui-kem-design.md`. Phần đo
> clipboard và dung lượng PNG dưới đây giữ làm hồ sơ.

## Bối cảnh

Bản 9065940: bấm nút "Ảnh gửi kèm" thì chép tin nhắn, và máy tính tải tệp JPEG về, còn màn hình
cảm ứng mở ảnh ở tab mới. QV (04/12): *"thay vì tải mình muốn copy hình ảnh đi kèm ra luôn chứ
không phải tải về"* — sale dán thẳng ảnh vào Dialpad, không phải đi tìm tệp vừa tải.

## Đã kiểm trước khi thiết kế (04/12)

- **Chromium 153** (Playwright, trong một lượt bấm thật): clipboard nhận `image/png`, từ chối
  `image/jpeg` — *"Type image/jpeg not supported on write"*. `ClipboardItem` nhận giá trị là
  Promise. Một `ClipboardItem` chứa được cả `text/plain` lẫn `image/png`, nhưng nơi dán chỉ lấy
  **một** trong hai.
- **Dung lượng PNG** của 31 ảnh gửi kèm thật (chỉ đọc bộ đệm), theo cạnh dài:

  | Cạnh dài | Trung vị | Lớn nhất | Trên 1 MB |
  |---|---|---|---|
  | 1200 | 964 KB | 2,5 MB | 14/31 |
  | 800 | 570 KB | 1,2 MB | 3/31 |
  | **640** | **400 KB** | **788 KB** | **0/31** |

  JPEG 1200 hiện nay: trung vị 77 KB, lớn nhất 230 KB. MMS ở Mỹ an toàn khi ảnh dưới khoảng 1 MB.

## Quyết định đã chốt

| # | Quyết định | Ai, khi nào |
|---|---|---|
| 5 | Nút **chép ảnh vào clipboard** thay vì tải về. Nút đổi tên **"Chép ảnh"** ("Copy photo"), cùng kiểu với "Chép link", "Chép tin nhắn". | QV, 04/12 |
| 6 | **Chỉ chép ảnh.** Tin nhắn chép bằng nút "Chép tin nhắn" bên cạnh — trong Dialpad dán hai lần (tin, rồi ảnh). Không chép chung một lần vì nơi dán chỉ lấy một thứ. | QV, 04/12 |
| 7 | Ảnh chép là **PNG cạnh dài 640px** (đo ở trên: lớn nhất 788 KB). | QV, 04/12 |

Quyết định 1–4 của spec trước vẫn giữ (ảnh chính của mẫu đầu có ảnh; cùng ảnh làm og:image; link
khoá, hết hạn, hoặc catalogue không có ảnh thì không có nút).

## Thiết kế

### 1. Hằng số — `anh-gui-kem.model.ts`

`CANH_DAI_ANH_CHEP = 640`, kèm chú thích lý do (clipboard chỉ nhận PNG; số đo ở trên).

### 2. Chép ảnh — `src/app/admin/catalogue/chep-anh.ts` (chạy ở trình duyệt)

- `coTheChepAnh(): boolean` — có `navigator.clipboard.write`, có `ClipboardItem`, có
  `createImageBitmap`, và `ClipboardItem.supports("image/png")` không trả `false` (trình duyệt
  chưa có `supports` thì coi là được).
- `taoPng(duongDan, canhDai): Promise<Blob>` — tải JPEG của tuyến ảnh (`!ok` là lỗi), giải mã bằng
  `createImageBitmap`, vẽ lên canvas thu về cạnh dài ≤ `canhDai` (không phóng to,
  `imageSmoothingQuality = "high"`), xuất `image/png`.
- `chepAnh(pngSe: Promise<Blob>, clipboard = navigator.clipboard): Promise<void>` — gọi
  `clipboard.write([new ClipboardItem({ "image/png": pngSe })])` **ngay, không await gì trước
  đó**: Safari chỉ cho ghi clipboard khi còn trong lượt bấm, nên phải trao Promise cho clipboard
  rồi mới tải và đổi ảnh.

### 3. Nút — `NutChepAnh` (đổi tên từ `NutAnhGuiKem`) trong `nut-chep.tsx`

- Props giữ nguyên: `{ slug, coAnh, trangThai = "mo" }`; ẩn như cũ.
- Vẫn là thẻ `<a href={duongDanAnhGuiKem(slug)} download={tenTepAnhGuiKem(slug)}>`: chuột phải
  "Lưu liên kết" vẫn lấy được tệp JPEG, và là đường lùi.
- Bấm:
  - `coTheChepAnh()` sai → làm như bản cũ: màn hình cảm ứng mở ảnh ở tab mới, máy dùng chuột để
    thẻ `<a download>` tải về.
  - Ngược lại → `preventDefault`, chép ảnh. Đang chép thì bỏ qua cú bấm thêm. Xong → nhãn
    "Đã chép ảnh" (icon Check) 2 giây. Lỗi → "Không chép được ảnh" (icon ImageOff) 3 giây.
- **Không chép tin nhắn nữa** (ghi ảnh sẽ đè lên chữ).
- Icon thường: `ImageIcon` (không còn `ImageDown` — nút không tải về nữa).

### 4. Chữ (vi/en, khối `danh_sach_catalogue`)

Bỏ `anh_gui_kem`, `anh_gui_kem_goi_y`, `da_chep_tin_nhan`. Thêm:

- `chep_anh`: "Chép ảnh" / "Copy photo".
- `chep_anh_goi_y`: chép 1 ảnh sản phẩm để dán thẳng vào tin nhắn (Ctrl+V; điện thoại: nhấn giữ
  rồi Dán); tin nhắn chép bằng nút Chép tin nhắn; tin có ảnh thì nhà mạng Mỹ thường không chặn link.
- `da_chep_anh`: "Đã chép ảnh" / "Photo copied".
- `chep_anh_loi`: "Không chép được ảnh" / "Could not copy photo".

`chep_tin_nhan_goi_y` đổi chỗ nhắc "(nút Ảnh gửi kèm)" thành "(nút Chép ảnh)". Không dùng dấu
nháy hay `&` trong các câu này.

### 5. Chỗ đặt nút

Không đổi: danh sách `/admin/catalogue` (`coAnh={c.soAnh > 0}`) và màn hình vừa tạo — chỉ đổi
tên thành phần.

## Kiểm thử

- `tests/app/chep-anh.test.ts`: `coTheChepAnh` đúng/sai theo môi trường; `chepAnh` gọi `write`
  **đồng bộ** với một mục có `image/png` là Promise; lỗi khi `write` hỏng.
- `tests/app/nut-chep-anh.test.ts` (đổi tên từ `nut-anh-gui-kem.test.ts`): nhãn "Chép ảnh",
  `href`, `download`, `title`; ẩn khi khoá, hết hạn, không có ảnh.
- Trình duyệt (Playwright Chromium, bản dev): bấm → clipboard có `image/png` cạnh dài 640, không
  tải tệp, nhãn "Đã chép ảnh"; bỏ `ClipboardItem` đi → tải về như cũ.
- **Máy thật (sale):** iPhone và Android — bấm Chép ảnh, dán vào Dialpad, gửi; Playwright không
  thay được bước này.

## Ngoài phạm vi

Chép chung ảnh + chữ; đổi tuyến ảnh JPEG hay og:image; nén PNG riêng phía máy chủ.
