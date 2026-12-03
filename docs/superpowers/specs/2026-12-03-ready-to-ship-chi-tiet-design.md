# READY TO SHIP: xem chi tiết món và ảnh to — thiết kế

Ngày: 03/12/2026. Người duyệt: QV (đã duyệt thiết kế trong buổi trao đổi 03/12/2026).

## Mục tiêu

Ở bảng chính (TABLE / IMAGE GRID), bấm một dòng thì ngăn bên phải mở ra với đủ thông số và
thư viện ảnh; bấm ảnh thì xem ảnh to, có nút qua lại. Mục READY TO SHIP
(`/admin/catalogue-sheet?xem=san-sang`) chưa có hai việc này — bản 02/12/2026 để ngoài phạm vi
(chú thích đầu `bang-san-sang.tsx`). Lần này thêm đúng hai việc đó, hành vi giống bảng chính.

## Hiện trạng

- Bảng chính: `NganChiTiet` (`ngan-chi-tiet.tsx`, client) bọc danh sách, bắt click trên phần
  tử có `data-dong`, gọi `GET /api/catalogue-sheet/<dong>`, hiện `ChiTietMau`
  (`chi-tiet-mau.tsx`, dùng được cả ở server lẫn client vì nhận `t` qua đối số). Bấm ảnh mở
  `KhungXemAnh` (`src/ui/khung-xem-anh.tsx`, dùng chung với trang khách: qua lại, số đếm,
  vuốt, Esc).
- Bảng READY TO SHIP: `BangSanSang` (`bang-san-sang.tsx`) — dòng không mang `data-dong`, không
  có con trỏ bấm. Từ `7581f77` bảng không còn cột SKU.
- Dữ liệu: `layDanhSachSanSang()` (đã bỏ món đã bán, có bộ đệm theo phiên bản chạy), ảnh của
  một thư mục: `layAnhCuaMau(idThuMuc)`.
- Tab Ready to ship bị sửa liên tục trong ngày. 02/12/2026 hai dòng của một mã được gộp làm
  một, mọi dòng phía dưới lùi lên một số. Số dòng KHÔNG phải khoá bền.

## Quyết định đã chốt

| # | Quyết định | Ai, khi nào |
|---|---|---|
| 1 | Bấm một dòng (kể cả ảnh nhỏ) mở ngăn chi tiết bên phải, giống bảng chính; dùng lại ngăn trượt và `KhungXemAnh`. Ô tích và link Drive trên dòng vẫn làm việc của nó, không mở ngăn. | QV, 03/12 |
| 2 | Ngăn **có** SKU (bảng thì không — `7581f77`). | QV, 03/12 |
| 3 | Thư viện ảnh = toàn bộ thư mục "Hình đã xử lý" — đúng bộ ảnh khách thấy. Ảnh thô chỉ có link mở Drive. | QV, 03/12 |
| 4 | Chống mở nhầm món: bấm dòng thì gửi kèm Mã và SKU của dòng; máy chủ kiểm khớp, lệch thì tìm lại theo (Mã, SKU); không tìm được đúng một món thì báo "bảng vừa thay đổi — tải lại trang". | QV, 03/12 |
| 5 | Tải chi tiết khi bấm (cách bảng chính đang làm). Không nạp sẵn vào trang, không làm trang chi tiết riêng. | QV, 03/12 |

## Hành vi

**Bảng.** Dòng có con trỏ tay và đổi nền khi rê chuột (`cursor-pointer hover:bg-hp-inset`,
như bảng chính). Bấm vào dòng mở ngăn; bấm vào ô tích (`[data-chon]`) hay link (`a`) thì không.

**Ngăn chi tiết món** (từ trên xuống):
1. Tiêu đề: Mã. Món không mã: tiêu đề "Thiếu mã" (chữ `san_sang.thieu_ma_ngan`).
2. Chi tiết sản phẩm (chuỗi nội bộ, như cột trong bảng).
3. Thông số, mỗi dòng nhãn + giá trị, ô trống ghi "—": SKU, Loại, Chất liệu, Size, Ổ chủ,
   Trọng lượng. Trọng lượng ghi đủ các số theo thứ tự, dạng `3,67 g, 5,25 g`; không đọc được
   số nào thì "—".
4. Link "Mở ảnh thô" (cột Link folder) và "Mở ảnh đã xử lý" (cột Hình đã xử lý), chỉ link nào có.
5. Thư viện ảnh: tiêu đề "Thư viện ảnh" + "{n} ảnh"; lưới ô vuông 2/3 cột như bảng chính; bấm
   ảnh mở ảnh to. Ba trạng thái rỗng, mỗi cái một câu riêng:
   - chưa điền cột "Hình đã xử lý" → `san_sang.chua_co_thu_muc`;
   - thư mục chưa có ảnh nào → `san_sang.thu_muc_rong`;
   - đọc thư mục lỗi → `catalogue_sheet.loi_doc_anh` (thông số vẫn hiện đủ).

**Đang tải**: khung xương như ngăn bảng chính, nhãn `san_sang.dang_tai_chi_tiet`.
**Lỗi**: 409 → `san_sang.bang_vua_doi`; lỗi khác → `san_sang.loi_tai_chi_tiet`.
Esc, nền tối, nút Đóng, focus: y như ngăn bảng chính (cùng một mã nguồn — xem Kiến trúc).

## Kiến trúc

**Tìm món — hàm thuần** `timMonSanSang(ds, dong, ma, sku)` trong `src/modules/sheet/san-sang.view.ts`:
- So khớp trên giá trị mapper trả về; `null` coi như chuỗi rỗng.
- Món ở `dongSheet === dong` có cùng (ma, sku) → trả món đó.
- Không thì tìm mọi món có cùng (ma, sku): đúng một → trả món đó; 0 hoặc nhiều hơn một →
  `null` (không rõ).

**Đường đọc chi tiết** `GET /api/catalogue-sheet/san-sang/[dong]?ma=<ma>&sku=<sku>`
(tệp `src/app/api/catalogue-sheet/san-sang/[dong]/route.ts`; đoạn tĩnh `san-sang` đứng trước
`[dong]` cùng cấp nên không đụng đường của bảng chính):
- Chưa đăng nhập hoặc tài khoản bị khoá → 401. `dong` không phải số nguyên ≥ 1 → 400.
- Đọc danh sách lỗi → 502. `timMonSanSang` trả `null` → 409 (món đã bán kể từ lúc tải trang
  cũng rơi vào đây — đúng nghĩa "bảng vừa thay đổi").
- 200: `DuLieuChiTietSanSang = { mon: DongSanSang; anh: AnhTrongThuMuc[]; loiAnh: boolean }`.
  Đọc ảnh lỗi thì `loiAnh: true`, `anh: []`, vẫn 200.
- Mọi phản hồi `Cache-Control: private, no-store` (như đường bảng chính).

**Ngăn trượt dùng chung.** Tách phần trạng thái + giao diện của `NganChiTiet` thành
`NganTruot<T>` (client, tệp `ngan-truot.tsx`), nhận:
`duongDan(o: HTMLElement): string` (dựng URL từ dòng được bấm), `ve(dl: T, khiBamAnh)`,
`anhCua(dl: T)`, `nhan` (aria-label ngăn), `nhanDangTai`, `chuLoi(status: number)`.
- `NganChiTiet` giữ tên và cách dùng hiện nay, thành lớp mỏng trên `NganTruot` → bảng chính
  không đổi hành vi.
- `NganChiTietSanSang` (client, `ngan-chi-tiet-san-sang.tsx`): URL dựng bằng hàm thuần
  `duongDanChiTietSanSang(dong, ma, sku)` (mã hoá ma/sku — SKU của cặp nhẫn gộp có dấu phẩy
  và xuống dòng), `ve` = `ChiTietSanSang`, 409 → `bang_vua_doi`.

**Thư viện ảnh dùng chung.** Tách lưới ảnh + đếm + trạng thái rỗng/lỗi ở `ChiTietMau` thành
`ThuVienAnh` (`thu-vien-anh.tsx`, nhận `t` qua đối số như `ChiTietMau`): `anh`, `loiAnh`,
`chuKhiTrong` (câu rỗng do nơi gọi chọn), `khiBamAnh?`. `ChiTietMau` dùng nó, markup giữ nguyên.

**Trình bày món** `ChiTietSanSang` (`chi-tiet-san-sang.tsx`): chỉ trình bày, không đọc dữ liệu.

**Bảng** `BangSanSang`: `<tr data-dong data-ma data-sku>` + lớp con trỏ/rê chuột; sửa chú thích
đầu tệp. **Màn** `ManSanSang`: bọc `BangSanSang` trong `NganChiTietSanSang`, bên trong `ChonMau`
(cùng thứ tự với bảng chính).

**Chữ** (vi + en, `san_sang`): `chi_tiet_mon`, `dang_tai_chi_tiet`, `loi_tai_chi_tiet`,
`bang_vua_doi`, `chua_co_thu_muc`, `thu_muc_rong`, `mo_anh_tho`, `mo_anh_da_xu_ly`,
`thieu_ma_ngan`. Nhãn SKU/Loại/Chất liệu/Size/Ổ chủ/Trọng lượng dùng lại khoá có sẵn
(Trọng lượng: `san_sang.trong_luong`).

## Kiểm thử

- `timMonSanSang`: khớp đúng dòng; dòng lệch nhưng tìm lại được; không thấy; hai món trùng
  (ma, sku); ma/sku `null`.
- `duongDanChiTietSanSang`: mã hoá dấu phẩy, xuống dòng, ký tự có dấu; `null` thành rỗng.
- Đường đọc: 401, 400, 200 (món + ảnh), 200 khi dòng lệch nhưng tìm lại được, 409, 502,
  `loiAnh` khi đọc ảnh lỗi, header `Cache-Control`.
- `ChiTietSanSang`: tiêu đề mã / "Thiếu mã", có SKU, trọng lượng hai số, link chỉ khi có,
  ba trạng thái thư viện, nút phóng to chỉ khi có `khiBamAnh`.
- `ThuVienAnh` + `ChiTietMau`: số ảnh, nhãn phóng to, ba câu rỗng như trước khi tách.
- `BangSanSang`: dòng mang `data-dong`/`data-ma`/`data-sku` và con trỏ bấm.
- Trước khi xin push: chạy app trên máy với dữ liệu giả, chụp màn hình ngăn đang mở và ảnh to.

Dữ liệu test và ảnh chụp đều là dữ liệu giả — repo công khai.

## Ngoài phạm vi

- Trang chi tiết riêng cho món Ready to ship (link trực tiếp / không JavaScript).
- Đổi cách chọn ảnh đại diện trong bảng (vẫn là ảnh đầu tiên Drive trả về).
- Mở ngăn bằng bàn phím (bảng chính cũng chưa có).
