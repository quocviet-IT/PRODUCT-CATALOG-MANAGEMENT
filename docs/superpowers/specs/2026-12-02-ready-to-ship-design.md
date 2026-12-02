# Mục READY TO SHIP trên web catalogue — thiết kế

Ngày: 02/12/2026. Người duyệt: QV. Trạng thái: chờ duyệt bản viết.

## Mục tiêu

Trang `/admin/catalogue-sheet` có thêm link **READY TO SHIP** cạnh TABLE và IMAGE GRID.
Link này hiện các món hàng có sẵn trong tab **"Catalogue - OL Ready to ship"** của bảng
tính ONLINE CATALOGUE (cùng bảng với tab Catalogue-OL; ID nằm ở Script Property `SHEET_ID`).
Nhập món vào sheet thì web tự cập nhật như tab Catalogue-OL hiện nay. Sale tích chọn món,
bấm "Tạo catalogue" và gửi link `/c/<slug>` cho khách đúng như quy trình đang dùng.

## Hiện trạng (đọc ngày 02/12/2026)

- Tab Ready to ship: **206 món**, mỗi dòng là một món thật (một SKU). Tiêu đề nằm ở
  **dòng 3** (dòng 2 có ô "GG Photo:"). Cột: STT, SKU, Mã, Hình ảnh, Chi tiết sản phẩm,
  Loại, Chất Liệu, Size, Ổ chủ, Link folder/drive lưu trữ hình ảnh/clip, Hình đã xử lý,
  Ngày up IG, Tình trạng, Sold.
- **165 mã khác nhau.** 24 mã có 2–5 món (tổng 54 món), trong đó 4 mã lẫn vàng trắng và
  vàng vàng (C10003, C10012, CY60CA1, CY70CA1). **11 món không có mã.**
- Cột "Hình đã xử lý" **trống cả 206 dòng**. Ảnh chụp thô chỉ có ở 20 thư mục của cột
  "Link folder", 416 ảnh, ứng với 22 món.
- Không có cột trọng lượng riêng. Trọng lượng nằm trong chuỗi Chi tiết sản phẩm, vd
  `DIARI:WHT 1RD/0.009ct 3.67gr D10134 Size 4.75`.
- Chỉ **1 mã** (C10086) có mặt ở cả tab Catalogue-OL lẫn tab Ready to ship.
- Đồng bộ hiện nay: Apps Script (`google-apps-script/DongBo.gs`) đọc MỘT tab (Script
  Property `TAB`) và đẩy lên `/api/dong-bo/du-lieu` mỗi phút. Việc liệt kê thư mục ảnh và
  nạp ảnh do web điều phối qua `/api/dong-bo/thieu-thu-muc` và `/api/dong-bo/thieu-anh`.
  Web không tự đọc được Google: chính sách Workspace chặn (xem `docs/dong-bo-apps-script.md`).

## Quyết định đã chốt

| # | Quyết định | Ai, khi nào |
|---|---|---|
| 1 | Ảnh của món Ready to ship **chỉ** lấy từ thư mục cột "Hình đã xử lý". Ảnh thô không bao giờ tới tay khách; sale vẫn mở được thư mục ảnh thô trên Drive. | Anh, 02/12 |
| 2 | Khách thấy **trọng lượng đúng như ghi trong cột Chi tiết sản phẩm**, nhãn "Trọng lượng". Không tính toán gì thêm. | Anh, 02/12 |
| 3 | **Khoá là cột Mã**, như tab Catalogue-OL khoá theo cột MÃ MẪU. Khoá Ready to ship tách riêng với khoá của tab Catalogue-OL. | Anh, 02/12 |
| 3b | **Món không có mã không gửi khách được**: vẫn hiện trong danh sách nhưng không có ô tích, ghi "Thiếu mã — điền cột Mã để gửi khách". Lý do: trang khách lấy mã làm tiêu đề thẻ, thiếu mã thì khách thấy "— Chưa có mã mẫu —". Điền mã vào sheet là món đó chọn được sau khoảng một phút. Hôm nay có 11 món như vậy (STT 86, 143, 144, 148, 149, 157, 160–163, 170). | Anh, 02/12 |
| 4 | Các món cùng mã gộp thành **một thẻ** gửi khách, thẻ **liệt kê từng món** (size, trọng lượng, thêm chất liệu khi các món khác vàng). | Anh, 02/12 |
| 5 | Dòng có điền cột **Sold** bị ẩn khỏi danh sách và không thêm vào catalogue mới được. Catalogue đã gửi giữ nguyên. | Đề xuất 02/12, anh không phản đối |
| 6 | Một catalogue được trộn cả mẫu tab Catalogue-OL lẫn món Ready to ship. | Đề xuất 02/12, anh không phản đối |
| 7 | Không đổi Script Property: tên tab Ready to ship viết sẵn trong script, Script Property `TAB_SAN_SANG` chỉ dùng để đè khi tab đổi tên. | Đề xuất 02/12 |
| 8 | Cột **Sold** bắt buộc: đổi tên hay xoá cột thì web từ chối cả tab và giữ bản cũ, không bao giờ coi mọi món là còn hàng. | Anh, 02/12 (sau review) |
| 9 | Bố cục **Lưới ảnh** của trang khách: mẫu không có ảnh nào vẫn có một ô nền trống cùng cỡ, kèm mã và thông số (trước đó mẫu như vậy biến mất khỏi lưới). Áp dụng cho mọi mẫu không ảnh. | Anh, 02/12 (sau review) |
| 10 | Ô Chi tiết có nhiều trọng lượng (cặp nhẫn gộp một dòng: hai SKU, hai dòng chi tiết, Size "4.75, 8") vẫn là **một món**; thẻ khách **ghi đủ các trọng lượng** theo thứ tự: "Trọng lượng: 3,67 g, 5,25 g". Catalogue lưu trước đó (trọng lượng là một số) vẫn đọc được. | Anh, 02/12 (sau khi kiểm bản thật) |

## Thiết kế

### 1. Đọc tab Ready to ship — `src/modules/sheet/san-sang.mapper.ts` (mới)

Hàm thuần `anhXaBangSanSang(hang: OTho[][]): DongSanSang[]`, dùng chung kiểu ô `OTho` và
hàm `chuanHoaTieuDe` của `catalogue.mapper.ts`.

- **Tìm dòng tiêu đề**, không cố định số dòng: quét 5 dòng đầu, lấy dòng đầu tiên chứa cả
  "sku" và "chi tiết sản phẩm". Hôm nay đó là dòng 3; sheet chèn thêm dòng trên cùng thì
  vẫn đọc đúng.
- **Cột bắt buộc** (thiếu thì ném `LoiThieuCot`): SKU, Mã (`"mã"`), Chi tiết sản phẩm,
  Loại, Chất liệu, Hình đã xử lý, Sold. Cột "Hình đã xử lý" bắt buộc vì mất nó thì cả tab
  mất ảnh mà không ai hay; cột Sold bắt buộc vì mất nó thì món đã bán thành chọn được
  (quyết định 8).
- **Cột tuỳ chọn**: Size, Ổ chủ, Link folder/drive lưu trữ hình ảnh/clip (ảnh thô).
  Cột Hình ảnh, Ngày up IG, Tình trạng, STT không đọc.
- Bỏ dòng trống (không SKU, không mã, không chi tiết).
- Liên kết thư mục đọc cả hyperlink lẫn chip Drive (`chipRuns`), như hàm `lienKet` hiện có.
- **Trọng lượng**: số đầu tiên đứng **liền** trước `gr` hoặc `g` (không phân biệt hoa
  thường, không có khoảng trắng ở giữa, ngay sau không phải chữ cái), dấu chấm hoặc phẩy
  thập phân. `3.67gr` → 3,67; `3.72g` → 3,72; `54.05GR` → 54,05; `6.47R` (gõ thiếu chữ g)
  → không có trọng lượng. Không trừ phần kim cương.
- **Đã bán** = ô Sold có chữ.

```ts
type DongSanSang = {
  dongSheet: number;          // số dòng 1-based trên sheet
  sku: string | null;
  ma: string | null;          // cột "Mã"
  chiTiet: string | null;     // nội bộ, không bao giờ tới khách
  loai: string | null;
  chatLieu: string | null;
  size: string | null;        // đúng như ô Size, không lùi về "Size:" trong chi tiết
  oChu: string | null;
  trongLuong: number | null;  // tách từ chiTiet theo quy tắc trên
  urlThuMucTho: string | null;
  urlThuMuc: string | null;   // cột "Hình đã xử lý"
  idThuMuc: string | null;
  daBan: boolean;
  anhDaiDien?: string | null; // gán sau, như DongCatalogue
  soAnh?: number;
};
```

Khoá: `khoaSanSang(d): string | null = d.ma ? "rts:" + d.ma : null`. Món không có mã **không
có khoá** (quyết định 3b): không có ô tích, không vào giỏ, không vào catalogue.
Mọi khoá Ready to ship bắt đầu bằng `rts:`, nên không bao giờ trùng khoá tab Catalogue-OL
(khoá đó là mã mẫu hoặc `dong-<n>`, mã mẫu không chứa dấu hai chấm), kể cả mã C10086 có ở
cả hai tab. Nhận diện khoá Ready to ship = `khoa.startsWith("rts:")`.

### 2. Đồng bộ

**Apps Script (`DongBo.gs`)**
- `docBangTho_(c)` nhận thêm tên tab, thay vì luôn dùng `c.tab`.
- `dongBoBang()`: sau khi đẩy tab Catalogue-OL xong, đọc tab Ready to ship
  (`TAB_SAN_SANG` hoặc mặc định `'Catalogue - OL Ready to ship'`) rồi đẩy lên
  `/api/dong-bo/san-sang` với thân `{ hang }`. Nếu web báo bảng đổi thì đặt dấu nối bước
  (`danhDauCanNoi_`) như bảng chính. **Toàn bộ phần này nằm trong try/catch**: lỗi chỉ ghi
  nhật ký, không làm hỏng lượt đồng bộ tab Catalogue-OL.
- `dongBoThuMuc` và `dongBoAnh` **không đổi**: chúng hỏi web thư mục nào, ảnh nào cần làm.
- Anh dán lại toàn bộ tệp vào script.google.com một lần. Tên ba hàm lịch chạy giữ nguyên
  nên không phải chạy lại `datLichChay`.

**Web**
- `dong-bo.khoa.ts`: thêm `KHOA_BANG_SAN_SANG = "dong-bo/bang-san-sang.json"` và
  `KHOA_TRANG_THAI_SAN_SANG = "dong-bo/trang-thai-san-sang.json"`.
- `dong-bo.ts`: thêm hàm ghi/đọc bảng và trạng thái Ready to ship, theo đúng mẫu hàm của
  bảng chính.
- Tuyến mới `POST /api/dong-bo/san-sang`: cùng cách xác thực `kiemKhoa` (thiếu khoá = 503,
  sai khoá = 401), cùng giới hạn thân (5.000 dòng × 100 ô). Cho bảng đi qua
  `anhXaBangSanSang` **trước khi ghi**; mapper ném lỗi thì trả 422 và giữ nguyên bản cũ.
  Khác bảng chính: **chấp nhận 0 món** (bán hết hàng là chuyện bình thường); việc đọc nhầm
  tab đã được chặn bằng dòng tiêu đề bắt buộc. So sha256 để chỉ ghi khi bảng đổi; luôn ghi
  mốc thời gian `{ luc, soDong, bam }`. Trả `{ soDong, doiBang }`.
- `/api/dong-bo/thieu-thu-muc`: nếu có `bang-san-sang.json` thì cộng thêm `idThuMuc` của
  các món Ready to ship **chưa bán** vào danh sách cần liệt kê. Chưa có tệp = không thêm gì.
- `/api/dong-bo/thieu-anh`: nối các món Ready to ship chưa bán vào **sau** các dòng tab
  Catalogue-OL khi gọi `anhCanDongBo` — mẫu đang chạy vẫn được nạp ảnh trước.
- Không có việc dọn bộ đệm tự động nào trong mã. Nếu sau này dọn tay, phải giữ ảnh thư mục
  Ready to ship.

### 3. Lấy danh sách — `catalogue.service.ts`

- `layDanhSachSanSang(): Promise<{ ds: DongSanSang[]; luc: string | null }>`.
  - Nguồn chính đang là đồng bộ (`nguonDangDung() === "dong-bo"`) thì đọc
    `storage:dong-bo/bang-san-sang.json`; chạy trên máy với tệp mẫu thì đọc biến tuỳ chọn
    mới `CATALOGUE_TEP_SAN_SANG` (khai thêm vào `src/lib/env.ts`, không bắt buộc) nếu có.
    Không có tệp → `{ ds: [], luc: null }`: màn hình báo
    "Chưa đồng bộ tab Ready to ship", không báo lỗi.
  - Gán ảnh đại diện và số ảnh từ bản đồ ảnh có sẵn (`ganAnhDaiDien`).
  - **Bỏ món đã bán.**
  - Bộ đệm 20 giây như bảng chính.
- `luc` đọc từ `trang-thai-san-sang.json` để hiện "Đồng bộ lúc …".

### 4. Màn hình READY TO SHIP

- `page.tsx`: `KieuXem` thêm `"san-sang"` (`?xem=san-sang`). Thanh chọn kiểu xem có ba link:
  TABLE, IMAGE GRID, READY TO SHIP. Ở kiểu `san-sang`, trang **không** vẽ bảng điều khiển và
  thanh bộ lọc của tab Catalogue-OL mà vẽ thành phần mới `san-sang.tsx`. Tiêu đề trang và
  thanh chọn kiểu xem giữ nguyên.
- `san-sang.tsx` (server component):
  - Dòng nguồn: "Ready to ship · đồng bộ lúc …" hoặc "Chưa đồng bộ tab Ready to ship".
  - Bộ lọc gọn trên URL: ô tìm (`q`, so SKU, mã, chi tiết; không dấu, không hoa thường như
    ô tìm hiện có), chọn Loại (`loai`), chọn Chất liệu (`cl`), số đếm "X / N món".
  - Bảng, mỗi món một dòng: ô tích · ảnh (tấm đầu thư mục đã xử lý, chưa có thì "Chưa có
    ảnh") · SKU · Mã · Loại · Chất liệu · Size · Ổ chủ · Trọng lượng · Chi tiết sản phẩm ·
    link "Ảnh thô" và "Ảnh đã xử lý" mở Drive (nội bộ).
  - Dòng đầu của mỗi khoá có ô tích (`OTich`, giá trị `khoaSanSang`); các dòng sau cùng
    khoá ghi "Cùng mã" (`DauCungMau`), đúng như bảng tab Catalogue-OL đang làm với mã trùng.
  - Món không có mã: chỗ ô tích ghi "Thiếu mã — điền cột Mã để gửi khách" (quyết định 3b).
    Số đếm đầu bảng nói rõ "X món chưa gửi được vì thiếu mã" khi có.
  - Bọc trong `ChonMau` có sẵn: giỏ chọn và thanh "Tạo catalogue" dùng chung với TABLE và
    IMAGE GRID.
  - Phân trang bằng `catTrang` và `PhanTrang` có sẵn.
- Hàm lọc, đếm, tìm là hàm thuần trong `san-sang.view.ts` để kiểm tra được.
- Chữ mới thêm vào cả `messages/vi.ts` và `messages/en.ts`.

### 5. Tạo catalogue

- `MucCatalogue` (ranh giới riêng tư, `chia-se.model.ts`) thêm **một** trường tuỳ chọn:
  `sanSang?: MonSanSang[]`, với `MonSanSang = { chatLieu: string | null; size: string | null; trongLuong: number | null }`.
  Có trường này nghĩa là thẻ Ready to ship. Ba giá trị trên được phép tới khách theo quyết
  định 2 và 4; SKU, chuỗi chi tiết, ổ chủ, link Drive vẫn bị giữ lại. Catalogue cũ không có
  trường này nên hiển thị không đổi; `phienBan` giữ nguyên 1.
- `DongCatalogue` thêm hai trường tuỳ chọn: `khoa?: string` và `sanSang?: MonSanSang[]`.
  `khoaMau(d)` trả `d.khoa` khi có, còn lại giữ nguyên cách cũ.
- `layNguonTheoMa(ma)` tách khoá làm hai nhóm:
  - khoá tab Catalogue-OL: giữ nguyên đường cũ;
  - khoá `rts:…`: lấy `layDanhSachSanSang()` (đã bỏ món đã bán, bỏ món không có mã), gom
    món theo `khoaSanSang`, mỗi nhóm dựng **một** `NguonMau`:
    - `d.khoa` = khoá nhóm; `d.maMau` = mã (luôn có);
    - `d.loaiSp`, `d.chatLieu` = các giá trị khác nhau trong nhóm, nối bằng ", ";
    - `d.size` = size của món khi nhóm có một món, null khi nhiều món;
    - `d.sanSang` = danh sách món theo thứ tự dòng trên sheet;
    - các trường còn lại null;
    - ảnh = hợp các thư mục "Hình đã xử lý" của các món trong nhóm, theo thứ tự dòng, bỏ
      trùng `fileId`. Một thư mục đọc lỗi chỉ làm thiếu ảnh của nó.
  - Khoá không còn món nào (đã bán hết, bị xoá) thì biến mất khỏi màn tạo catalogue, như
    mẫu tab Catalogue-OL bị xoá hiện nay.
- `dungNoiDung` và `dungMucDeChon` chép `sanSang` sang mục khi có. Phần chọn ảnh, lời giới
  thiệu, thông số thêm, thứ tự, bố cục, tạo link: không đổi.

### 6. Khách thấy gì — `thongSo()` trong `bo-cuc-chung.tsx`

Cả 11 bố cục và bản in đều lấy dòng thông số từ hàm này, nên chỉ sửa ở đây. Khi mục có
`sanSang`:

1. Loại, Chất liệu: như cũ (đã là giá trị gộp của nhóm), theo công tắc `g.hien`.
2. Dòng **Tình trạng: Có sẵn** — luôn hiện.
3. Nhóm **một món**: dòng Size như cũ, và dòng **Trọng lượng** (`3,67 g`) theo công tắc
   `g.hien.tlVang` (cùng công tắc với "TL vàng").
4. Nhóm **nhiều món**: mỗi món một dòng, nhãn "Món 1", "Món 2"…; giá trị ghép từ các phần
   có mặt: chất liệu (chỉ khi các món khác chất liệu), "Size …" (nếu bật `g.hien.size`),
   trọng lượng (nếu bật `g.hien.tlVang`), nối bằng " · ". Vd `Size 4.75 · 3,67 g`,
   `18KY · Size 18inch · 2,19 g`. Không còn phần nào thì bỏ dòng đó.
5. Dòng thông số sale tự gõ nối vào sau, như hiện nay.

Giá trị phải tự đọc hiểu được vì một số bố cục chỉ in giá trị, không in nhãn
(`chuThongSo`).

Chữ: "Tình trạng" / "Availability", "Có sẵn" / "Ready to ship", "Trọng lượng" / "Weight",
"Món {n}" / "Piece {n}".

### 7. Lỗi và trường hợp biên

| Tình huống | Hệ thống làm gì |
|---|---|
| Sheet đổi tên một cột bắt buộc | `/api/dong-bo/san-sang` trả 422, giữ bản cũ; nhật ký Apps Script có lỗi; tab Catalogue-OL vẫn đồng bộ |
| Tab Ready to ship bị đổi tên hoặc xoá | Apps Script không đọc được tab, ghi nhật ký; web giữ bản cũ, dòng "Đồng bộ lúc …" đứng im cho biết dữ liệu cũ |
| Chưa dán script mới | Màn READY TO SHIP báo "Chưa đồng bộ tab Ready to ship" |
| Món bán sau khi đã gửi catalogue | Catalogue đã gửi giữ nguyên (bản chụp đóng băng) — xem Ngoài phạm vi |
| Ô Chi tiết không có trọng lượng đọc được | Món đó không có dòng trọng lượng; không đoán |
| Món chưa có ảnh đã xử lý | Hiện "Chưa có ảnh", vẫn chọn được; thẻ khách không có ảnh |
| Món không có mã | Hiện trong danh sách, không có ô tích, ghi "Thiếu mã — điền cột Mã để gửi khách" |
| Sale đã tích một mã, rồi sheet xoá mã đó | Khoá không còn món → mục biến mất khỏi màn tạo catalogue, như mẫu bị xoá |

### 8. Kiểm tra tự động (vitest)

- `tests/modules/sheet/san-sang.mapper.test.ts`: tìm dòng tiêu đề ở dòng 3 và khi chèn thêm
  dòng; thiếu cột bắt buộc; đọc chip lẫn hyperlink; tách trọng lượng (`3.67gr`, `3.72g`,
  `54.05GR`, `6.47R`, chuỗi có `GM` đứng sau số có khoảng trắng); cờ đã bán; bỏ dòng trống.
- `san-sang.view.test.ts`: tìm không dấu, lọc Loại / Chất liệu, đếm.
- `chia-se.model.test.ts`: `khoaMau` với `d.khoa`; `dungNoiDung` chép `sanSang`; mục không
  có `sanSang` giữ đúng hình dạng cũ.
- `khoaSanSang`: có mã → `rts:<mã>`; không mã → null.
- Gom nhóm Ready to ship trong `layNguonTheoMa`: gộp theo mã, món không mã không bao giờ vào
  nhóm, hợp ảnh bỏ trùng, bỏ món đã bán.
- Màn danh sách: dòng không mã không có ô tích và có dòng chữ "Thiếu mã".
- `thongSo`: thẻ một món, thẻ nhiều món cùng chất liệu, khác chất liệu, tắt công tắc size và
  trọng lượng.
- `tests/app/dong-bo-route.test.ts`: tuyến `san-sang` — 503 / 401 / 400 / 422, nhận 0 món,
  chỉ ghi khi bảng đổi.
- `thieu-thu-muc` và `thieu-anh`: có và không có `bang-san-sang.json`; món đã bán không vào
  hàng đợi.
- `tests/google-apps-script/dong-bo-gs.test.ts`: `dongBoBang` đẩy thêm tab Ready to ship; lỗi
  phần đó không làm hỏng lượt chính; đè tên tab bằng `TAB_SAN_SANG`.

Chạy `npm run typecheck`, `npm test`, `npm run lint` trước khi gửi bản thay đổi.

### 9. Thứ tự đưa lên và kiểm tra thật

1. Đưa web lên trước. Mục READY TO SHIP lúc này báo "Chưa đồng bộ" — không ảnh hưởng gì
   tới phần đang chạy.
2. Anh dán `DongBo.gs` mới vào script.google.com, Save.
3. Kiểm: nhật ký Vercel có lượt gọi `/api/dong-bo/san-sang` mỗi phút; tệp
   `dong-bo/bang-san-sang.json` có trong Storage; màn READY TO SHIP hiện 206 món, D10134
   hiện hai dòng với dòng sau ghi "Cùng mã"; 11 món không mã ghi "Thiếu mã", không có ô tích.
4. Thử trọn vòng: chọn một mã nhiều món (D10134), một mã khác chất liệu (C10003), một mã
   chỉ có một món (vd P11214) và một mẫu tab Catalogue-OL → tạo catalogue → mở link khách, xem dòng
   "Có sẵn" và các dòng món. Mở lại một catalogue cũ xem không đổi.
5. Cập nhật `docs/dong-bo-apps-script.md` và `docs/BAN-GIAO.md`.

## Ngoài phạm vi lần này

- Ngăn chi tiết khi bấm vào một món Ready to ship.
- Báo "đã bán" trên catalogue đã gửi khách.
- Đọc cột Tình trạng, Ngày up IG, ô GG Photo.
- Mượn ảnh của mẫu cùng mã bên tab Catalogue-OL (hôm nay chỉ trùng 1 mã).
