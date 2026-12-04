# READY TO SHIP: nút Sold — thiết kế

Ngày: 03/12/2026. Người duyệt: QV (đã duyệt thiết kế trong buổi trao đổi 03/12/2026).

## Mục tiêu

Mỗi dòng ở mục READY TO SHIP (`/admin/catalogue-sheet?xem=san-sang`) có nút **Sold**. Sale chốt
đơn món nào thì tích món đó; hệ thống lưu ai tích, lúc nào. Mỗi món chỉ được **hoàn tác (bỏ
tích) 3 lần**. Mục đích: các sale nhìn vào là biết món đã có người bán, không chào trùng.

> **04/12/2026:** bỏ giới hạn 3 lần — người tích bỏ tích bao nhiêu lần cũng được, sale khác vẫn
> không bỏ được, admin vẫn bỏ được. Xem `2026-12-04-sold-bo-gioi-han-design.md`.

## Hiện trạng

- Bảng `BangSanSang` (`bang-san-sang.tsx`, server component) đọc tab "Catalogue - OL Ready to
  ship" qua `layDanhSachSanSang()`; tab đồng bộ mỗi phút bằng Apps Script vào Storage. Danh
  sách đã bỏ món có chữ ở cột Sold **của sheet**.
- Web KHÔNG ghi được vào Google Sheet (Vercel không có khoá Google; service account bị chính
  sách CTYHP chặn).
- DB chưa có chỗ lưu "ai bán món nào". Từ migration `0009` mọi bảng public bật RLS, không cấp
  quyền cho anon/authenticated; `tests/db/rls.test.ts` bắt mọi bảng mới phải `.enableRLS()`.
- Một **Mã** có thể có nhiều món (cùng mẫu, khác chiếc); **SKU** là từng món (cặp nhẫn gộp một
  dòng có SKU dạng "900101-900102" — vẫn là MỘT món). Cột SKU bắt buộc có trên tab nhưng ô
  SKU của một dòng có thể trống.
- Bấm dòng mở ngăn chi tiết (`NganTruot`, bắt click trên `[data-dong]`, bỏ qua `a` và
  `[data-chon]`). Người dùng: `getSessionUser()` → `{ id, email, fullName, mucQuyen }`; phân
  quyền theo `mucQuyen` ('admin' | 'sale'), không theo `role`.

## Quyết định đã chốt

| # | Quyết định | Ai, khi nào |
|---|---|---|
| 1 | Tích xong món **ở lại** danh sách, ghi "Đã bán · <tên> · <giờ>"; sale khác thấy ngay và vẫn bỏ tích được theo luật. Khi văn phòng gõ vào cột Sold của sheet thì món biến mất như hiện nay. | QV, 03/12 |
| 2 | **Chỉ lưu trên web** (DB): ai tích, lúc nào, mọi lần tích/bỏ tích. Sheet không đổi, không dán lại DongBo.gs. | QV, 03/12 |
| 3 | Bỏ tích: **chỉ người đã tích** (tối đa 3 lần mỗi món, đếm chung mọi người) **+ admin** (luôn được, không tính vào 3 lần). Hết 3 lần thì lần tích kế tiếp là chốt — chỉ admin bỏ được. | QV, 03/12 |
| 4 | Sold chỉ là ghi chú nội bộ: món đã bán **vẫn chọn được** để tạo catalogue. | QV, 03/12 |
| 5 | Lưu 2 bảng (trạng thái + nhật ký), khoá theo SKU, người bấm trước thắng; cột Sold sau cột Mã; hỏi xác nhận trước khi tích; ngăn chi tiết có lịch sử; trang tự cập nhật khi quay lại tab và mỗi 60 giây. | QV, 03/12 |

## Thiết kế

### 1. Dữ liệu (migration `0010`, cả hai bảng `.enableRLS()`)

**`san_sang_da_ban`** — trạng thái hiện tại, mỗi SKU một dòng:

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `sku` | text PK | SKU đúng như ô trên tab (mapper đã cắt khoảng trắng) |
| `ma` | text null | Mã lúc tích gần nhất — để đọc lịch sử khi món đã rời tab |
| `da_ban` | boolean not null default false | |
| `nguoi_ban_id` | uuid null → `users.id` ON DELETE SET NULL | người đang giữ dấu đã bán |
| `nguoi_ban_ten` | text not null default '' | chép lúc tích |
| `nguoi_ban_email` | text not null default '' | chép lúc tích |
| `ban_luc` | timestamptz null | |
| `so_lan_hoan_tac` | integer not null default 0 | số lần bỏ tích KHÔNG phải admin, 0..3 |
| `cap_nhat_luc` | timestamptz not null default now() | |

**`san_sang_nhat_ky_ban`** — mỗi lần tích/bỏ tích một dòng, không sửa không xoá:

| Cột | Kiểu | Ghi chú |
|---|---|---|
| `id` | uuid PK default random | |
| `sku` | text not null → `san_sang_da_ban.sku` | |
| `ma` | text null | chép lúc ghi |
| `hanh_dong` | enum `hanh_dong_ban` ('tich', 'bo_tich') | |
| `nguoi_id` | uuid null → `users.id` ON DELETE SET NULL | |
| `nguoi_ten`, `nguoi_email` | text not null default '' | chép lúc ghi |
| `la_admin` | boolean not null default false | bỏ tích bằng quyền admin (không tính lượt) |
| `lan_hoan_tac` | integer null | lần bỏ tích thứ mấy (1..3); null với lần tích và lần admin |
| `luc` | timestamptz not null default now() | |

Chỉ mục `(sku, luc)` cho lịch sử. Tên hiển thị = `fullName` đã cắt khoảng trắng, rỗng thì lấy
phần trước `@` của email.

### 2. Luật (module thuần `src/modules/san-sang-ban/ban.model.ts`, không chạm DB)

- `SO_LAN_HOAN_TAC_TOI_DA = 3`.
- `quyenBoTich(trangThai | null, nguoi)` →
  - chưa có dòng hoặc `da_ban = false` → `"chua_ban"`;
  - `nguoi.mucQuyen === "admin"` → `"duoc_admin"`;
  - `nguoi.id !== nguoi_ban_id` → `"khong_phai_nguoi_tich"`;
  - `so_lan_hoan_tac >= 3` → `"het_luot"`;
  - còn lại → `"duoc"`.
- `conLaiHoanTac(trangThai | null)` = `max(0, 3 - so_lan_hoan_tac)` (không có dòng = 3).
- `xemDauBan(trangThai, nguoiXem)` → dữ liệu gửi xuống trình duyệt cho MỘT người xem:
  `{ sku, daBan, ten, lucHienThi, conLai, boTich: "duoc" | "duoc_admin" | "khong" }` (mọi
  kết quả khác của `quyenBoTich` → `"khong"`). Giờ định
  dạng sẵn ở máy chủ theo giờ Việt Nam ("14:32 03/12") để server và trình duyệt in y hệt.
  Không gửi id hay email người khác xuống trình duyệt.

### 3. Ghi và đọc (`src/modules/san-sang-ban/ban.service.ts`, server-only, nhận `tx?` như các service khác)

- **Tích** `tichDaBan({ sku, ma, nguoi })`, trong một giao dịch:
  1. `INSERT … (sku, ma) ON CONFLICT (sku) DO NOTHING`;
  2. `UPDATE … SET da_ban = true, ma, nguoi_ban_*, ban_luc = now() WHERE sku = $1 AND da_ban = false RETURNING *`;
  3. không dòng nào được cập nhật → đã có người tích trước: trả `{ ok: false, lyDo: "da_ban", trangThai }`
     (hai sale bấm cùng lúc: câu UPDATE thứ hai chờ khoá dòng, chạy lại điều kiện, thấy
     `da_ban = true` → người bấm trước thắng);
  4. ghi một dòng nhật ký `tich`.
- **Bỏ tích** `boTichDaBan({ sku, nguoi })`, trong một giao dịch: `SELECT … FOR UPDATE`, áp
  `quyenBoTich`; không được thì trả lý do kèm trạng thái hiện tại. Được thì `da_ban = false`,
  xoá người giữ và `ban_luc`, `so_lan_hoan_tac + 1` (admin: + 0), ghi nhật ký `bo_tich` với
  `la_admin` và `lan_hoan_tac`.
- **Đọc**: `layTrangThaiBan()` — mọi dòng (vài trăm là cùng); `layLichSuBan(sku)` — 20 dòng mới
  nhất. Mọi truy vấn chạy tuần tự (pool `max: 1`).

### 4. Đường vào từ trình duyệt

- **Server action** `src/app/admin/catalogue-sheet/ban-actions.ts`:
  - `tichDaBanAction(sku)`: `requireUser()`; SKU là chuỗi 1–200 ký tự; tìm trong
    `layDanhSachSanSang()`: không có → `"khong_con_tren_tab"`, từ 2 dòng trở lên →
    `"sku_trung"`; Mã lấy từ danh sách, không tin trình duyệt. Rồi gọi `tichDaBan`.
  - `boTichDaBanAction(sku)`: `requireUser()`; gọi `boTichDaBan` (không cần món còn trên tab).
  - Trả `{ ok: true, dau } | { ok: false, lyDo, dau | null }`; lỗi DB → `"loi_he_thong"`, ghi log.
- **`GET /api/catalogue-sheet/san-sang/da-ban`** → `{ dau: DauBanXem[] }` cho người đang xem;
  401 khi chưa đăng nhập/bị khoá; `Cache-Control: private, no-store`.
- **Ngăn chi tiết** (`GET /api/catalogue-sheet/san-sang/[dong]`): thêm
  `ban: { dau: DauBanXem; lichSu: MucLichSuBan[] } | null` — null khi món không có SKU; đọc
  hỏng thì `ban: null` kèm `loiBan: true`, phần thông số và ảnh vẫn hiện.

### 5. Giao diện

- **Cột "Sold"** ngay sau cột Mã. Ô là component client `NutBan`:
  - Dòng thiếu SKU: chữ mờ "Thiếu SKU", `title` giải thích điền cột SKU trên sheet.
  - Chưa bán: nút "Sold". Bấm → hộp xác nhận của trình duyệt: "Đánh dấu ĐÃ BÁN <Mã> (SKU …)?
    Bạn còn bỏ tích được N lần." — N = 0 thì "Đây là lần tích cuối: sau khi tích chỉ admin bỏ
    được."
  - Đã bán: nhãn "Đã bán" + "<tên> · 14:32 03/12". Người tích còn lượt thấy nút "Bỏ tích (còn
    N)"; admin thấy "Bỏ tích"; người khác chỉ thấy nhãn (`title`: chỉ người tích hoặc admin bỏ
    được). Bỏ tích cũng hỏi xác nhận: sale — "Bỏ tích đã bán <Mã>? Sau lần này bạn còn bỏ
    tích được N−1 lần."; admin — "Bỏ tích đã bán <Mã> bằng quyền admin (không tính lượt)?"
  - Đang gửi: nút mờ, chữ "Đang lưu…". Bị từ chối: một dòng chữ nhỏ màu báo lỗi ngay dưới nút,
    theo lý do (bảng dưới); trạng thái ô cập nhật theo dữ liệu máy chủ trả về.
- **Dòng đã bán tô nền nhạt** bằng `has-[[data-da-ban]]:` trên `<tr>` (bảng vẫn là server
  component; chỉ ô Sold là client).
- **Không mở ngăn khi bấm nút trong dòng**: `NganTruot` bỏ qua click trong `button` (cùng chỗ
  đang bỏ qua `a` và `[data-chon]`).
- **`DauBanProvider`** (client) bọc ngoài `ChonMau`: giữ bảng SKU → `DauBanXem`, dữ liệu đầu từ
  máy chủ (trang đọc `layTrangThaiBan()` sau `getSessionUser()`); tải lại qua GET ở trên khi
  tab hiện lại (`visibilitychange`, `focus`) và mỗi 60 giây khi tab đang hiện; kết quả server
  action ghi đè ô tương ứng. Đọc lần đầu hỏng → dòng chữ "Không đọc được trạng thái Sold. Tải
  lại trang." trên bảng, nút Sold khoá cho tới khi một lần tải lại thành công.
- **Ngăn chi tiết**: mục "Sold" dưới phần thông số — trạng thái hiện tại + lịch sử mới nhất
  trước: "14:32 03/12 · Lan tích", "14:40 03/12 · Lan bỏ tích (lần 1/3)", "15:00 03/12 · Việt bỏ
  tích (admin)". Không có nút trong ngăn.
- Chữ song ngữ ở `san_sang` của `vi.ts` / `en.ts`.

### 6. Lỗi và trường hợp biên

| Tình huống | Kết quả |
|---|---|
| Người khác vừa tích trước | "Đã bán bởi <tên> lúc <giờ>." — ô chuyển sang đã bán |
| Món đã rời tab (văn phòng gõ Sold trên sheet, hoặc xoá dòng) | "Món này không còn trên tab Ready to ship — tải lại trang." |
| Một SKU ở 2 dòng trên tab | Không cho tích: "SKU này có ở 2 dòng trên tab — sửa sheet trước." |
| Bỏ tích khi đã hết 3 lần | "Đã hết 3 lần bỏ tích — nhờ admin." |
| Không phải người tích, không phải admin | "Chỉ <tên> hoặc admin bỏ tích được." |
| Món đã được người khác bỏ tích trước | Ô về "chưa bán", không báo lỗi |
| Lỗi DB / mạng | "Chưa lưu được — thử lại." Trạng thái ô giữ nguyên |
| SKU trên sheet bị sửa | Dấu cũ nằm lại DB (không hiện), món mang SKU mới là "chưa bán" — chấp nhận |
| Tài khoản người tích bị xoá | Tên chép vẫn hiện; chỉ admin bỏ tích được |

### 7. Kiểm thử

- `ban.model`: mọi nhánh `quyenBoTich`, `conLaiHoanTac`, tên hiển thị, `xemDauBan` (không lộ id/email).
- `ban.service` với `withRollback` (như `categories.service.test.ts`; người dùng giả tạo trong
  giao dịch): tích; tích lần hai → `da_ban`; người tích bỏ 3 lần → lần 4 `het_luot`; người
  khác → `khong_phai_nguoi_tich`; admin bỏ không tăng lượt; nhật ký đúng thứ tự và cột.
- Action: kiểm SKU và đếm SKU trong danh sách (hàm thuần).
- Component (renderToStaticMarkup): `NutBan` đủ trạng thái; bảng có cột Sold sau Mã; ngăn có lịch sử.
- `tests/db/rls.test.ts` (đã có) phủ hai bảng mới.
- Trình duyệt, dữ liệu giả, trang tạm không commit, action thay bằng bản giả (provider nhận
  hàm qua đối số): tích/bỏ tích không mở ngăn, xác nhận, nền dòng, điện thoại 390 px thấy cột
  Sold không cần cuộn ngang.

### 8. Đưa lên

1. Migration `0010` chạy trên DB production **trước** (anh duyệt), vì Drizzle đọc bảng mới.
2. Push main (anh duyệt) → Vercel tự dựng.
3. Anh/sale thử với hàng thật: tích, bỏ tích, xem lịch sử.

## Ngoài phạm vi

- Ghi ngược vào cột Sold của sheet; lọc "chưa bán / đã bán"; báo cáo doanh số theo sale.
- Dọn dấu đã bán của món đã rời tab.
