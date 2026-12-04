# Sold: bỏ giới hạn 3 lần hoàn tác, thêm hướng dẫn và video — thiết kế

Ngày 04/12/2026. Người duyệt: QV (duyệt trong buổi trao đổi 04/12/2026). Nối tiếp
`2026-12-03-ready-to-ship-sold-design.md`; quyết định 3 của spec đó được thay bằng quyết định
1–3 dưới đây.

## Yêu cầu (QV, 04/12)

1. *"Làm video giọng tiếng Việt, sub tiếng anh hướng dẫn sử dụng tính năng sold trên hệ thống."*
   Video phải nói rõ mục đích: sale cập nhật hiện trạng sản phẩm đã bán hay chưa bán; Ready to
   ship là những món đang có sẵn; chức năng dành cho sale; sale sau mở app biết sale trước đã
   bán món đó để tư vấn khách cho thuận.
2. *"Bổ sung thêm hướng dẫn ở mục guide."*
3. *"sửa lại chức năng sold cho phép người khác hoàn tác không cần giới hạn 3 lần. Người này
   chọn sold thì người khác không đượcc hoàn tác của người này"* — hiểu và QV xác nhận như
   quyết định 1–3: không giới hạn số lần, nhưng chỉ người đã tích (và admin) được bỏ tích.

## Quyết định đã chốt

| # | Quyết định | Ai, khi nào |
|---|---|---|
| 1 | Bỏ giới hạn 3 lần: người đã tích bỏ tích bao nhiêu lần cũng được. | QV, 04/12 |
| 2 | Sale khác **không** bỏ tích được món người khác đã tích (như hiện nay). | QV, 04/12 |
| 3 | Admin vẫn bỏ tích được mọi món ("Giữ: admin bỏ được"). | QV, 04/12 |
| 4 | Video chỉ gửi **tệp MP4** (kèm phụ đề .srt); không nhúng vào trang Hướng dẫn, không đưa vào repo. | QV, 04/12 |

## Phần 1 — Luật bỏ tích

### Model — `src/modules/san-sang-ban/ban.model.ts`

- Xoá `SO_LAN_HOAN_TAC_TOI_DA` và `conLaiHoanTac`.
- `QuyenBoTich` bỏ `"het_luot"`: chưa bán → `chua_ban`; admin → `duoc_admin`; không phải người
  tích → `khong_phai_nguoi_tich`; còn lại → `duoc`. `soLanHoanTac` không còn ảnh hưởng gì.
- `LyDoBan` bỏ `"het_luot"`. `DauBanXem` bỏ `conLai`. `MucLichSuBan` bỏ `lanHoanTac`.
- `TrangThaiBan.soLanHoanTac` giữ: service vẫn đếm (xem dưới).

### Cơ sở dữ liệu — không có migration

Cột `so_lan_hoan_tac` (bảng `san_sang_da_ban`) và `lan_hoan_tac` (bảng `san_sang_nhat_ky_ban`)
giữ nguyên và **vẫn ghi như cũ**: số lần bỏ tích không phải admin, và lần bỏ tích thứ mấy. Hai
cột chỉ còn để tra cứu, không chặn gì. Chỉ sửa chú thích trong `src/db/schema.ts` (chú thích
không sinh migration). Không có CHECK nào trên hai cột (đã kiểm 04/12), nên số vượt 3 ghi được.

Món đang "hết lượt" trên production (`so_lan_hoan_tac = 3`): sau bản này người tích bỏ được tiếp.
Không cần sửa dữ liệu.

### Service — `src/modules/san-sang-ban/ban.service.ts`

- `boTichDaBan` giữ khoá dòng `FOR UPDATE`: hai lần bỏ tích cùng lúc thì lần sau thấy món đã
  về chưa bán (`chua_ban`), không ghi hai dòng nhật ký. Sửa chú thích (không còn nói về 3 lượt).
- `layLichSuBan` thôi đọc `lan_hoan_tac`.

### Giao diện và chữ

| Chỗ | Tiếng Việt | Tiếng Anh |
|---|---|---|
| Nút bỏ tích (người tích và admin) | Bỏ tích | Undo |
| Xác nhận tích (sale) | Đánh dấu ĐÃ BÁN {mon}?⏎Sau khi tích, chỉ bạn hoặc admin bỏ tích được. | Mark {mon} as SOLD?⏎After this, only you or an admin can undo it. |
| Xác nhận tích (admin) | giữ nguyên | giữ nguyên |
| Xác nhận bỏ tích | Bỏ tích đã bán {mon}? | Undo SOLD for {mon}? |
| Xác nhận bỏ tích (admin) | Bỏ tích đã bán {mon} bằng quyền admin? | Undo SOLD for {mon} as an admin? |
| Rê chuột vào nhãn món người khác tích | luôn `chi_nguoi_tich` (giữ chữ hiện nay) | giữ |
| Lịch sử, sale bỏ tích | {ten} bỏ tích | {ten} undid it |
| Lịch sử, admin bỏ tích | giữ "{ten} bỏ tích (admin)" | giữ |

Xoá các khoá `bo_tich_con`, `xac_nhan_tich_cuoi`, `loi_het_luot` ở cả hai bộ chữ, và chú thích
`{toi_da} = 3` ở đầu khối.

## Phần 2 — Trang Hướng dẫn (`/admin/huong-dan`)

Phần mới **"Ready to ship và Sold"** (EN *"Ready to ship and Sold"*) đặt ngay sau phần "Tìm và
chọn mẫu"; sale và admin đều thấy. Hai bước:

1. **`san_sang`**, ảnh `22-san-sang` — mục READY TO SHIP và cột Sold. Bốn mũi tên: link READY
   TO SHIP; nút Sold của một món chưa bán; nhãn "Đã bán · tên · giờ" của món người khác tích
   (không có nút Bỏ tích); nút Bỏ tích của món mình tích.
2. **`lich_su_ban`**, ảnh `23-lich-su-ban` — ngăn chi tiết của một món đã bán: mục Sold (trạng
   thái, nút) và lịch sử ai tích, ai bỏ tích, lúc nào.

Mỗi bước có mô tả, chú thích theo mũi tên và mục Lưu ý (không giới hạn số lần bỏ tích; muốn bỏ
món người khác tích thì nhờ chính người đó hoặc admin; Sold chỉ lưu trên web, không đổi bảng
tính; món đã bán vẫn nằm trong danh sách và vẫn chọn vào catalogue được; trạng thái tự cập nhật
khi quay lại tab và mỗi phút). Thêm 3 câu hỏi thường gặp: tích nhầm; món người khác đã tích; vì
sao món không có nút Sold (thiếu SKU). Câu mô tả đầu trang nhắc thêm món Ready to ship.

### Chụp ảnh — `scripts/chup-huong-dan.mts`

Thêm hai bước, chụp **sau bước 21** (trước khi ghi `diem.json`), cho cả lượt tiếng Việt và
tiếng Anh:

- Trạng thái Sold là **giả, chặn ở mạng**: `page.route` cho GET
  `/api/catalogue-sheet/san-sang/da-ban` trả hai món đã bán — một của "Minh Thư"
  (`boTich: "khong"`), một của "Ngọc Anh" (`boTich: "duoc"`) — rồi phát `visibilitychange` để
  trang tải lại nhãn. Script **không bấm** Sold hay Bỏ tích: không ghi gì vào hai bảng Sold.
- Ngăn chi tiết: chặn GET `/api/catalogue-sheet/san-sang/<dòng>`, lấy phản hồi thật rồi thay
  `ban` bằng trạng thái + lịch sử giả (tên minh hoạ), và thay SKU, Ổ chủ, Chi tiết bằng giá trị
  minh hoạ.
- Bảng: che cột Ổ chủ và Chi tiết bằng giá trị minh hoạ (cùng cách `cheBangMau`). Mã và ảnh sản
  phẩm thật giữ, như các ảnh hướng dẫn khác.
- Chạy script là **ghi production** (tạo admin tạm + catalogue tạm, xoá trong `finally`) → hỏi
  QV trước khi chạy. Sau khi chạy: giữ ảnh mới 22/23 và ảnh nào có khoá `diem.json` đổi; ảnh chỉ
  đổi byte thì trả về như cũ (quy tắc hiện hành).

## Phần 3 — Video hướng dẫn

- MP4 1920×1080, khoảng 2 phút, giọng VieNeu **Hải Đăng** (giọng chung của nhóm), phụ đề tiếng
  Anh in cứng (Segoe UI) + tệp `.srt` riêng.
- Sáu cảnh:
  1. Mục đích (nội dung yêu cầu 1).
  2. Mở READY TO SHIP từ Catalogue Online.
  3. Bấm Sold → hộp xác nhận → nhãn "Đã bán · tên · giờ" và nút Bỏ tích.
  4. Sale khác mở trang: thấy ai bán, lúc nào; không có nút Bỏ tích; rê chuột thấy lý do.
  5. Người tích bỏ tích khi bấm nhầm — bao nhiêu lần cũng được; admin cũng bỏ được.
  6. Bấm dòng mở ngăn chi tiết: lịch sử tích / bỏ tích.
- Quay trên **worktree tạm** (không commit, xoá sau) từ commit đã sửa luật, cổng 3101. Trong
  worktree đó: người dùng giả theo cookie (Ngọc Anh / Minh Thư, quyền sale) thay cho phiên đăng
  nhập; `ban.service.ts` thay bằng bản lưu trong bộ nhớ; tuyến ảnh chỉ đọc bộ đệm có sẵn; SKU,
  Ổ chủ, Chi tiết thay bằng giá trị minh hoạ ngay ở dữ liệu. Danh sách món đọc thật (chỉ đọc).
  **Không ghi gì vào DB hay Storage thật.**
- Hộp xác nhận của trình duyệt không hiện trong bản quay → vẽ lại bằng lớp phủ cùng chữ, rồi
  mới bấm thật (tự đồng ý).
- Tự kiểm trước khi gửi: tờ khung hình mỗi cảnh (mốc + 3,4 giây), `loudnorm` từng đoạn
  (`max_volume` âm), độ dài tiếng khớp hình.

## Kiểm thử

- Model: không còn `het_luot`; người tích có `soLanHoanTac` 3 hay 7 vẫn `duoc`; người khác
  `khong_phai_nguoi_tich`; admin `duoc_admin`; `xemDauBan` không có `conLai`.
- Service (DB thật, `withRollback`): người tích tích/bỏ 4 lần liên tiếp đều được, nhật ký
  `lan_hoan_tac` 1..4; người khác vẫn bị chặn; lịch sử không còn `lanHoanTac`.
- Nút: nhãn "Bỏ tích" cho người tích; câu xác nhận mới; lý do `khong_phai_nguoi_tich` có tên.
- Lịch sử: "{ten} bỏ tích" không kèm số lần.
- `npm test`, `tsc --noEmit`, `eslint`, `next build`.
- Giao diện thật: chính worktree quay video là bước bấm thử luật mới (tích, bỏ tích lần thứ 4
  trở đi, sale khác không thấy nút).

## Ngoài phạm vi

Xoá hai cột đếm; nhúng video vào trang Hướng dẫn; chặn cả admin.
