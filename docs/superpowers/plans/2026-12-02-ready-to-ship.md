# Mục READY TO SHIP trên web catalogue — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm link **READY TO SHIP** cạnh TABLE / IMAGE GRID ở `/admin/catalogue-sheet`, hiện các món của tab "Catalogue - OL Ready to ship" (Apps Script tự đồng bộ mỗi phút). Sale tích món, tạo catalogue gửi khách như cũ; thẻ khách ghi "Có sẵn" và liệt kê từng món. Làm theo bản thiết kế `docs/superpowers/specs/2026-12-02-ready-to-ship-design.md`.

**Architecture:** Mapper riêng `anhXaBangSanSang` đọc tab Ready to ship (tiêu đề ở dòng 3, trọng lượng tách từ chuỗi Chi tiết). Apps Script đẩy tab đó lên tuyến mới `/api/dong-bo/san-sang`, lưu ở `dong-bo/bang-san-sang.json`; hai hàng đợi thư mục/ảnh có sẵn nhận thêm thư mục "Hình đã xử lý" của món chưa bán. Khoá chọn của món là `rts:<Mã>`. `layNguonTheoMa` gom các món cùng mã thành **một** `NguonMau` có trường `sanSang`; `thongSo()` (dùng chung cho 11 bố cục) vẽ dòng "Tình trạng: Có sẵn" và từng món.

**Tech Stack:** Next.js 16.3.3 (App Router, `next/form`), React 19, Tailwind v4, TypeScript 5, zod 4, Supabase Storage, Google Apps Script (V8), Vitest (node, `react-dom/server`), Playwright (tsx).

## Global Constraints

- Repo: `C:\Users\pit010\catalogue-quote-system`. Repo **CÔNG KHAI** (`gh repo view` → PUBLIC): stage TỪNG FILE bằng đường dẫn, không bao giờ `git add -A` / `git add .`; không đưa ID bảng tính, dữ liệu thật của tab hay ảnh chụp dữ liệu thật vào repo.
- Làm trên nhánh `feat/ready-to-ship` cắt từ `main`. Commit **chỉ khi anh đã cho phép commit** lúc bắt đầu thực thi; push và gộp vào `main` chỉ ở Task 11 khi anh nói "push", bằng tài khoản quocviet-IT.
- Commit message tiếng Việt có dấu, viết bằng Write ra tệp UTF-8 `$S\commit-msg.txt` (Read trước nếu tệp đã có, rồi ghi đè), `git commit -F "$S\commit-msg.txt"`; dòng cuối `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (repo catalogue mọi commit có trailer).
- `$S` = `C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad` (thư mục tạm của phiên). Biến shell **không** giữ giữa các lần gọi lệnh: lệnh PowerShell nào dùng `$S` thì tự đặt `$S = "…"` ở đầu lệnh (các lệnh trong kế hoạch đã viết sẵn); lệnh commit dùng đường dẫn đầy đủ.
- Chú thích trong code viết KHÔNG DẤU (lối cả repo); tài liệu và chữ hiện trên giao diện có dấu. Mọi chữ hiện trên giao diện nằm trong `src/messages/vi.ts` và `src/messages/en.ts` (cùng bộ khoá — thiếu một khoá là không build được).
- Chỉ `src/lib/env.ts` đọc `process.env`; chỉ `src/modules/media/storage.ts` gọi Supabase Storage (module khác dùng `ghiTep` / `taiVe`).
- AGENTS.md: trước khi viết mã Next.js, đọc hướng dẫn tương ứng trong `node_modules/next/dist/docs/` (Task 9 ghi rõ tệp nào).
- Ranh giới riêng tư: SKU, chuỗi Chi tiết sản phẩm, Ổ chủ, link Drive **không bao giờ** vào `MucCatalogue`. Mỗi món tới khách đúng ba trường `chatLieu`, `size`, `trongLuong` (kiểu `MonSanSang`), chép từng trường, không spread.
- Ảnh tới khách **chỉ** từ thư mục cột "Hình đã xử lý". Thư mục ảnh thô (cột "Link folder/drive lưu trữ hình ảnh/clip") không bao giờ vào hàng đợi đồng bộ ảnh; sale chỉ mở nó trên Drive.
- Khoá: `khoaSanSang(d) = d.ma ? "rts:" + d.ma : null`; nhận diện bằng `khoa.startsWith("rts:")`. Món không có Mã: hiện trong danh sách, không ô tích, ghi "Thiếu mã — điền cột Mã để gửi khách".
- Món có chữ ở ô Sold (trừ `FALSE` của ô tích): ẩn khỏi danh sách, không vào hàng đợi ảnh, không vào catalogue mới. Catalogue đã gửi giữ nguyên.
- Trọng lượng: số đầu tiên đứng liền trước `gr`/`g` (không phân biệt hoa thường), ngay sau không phải chữ cái, dấu chấm hoặc phẩy thập phân; không trừ kim cương; không đoán.
- Tên tab mặc định trong script: `'Catalogue - OL Ready to ship'`; Script Property `TAB_SAN_SANG` chỉ để đè khi tab đổi tên. Lỗi phần Ready to ship chỉ ghi nhật ký, không bao giờ làm hỏng lượt đồng bộ tab Catalogue-OL.
- Khoá Storage đúng từng chữ: `dong-bo/bang-san-sang.json`, `dong-bo/trang-thai-san-sang.json`.
- `NoiDungCatalogue.phienBan` giữ `1`; catalogue cũ không có `sanSang` phải hiển thị y như trước.
- Test: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run [đường dẫn]` chạy từ gốc repo. **Không cắt output** (không `tail`, không `head`); đọc dòng `Test Files` và `Tests`. Test component đặt tên `*.test.ts` (vitest chỉ nhận `.test.ts`), dùng `createElement` + `renderToStaticMarkup`, và `vi.mock("@/messages/dung-chu")` khi cây có `AnhTai` / `OTich` (module thật kéo theo server action).
- `npx tsc --noEmit` phải sạch. `npx eslint` phải 0 errors (có sẵn 11 cảnh báo cũ ở `products.service.ts`, `tests/lib/env.test.ts`).
- Fixture test là dữ liệu **giả** có hình dạng thật (repo công khai). Dữ liệu thật chỉ nằm trong `$S`.
- Máy chủ cục bộ cổng **3110** (cổng 3100 có lúc bị app PC49 chiếm — trả 200 nhầm app) dùng chung DB và Storage production: chỉ đọc, trừ tài khoản tạm và catalogue tạm của script kiểm tra — xoá trong `finally`, có hẹn giờ. Trước khi khởi động phải kiểm cổng còn trống; kiểm sẵn sàng bằng NỘI DUNG trang (`HUNG PHAT USA` trên `/login`), không chỉ mã 200. Script tạm tên `scripts/tmp-*.mts` (đã có trong `.gitignore`), không commit.
- Lệnh dài (build, E2E) chạy tiền cảnh với timeout dài.

## Cấu trúc tệp

| Tệp | Việc |
|---|---|
| `src/modules/sheet/san-sang.mapper.ts` (mới) | Kiểu `DongSanSang`, `anhXaBangSanSang`, `tachTrongLuong`, `khoaSanSang`, `laKhoaSanSang`, `ganAnhSanSang` — thuần |
| `src/modules/sheet/san-sang.view.ts` (mới) | Lọc, tìm, đếm, dòng lặp mã, URL của màn READY TO SHIP — thuần |
| `src/modules/sheet/catalogue.mapper.ts` | Export `chu`, `lienKet`; thêm `MonSanSang`, `DongCatalogue.khoa?`, `DongCatalogue.sanSang?` |
| `src/modules/sheet/dong-bo.khoa.ts` | Ba hằng mới: `KHOA_BANG_SAN_SANG`, `KHOA_TRANG_THAI_SAN_SANG`, `NGUON_BANG_SAN_SANG_DONG_BO` |
| `src/modules/sheet/dong-bo.ts` | Ghi/đọc bảng + trạng thái Ready to ship; `docMonSanSangConHang` |
| `src/app/api/dong-bo/san-sang/route.ts` (mới) | Tuyến nhận tab Ready to ship |
| `src/app/api/dong-bo/thieu-thu-muc/route.ts`, `thieu-anh/route.ts` | Cộng món Ready to ship chưa bán vào hàng đợi |
| `google-apps-script/DongBo.gs` | Đọc và đẩy tab thứ hai |
| `src/lib/env.ts`, `.env.example` | Biến tuỳ chọn `CATALOGUE_TEP_SAN_SANG` |
| `src/modules/sheet/catalogue.service.ts` | `layDanhSachSanSang()` + kiểu `DanhSachSanSang` |
| `src/modules/catalogue-share/san-sang.model.ts` (mới) | `nhomSanSang`, `dungNguonSanSang` — gom món cùng mã thành một `NguonMau` |
| `src/modules/catalogue-share/chia-se.model.ts` | `MucCatalogue.sanSang?`, `khoaMau` đọc `d.khoa`, chép `sanSang` |
| `src/modules/catalogue-share/chia-se.service.ts` | `layNguonTheoMa` tách khoá `rts:` |
| `src/app/catalogue/tao/xem-truoc.tsx`, `tao-catalogue.tsx` | Xem trước chép `sanSang`; tóm tắt "Có sẵn · N món" |
| `src/app/catalogue/[slug]/bo-cuc-chung.tsx` | `thongSo()` vẽ dòng Ready to ship |
| `src/app/admin/catalogue-sheet/bang-san-sang.tsx` (mới) | Bảng món |
| `src/app/admin/catalogue-sheet/bo-loc-san-sang.tsx` (mới) | Bộ lọc gọn (`next/form`) |
| `src/app/admin/catalogue-sheet/san-sang.tsx` (mới) | Ghép màn READY TO SHIP |
| `src/app/admin/catalogue-sheet/chon-mau.tsx` | `OTich` nhận thêm `nhan?` |
| `src/app/admin/catalogue-sheet/page.tsx` | Kiểu xem thứ ba, thanh chọn kiểu xem dùng chung |
| `src/messages/vi.ts`, `src/messages/en.ts` | Mục `san_sang` + `catalogue_sheet.xem_san_sang` |
| `docs/dong-bo-apps-script.md`, `docs/BAN-GIAO.md` | Tài liệu vận hành |
| `tests/modules/sheet/fixtures/bang-san-sang.ts` (mới) | Bảng giả hình dạng tab thật |
| Test mới | `san-sang.mapper`, `san-sang.service`, `san-sang.view`, `catalogue-share/san-sang.model`, `catalogue-share/lay-nguon-theo-ma`, `app/thong-so-san-sang`, `app/xem-truoc-san-sang`, `app/bang-san-sang` |
| Test sửa | `tests/app/dong-bo-route.test.ts`, `tests/google-apps-script/dong-bo-gs.test.ts` |

## So với bản thiết kế — các điểm làm rõ thêm

- `layDanhSachSanSang()` trả thêm `coTep`, để phân biệt "chưa đồng bộ" (chưa dán script) với "đã bán hết".
- `CATALOGUE_TEP_SAN_SANG`, khi được khai, thắng bản trên Storage: soát trên máy bằng tệp mẫu được cả khi bảng chính đang đọc bản đồng bộ. Trên Vercel không khai biến này.
- Ảnh đại diện gán bằng hàm riêng `ganAnhSanSang`, cùng quy tắc với `ganAnhDaiDien` (kiểu dòng khác nên không dùng chung được).
- Dòng lặp mã ghi đúng chữ "Cùng mã" bằng thẻ riêng (thành phần `DauCungMau` có sẵn ghi "Cùng mẫu").
- Ô Sold ghi `FALSE` (ô tích chưa tích) được coi là còn hàng, phòng khi sheet đổi cột Sold sang ô tích.
- Bản Xem trước ở màn tạo catalogue chép `sanSang`, và tóm tắt mỗi mục ghi "Có sẵn · N món". Thiếu hai chỗ này thì xem trước hiện khác trang khách.
- Bản thiết kế đã bỏ ID bảng tính và gid của tab (repo công khai); nội dung quyết định không đổi.
- Không làm trong kế hoạch này: bài Hướng dẫn cho READY TO SHIP và chụp lại ảnh hướng dẫn (ảnh cũ chưa có link thứ ba).

---

### Task 0: Nhánh, kiểm tài liệu sạch, commit tài liệu

**Files:**
- Commit: bản thiết kế `docs/superpowers/specs/2026-12-02-ready-to-ship-design.md` + kế hoạch này

**Interfaces:** không có.

- [ ] **Step 1: Cắt nhánh**

```bash
cd /c/Users/pit010/catalogue-quote-system && git status --short && git switch -c feat/ready-to-ship main
```

Expected: `git status` chỉ có hai tệp tài liệu chưa theo dõi (bản thiết kế, kế hoạch); `Switched to a new branch 'feat/ready-to-ship'`.

- [ ] **Step 2: Kiểm không có ID bảng tính trong hai tệp sắp commit (repo công khai)**

ID bảng tính và gid của tab đã được bỏ khỏi bản thiết kế lúc lập kế hoạch. Kiểm lại không còn chuỗi nào giống ID Google (ID bảng tính có hơn 30 chữ-số liền nhau) và không còn gid:

```bash
cd /c/Users/pit010/catalogue-quote-system && grep -nE "[A-Za-z0-9]{30,}|\(gid" docs/superpowers/specs/2026-12-02-ready-to-ship-design.md; grep -nE "[A-Za-z0-9]{30,}" docs/superpowers/plans/2026-12-02-ready-to-ship.md
```

Expected: không in dòng nào.

- [ ] **Step 3: Commit tài liệu**

Ghi `$S\commit-msg.txt`:

```text
docs(ready to ship): bản thiết kế và kế hoạch mục READY TO SHIP

Thêm mục READY TO SHIP cạnh TABLE / IMAGE GRID: món có sẵn của tab
"Catalogue - OL Ready to ship", đồng bộ bằng Apps Script như tab
Catalogue-OL, tạo catalogue gửi khách như cũ.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add docs/superpowers/specs/2026-12-02-ready-to-ship-design.md docs/superpowers/plans/2026-12-02-ready-to-ship.md && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 1: Đọc tab Ready to ship — `san-sang.mapper.ts`

**Files:**
- Modify: `src/modules/sheet/catalogue.mapper.ts:172` và `:184` (export `chu`, `lienKet`)
- Create: `src/modules/sheet/san-sang.mapper.ts`
- Create: `tests/modules/sheet/fixtures/bang-san-sang.ts`
- Test: `tests/modules/sheet/san-sang.mapper.test.ts`

**Interfaces:**
- Consumes: `OTho`, `LoiThieuCot`, `chuanHoaTieuDe`, `tachIdThuMuc` từ `catalogue.mapper.ts` (có sẵn); `chu`, `lienKet` (export ở task này).
- Produces:
  - `type DongSanSang = { dongSheet: number; sku: string | null; ma: string | null; chiTiet: string | null; loai: string | null; chatLieu: string | null; size: string | null; oChu: string | null; trongLuong: number | null; urlThuMucTho: string | null; urlThuMuc: string | null; idThuMuc: string | null; daBan: boolean; anhDaiDien?: string | null; soAnh?: number }`
  - `anhXaBangSanSang(hang: OTho[][]): DongSanSang[]` — ném `LoiThieuCot`
  - `tachTrongLuong(chiTiet: string | null): number | null`
  - `TIEN_TO_KHOA_SAN_SANG = "rts:"`, `khoaSanSang(d: Pick<DongSanSang, "ma">): string | null`, `laKhoaSanSang(khoa: string): boolean`
  - `ganAnhSanSang(ds, banDo: Record<string, { fileId: string }[]>): DongSanSang[]`
  - Fixture `bangSanSang: OTho[][]` và hằng `TM_XU_LY_A`, `TM_XU_LY_B`, `TM_XU_LY_DA_BAN`, `TM_THO_A`

- [ ] **Step 1: Viết fixture**

Tạo `tests/modules/sheet/fixtures/bang-san-sang.ts`:

```ts
import type { OTho } from "@/modules/sheet/catalogue.mapper";

const o = (v: string): OTho => ({ formattedValue: v });
const rong: OTho = {};
const lien = (v: string, url: string): OTho => ({ formattedValue: v, hyperlink: url });
/** Chip Drive: lien ket nam o chipRuns, KHONG o hyperlink. */
const chip = (ten: string, url: string): OTho => ({
  formattedValue: ten,
  chipRuns: [{ chip: { richLinkProperties: { uri: url, mimeType: "application/vnd.google-apps.folder" } } }],
});
const thuMuc = (id: string) => `https://drive.google.com/drive/folders/${id}`;

/** Thu muc "Hinh da xu ly" — ID gia. */
export const TM_XU_LY_A = "1RtsXuLyA0000000000000000000";
export const TM_XU_LY_B = "1RtsXuLyB0000000000000000000";
export const TM_XU_LY_DA_BAN = "1RtsDaBan0000000000000000000";
/** Thu muc anh THO (cot Link folder) — ID gia. */
export const TM_THO_A = "1RtsTho0A0000000000000000000";

/**
 * Hinh dang tab "Catalogue - OL Ready to ship" ngay 02/12/2026: dong 1 la tieu de lon,
 * dong 2 co o "GG Photo:", dong 3 moi la tieu de cot. Gia tri la GIA (repo cong khai),
 * hinh dang la that: ma trung nhieu mon, chip lan hyperlink, chu GR hoa, go thieu chu g.
 *
 * Cot (0-based): 0 STT, 1 SKU, 2 Ma, 3 Hinh anh, 4 Chi tiet san pham, 5 Loai,
 * 6 Chat Lieu, 7 Size, 8 O chu, 9 Link folder, 10 Hinh da xu ly, 11 Ngay up IG,
 * 12 Tinh trang, 13 Sold.
 */
export const bangSanSang: OTho[][] = [
  [rong, o("READY TO SHIP")],
  [rong, rong, rong, o("GG Photo:")],
  [o("STT"), o("SKU"), o("Mã"), o("Hình ảnh"), o("Chi tiết sản phẩm"), o("Loại"), o("Chất Liệu"),
   o("Size"), o("Ổ chủ"), o("Link folder/drive lưu trữ hình ảnh/clip"), o("Hình đã xử lý"),
   o("Ngày up IG"), o("Tình trạng"), o("Sold")],
  // dong 4 — D90001 mon 1/2; anh tho bang CHIP, anh xu ly bang HYPERLINK
  [o("1"), o("900001"), o("D90001"), rong, o("DIARI:WHT 1RD/0.009ct 3.67gr D90001 Size 4.75"),
   o("Ring"), o("18KW"), o("4.75"), rong, chip("tho", thuMuc(TM_THO_A)),
   lien("xu ly", thuMuc(TM_XU_LY_A)), rong, rong, rong],
  // dong 5 — D90001 mon 2/2; "g" thay vi "gr"; chua co thu muc nao
  [o("2"), o("900002"), o("D90001"), rong, o("DIARI:WHT 1RD/0.010ct 3.72g D90001 Size 5"),
   o("Ring"), o("18KW"), o("5"), rong, rong, rong, rong, rong, rong],
  // dong 6 — C90003 mon 1/2, vang vang; chu GR hoa; anh xu ly bang CHIP
  [o("3"), o("900003"), o("C90003"), rong, o("18KY CHAIN 54.05GR C90003"),
   o("Chain"), o("18KY"), o("18inch"), rong, rong, chip("xu ly", thuMuc(TM_XU_LY_B)),
   rong, rong, rong],
  // dong 7 — C90003 mon 2/2, vang trang; go thieu chu g ("6.47R") -> khong co trong luong
  [o("4"), o("900004"), o("C90003"), rong, o("18KW CHAIN 6.47R C90003"),
   o("Chain"), o("18KW"), o("20inch"), rong, rong, rong, rong, rong, rong],
  // dong 8 — DA BAN (o Sold co chu)
  [o("5"), o("900005"), o("P90005"), rong, o("PENDANT 2.10gr P90005"),
   o("Pendant"), o("14KY"), rong, rong, rong, lien("xu ly", thuMuc(TM_XU_LY_DA_BAN)),
   rong, rong, o("Sold 01/12")],
  // dong 9 — KHONG CO MA
  [o("6"), o("900006"), rong, rong, o("EARRING 1.5gr"),
   o("Earring"), o("14KW"), rong, o("RD 3mm"), rong, rong, rong, rong, rong],
  // dong 10 — dong trong con so STT va dinh dang
  [o("7"), rong, rong, rong, rong, rong, rong, rong, rong, rong, rong, rong, rong, rong],
];
```

- [ ] **Step 2: Viết test (thất bại)**

Tạo `tests/modules/sheet/san-sang.mapper.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { LoiThieuCot, type OTho } from "@/modules/sheet/catalogue.mapper";
import {
  anhXaBangSanSang, ganAnhSanSang, khoaSanSang, laKhoaSanSang, tachTrongLuong,
} from "@/modules/sheet/san-sang.mapper";
import { TM_THO_A, TM_XU_LY_A, TM_XU_LY_B, bangSanSang } from "./fixtures/bang-san-sang";

const thuMuc = (id: string) => `https://drive.google.com/drive/folders/${id}`;
const COT_SOLD = 13;

describe("tachTrongLuong", () => {
  it("lay so dung LIEN truoc gr hoac g, khong phan biet hoa thuong", () => {
    expect(tachTrongLuong("DIARI:WHT 1RD/0.009ct 3.67gr D10134 Size 4.75")).toBe(3.67);
    expect(tachTrongLuong("3.72g D10134")).toBe(3.72);
    expect(tachTrongLuong("18KY CHAIN 54.05GR")).toBe(54.05);
    expect(tachTrongLuong("RING 2gr")).toBe(2);
  });

  it("nhan dau phay thap phan", () => {
    expect(tachTrongLuong("3,67gr")).toBe(3.67);
  });

  it("khong doan: go thieu chu g, co khoang trang, hay chu cai theo sau", () => {
    expect(tachTrongLuong("18KW CHAIN 6.47R")).toBeNull();
    expect(tachTrongLuong("PENDANT 5.20 GM")).toBeNull();
    expect(tachTrongLuong("3.5gram")).toBeNull();
    expect(tachTrongLuong(null)).toBeNull();
  });
});

describe("anhXaBangSanSang", () => {
  const ds = anhXaBangSanSang(bangSanSang);

  it("tim tieu de o dong 3, doc moi dong co du lieu, bo dong trong", () => {
    expect(ds.map((d) => d.dongSheet)).toEqual([4, 5, 6, 7, 8, 9]);
  });

  it("doc dung mot dong day du", () => {
    expect(ds[0]).toEqual({
      dongSheet: 4,
      sku: "900001",
      ma: "D90001",
      chiTiet: "DIARI:WHT 1RD/0.009ct 3.67gr D90001 Size 4.75",
      loai: "Ring",
      chatLieu: "18KW",
      size: "4.75",
      oChu: null,
      trongLuong: 3.67,
      urlThuMucTho: thuMuc(TM_THO_A),
      urlThuMuc: thuMuc(TM_XU_LY_A),
      idThuMuc: TM_XU_LY_A,
      daBan: false,
    });
  });

  it("doc lien ket thu muc ca kieu chip Drive lan hyperlink", () => {
    expect(ds[0].urlThuMucTho).toBe(thuMuc(TM_THO_A));
    expect(ds[2].idThuMuc).toBe(TM_XU_LY_B);
  });

  it("trong luong tung mon theo dung quy tac", () => {
    expect(ds.map((d) => d.trongLuong)).toEqual([3.67, 3.72, 54.05, null, 2.1, 1.5]);
  });

  it("o Sold co chu la da ban", () => {
    expect(ds.filter((d) => d.daBan).map((d) => d.sku)).toEqual(["900005"]);
  });

  it("o Sold la o tich: FALSE la con hang, TRUE la da ban", () => {
    const tich = (gt: string): OTho[][] =>
      bangSanSang.map((h, i) => (i === 3 ? h.map((x, c) => (c === COT_SOLD ? { formattedValue: gt } : x)) : h));
    expect(anhXaBangSanSang(tich("FALSE"))[0].daBan).toBe(false);
    expect(anhXaBangSanSang(tich("TRUE"))[0].daBan).toBe(true);
  });

  it("mon khong co ma van duoc doc, ma = null", () => {
    expect(ds[5]).toMatchObject({ sku: "900006", ma: null, oChu: "RD 3mm", trongLuong: 1.5 });
  });

  it("van doc dung khi sheet chen them dong tren cung", () => {
    const chen = anhXaBangSanSang([[{ formattedValue: "dong moi" }], ...bangSanSang]);
    expect(chen.map((d) => d.dongSheet)).toEqual([5, 6, 7, 8, 9, 10]);
    expect(chen[0].ma).toBe("D90001");
  });

  it("nhan tieu de dang to hop NFD", () => {
    const nfd = bangSanSang.map((h, i) =>
      i === 2 ? h.map((x) => ({ ...x, formattedValue: x.formattedValue?.normalize("NFD") })) : h);
    expect(anhXaBangSanSang(nfd)).toHaveLength(6);
  });

  it("nem LoiThieuCot ghi ro cot nao khi thieu cot bat buoc", () => {
    const boCot = bangSanSang.map((h, i) =>
      i === 2 ? h.map((x) => (x.formattedValue === "Hình đã xử lý" ? {} : x)) : h);
    expect(() => anhXaBangSanSang(boCot)).toThrow(LoiThieuCot);
    expect(() => anhXaBangSanSang(boCot)).toThrow(/Hình đã xử lý/);
  });

  it("nem LoiThieuCot khi 5 dong dau khong co dong tieu de nao (doc nham tab)", () => {
    expect(() => anhXaBangSanSang([])).toThrow(LoiThieuCot);
    const lech: OTho[][] = Array.from({ length: 6 }, () => [{ formattedValue: "x" }]);
    expect(() => anhXaBangSanSang([...lech, ...bangSanSang.slice(2)])).toThrow(LoiThieuCot);
  });
});

describe("khoaSanSang", () => {
  it("co ma thi khoa la rts:<ma>; khong ma thi khong co khoa", () => {
    expect(khoaSanSang({ ma: "D90001" })).toBe("rts:D90001");
    expect(khoaSanSang({ ma: null })).toBeNull();
  });

  it("khoa Ready to ship khong bao gio trung khoa tab Catalogue-OL", () => {
    expect(laKhoaSanSang("rts:C10086")).toBe(true);
    expect(laKhoaSanSang("C10086")).toBe(false);
    expect(laKhoaSanSang("dong-12")).toBe(false);
  });
});

describe("ganAnhSanSang", () => {
  it("anh dai dien la tam dau thu muc Hinh da xu ly; khong co thi null va 0", () => {
    const ds = ganAnhSanSang(anhXaBangSanSang(bangSanSang), {
      [TM_XU_LY_A]: [{ fileId: "a1" }, { fileId: "a2" }],
    });
    expect(ds[0]).toMatchObject({ anhDaiDien: "a1", soAnh: 2 });
    expect(ds[1]).toMatchObject({ anhDaiDien: null, soAnh: 0 }); // khong co thu muc
    expect(ds[2]).toMatchObject({ anhDaiDien: null, soAnh: 0 }); // thu muc chua liet ke
  });
});
```

- [ ] **Step 3: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.mapper.test.ts`
Expected: FAIL — `Failed to resolve import "@/modules/sheet/san-sang.mapper"`.

- [ ] **Step 4: Export `chu` và `lienKet`**

Trong `src/modules/sheet/catalogue.mapper.ts`, sửa hai dòng khai báo (thân hàm giữ nguyên):

```ts
function chu(o: OTho | undefined): string | null {
```

thành

```ts
export function chu(o: OTho | undefined): string | null {
```

và

```ts
function lienKet(o: OTho | undefined): string | null {
```

thành

```ts
export function lienKet(o: OTho | undefined): string | null {
```

- [ ] **Step 5: Viết mapper**

Tạo `src/modules/sheet/san-sang.mapper.ts`:

```ts
import {
  LoiThieuCot,
  chu,
  chuanHoaTieuDe,
  lienKet,
  tachIdThuMuc,
  type OTho,
} from "./catalogue.mapper";

/**
 * Doc tab "Catalogue - OL Ready to ship" (them 02/12/2026). Ham THUAN — test duoc.
 *
 * Tab nay khac tab Catalogue-OL o ba cho, va ca ba la ly do co mapper rieng:
 *  - moi dong la mot MON HANG THAT (mot SKU), nhieu mon co the chung mot ma;
 *  - tieu de cot nam o dong 3 chu khong o dong 2, va sheet hay chen dong tren cung;
 *  - khong co cot trong luong: trong luong nam trong chuoi Chi tiet san pham.
 *
 * Thiet ke: docs/superpowers/specs/2026-12-02-ready-to-ship-design.md
 */

export type DongSanSang = {
  /** So dong 1-based tren sheet. */
  dongSheet: number;
  sku: string | null;
  /** Cot "Ma" — goc cua khoa chon, xem khoaSanSang. */
  ma: string | null;
  /** Chuoi ky thuat noi bo. KHONG BAO GIO duoc toi tay khach. */
  chiTiet: string | null;
  loai: string | null;
  chatLieu: string | null;
  /** Dung nhu o Size — khong lui ve "Size ..." trong chuoi chi tiet. */
  size: string | null;
  oChu: string | null;
  /** Gram, tach tu chiTiet theo tachTrongLuong. */
  trongLuong: number | null;
  /** Cot "Link folder/drive luu tru hinh anh/clip": anh THO, chi sale mo tren Drive. */
  urlThuMucTho: string | null;
  /** Cot "Hinh da xu ly": nguon anh DUY NHAT duoc phep toi tay khach. */
  urlThuMuc: string | null;
  idThuMuc: string | null;
  daBan: boolean;
  /** Gan sau boi ganAnhSanSang. undefined = chua gan; null = thu muc khong co anh. */
  anhDaiDien?: string | null;
  soAnh?: number;
};

/** Moi khoa Ready to ship bat dau bang tien to nay. */
export const TIEN_TO_KHOA_SAN_SANG = "rts:";

/**
 * Khoa chon cua mot mon: "rts:" + cot Ma.
 *
 * Mon KHONG co ma thi KHONG co khoa — khong tich duoc, khong vao gio, khong vao
 * catalogue (anh chot 02/12/2026): trang khach lay ma lam tieu de the, thieu ma thi
 * khach thay "— Chua co ma mau —".
 *
 * Tien to tach han khoa hai tab: khoa tab Catalogue-OL la MA MAU hoac "dong-<n>",
 * khong bao gio co dau hai cham — ke ca ma C10086 co mat o ca hai tab.
 */
export function khoaSanSang(d: Pick<DongSanSang, "ma">): string | null {
  return d.ma ? `${TIEN_TO_KHOA_SAN_SANG}${d.ma}` : null;
}

export function laKhoaSanSang(khoa: string): boolean {
  return khoa.startsWith(TIEN_TO_KHOA_SAN_SANG);
}

/**
 * Trong luong: so DAU TIEN dung LIEN truoc "gr" hoac "g" (khong phan biet hoa
 * thuong), ngay sau khong phai chu cai; dau cham hay dau phay thap phan.
 *
 * "3.67gr" -> 3.67; "3.72g" -> 3.72; "54.05GR" -> 54.05; "6.47R" (go thieu chu g)
 * -> null. KHONG doan: khach thay dung con so sheet ghi, hoac khong thay gi. Khong
 * tru phan kim cuong (anh chot 02/12/2026) — khac tinhTlVangSuyRa cua tab chinh.
 */
const TRONG_LUONG = /(\d+(?:[.,]\d+)?)(?:gr|g)(?![a-z])/i;

export function tachTrongLuong(chiTiet: string | null): number | null {
  if (!chiTiet) return null;
  const m = TRONG_LUONG.exec(chiTiet);
  if (!m) return null;
  const so = Number(m[1].replace(",", "."));
  return Number.isFinite(so) ? so : null;
}

type DinhNghiaCot = {
  ten: string;
  batBuoc: boolean;
  nhan: readonly string[];
  /** Khop moi tieu de BAT DAU bang chuoi nay — cho tieu de dai, hay bi sua chu. */
  tienTo?: string;
};

const COT = {
  sku:       { ten: "SKU",               batBuoc: true,  nhan: ["sku"] },
  ma:        { ten: "Mã",                batBuoc: true,  nhan: ["mã"] },
  chiTiet:   { ten: "Chi tiết sản phẩm", batBuoc: true,  nhan: ["chi tiết sản phẩm"] },
  loai:      { ten: "Loại",              batBuoc: true,  nhan: ["loại"] },
  chatLieu:  { ten: "Chất liệu",         batBuoc: true,  nhan: ["chất liệu"] },
  // Bat buoc: mat cot nay la ca tab mat anh ma khong ai hay.
  thuMuc:    { ten: "Hình đã xử lý",     batBuoc: true,  nhan: ["hình đã xử lý"] },
  size:      { ten: "Size",              batBuoc: false, nhan: ["size"] },
  oChu:      { ten: "Ổ chủ",             batBuoc: false, nhan: ["ổ chủ"] },
  thuMucTho: { ten: "Link folder",       batBuoc: false, nhan: [], tienTo: "link folder" },
  sold:      { ten: "Sold",              batBuoc: false, nhan: ["sold"] },
} satisfies Record<string, DinhNghiaCot>;

type TenTruong = keyof typeof COT;

/** Quet tieu de trong 5 dong dau: sheet chen them dong tren cung van doc dung. */
const SO_DONG_TIM_TIEU_DE = 5;

function chuanHoaDong(h: OTho[] | undefined): string[] {
  return (h ?? []).map((o) => chuanHoaTieuDe(o?.formattedValue ?? ""));
}

function khop(t: string, cot: DinhNghiaCot): boolean {
  return cot.nhan.includes(t) || (cot.tienTo !== undefined && t.startsWith(cot.tienTo));
}

export function anhXaBangSanSang(hang: OTho[][]): DongSanSang[] {
  let iTieuDe = -1;
  for (let i = 0; i < Math.min(SO_DONG_TIM_TIEU_DE, hang.length); i++) {
    const td = chuanHoaDong(hang[i]);
    if (td.includes("sku") && td.includes("chi tiết sản phẩm")) {
      iTieuDe = i;
      break;
    }
  }
  // Khong thay dong tieu de: doc nham tab, hay tab bi xoa trang. Bao bang ten hai cot
  // dung de nhan ra dong tieu de — tuyen nhan se tra 422 va giu ban cu.
  if (iTieuDe === -1) throw new LoiThieuCot([COT.sku.ten, COT.chiTiet.ten]);

  const tieuDe = chuanHoaDong(hang[iTieuDe]);
  const viTri = {} as Record<TenTruong, number>;
  const thieu: string[] = [];
  for (const [khoa, dn] of Object.entries(COT) as [TenTruong, DinhNghiaCot][]) {
    const i = tieuDe.findIndex((t) => khop(t, dn));
    viTri[khoa] = i;
    if (i === -1 && dn.batBuoc) thieu.push(dn.ten);
  }
  if (thieu.length > 0) throw new LoiThieuCot(thieu);

  const lay = (h: OTho[], khoa: TenTruong): OTho | undefined =>
    viTri[khoa] === -1 ? undefined : h[viTri[khoa]];

  const ds: DongSanSang[] = [];
  for (let i = iTieuDe + 1; i < hang.length; i++) {
    const h = hang[i] ?? [];
    const sku = chu(lay(h, "sku"));
    const ma = chu(lay(h, "ma"));
    const chiTiet = chu(lay(h, "chiTiet"));
    // Dong trong con dinh dang (vien, mau nen), co khi con ca so STT.
    if (sku === null && ma === null && chiTiet === null) continue;

    const urlThuMuc = lienKet(lay(h, "thuMuc"));
    // "FALSE" la o tich chua tich — neu sheet doi cot Sold sang o tich thi khong duoc
    // bien ca tab thanh "da ban".
    const sold = chu(lay(h, "sold"));
    ds.push({
      dongSheet: i + 1,
      sku,
      ma,
      chiTiet,
      loai: chu(lay(h, "loai")),
      chatLieu: chu(lay(h, "chatLieu")),
      size: chu(lay(h, "size")),
      oChu: chu(lay(h, "oChu")),
      trongLuong: tachTrongLuong(chiTiet),
      urlThuMucTho: lienKet(lay(h, "thuMucTho")),
      urlThuMuc,
      idThuMuc: tachIdThuMuc(urlThuMuc),
      daBan: sold !== null && sold.toUpperCase() !== "FALSE",
    });
  }
  return ds;
}

/**
 * Gan anh dai dien + so anh tu ban do thu muc -> anh. Cung quy tac voi ganAnhDaiDien
 * cua tab chinh (anh DAU TIEN cua thu muc "Hinh da xu ly"); viet rieng vi mon Ready to
 * ship khong co cot HINH va khong co co canh bao.
 */
export function ganAnhSanSang(
  ds: readonly DongSanSang[],
  banDo: Readonly<Record<string, readonly { fileId: string }[]>>,
): DongSanSang[] {
  return ds.map((d) => {
    const anh = d.idThuMuc ? (banDo[d.idThuMuc] ?? []) : [];
    return { ...d, anhDaiDien: anh[0]?.fileId ?? null, soAnh: anh.length };
  });
}
```

- [ ] **Step 6: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.mapper.test.ts tests/modules/sheet/catalogue.mapper.test.ts`
Expected: PASS cả hai tệp (`Test Files  2 passed`).

- [ ] **Step 7: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): đọc tab "Catalogue - OL Ready to ship"

Mapper riêng cho tab hàng có sẵn: tìm dòng tiêu đề trong 5 dòng đầu, khoá
theo cột Mã (tiền tố rts:), tách trọng lượng từ chuỗi Chi tiết đúng như sheet
ghi, đánh dấu món đã bán theo ô Sold.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add src/modules/sheet/san-sang.mapper.ts src/modules/sheet/catalogue.mapper.ts tests/modules/sheet/fixtures/bang-san-sang.ts tests/modules/sheet/san-sang.mapper.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 2: Lưu tab Ready to ship — `dong-bo.ts` + tuyến `/api/dong-bo/san-sang`

**Files:**
- Modify: `src/modules/sheet/dong-bo.khoa.ts` (thêm cuối tệp)
- Modify: `src/modules/sheet/dong-bo.ts` (import, re-export, hàm mới cuối tệp)
- Create: `src/app/api/dong-bo/san-sang/route.ts`
- Test: `tests/app/dong-bo-route.test.ts`

**Interfaces:**
- Consumes: `anhXaBangSanSang`, `DongSanSang` (Task 1).
- Produces:
  - `KHOA_BANG_SAN_SANG = "dong-bo/bang-san-sang.json"`, `KHOA_TRANG_THAI_SAN_SANG = "dong-bo/trang-thai-san-sang.json"`, `NGUON_BANG_SAN_SANG_DONG_BO = "storage:dong-bo/bang-san-sang.json"` (trong `dong-bo.khoa.ts`)
  - `type TrangThaiSanSang = { luc: string; soDong: number; bam: string }`
  - `ghiBangSanSang(hang: unknown[][]): Promise<void>`, `ghiTrangThaiSanSang(t): Promise<void>`, `docTrangThaiSanSang(): Promise<TrangThaiSanSang | null>`
  - `docMonSanSangConHang(): Promise<DongSanSang[]>` — món chưa bán trong bản chụp gần nhất; `[]` khi chưa có/hỏng; không bao giờ ném
  - `POST /api/dong-bo/san-sang` thân `{ hang: unknown[][] }` → `{ soDong: number, doiBang: boolean }`; 503 `{loi:"chua_bat"}` / 401 / 400 `{loi:"than_khong_hop_le"}` / 422 `{loi:"bang_khong_doc_duoc", chiTiet}`

- [ ] **Step 1: Viết test (thất bại)**

Trong `tests/app/dong-bo-route.test.ts`:

a) Thêm import fixture ngay dưới dòng `import { bangMau } from "../modules/sheet/fixtures/bang-mau";`:

```ts
import { bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";
```

b) Thêm dòng import tuyến ngay dưới `const anh = await import("@/app/api/dong-bo/anh/route");`:

```ts
const sanSang = await import("@/app/api/dong-bo/san-sang/route");
```

c) Trong mảng `moiCong` của `describe("cong dong bo — khoa bi mat"`, thêm phần tử cuối:

```ts
    ["san-sang", sanSang.POST],
```

d) Thêm `describe` mới ngay sau khối `describe("POST /api/dong-bo/du-lieu", ...)` (trước `describe("POST /api/dong-bo/thieu-anh"`):

```ts
describe("POST /api/dong-bo/san-sang", () => {
  it("ghi bang va moc thoi gian cua tab Ready to ship, KHONG cham tep tab Catalogue-OL", async () => {
    const res = await sanSang.POST(goi("san-sang", { hang: bangSanSang }));
    expect(res.status).toBe(200);
    // 6 dong co du lieu, tinh ca mon da ban: day la so dong cua tab.
    expect(await res.json()).toEqual({ soDong: 6, doiBang: true });
    expect(ghiTep.mock.calls.map((c) => c[0])).toEqual([
      "dong-bo/bang-san-sang.json",
      "dong-bo/trang-thai-san-sang.json",
    ]);
  });

  it("nhan tab chi con dong tieu de — ban het hang la chuyen binh thuong", async () => {
    const res = await sanSang.POST(goi("san-sang", { hang: bangSanSang.slice(0, 3) }));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { soDong: number }).soDong).toBe(0);
    expect(ghiTep.mock.calls.map((c) => c[0])).toContain("dong-bo/bang-san-sang.json");
  });

  it("bang khong doi thi khong ghi lai, nhung moc thoi gian van cap nhat", async () => {
    await sanSang.POST(goi("san-sang", { hang: bangSanSang }));
    const trangThai = ghiTep.mock.calls.find((c) => c[0] === "dong-bo/trang-thai-san-sang.json")![1];
    ghiTep.mockClear();

    taiVe.mockResolvedValue(trangThai);
    const res = await sanSang.POST(goi("san-sang", { hang: bangSanSang }));
    expect(((await res.json()) as { doiBang: boolean }).doiBang).toBe(false);
    expect(ghiTep.mock.calls.map((c) => c[0])).toEqual(["dong-bo/trang-thai-san-sang.json"]);
  });

  it("tu choi bang khong co dong tieu de (doc nham tab) va giu ban cu", async () => {
    const gianDiep = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      for (const hang of [[], [[{ formattedValue: "tab khac" }]]]) {
        const res = await sanSang.POST(goi("san-sang", { hang }));
        expect(res.status).toBe(422);
        expect(((await res.json()) as { loi: string }).loi).toBe("bang_khong_doc_duoc");
      }
      expect(ghiTep).not.toHaveBeenCalled();
    } finally {
      gianDiep.mockRestore();
    }
  });

  it("tu choi than sai hinh dang", async () => {
    expect((await sanSang.POST(goi("san-sang", {}))).status).toBe(400);
    expect((await sanSang.POST(goi("san-sang", { hang: "khong phai mang" }))).status).toBe(400);
    expect((await sanSang.POST(goi("san-sang", { hang: [{ a: 1 }] }))).status).toBe(400);
    expect(ghiTep).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/dong-bo-route.test.ts`
Expected: FAIL — `Failed to resolve import "@/app/api/dong-bo/san-sang/route"`.

- [ ] **Step 3: Thêm khoá Storage**

Thêm vào cuối `src/modules/sheet/dong-bo.khoa.ts`:

```ts
/**
 * Bang tho cua tab "Catalogue - OL Ready to ship" (02/12/2026), dung hinh dang ma
 * anhXaBangSanSang() doi. Tep RIENG, khong gop vao bang.json: hai tab co hai bo cot
 * va hai nhip doi khac nhau, va tab phu hong thi tab chinh khong duoc hong theo.
 */
export const KHOA_BANG_SAN_SANG = "dong-bo/bang-san-sang.json";
/** Moc lan day tab Ready to ship gan nhat, kem van tay de chi ghi khi bang doi. */
export const KHOA_TRANG_THAI_SAN_SANG = "dong-bo/trang-thai-san-sang.json";
/** Nguon cua layDanhSachSanSang() khi du lieu chinh den tu duong dong bo. */
export const NGUON_BANG_SAN_SANG_DONG_BO = `storage:${KHOA_BANG_SAN_SANG}`;
```

- [ ] **Step 4: Thêm hàm ghi/đọc vào `dong-bo.ts`**

a) Thay khối import đầu tệp:

```ts
import {
  KHOA_ANH_THU_MUC,
  KHOA_BANG,
  KHOA_LUC_THU_MUC,
  KHOA_THU_MUC_DA_XOA,
  KHOA_THU_MUC_HONG,
  KHOA_TRANG_THAI,
} from "./dong-bo.khoa";
import { mocSauKhiGop, tronBanDo } from "./thu-muc-can-liet-ke";
```

bằng:

```ts
import type { OTho } from "./catalogue.mapper";
import {
  KHOA_ANH_THU_MUC,
  KHOA_BANG,
  KHOA_BANG_SAN_SANG,
  KHOA_LUC_THU_MUC,
  KHOA_THU_MUC_DA_XOA,
  KHOA_THU_MUC_HONG,
  KHOA_TRANG_THAI,
  KHOA_TRANG_THAI_SAN_SANG,
} from "./dong-bo.khoa";
import { anhXaBangSanSang, type DongSanSang } from "./san-sang.mapper";
import { mocSauKhiGop, tronBanDo } from "./thu-muc-can-liet-ke";
```

b) Thay khối re-export:

```ts
export {
  KHOA_ANH_THU_MUC,
  KHOA_BANG,
  KHOA_LUC_THU_MUC,
  KHOA_THU_MUC_DA_XOA,
  KHOA_THU_MUC_HONG,
  KHOA_TRANG_THAI,
} from "./dong-bo.khoa";
```

bằng:

```ts
export {
  KHOA_ANH_THU_MUC,
  KHOA_BANG,
  KHOA_BANG_SAN_SANG,
  KHOA_LUC_THU_MUC,
  KHOA_THU_MUC_DA_XOA,
  KHOA_THU_MUC_HONG,
  KHOA_TRANG_THAI,
  KHOA_TRANG_THAI_SAN_SANG,
} from "./dong-bo.khoa";
```

c) Thêm vào cuối tệp:

```ts
// ---------------------------------------------------------------------------
// Tab "Catalogue - OL Ready to ship" (02/12/2026)
// ---------------------------------------------------------------------------

export type TrangThaiSanSang = {
  luc: string;
  /** So dong mon tren tab, tinh ca mon da ban. */
  soDong: number;
  /** Van tay sha256 cua bang tho — de chi ghi khi bang doi. */
  bam: string;
};

export async function ghiBangSanSang(hang: unknown[][]): Promise<void> {
  await ghiTep(KHOA_BANG_SAN_SANG, Buffer.from(JSON.stringify(hang), "utf8"), "application/json");
}

export async function ghiTrangThaiSanSang(t: TrangThaiSanSang): Promise<void> {
  await ghiTep(KHOA_TRANG_THAI_SAN_SANG, Buffer.from(JSON.stringify(t), "utf8"), "application/json");
}

/** Moc lan day gan nhat. null khi chua co lan nao. Khong bao gio nem loi. */
export async function docTrangThaiSanSang(): Promise<TrangThaiSanSang | null> {
  try {
    const t = JSON.parse((await taiVe(KHOA_TRANG_THAI_SAN_SANG)).toString("utf8")) as TrangThaiSanSang;
    return typeof t?.luc === "string" ? t : null;
  } catch {
    return null;
  }
}

/**
 * Cac mon Ready to ship CHUA BAN trong ban chup gan nhat — cho hai hang doi thu muc va
 * anh. [] khi chua co tep (chua dan script moi — trang thai BINH THUONG, nen khong ghi
 * loi) hay tep khong phai bang. Khong bao gio nem loi: hang doi cua tab Catalogue-OL
 * khong duoc dung lai vi tab phu.
 */
export async function docMonSanSangConHang(): Promise<DongSanSang[]> {
  try {
    const hang = JSON.parse((await taiVe(KHOA_BANG_SAN_SANG)).toString("utf8")) as unknown;
    if (!Array.isArray(hang)) return [];
    return anhXaBangSanSang(hang as OTho[][]).filter((d) => !d.daBan);
  } catch {
    return [];
  }
}
```

- [ ] **Step 5: Viết tuyến**

Tạo `src/app/api/dong-bo/san-sang/route.ts`:

```ts
import { createHash } from "node:crypto";
import { z } from "zod";
import type { OTho } from "@/modules/sheet/catalogue.mapper";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import {
  LoiChuaBatDongBo,
  docTrangThaiSanSang,
  ghiBangSanSang,
  ghiTrangThaiSanSang,
  kiemKhoa,
} from "@/modules/sheet/dong-bo";

/**
 * Nhan bang tho cua tab "Catalogue - OL Ready to ship" tu Apps Script (02/12/2026).
 *
 * Cung khuon voi /api/dong-bo/du-lieu: bang di qua DUNG mapper cua duong that truoc
 * khi ghi — tab doi ten cot thi hong NGAY o day (422, giu ban cu), luc con nguoi dang
 * nhin nhat ky script.
 *
 * Khac duy nhat: NHAN bang 0 mon. Ban het hang co san la chuyen binh thuong; doc nham
 * tab thi da bi chan boi dong tieu de bat buoc (mapper nem LoiThieuCot).
 */

const KHONG_LUU_DEM = { "Cache-Control": "private, no-store" };

const SO_DONG_TOI_DA = 5_000;
const SO_O_TOI_DA = 100;

const Than = z.object({
  hang: z.array(z.array(z.unknown()).max(SO_O_TOI_DA)).max(SO_DONG_TOI_DA),
});

export async function POST(req: Request): Promise<Response> {
  let hopLe: boolean;
  try {
    hopLe = kiemKhoa(req);
  } catch (loi) {
    if (loi instanceof LoiChuaBatDongBo) {
      console.error("[dong-bo]", loi.message);
      return Response.json({ loi: "chua_bat" }, { status: 503, headers: KHONG_LUU_DEM });
    }
    throw loi;
  }
  if (!hopLe) return new Response(null, { status: 401, headers: KHONG_LUU_DEM });

  let than: z.infer<typeof Than>;
  try {
    than = Than.parse(await req.json());
  } catch {
    return Response.json({ loi: "than_khong_hop_le" }, { status: 400, headers: KHONG_LUU_DEM });
  }

  let soDong: number;
  try {
    soDong = anhXaBangSanSang(than.hang as OTho[][]).length;
  } catch (loi) {
    const chiTiet = loi instanceof Error ? loi.message : String(loi);
    console.error("[dong-bo] tab Ready to ship khong qua duoc mapper:", chiTiet);
    return Response.json(
      { loi: "bang_khong_doc_duoc", chiTiet },
      { status: 422, headers: KHONG_LUU_DEM },
    );
  }

  const bam = createHash("sha256").update(JSON.stringify(than.hang)).digest("hex");
  const truoc = await docTrangThaiSanSang();
  const doiBang = truoc?.bam !== bam;
  if (doiBang) await ghiBangSanSang(than.hang);

  // Moc thoi gian cap nhat ca khi bang khong doi: dong "cap nhat luc ..." tren man
  // READY TO SHIP la cach nguoi dung biet dong bo con song.
  await ghiTrangThaiSanSang({ luc: new Date().toISOString(), soDong, bam });

  return Response.json({ soDong, doiBang }, { headers: KHONG_LUU_DEM });
}
```

- [ ] **Step 6: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/dong-bo-route.test.ts tests/modules/sheet/dong-bo.test.ts`
Expected: PASS, kể cả ba test khoá bí mật nay chạy cho sáu cổng.

- [ ] **Step 7: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): cổng nhận tab Ready to ship từ Apps Script

POST /api/dong-bo/san-sang: cùng khoá bí mật và giới hạn thân với cổng bảng
chính, kiểm bằng mapper trước khi ghi (422 thì giữ bản cũ), nhận bảng 0 món,
chỉ ghi khi vân tay bảng đổi nhưng luôn cập nhật mốc thời gian.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add src/modules/sheet/dong-bo.khoa.ts src/modules/sheet/dong-bo.ts src/app/api/dong-bo/san-sang/route.ts tests/app/dong-bo-route.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 3: Hàng đợi thư mục và ảnh nhận món Ready to ship chưa bán

**Files:**
- Modify: `src/app/api/dong-bo/thieu-thu-muc/route.ts:2-9,55-58`
- Modify: `src/app/api/dong-bo/thieu-anh/route.ts:7,62`
- Test: `tests/app/dong-bo-route.test.ts`

**Interfaces:**
- Consumes: `docMonSanSangConHang(): Promise<DongSanSang[]>` (Task 2); `anhCanDongBo(dong: readonly { idThuMuc: string | null; fileIdAnh?: string | null }[], anhThuMuc)` (có sẵn).
- Produces: hai tuyến cũ trả thêm thư mục / ảnh của món chưa bán, **sau** phần của tab Catalogue-OL; hình dạng phản hồi không đổi.

- [ ] **Step 1: Viết test (thất bại)**

Trong `tests/app/dong-bo-route.test.ts`:

a) Đổi dòng import fixture của Task 2 thành:

```ts
import {
  TM_XU_LY_A, TM_XU_LY_B, TM_XU_LY_DA_BAN, bangSanSang,
} from "../modules/sheet/fixtures/bang-san-sang";
```

b) Thêm vào cuối khối `describe("POST /api/dong-bo/thieu-anh", ...)` (trước dấu `});` đóng khối):

```ts
  it("noi anh cua mon Ready to ship CHUA BAN vao SAU anh tab Catalogue-OL", async () => {
    const coSanSang = {
      ...anhThuMuc,
      [TM_XU_LY_A]: [{ fileId: "rts-anh-1", ten: "r.jpg" }],
      [TM_XU_LY_DA_BAN]: [{ fileId: "rts-da-ban", ten: "s.jpg" }],
    };
    taiVe.mockImplementation(async (khoa: string) =>
      Buffer.from(
        JSON.stringify(
          khoa === "dong-bo/bang.json" ? bangMau
            : khoa === "dong-bo/bang-san-sang.json" ? bangSanSang
              : coSanSang,
        ),
        "utf8",
      ),
    );
    const { thieu } = (await (await thieuAnh.POST(goi("thieu-anh", {}))).json()) as { thieu: string[] };
    expect(thieu).toContain("rts-anh-1");
    expect(thieu).not.toContain("rts-da-ban");
    expect(thieu.indexOf("rts-anh-1")).toBeGreaterThan(thieu.indexOf("thuvien2"));
  });

  it("chua co tep Ready to ship thi hang doi anh nhu cu", async () => {
    taiVe.mockImplementation(async (khoa: string) => {
      if (khoa === "dong-bo/bang-san-sang.json") throw new Error("khong co");
      return Buffer.from(JSON.stringify(khoa === "dong-bo/bang.json" ? bangMau : anhThuMuc), "utf8");
    });
    const res = await thieuAnh.POST(goi("thieu-anh", {}));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { thieu: string[] }).thieu).toContain("thuvien1");
  });
```

c) Thêm vào cuối khối `describe("liet ke thu muc theo lo", ...)`:

```ts
  it("thieu-thu-muc: cong thu muc cua mon Ready to ship CHUA BAN, sau tab chinh", async () => {
    taiVe.mockImplementation(async (khoa: string) =>
      Buffer.from(
        JSON.stringify(
          khoa === "dong-bo/bang.json" ? bangMau
            : khoa === "dong-bo/bang-san-sang.json" ? bangSanSang
              : {},
        ),
        "utf8",
      ),
    );
    const r = await hoi();
    expect(r.thieu).toContain(TM_XU_LY_A);
    expect(r.thieu).toContain(TM_XU_LY_B);
    expect(r.thieu).not.toContain(TM_XU_LY_DA_BAN);
    expect(r.thieu.indexOf("1QqXuLy0000000000000000000000")).toBeLessThan(r.thieu.indexOf(TM_XU_LY_A));
  });

  it("thieu-thu-muc: chua co tep Ready to ship thi nhu cu", async () => {
    taiVe.mockImplementation(async (khoa: string) => {
      if (khoa === "dong-bo/bang-san-sang.json") throw new Error("khong co");
      return Buffer.from(JSON.stringify(khoa === "dong-bo/bang.json" ? bangMau : {}), "utf8");
    });
    const r = await hoi();
    expect(r.thieu.length).toBeGreaterThan(0);
    expect(r.thieu).not.toContain(TM_XU_LY_A);
  });
```

- [ ] **Step 2: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/dong-bo-route.test.ts`
Expected: FAIL ở hai test "noi anh cua mon Ready to ship…" và "thieu-thu-muc: cong thu muc…" (`expected [...] to include '1RtsXuLyA…'` / `'rts-anh-1'`); hai test "chua co tep" qua.

- [ ] **Step 3: Sửa `thieu-thu-muc/route.ts`**

Thay khối import từ `@/modules/sheet/dong-bo`:

```ts
import {
  KHOA_BANG,
  LoiChuaBatDongBo,
  docAnhThuMuc,
  docLucThuMuc,
  kiemKhoa,
} from "@/modules/sheet/dong-bo";
```

bằng:

```ts
import {
  KHOA_BANG,
  LoiChuaBatDongBo,
  docAnhThuMuc,
  docLucThuMuc,
  docMonSanSangConHang,
  kiemKhoa,
} from "@/modules/sheet/dong-bo";
```

và thay:

```ts
  const canCo: string[] = [];
  for (const d of anhXaBang(bang)) if (d.idThuMuc) canCo.push(d.idThuMuc);
```

bằng:

```ts
  const canCo: string[] = [];
  for (const d of anhXaBang(bang)) if (d.idThuMuc) canCo.push(d.idThuMuc);
  // Mon Ready to ship CHUA BAN (02/12/2026): thu muc "Hinh da xu ly" cua chung di chung
  // hang doi, xep SAU tab chinh. Chua co tep Ready to ship thi khong them gi.
  for (const d of await docMonSanSangConHang()) if (d.idThuMuc) canCo.push(d.idThuMuc);
```

- [ ] **Step 4: Sửa `thieu-anh/route.ts`**

Thay:

```ts
import { KHOA_ANH_THU_MUC, KHOA_BANG, LoiChuaBatDongBo, kiemKhoa } from "@/modules/sheet/dong-bo";
```

bằng:

```ts
import {
  KHOA_ANH_THU_MUC, KHOA_BANG, LoiChuaBatDongBo, docMonSanSangConHang, kiemKhoa,
} from "@/modules/sheet/dong-bo";
```

và thay:

```ts
  const thuTu = anhCanDongBo(anhXaBang(bang), anhThuMuc);
```

bằng:

```ts
  // Mon Ready to ship chua ban noi vao SAU tab Catalogue-OL: mau dang chay cho khach
  // van duoc nap anh truoc. Mon da ban khong ton them mot luot nap nao.
  const thuTu = anhCanDongBo([...anhXaBang(bang), ...(await docMonSanSangConHang())], anhThuMuc);
```

- [ ] **Step 5: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/dong-bo-route.test.ts tests/modules/sheet/anh-can-dong-bo.test.ts`
Expected: PASS toàn bộ.

- [ ] **Step 6: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): nạp ảnh đã xử lý của món còn hàng

Hai hàng đợi thư mục và ảnh cộng thêm thư mục "Hình đã xử lý" của món Ready
to ship chưa bán, xếp sau tab Catalogue-OL. Món đã bán và ảnh thô không bao
giờ vào hàng đợi; chưa có tệp Ready to ship thì mọi thứ chạy như cũ.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add src/app/api/dong-bo/thieu-thu-muc/route.ts src/app/api/dong-bo/thieu-anh/route.ts tests/app/dong-bo-route.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 4: Apps Script đẩy thêm tab Ready to ship — `DongBo.gs`

**Files:**
- Modify: `google-apps-script/DongBo.gs` (đầu tệp, gần `KHOA_CAN_NOI`, `cauHinh_`, `docBangTho_`, `dongBoBang`)
- Test: `tests/google-apps-script/dong-bo-gs.test.ts`

**Interfaces:**
- Consumes: tuyến `POST /api/dong-bo/san-sang` (Task 2) trả `{ soDong, doiBang }`.
- Produces: `TAB_SAN_SANG_MAC_DINH`, `c.tabSanSang`, `docBangTho_(c, tab)`, `dongBoSanSang_(c)`; `dongBoBang()` vẫn trả kết quả của tab chính.

- [ ] **Step 1: Sửa khung test và viết test mới (thất bại)**

Trong `tests/google-apps-script/dong-bo-gs.test.ts`:

a) Trong `type TuyChon`, thêm ba trường trước dấu `};`:

```ts
  /** Web bao tab Ready to ship da doi. */
  doiBangSanSang?: boolean;
  /** Web tu choi tab Ready to ship (vd 422 doi ten cot). */
  loiSanSang?: boolean;
  /** Tab Ready to ship bi doi ten hay xoa: Sheets API tra 400 cho pham vi do. */
  tabSanSangMat?: boolean;
```

b) Trong `dungScript`, ngay dưới `const goi: { duong: string; than: unknown }[] = [];` thêm:

```ts
  const tabDaDoc: string[] = [];
```

c) Thay nhánh Sheets trong `UrlFetchApp.fetch`:

```ts
        if (url.startsWith("https://sheets.googleapis.com/")) {
          return phanHoi(200, { sheets: [{ data: [{ rowData: [] }] }] });
        }
```

bằng:

```ts
        if (url.startsWith("https://sheets.googleapis.com/")) {
          const phamVi = decodeURIComponent(/[?&]ranges=([^&]+)/.exec(url)![1]);
          tabDaDoc.push(phamVi);
          if (tuy.tabSanSangMat && phamVi.includes("Ready to ship")) {
            return phanHoi(400, { error: { message: "Unable to parse range" } });
          }
          return phanHoi(200, { sheets: [{ data: [{ rowData: [] }] }] });
        }
```

d) Trong `switch (duong)`, thêm trước `default:`:

```ts
          case "/api/dong-bo/san-sang":
            return tuy.loiSanSang
              ? phanHoi(422, { loi: "bang_khong_doc_duoc" })
              : phanHoi(200, { soDong: 3, doiBang: tuy.doiBangSanSang ?? false });
```

e) Trong object trả về của `dungScript`, thêm sau `thuocTinh,`:

```ts
    /** Pham vi A1 cua tung lan doc Sheets API, theo thu tu. */
    tabDaDoc: () => [...tabDaDoc],
```

f) Sửa ba mong đợi cũ (giờ `dongBoBang` luôn gọi thêm `/api/dong-bo/san-sang` ngay sau `/du-lieu`):
- test "bang KHONG doi: khong them mot loi goi nao ngoai buoc bang tinh": đổi thành

```ts
    expect(s.duong()).toEqual(["/api/dong-bo/du-lieu", "/api/dong-bo/san-sang"]);
```

- test "bang doi: liet ke CHI thu muc moi…": mảng mong đợi thành

```ts
    expect(s.duong()).toEqual([
      "/api/dong-bo/du-lieu",
      "/api/dong-bo/san-sang",
      "/api/dong-bo/thieu-thu-muc",
      "/api/dong-bo/anh-thu-muc",
      "/api/dong-bo/thieu-anh",
      "/api/dong-bo/anh",
    ]);
```

- test "lich day anh dang giu cho…": mảng mong đợi thành

```ts
    expect(s.duong()).toEqual([
      "/api/dong-bo/du-lieu",
      "/api/dong-bo/san-sang",
      "/api/dong-bo/thieu-thu-muc",
      "/api/dong-bo/anh-thu-muc",
    ]);
```

g) Thêm `describe` mới cuối tệp:

```ts
describe("DongBo.gs — tab Ready to ship", () => {
  it("dongBoBang day them tab Ready to ship SAU tab chinh, dung ten tab mac dinh", () => {
    const s = dungScript({ doiBang: false });
    s.chay("dongBoBang");
    expect(s.tabDaDoc()).toEqual(["'Catalogue-OL'", "'Catalogue - OL Ready to ship'"]);
    expect(s.duong()).toEqual(["/api/dong-bo/du-lieu", "/api/dong-bo/san-sang"]);
    expect(Array.isArray(s.than("/api/dong-bo/san-sang")!.hang)).toBe(true);
  });

  it("Script Property TAB_SAN_SANG de ten tab khi tab doi ten", () => {
    const s = dungScript({ doiBang: false });
    s.thuocTinh.set("TAB_SAN_SANG", "Hang co san");
    s.chay("dongBoBang");
    expect(s.tabDaDoc()[1]).toBe("'Hang co san'");
  });

  it("Ready to ship doi thi noi buoc ngay ca khi tab chinh khong doi", () => {
    const s = dungScript({ doiBang: false, doiBangSanSang: true });
    s.chay("dongBoBang");
    expect(s.duong()).toEqual([
      "/api/dong-bo/du-lieu",
      "/api/dong-bo/san-sang",
      "/api/dong-bo/thieu-thu-muc",
      "/api/dong-bo/anh-thu-muc",
      "/api/dong-bo/thieu-anh",
      "/api/dong-bo/anh",
    ]);
    expect(s.thuocTinh.has("CAN_NOI")).toBe(false);
  });

  it("web tu choi tab Ready to ship: tab chinh van tra ket qua, noi buoc van chay", () => {
    const s = dungScript({ doiBang: true, loiSanSang: true });
    expect(s.chay("dongBoBang")).toEqual({ doiBang: true, soDong: 12 });
    expect(s.duong()).toContain("/api/dong-bo/anh");
  });

  it("tab Ready to ship bi doi ten hay xoa: khong goi web cho tab do, tab chinh van chay", () => {
    const s = dungScript({ doiBang: false, tabSanSangMat: true });
    expect(s.chay("dongBoBang")).toEqual({ doiBang: false, soDong: 12 });
    expect(s.duong()).toEqual(["/api/dong-bo/du-lieu"]);
  });
});
```

- [ ] **Step 2: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/google-apps-script/dong-bo-gs.test.ts`
Expected: FAIL — các mong đợi có `/api/dong-bo/san-sang` và `tabDaDoc` không khớp (script cũ chỉ đọc một tab).

- [ ] **Step 3: Sửa `DongBo.gs`**

a) Trong chú thích đầu tệp, ngay sau dòng ` *       TAB        Catalogue-OL` thêm:

```js
 *     Tuy chon: TAB_SAN_SANG — CHI khai khi tab "Catalogue - OL Ready to ship" doi
 *     ten (02/12/2026). Khong khai thi script tu dung ten mac dinh.
```

và ngay trước dòng ` * NOI BUOC (tu 11/09/2026): …` thêm đoạn:

```js
 * READY TO SHIP (tu 02/12/2026): dongBoBang doc them tab "Catalogue - OL Ready to
 * ship" va day len /api/dong-bo/san-sang, ngay sau tab chinh. Loi o phan nay chi ghi
 * nhat ky — tab Catalogue-OL van dong bo nhu thuong. Xem dongBoSanSang_.
 *
```

b) Ngay sau dòng `var KHOA_CAN_NOI = 'CAN_NOI';` thêm:

```js

/**
 * Ten tab hang co san (Ready to ship), them 02/12/2026. Viet san o day de KHONG phai
 * them Script Property; tab doi ten thi khai TAB_SAN_SANG de de.
 */
var TAB_SAN_SANG_MAC_DINH = 'Catalogue - OL Ready to ship';
```

c) Trong `cauHinh_()`, thay:

```js
    tab: String(p.getProperty('TAB') || ''),
  };
```

bằng:

```js
    tab: String(p.getProperty('TAB') || ''),
    tabSanSang: String(p.getProperty('TAB_SAN_SANG') || TAB_SAN_SANG_MAC_DINH),
  };
```

d) Thay dòng khai báo `function docBangTho_(c) {` bằng:

```js
/**
 * Doc MOT tab. Tu 02/12/2026 script doc hai tab (Catalogue-OL va Ready to ship) nen
 * ten tab la tham so; bo trong thi doc tab chinh (Script Property TAB).
 */
function docBangTho_(c, tab) {
```

và trong thân hàm thay `boPhamViA1_(c.tab)` bằng `boPhamViA1_(tab || c.tab)`.

e) Thay toàn bộ hàm `dongBoBang`:

```js
function dongBoBang() {
  var c = cauHinh_();
  var hang = docBangTho_(c);
  var kq = goiWeb_(c, '/api/dong-bo/du-lieu', { hang: hang });
  Logger.log(
    kq.doiBang
      ? 'BANG TINH DA DOI -> da day ' + kq.soDong + ' dong.'
      : 'Bang tinh khong doi (' + kq.soDong + ' dong).');

  if (kq.doiBang) danhDauCanNoi_();
  // Loi o duong noi KHONG duoc lam hong luot bang tinh: bang da day xong roi, va
  // hai lich du phong van chay — loi that se hien ra o luot cua chung.
  try {
    noiBuoc_(c);
  } catch (e) {
    Logger.log('NOI BUOC loi, de lich du phong lam: ' + e);
  }
  return kq;
}
```

bằng:

```js
function dongBoBang() {
  var c = cauHinh_();
  var hang = docBangTho_(c, c.tab);
  var kq = goiWeb_(c, '/api/dong-bo/du-lieu', { hang: hang });
  Logger.log(
    kq.doiBang
      ? 'BANG TINH DA DOI -> da day ' + kq.soDong + ' dong.'
      : 'Bang tinh khong doi (' + kq.soDong + ' dong).');

  if (kq.doiBang) danhDauCanNoi_();
  // Tab Ready to ship: SAU tab chinh — no hong thi tab chinh da day xong — va TRUOC
  // noi buoc, de thu muc anh cua mon moi duoc liet ke ngay trong luot nay.
  dongBoSanSang_(c);
  // Loi o duong noi KHONG duoc lam hong luot bang tinh: bang da day xong roi, va
  // hai lich du phong van chay — loi that se hien ra o luot cua chung.
  try {
    noiBuoc_(c);
  } catch (e) {
    Logger.log('NOI BUOC loi, de lich du phong lam: ' + e);
  }
  return kq;
}

/**
 * Day tab "Catalogue - OL Ready to ship" (them 02/12/2026).
 *
 * MOI loi o day chi ghi nhat ky, khong nem ra: tab Catalogue-OL vua day xong va dang
 * chay cho khach, mot tab phu doi ten hay doi cot khong duoc keo no chet theo. Web
 * giu ban cu; dong "cap nhat luc ..." tren man READY TO SHIP dung im la dau hieu.
 *
 * Bang doi thi dat dau noi buoc nhu tab chinh: mon moi co anh sau 1-2 phut.
 */
function dongBoSanSang_(c) {
  try {
    var hang = docBangTho_(c, c.tabSanSang);
    var kq = goiWeb_(c, '/api/dong-bo/san-sang', { hang: hang });
    Logger.log(
      kq.doiBang
        ? 'READY TO SHIP DA DOI -> da day ' + kq.soDong + ' mon.'
        : 'Ready to ship khong doi (' + kq.soDong + ' mon).');
    if (kq.doiBang) danhDauCanNoi_();
    return kq;
  } catch (e) {
    Logger.log('READY TO SHIP loi (tab "' + c.tabSanSang +
      '"), tab Catalogue-OL van dong bo binh thuong: ' + e);
    return null;
  }
}
```

- [ ] **Step 4: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/google-apps-script/dong-bo-gs.test.ts`
Expected: PASS toàn bộ (cũ + 5 test mới).

- [ ] **Step 5: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): Apps Script đẩy thêm tab Ready to ship

dongBoBang đọc tab "Catalogue - OL Ready to ship" ngay sau tab chính và đẩy
lên /api/dong-bo/san-sang; bảng đổi thì nối bước để món mới có ảnh sau 1–2
phút. Mọi lỗi phần này chỉ ghi nhật ký. Tên tab viết sẵn, Script Property
TAB_SAN_SANG chỉ để đè khi tab đổi tên — anh dán lại tệp, không cần chạy lại
datLichChay.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add google-apps-script/DongBo.gs tests/google-apps-script/dong-bo-gs.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 5: Lấy danh sách món — `layDanhSachSanSang()`

**Files:**
- Modify: `src/lib/env.ts:40` (thêm biến sau `CATALOGUE_TEP_ANH_MAU`)
- Modify: `src/modules/sheet/catalogue.service.ts` (import, `xoaBoDem`, hàm mới)
- Test: `tests/modules/sheet/san-sang.service.test.ts`

**Interfaces:**
- Consumes: `anhXaBangSanSang`, `ganAnhSanSang`, `DongSanSang` (Task 1); `KHOA_TRANG_THAI_SAN_SANG`, `NGUON_BANG_SAN_SANG_DONG_BO` (Task 2).
- Produces:
  - `type DanhSachSanSang = { ds: DongSanSang[]; luc: string | null; coTep: boolean }` — `ds` đã bỏ món bán; `luc` là ISO hợp lệ hoặc null; `coTep=false` nghĩa là chưa có tệp nào để đọc
  - `layDanhSachSanSang(): Promise<DanhSachSanSang>` (đệm 20 giây; ném khi tệp có mà hỏng)
  - `xoaBoDem()` xoá cả đệm Ready to ship

- [ ] **Step 1: Viết test (thất bại)**

Tạo `tests/modules/sheet/san-sang.service.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TM_XU_LY_A, bangSanSang } from "./fixtures/bang-san-sang";

const getEnv = vi.fn();
const taiVe = vi.fn();
vi.mock("@/lib/env", () => ({ getEnv }));
vi.mock("@/modules/media/storage", () => ({ taiVe }));

const { layDanhSachSanSang, xoaBoDem } = await import("@/modules/sheet/catalogue.service");

async function tepTam(ten: string, noiDung: unknown): Promise<string> {
  const thuMuc = await mkdtemp(join(tmpdir(), "san-sang-test-"));
  const duong = join(thuMuc, ten);
  await writeFile(duong, JSON.stringify(noiDung), "utf8");
  return duong;
}

const buf = (v: unknown) => Buffer.from(JSON.stringify(v), "utf8");
const CON_HANG = ["900001", "900002", "900003", "900004", "900006"];

beforeEach(() => {
  getEnv.mockReset();
  taiVe.mockReset();
  xoaBoDem();
});
afterEach(() => vi.useRealTimers());

describe("layDanhSachSanSang — tep tren may", () => {
  it("doc tep, BO mon da ban, GIU mon khong ma", async () => {
    getEnv.mockReturnValue({
      CATALOGUE_SHEET_TAB: "x",
      CATALOGUE_TEP_SAN_SANG: await tepTam("rts.json", bangSanSang),
    });
    const kq = await layDanhSachSanSang();
    expect(kq.coTep).toBe(true);
    expect(kq.luc).toBeNull();
    expect(kq.ds.map((d) => d.sku)).toEqual(CON_HANG);
  });

  it("gan anh dai dien tu ban do anh", async () => {
    getEnv.mockReturnValue({
      CATALOGUE_SHEET_TAB: "x",
      CATALOGUE_TEP_SAN_SANG: await tepTam("rts.json", bangSanSang),
      CATALOGUE_TEP_ANH_MAU: await tepTam("anh.json", { [TM_XU_LY_A]: [{ fileId: "a1", ten: "a.jpg" }] }),
    });
    const kq = await layDanhSachSanSang();
    expect(kq.ds[0]).toMatchObject({ anhDaiDien: "a1", soAnh: 1 });
    expect(kq.ds[1]).toMatchObject({ anhDaiDien: null, soAnh: 0 });
  });

  it("khong co nguon nao (doc thang Google) thi chua co tep, khong bao loi", async () => {
    getEnv.mockReturnValue({ CATALOGUE_SHEET_TAB: "x" });
    expect(await layDanhSachSanSang()).toEqual({ ds: [], luc: null, coTep: false });
  });
});

describe("layDanhSachSanSang — nguon dong bo", () => {
  const DONG_BO = { CATALOGUE_SHEET_TAB: "x", CATALOGUE_TEP_MAU: "storage:dong-bo/bang.json" };

  it("doc tep Apps Script day len, kem moc thoi gian", async () => {
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockImplementation(async (khoa: string) => {
      if (khoa === "dong-bo/bang-san-sang.json") return buf(bangSanSang);
      if (khoa === "dong-bo/trang-thai-san-sang.json") {
        return buf({ luc: "2026-12-02T03:00:00.000Z", soDong: 6, bam: "x" });
      }
      throw new Error(`khoa la: ${khoa}`);
    });
    const kq = await layDanhSachSanSang();
    expect(kq).toMatchObject({ coTep: true, luc: "2026-12-02T03:00:00.000Z" });
    expect(kq.ds.map((d) => d.sku)).toEqual(CON_HANG);
  });

  it("chua dan script moi (chua co tep) thi tra rong, khong nem loi", async () => {
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockRejectedValue(new Error("Object not found"));
    expect(await layDanhSachSanSang()).toEqual({ ds: [], luc: null, coTep: false });
  });

  it("moc thoi gian hong thi luc = null, danh sach van hien", async () => {
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockImplementation(async (khoa: string) =>
      khoa === "dong-bo/bang-san-sang.json" ? buf(bangSanSang) : buf({ luc: "khong phai ngay" }));
    const kq = await layDanhSachSanSang();
    expect(kq.luc).toBeNull();
    expect(kq.ds).toHaveLength(5);
  });

  it("CATALOGUE_TEP_SAN_SANG thang nguon dong bo — de xem thu tren may", async () => {
    getEnv.mockReturnValue({ ...DONG_BO, CATALOGUE_TEP_SAN_SANG: await tepTam("rts.json", bangSanSang) });
    const kq = await layDanhSachSanSang();
    expect(kq.ds).toHaveLength(5);
    expect(taiVe).not.toHaveBeenCalledWith("dong-bo/bang-san-sang.json");
  });

  it("dem 20 giay: mo trang lien tiep chi doc Storage mot lan", async () => {
    vi.useFakeTimers();
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockImplementation(async (khoa: string) =>
      khoa === "dong-bo/bang-san-sang.json" ? buf(bangSanSang) : buf({ luc: "2026-12-02T03:00:00.000Z" }));
    const soLanDoc = () => taiVe.mock.calls.filter((c) => c[0] === "dong-bo/bang-san-sang.json").length;

    await layDanhSachSanSang();
    await layDanhSachSanSang();
    expect(soLanDoc()).toBe(1);
    vi.advanceTimersByTime(20_001);
    await layDanhSachSanSang();
    expect(soLanDoc()).toBe(2);
  });
});
```

- [ ] **Step 2: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.service.test.ts`
Expected: FAIL — `layDanhSachSanSang is not a function`.

- [ ] **Step 3: Khai biến môi trường**

Trong `src/lib/env.ts`, ngay sau dòng `CATALOGUE_TEP_ANH_MAU: z.string().min(1).optional(),` thêm:

```ts
  // Tab Ready to ship (02/12/2026). TUY CHON, chi de xem thu tren may: duong dan tep
  // JSON bang tho cua tab "Catalogue - OL Ready to ship". Khai thi no THANG ban Apps
  // Script day len. Tren Vercel KHONG khai — de trong thi doc storage dong-bo.
  CATALOGUE_TEP_SAN_SANG: z.string().min(1).optional(),
```

- [ ] **Step 4: Viết dịch vụ**

Trong `src/modules/sheet/catalogue.service.ts`:

a) Thay dòng:

```ts
import { KHOA_THU_MUC_DA_XOA, NGUON_BANG_DONG_BO } from "./dong-bo.khoa";
```

bằng:

```ts
import {
  KHOA_THU_MUC_DA_XOA,
  KHOA_TRANG_THAI_SAN_SANG,
  NGUON_BANG_DONG_BO,
  NGUON_BANG_SAN_SANG_DONG_BO,
} from "./dong-bo.khoa";
import { anhXaBangSanSang, ganAnhSanSang, type DongSanSang } from "./san-sang.mapper";
```

b) Thay:

```ts
let boDem: { luc: number; ds: DongCatalogue[] } | null = null;

/** Chi dung trong test. */
export function xoaBoDem(): void {
  boDem = null;
}
```

bằng:

```ts
let boDem: { luc: number; ds: DongCatalogue[] } | null = null;

/** Chi dung trong test. Xoa ca bo dem tab Ready to ship. */
export function xoaBoDem(): void {
  boDem = null;
  boDemSanSang = null;
}
```

c) Thêm ngay trước dòng chú thích `// ---------------------------------------------------------------------------` đứng trên `// Anh cua mot mau: …`:

```ts
// ---------------------------------------------------------------------------
// Tab "Catalogue - OL Ready to ship" (02/12/2026)
// ---------------------------------------------------------------------------

export type DanhSachSanSang = {
  /** Mon CON HANG (da bo dong co Sold), theo thu tu dong tren sheet. */
  ds: DongSanSang[];
  /** Moc Apps Script day tab len gan nhat (ISO hop le) — chi co o nguon dong bo. */
  luc: string | null;
  /** false = chua co tep nao de doc: chua dan script moi, hay chua khai bien. */
  coTep: boolean;
};

let boDemSanSang: { luc: number; kq: DanhSachSanSang } | null = null;

/**
 * Nguon cua tab Ready to ship. CATALOGUE_TEP_SAN_SANG THANG neu co khai — de xem thu
 * tren may bang mot tep, ke ca khi bang chinh dang doc ban dong bo. Khong khai: nguon
 * chinh la dong bo -> tep Apps Script day len; con lai -> chua co gi de doc.
 */
function nguonSanSang(): string | null {
  const tep = getEnv().CATALOGUE_TEP_SAN_SANG;
  if (tep) return tep;
  return nguonDangDung() === "dong-bo" ? NGUON_BANG_SAN_SANG_DONG_BO : null;
}

/** Moc lan day gan nhat. Khong doc duoc hay khong phai ngay gio thi null. */
async function docLucSanSang(): Promise<string | null> {
  try {
    const t = JSON.parse(
      await docTepMau(`${TIEN_TO_STORAGE}${KHOA_TRANG_THAI_SAN_SANG}`),
    ) as { luc?: unknown };
    return typeof t.luc === "string" && Number.isFinite(Date.parse(t.luc)) ? t.luc : null;
  } catch {
    return null;
  }
}

export async function layDanhSachSanSang(): Promise<DanhSachSanSang> {
  if (boDemSanSang !== null && Date.now() - boDemSanSang.luc < HAN_BO_DEM_MS) {
    return boDemSanSang.kq;
  }

  const nguon = nguonSanSang();
  let tho: string | null = null;
  if (nguon !== null) {
    try {
      tho = await docTepMau(nguon);
    } catch {
      // "Chua co tep" la trang thai BINH THUONG truoc khi anh dan script moi — man
      // hinh noi "Chua dong bo", khong ghi loi moi lan mo trang.
      tho = null;
    }
  }

  let kq: DanhSachSanSang;
  if (tho === null) {
    kq = { ds: [], luc: null, coTep: false };
  } else {
    // Tep CO ma doc hong thi nem: tuyen nhan da kiem bang chinh mapper nay truoc khi
    // ghi, nen day la loi that, trang phai bao.
    let ds = anhXaBangSanSang(JSON.parse(tho) as OTho[][]);
    const env = getEnv();
    if (env.CATALOGUE_TEP_ANH_MAU) {
      try {
        const banDo = JSON.parse(
          await docTepMau(env.CATALOGUE_TEP_ANH_MAU),
        ) as Record<string, AnhTrongThuMuc[]>;
        ds = ganAnhSanSang(ds, banDo);
      } catch (loi) {
        console.error("[catalogue] khong doc duoc ban do anh cho tab Ready to ship:", loi);
      }
    }
    kq = {
      ds: ds.filter((d) => !d.daBan),
      luc: nguon === NGUON_BANG_SAN_SANG_DONG_BO ? await docLucSanSang() : null,
      coTep: true,
    };
  }

  boDemSanSang = { luc: Date.now(), kq };
  return kq;
}

```

- [ ] **Step 5: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.service.test.ts tests/modules/sheet/catalogue.service.test.ts tests/lib/env.test.ts`
Expected: PASS cả ba tệp.

- [ ] **Step 6: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): đọc danh sách món còn hàng

layDanhSachSanSang đọc bản Apps Script đẩy lên (hoặc tệp xem thử khai bằng
CATALOGUE_TEP_SAN_SANG), gắn ảnh đại diện, bỏ món đã bán, đệm 20 giây như
bảng chính. Chưa có tệp thì trả rỗng kèm cờ coTep=false để màn hình nói rõ
"Chưa đồng bộ", không báo lỗi.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add src/lib/env.ts src/modules/sheet/catalogue.service.ts tests/modules/sheet/san-sang.service.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 6: Tạo catalogue với món Ready to ship — gom món, khoá, ranh giới khách

**Files:**
- Modify: `src/modules/sheet/catalogue.mapper.ts` (thêm `MonSanSang`; hai trường cuối `DongCatalogue`)
- Create: `src/modules/catalogue-share/san-sang.model.ts`
- Modify: `src/modules/catalogue-share/chia-se.model.ts` (`MucCatalogue`, `khoaMau`, `dungNoiDung`, `dungMucDeChon`)
- Modify: `src/modules/catalogue-share/chia-se.service.ts` (`layNguonTheoMa`)
- Modify: `src/app/catalogue/tao/xem-truoc.tsx` (`dungMuc`)
- Test: `tests/modules/catalogue-share/san-sang.model.test.ts`, `tests/modules/catalogue-share/lay-nguon-theo-ma.test.ts`, `tests/app/xem-truoc-san-sang.test.ts`

**Interfaces:**
- Consumes: `DongSanSang`, `khoaSanSang`, `laKhoaSanSang` (Task 1); `layDanhSachSanSang` (Task 5); `layAnhCuaMau(idThuMuc): Promise<AnhTrongThuMuc[]>` (có sẵn).
- Produces:
  - `type MonSanSang = { chatLieu: string | null; size: string | null; trongLuong: number | null }` (trong `catalogue.mapper.ts`)
  - `DongCatalogue.khoa?: string`, `DongCatalogue.sanSang?: MonSanSang[]`; `MucCatalogue.sanSang?: MonSanSang[]` (nên `MucDeChon` cũng có)
  - `khoaMau(d)` = `d.khoa ?? d.maMau ?? "dong-<n>"`
  - `nhomSanSang(ds: readonly DongSanSang[], canLay: ReadonlySet<string>): Map<string, DongSanSang[]>`
  - `dungNguonSanSang(khoa: string, mon: readonly DongSanSang[], anhTheoThuMuc: Readonly<Record<string, readonly AnhTrongThuMuc[]>>): NguonMau`
  - `dungMuc` được export từ `xem-truoc.tsx`

- [ ] **Step 1: Viết test (thất bại)**

Tạo `tests/modules/catalogue-share/san-sang.model.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { dungMucDeChon, dungNoiDung, khoaMau } from "@/modules/catalogue-share/chia-se.model";
import { dungNguonSanSang, nhomSanSang } from "@/modules/catalogue-share/san-sang.model";
import { anhXaBang } from "@/modules/sheet/catalogue.mapper";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import { bangMau } from "../sheet/fixtures/bang-mau";
import { TM_XU_LY_A, TM_XU_LY_B, bangSanSang } from "../sheet/fixtures/bang-san-sang";

const ds = anhXaBangSanSang(bangSanSang);
const TAT_CA = new Set(["rts:D90001", "rts:C90003", "rts:P90005"]);
const nhom = nhomSanSang(ds, TAT_CA);

describe("nhomSanSang", () => {
  it("gom mon theo ma, giu thu tu dong tren sheet", () => {
    expect([...nhom.keys()]).toEqual(["rts:D90001", "rts:C90003"]);
    expect(nhom.get("rts:D90001")!.map((d) => d.dongSheet)).toEqual([4, 5]);
  });

  it("bo mon da ban; chi lay khoa duoc hoi; mon khong ma khong vao nhom nao", () => {
    expect([...nhomSanSang(ds, new Set(["rts:P90005", "rts:D90001"])).keys()]).toEqual(["rts:D90001"]);
    expect(nhomSanSang(ds, new Set(["rts:", "rts:null"])).size).toBe(0);
  });
});

describe("dungNguonSanSang", () => {
  const anh = {
    [TM_XU_LY_A]: [{ fileId: "a1", ten: "1.jpg" }, { fileId: "chung", ten: "2.jpg" }],
    [TM_XU_LY_B]: [{ fileId: "chung", ten: "2.jpg" }, { fileId: "b1", ten: "3.jpg" }],
  };

  it("the nhieu mon cung chat lieu: ma lam tieu de, khong co size chung, liet ke tung mon", () => {
    const { d } = dungNguonSanSang("rts:D90001", nhom.get("rts:D90001")!, anh);
    expect(d).toMatchObject({
      khoa: "rts:D90001", maMau: "D90001", loaiSp: "Ring", chatLieu: "18KW", size: null,
      tlVang: null, sku: null, chiTiet: null, oChu: null, urlThuMuc: null, idThuMuc: null,
    });
    expect(d.sanSang).toEqual([
      { chatLieu: "18KW", size: "4.75", trongLuong: 3.67 },
      { chatLieu: "18KW", size: "5", trongLuong: 3.72 },
    ]);
    expect(khoaMau(d)).toBe("rts:D90001");
  });

  it("chat lieu khac nhau thi noi bang dau phay, theo thu tu dong", () => {
    expect(dungNguonSanSang("rts:C90003", nhom.get("rts:C90003")!, anh).d.chatLieu).toBe("18KY, 18KW");
  });

  it("the mot mon giu size cua mon do", () => {
    expect(dungNguonSanSang("rts:D90001", [ds[0]], anh).d.size).toBe("4.75");
  });

  it("anh = hop thu muc Hinh da xu ly cua cac mon, theo thu tu dong, bo trung fileId", () => {
    const haiThuMuc = [ds[0], { ...ds[1], idThuMuc: TM_XU_LY_B }];
    expect(dungNguonSanSang("rts:D90001", haiThuMuc, anh).anh.map((a) => a.fileId))
      .toEqual(["a1", "chung", "b1"]);
  });
});

describe("the Ready to ship qua ranh gioi khach", () => {
  const nguon = [dungNguonSanSang("rts:D90001", nhom.get("rts:D90001")!, {
    [TM_XU_LY_A]: [{ fileId: "a1", ten: "1.jpg" }],
  })];

  it("dungNoiDung chep DUNG ba truong moi mon, khong chep gi noi bo", () => {
    const { muc } = dungNoiDung(nguon, [{ ma: "rts:D90001", anh: ["a1"] }]);
    expect(muc).toHaveLength(1);
    expect(muc[0].maMau).toBe("D90001");
    expect(muc[0].sanSang).toEqual([
      { chatLieu: "18KW", size: "4.75", trongLuong: 3.67 },
      { chatLieu: "18KW", size: "5", trongLuong: 3.72 },
    ]);
    expect(Object.keys(muc[0]).sort()).toEqual(
      ["anh", "chatLieu", "loaiSp", "maMau", "mau", "sanSang", "size", "tlVang"],
    );
    const json = JSON.stringify(muc);
    expect(json).not.toContain("900001"); // SKU
    expect(json).not.toContain("DIARI"); // chuoi chi tiet
    expect(json).not.toContain("drive.google.com");
  });

  it("dungMucDeChon mang khoa rts: va danh sach mon", () => {
    const [m] = dungMucDeChon(nguon);
    expect(m.ma).toBe("rts:D90001");
    expect(m.sanSang).toHaveLength(2);
  });

  it("mau tab Catalogue-OL giu dung hinh dang cu — khong co truong sanSang", () => {
    const chinh = anhXaBang(bangMau)[0];
    const { muc } = dungNoiDung([{ d: chinh, anh: [] }], [{ ma: khoaMau(chinh), anh: [] }]);
    expect(muc).toHaveLength(1);
    expect("sanSang" in muc[0]).toBe(false);
    expect("sanSang" in dungMucDeChon([{ d: chinh, anh: [] }])[0]).toBe(false);
  });
});
```

Tạo `tests/modules/catalogue-share/lay-nguon-theo-ma.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { anhXaBang } from "@/modules/sheet/catalogue.mapper";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import { bangMau } from "../sheet/fixtures/bang-mau";
import { TM_XU_LY_A, TM_XU_LY_B, bangSanSang } from "../sheet/fixtures/bang-san-sang";

const layDanhSachCatalogue = vi.fn();
const layDanhSachSanSang = vi.fn();
const layAnhCuaMau = vi.fn();
// Khong mo ket noi co so du lieu: ham duoc kiem khong dung toi no.
vi.mock("@/db/client", () => ({ db: {} }));
vi.mock("@/modules/sheet/catalogue.service", () => ({
  layDanhSachCatalogue, layDanhSachSanSang, layAnhCuaMau,
}));

const { layNguonTheoMa } = await import("@/modules/catalogue-share/chia-se.service");
const { khoaMau } = await import("@/modules/catalogue-share/chia-se.model");

const conHang = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);

beforeEach(() => {
  layDanhSachCatalogue.mockReset();
  layDanhSachSanSang.mockReset();
  layDanhSachSanSang.mockResolvedValue({ ds: conHang, luc: null, coTep: true });
  layAnhCuaMau.mockReset();
  layAnhCuaMau.mockImplementation(async (id: string) =>
    id === TM_XU_LY_A ? [{ fileId: "a1", ten: "a.jpg" }]
      : id === TM_XU_LY_B ? [{ fileId: "b1", ten: "b.jpg" }]
        : []);
});

describe("layNguonTheoMa — khoa Ready to ship", () => {
  it("gio chi co mon Ready to ship thi KHONG doc tab Catalogue-OL", async () => {
    const nguon = await layNguonTheoMa(["rts:D90001"]);
    expect(layDanhSachCatalogue).not.toHaveBeenCalled();
    expect(nguon).toHaveLength(1);
    expect(nguon[0].d.khoa).toBe("rts:D90001");
    expect(nguon[0].d.sanSang).toHaveLength(2);
    expect(nguon[0].anh.map((a) => a.fileId)).toEqual(["a1"]);
  });

  it("gio tron: mau tab Catalogue-OL va mon Ready to ship cung ve", async () => {
    const chinh = anhXaBang(bangMau)[0];
    layDanhSachCatalogue.mockResolvedValue([chinh]);
    const nguon = await layNguonTheoMa([khoaMau(chinh), "rts:C90003"]);
    expect(nguon.map((n) => khoaMau(n.d))).toEqual([khoaMau(chinh), "rts:C90003"]);
  });

  it("mot thu muc doc loi chi lam thieu anh cua no", async () => {
    layAnhCuaMau.mockRejectedValue(new Error("Drive hong"));
    const gianDiep = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const nguon = await layNguonTheoMa(["rts:D90001"]);
      expect(nguon).toHaveLength(1);
      expect(nguon[0].anh).toEqual([]);
    } finally {
      gianDiep.mockRestore();
    }
  });

  it("ma da ban het hay khong con tren sheet thi bien mat", async () => {
    expect(await layNguonTheoMa(["rts:P90005", "rts:KHONG-CO"])).toEqual([]);
  });
});
```

Tạo `tests/app/xem-truoc-san-sang.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import type { MucDeChon } from "@/modules/catalogue-share/chia-se.model";

// Module that keo theo server action; ham duoc kiem khong goi hook nao.
vi.mock("@/messages/dung-chu", async () => {
  const { boChu } = await import("@/messages");
  return {
    useChu: () => boChu("vi"),
    NguonNgonNgu: ({ children }: { children: unknown }) => children,
  };
});

const { dungMuc } = await import("@/app/catalogue/tao/xem-truoc");

const CO_SAN: MucDeChon = {
  ma: "rts:D90001", maMau: "D90001", loaiSp: "Ring", chatLieu: "18KW", mau: null, size: null,
  tlVang: null, anh: [], sanSang: [{ chatLieu: "18KW", size: "4.75", trongLuong: 3.67 }],
};
const THUONG: MucDeChon = {
  ma: "D1", maMau: "D1", loaiSp: null, chatLieu: null, mau: null, size: null, tlVang: null, anh: [],
};

describe("Xem truoc — the Ready to ship", () => {
  it("mang danh sach mon sang, de xem truoc khop voi trang khach", () => {
    expect(dungMuc([CO_SAN], {}, {}, {})[0].sanSang).toEqual(CO_SAN.sanSang);
  });

  it("mau thuong khong co truong sanSang", () => {
    expect("sanSang" in dungMuc([THUONG], {}, {}, {})[0]).toBe(false);
  });
});
```

- [ ] **Step 2: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/catalogue-share/san-sang.model.test.ts tests/modules/catalogue-share/lay-nguon-theo-ma.test.ts tests/app/xem-truoc-san-sang.test.ts`
Expected: FAIL — `Failed to resolve import "@/modules/catalogue-share/san-sang.model"`; `dungMuc is not a function`.

- [ ] **Step 3: Thêm `MonSanSang` và hai trường của `DongCatalogue`**

Trong `src/modules/sheet/catalogue.mapper.ts`:

a) Ngay trước `export type DongCatalogue = {` thêm:

```ts
/**
 * Mot mon hang co san trong the Ready to ship (02/12/2026). BA truong nay — va chi ba
 * truong nay — duoc phep toi tay khach (anh chot quyet dinh 2 va 4): trong luong dung
 * nhu sheet ghi, size va chat lieu tung mon. SKU, chuoi chi tiet, o chu, lien ket
 * Drive KHONG nam o day.
 */
export type MonSanSang = { chatLieu: string | null; size: string | null; trongLuong: number | null };

```

b) Trong `DongCatalogue`, thay:

```ts
  moTa1: string | null;
  moTa2: string | null;
  co: CoBatThuong[];
};
```

bằng:

```ts
  moTa1: string | null;
  moTa2: string | null;
  co: CoBatThuong[];
  /**
   * Khoa chon dat san. CHI the Ready to ship co (02/12/2026): khoa "rts:<ma>" khong
   * suy ra duoc tu maMau / dongSheet nhu dong tab Catalogue-OL. Xem khoaMau.
   */
  khoa?: string;
  /** Cac mon cua the Ready to ship, theo thu tu dong tren sheet. */
  sanSang?: MonSanSang[];
};
```

- [ ] **Step 4: Sửa `chia-se.model.ts`**

a) Thay dòng import:

```ts
import type { DongCatalogue } from "@/modules/sheet/catalogue.mapper";
```

bằng:

```ts
import type { DongCatalogue, MonSanSang } from "@/modules/sheet/catalogue.mapper";
```

b) Trong `MucCatalogue`, thay:

```ts
  thongSoThem?: ThongSoThem[];
};

/** Mot dong thong so sale go tay: nhan trai, gia tri phai — hien nhu cac thong so khac. */
```

bằng:

```ts
  thongSoThem?: ThongSoThem[];
  /**
   * Co truong nay = the hang CO SAN (tab Ready to ship, 02/12/2026): khach thay "Co
   * san" va tung mon. Moi mon chi ba truong cua MonSanSang — quyet dinh rieng tu da
   * chot, khong phai du lieu noi bo chep sang. Catalogue cu khong co truong nay.
   */
  sanSang?: MonSanSang[];
};

/** Mot dong thong so sale go tay: nhan trai, gia tri phai — hien nhu cac thong so khac. */
```

c) Thay thân `khoaMau`:

```ts
export function khoaMau(d: DongCatalogue): string {
  return d.maMau ?? `dong-${d.dongSheet}`;
}
```

bằng:

```ts
export function khoaMau(d: DongCatalogue): string {
  // The Ready to ship mang khoa dat san "rts:<ma>" — xem khoaSanSang.
  return d.khoa ?? d.maMau ?? `dong-${d.dongSheet}`;
}

/**
 * Chep tung mon qua DUNG ba truong duoc phep — khong spread: DongCatalogue la du lieu
 * noi bo, mot truong them vao do sau nay khong duoc tu lot qua ranh gioi khach.
 */
function chepMon(ds: readonly MonSanSang[]): MonSanSang[] {
  return ds.map((m) => ({ chatLieu: m.chatLieu, size: m.size, trongLuong: m.trongLuong }));
}
```

d) Trong `dungNoiDung`, thay:

```ts
      ...(gioiThieu ? { gioiThieu } : {}),
      ...(thongSoThem.length > 0 ? { thongSoThem } : {}),
    });
```

bằng:

```ts
      ...(gioiThieu ? { gioiThieu } : {}),
      ...(thongSoThem.length > 0 ? { thongSoThem } : {}),
      ...(n.d.sanSang ? { sanSang: chepMon(n.d.sanSang) } : {}),
    });
```

e) Trong `dungMucDeChon`, thay:

```ts
    anh: anh.map((a) => ({ fileId: a.fileId, ten: a.ten })),
  }));
}
```

bằng:

```ts
    anh: anh.map((a) => ({ fileId: a.fileId, ten: a.ten })),
    ...(d.sanSang ? { sanSang: chepMon(d.sanSang) } : {}),
  }));
}
```

- [ ] **Step 5: Viết `san-sang.model.ts`**

Tạo `src/modules/catalogue-share/san-sang.model.ts`:

```ts
import type { DongCatalogue, MonSanSang } from "@/modules/sheet/catalogue.mapper";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import { khoaSanSang, type DongSanSang } from "@/modules/sheet/san-sang.mapper";
import type { NguonMau } from "./chia-se.model";

/**
 * Gom mon Ready to ship thanh the gui khach (02/12/2026). Ham THUAN — test duoc.
 *
 * Mon cung ma gop MOT the, the liet ke tung mon (anh chot quyet dinh 4). The dung
 * thanh mot NguonMau binh thuong de moi buoc sau — chon anh, loi gioi thieu, thu tu,
 * bo cuc, tao link — chay nguyen nhu mau tab Catalogue-OL.
 */

/** Mon theo khoa, CHI nhung khoa duoc hoi; bo mon da ban va mon khong co ma. */
export function nhomSanSang(
  ds: readonly DongSanSang[],
  canLay: ReadonlySet<string>,
): Map<string, DongSanSang[]> {
  const nhom = new Map<string, DongSanSang[]>();
  for (const d of ds) {
    if (d.daBan) continue;
    const k = khoaSanSang(d);
    if (k === null || !canLay.has(k)) continue;
    const cu = nhom.get(k);
    if (cu) cu.push(d);
    else nhom.set(k, [d]);
  }
  return nhom;
}

/** Cac gia tri khac nhau theo thu tu gap, noi bang ", ". Khong co gi -> null. */
function khacNhau(gt: readonly (string | null)[]): string | null {
  const ra: string[] = [];
  for (const v of gt) if (v !== null && !ra.includes(v)) ra.push(v);
  return ra.length > 0 ? ra.join(", ") : null;
}

/**
 * Mot the tu cac mon cung khoa. `mon` khong rong (nhomSanSang bao dam).
 *
 * Size chung chi co khi the co MOT mon: nhieu mon thi size nam o tung dong mon. TL vang
 * de null — "Trong luong" cua tab nay la tong trong luong mon, khong phai TL vang, va
 * khach thay no o dong mon (xem thongSo).
 *
 * Anh = hop thu muc "Hinh da xu ly" cua cac mon, theo thu tu dong, bo trung fileId.
 */
export function dungNguonSanSang(
  khoa: string,
  mon: readonly DongSanSang[],
  anhTheoThuMuc: Readonly<Record<string, readonly AnhTrongThuMuc[]>>,
): NguonMau {
  const dau = mon[0];
  const sanSang: MonSanSang[] = mon.map((m) => ({
    chatLieu: m.chatLieu, size: m.size, trongLuong: m.trongLuong,
  }));
  const d: DongCatalogue = {
    dongSheet: dau.dongSheet,
    sku: null,
    maMau: dau.ma,
    mo: null,
    so: null,
    dongSp: null,
    loaiSp: khacNhau(mon.map((m) => m.loai)),
    mau: null,
    oChu: null,
    chiTiet: null,
    chatLieu: khacNhau(mon.map((m) => m.chatLieu)),
    loaiXoan: null,
    tlVang: null,
    size: mon.length === 1 ? dau.size : null,
    fileIdAnh: null,
    urlThuMuc: null,
    idThuMuc: null,
    urlAnhConcept: null,
    urlClipTho: null,
    urlClipDaXuLy: null,
    tenClipDaXuLy: null,
    moTa1: null,
    moTa2: null,
    co: [],
    khoa,
    sanSang,
  };

  const anh: AnhTrongThuMuc[] = [];
  const daCo = new Set<string>();
  const daXet = new Set<string>();
  for (const m of mon) {
    if (!m.idThuMuc || daXet.has(m.idThuMuc)) continue;
    daXet.add(m.idThuMuc);
    for (const a of anhTheoThuMuc[m.idThuMuc] ?? []) {
      if (daCo.has(a.fileId)) continue;
      daCo.add(a.fileId);
      anh.push({ fileId: a.fileId, ten: a.ten });
    }
  }
  return { d, anh };
}
```

- [ ] **Step 6: Sửa `layNguonTheoMa` trong `chia-se.service.ts`**

a) Thay dòng import:

```ts
import { layAnhCuaMau, layDanhSachCatalogue } from "@/modules/sheet/catalogue.service";
```

bằng:

```ts
import {
  layAnhCuaMau, layDanhSachCatalogue, layDanhSachSanSang,
} from "@/modules/sheet/catalogue.service";
import { laKhoaSanSang } from "@/modules/sheet/san-sang.mapper";
import { dungNguonSanSang, nhomSanSang } from "./san-sang.model";
```

b) Thay toàn bộ hàm `layNguonTheoMa` (cả chú thích phía trên) bằng:

```ts
/**
 * Lay dong bang tinh + thu vien anh cho mot loat khoa.
 *
 * Hai loai khoa (02/12/2026): khoa tab Catalogue-OL di duong cu; khoa "rts:" lay tu
 * tab Ready to ship, gom mon cung ma thanh MOT the. Gio chi co mot loai thi khong doc
 * tab kia — tab nay hong khong lam hong gio chi co mon cua tab con lai.
 *
 * Doc thu vien anh SONG SONG: 20 mau ma goi tuan tu thi man hinh tao catalogue
 * doi hang chuc giay. layAnhCuaMau co bo dem 10 phut nen goi lai khong ton kem.
 */
export async function layNguonTheoMa(ma: string[]): Promise<NguonMau[]> {
  const canChinh = new Set(ma.filter((k) => !laKhoaSanSang(k)));
  const canSanSang = new Set(ma.filter(laKhoaSanSang));
  const chinh = canChinh.size > 0 ? await layNguonChinh(canChinh) : [];
  const sanSang = canSanSang.size > 0 ? await layNguonSanSang(canSanSang) : [];
  return [...chinh, ...sanSang];
}

async function layNguonChinh(canLay: ReadonlySet<string>): Promise<NguonMau[]> {
  const ds = (await layDanhSachCatalogue()).filter((d) => canLay.has(khoaMau(d)));

  return Promise.all(
    ds.map(async (d) => {
      if (!d.idThuMuc) return { d, anh: [] as AnhTrongThuMuc[] };
      try {
        return { d, anh: await layAnhCuaMau(d.idThuMuc) };
      } catch (loi) {
        // Mot thu muc hong khong duoc lam hong ca man hinh tao catalogue —
        // sale van chon duoc cac mau khac.
        console.error(`[chia-se] loi doc thu muc anh ${d.idThuMuc}:`, loi);
        return { d, anh: [] as AnhTrongThuMuc[] };
      }
    }),
  );
}

/**
 * The Ready to ship cho nhung khoa duoc hoi. layDanhSachSanSang da bo mon da ban; ma
 * het mon (ban het, bi xoa) thi khoa bien mat — nhu mau tab Catalogue-OL bi xoa.
 */
async function layNguonSanSang(canLay: ReadonlySet<string>): Promise<NguonMau[]> {
  const nhom = nhomSanSang((await layDanhSachSanSang()).ds, canLay);

  const thuMuc = new Set<string>();
  for (const mon of nhom.values()) for (const d of mon) if (d.idThuMuc) thuMuc.add(d.idThuMuc);

  const anhTheoThuMuc: Record<string, AnhTrongThuMuc[]> = {};
  await Promise.all(
    [...thuMuc].map(async (id) => {
      try {
        anhTheoThuMuc[id] = await layAnhCuaMau(id);
      } catch (loi) {
        // Mot thu muc hong chi lam thieu anh cua chinh no.
        console.error(`[chia-se] loi doc thu muc anh ${id}:`, loi);
        anhTheoThuMuc[id] = [];
      }
    }),
  );

  return [...nhom].map(([khoa, mon]) => dungNguonSanSang(khoa, mon, anhTheoThuMuc));
}
```

- [ ] **Step 7: Bản Xem trước chép `sanSang`**

Trong `src/app/catalogue/tao/xem-truoc.tsx`:

a) Thay `function dungMuc(` bằng `export function dungMuc(` (chú thích phía trên giữ nguyên).

b) Thay:

```ts
      ...(gt ? { gioiThieu: gt } : {}),
      ...(ts.length > 0 ? { thongSoThem: ts } : {}),
    };
```

bằng:

```ts
      ...(gt ? { gioiThieu: gt } : {}),
      ...(ts.length > 0 ? { thongSoThem: ts } : {}),
      // The Ready to ship: thieu dong nay la xem truoc noi doi — khach se thay "Co
      // san" va tung mon, sale thi khong.
      ...(m.sanSang ? { sanSang: m.sanSang } : {}),
    };
```

- [ ] **Step 8: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/catalogue-share tests/app/xem-truoc-san-sang.test.ts`
Expected: PASS toàn bộ thư mục `catalogue-share` (cũ + mới) và tệp xem trước.

- [ ] **Step 9: Kiểm kiểu**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx tsc --noEmit`
Expected: không có lỗi.

- [ ] **Step 10: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): tạo catalogue có món Ready to ship

Khoá rts:<Mã> đi qua giỏ chọn như khoá thường. layNguonTheoMa gom các món
cùng mã thành một thẻ: mã làm tiêu đề, loại và chất liệu gộp, ảnh là hợp các
thư mục "Hình đã xử lý". Mỗi món tới khách đúng ba trường chất liệu, size,
trọng lượng; catalogue cũ và mẫu tab Catalogue-OL giữ nguyên hình dạng. Bản
Xem trước mang theo danh sách món.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add src/modules/sheet/catalogue.mapper.ts src/modules/catalogue-share/san-sang.model.ts src/modules/catalogue-share/chia-se.model.ts src/modules/catalogue-share/chia-se.service.ts src/app/catalogue/tao/xem-truoc.tsx tests/modules/catalogue-share/san-sang.model.test.ts tests/modules/catalogue-share/lay-nguon-theo-ma.test.ts tests/app/xem-truoc-san-sang.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 7: Khách thấy gì — `thongSo()` + chữ + tóm tắt ở màn tạo

**Files:**
- Modify: `src/app/catalogue/[slug]/bo-cuc-chung.tsx:16-51`
- Modify: `src/app/catalogue/tao/tao-catalogue.tsx:47-62` (`ThongSo`)
- Modify: `src/messages/vi.ts`, `src/messages/en.ts` (mục `san_sang` mới)
- Test: `tests/app/thong-so-san-sang.test.ts`

**Interfaces:**
- Consumes: `MucCatalogue.sanSang?: MonSanSang[]` (Task 6).
- Produces: `thongSo(m, g, t): DongThongSo[]` thêm dòng Ready to ship; `DongThongSo = [nhan, giaTri, kemNhan?]`; khoá chữ `t.san_sang.tinh_trang`, `co_san`, `trong_luong`, `mon_so` (`{n}`), `so_mon` (`{n}`).

- [ ] **Step 1: Thêm chữ**

Trong `src/messages/vi.ts`, thay:

```ts
    size_nhan: "Size",
  },
  // Trang Huong dan: noi dung dai, nam o huong-dan.vi.ts.
```

bằng:

```ts
    size_nhan: "Size",
  },
  // Muc READY TO SHIP (02/12/2026): tab "Catalogue - OL Ready to ship". Thiet ke:
  // docs/superpowers/specs/2026-12-02-ready-to-ship-design.md
  san_sang: {
    // Bon chu dau la chu KHACH doc, tren the catalogue gui khach.
    tinh_trang: "Tình trạng",
    co_san: "Có sẵn",
    trong_luong: "Trọng lượng",
    // {n} = so thu tu mon trong the, tu 1.
    mon_so: "Món {n}",
    // Man tao catalogue: the Ready to ship co may mon.
    so_mon: "{n} món",
  },
  // Trang Huong dan: noi dung dai, nam o huong-dan.vi.ts.
```

Trong `src/messages/en.ts`, thay:

```ts
    size_nhan: "Size",
  },
  huong_dan: HUONG_DAN_EN,
```

bằng:

```ts
    size_nhan: "Size",
  },
  san_sang: {
    tinh_trang: "Availability",
    co_san: "Ready to ship",
    trong_luong: "Weight",
    mon_so: "Piece {n}",
    so_mon: "{n} pieces",
  },
  huong_dan: HUONG_DAN_EN,
```

- [ ] **Step 2: Viết test (thất bại)**

Tạo `tests/app/thong-so-san-sang.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { MucCatalogue } from "@/modules/catalogue-share/chia-se.model";
import {
  BO_CUC,
  GIAO_DIEN_MAC_DINH,
  type BoCuc,
  type GiaoDienCatalogue,
} from "@/modules/catalogue-share/giao-dien.model";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { chuThongSo, thongSo } = await import("@/app/catalogue/[slug]/bo-cuc-chung");
const { ThanCatalogue } = await import("@/app/catalogue/[slug]/bo-cuc");

const t = boChu("vi");
const mon = (chatLieu: string, size: string | null, trongLuong: number | null) =>
  ({ chatLieu, size, trongLuong });

function gd(hien?: Partial<GiaoDienCatalogue["hien"]>, boCuc: BoCuc = "danh-sach"): GiaoDienCatalogue {
  return { ...GIAO_DIEN_MAC_DINH, boCuc, hien: { ...GIAO_DIEN_MAC_DINH.hien, ...hien } };
}

const MOT_MON: MucCatalogue = {
  maMau: "P90010", loaiSp: "Pendant", chatLieu: "14KY", mau: null, size: "16inch", tlVang: null,
  anh: [], sanSang: [mon("14KY", "16inch", 2.1)],
};
const CUNG_VANG: MucCatalogue = {
  maMau: "D90001", loaiSp: "Ring", chatLieu: "18KW", mau: null, size: null, tlVang: null,
  anh: [{ fileId: "a-1", ten: "IMG_1.jpg" }],
  sanSang: [mon("18KW", "4.75", 3.67), mon("18KW", "5", 3.72)],
};
const KHAC_VANG: MucCatalogue = {
  maMau: "C90003", loaiSp: "Chain", chatLieu: "18KY, 18KW", mau: null, size: null, tlVang: null,
  anh: [], sanSang: [mon("18KY", "18inch", 54.05), mon("18KW", "20inch", null)],
};

const MON_1 = t.san_sang.mon_so.replace("{n}", "1");
const MON_2 = t.san_sang.mon_so.replace("{n}", "2");

describe("thongSo — the Ready to ship", () => {
  it("mot mon: Size nhu cu, them Tinh trang: Co san va Trong luong", () => {
    expect(thongSo(MOT_MON, gd(), t)).toEqual([
      [t.catalogue_sheet.cot_loai_sp, "Pendant"],
      [t.catalogue_sheet.cot_chat_lieu, "14KY"],
      [t.catalogue_sheet.cot_size, "16inch"],
      [t.san_sang.tinh_trang, t.san_sang.co_san],
      [t.san_sang.trong_luong, "2,10 g"],
    ]);
  });

  it("nhieu mon cung chat lieu: moi mon mot dong, kem nhan, khong lap chat lieu", () => {
    expect(thongSo(CUNG_VANG, gd(), t)).toEqual([
      [t.catalogue_sheet.cot_loai_sp, "Ring"],
      [t.catalogue_sheet.cot_chat_lieu, "18KW"],
      [t.san_sang.tinh_trang, t.san_sang.co_san],
      [MON_1, "Size 4.75 · 3,67 g", true],
      [MON_2, "Size 5 · 3,72 g", true],
    ]);
  });

  it("nhieu mon khac chat lieu: chat lieu dung dau tung dong; mon khong co trong luong thi bo phan do", () => {
    expect(thongSo(KHAC_VANG, gd(), t).slice(3)).toEqual([
      [MON_1, "18KY · Size 18inch · 54,05 g", true],
      [MON_2, "18KW · Size 20inch", true],
    ]);
  });

  it("tat Size va TL vang: dong mon chi con chat lieu khi khac nhau, khong con gi thi bo dong", () => {
    const tat = gd({ size: false, tlVang: false });
    expect(thongSo(CUNG_VANG, tat, t)).toEqual([
      [t.catalogue_sheet.cot_loai_sp, "Ring"],
      [t.catalogue_sheet.cot_chat_lieu, "18KW"],
      [t.san_sang.tinh_trang, t.san_sang.co_san],
    ]);
    expect(thongSo(KHAC_VANG, tat, t).slice(3)).toEqual([[MON_1, "18KY", true], [MON_2, "18KW", true]]);
    expect(thongSo(MOT_MON, tat, t)).not.toContainEqual([t.san_sang.trong_luong, "2,10 g"]);
  });

  it("dong sale tu go van noi vao SAU cung", () => {
    const ts = thongSo({ ...MOT_MON, thongSoThem: [{ nhan: "Khắc tên", giaTri: "Miễn phí" }] }, gd(), t);
    expect(ts.at(-1)).toEqual(["Khắc tên", "Miễn phí", true]);
  });

  it("bo cuc chi in gia tri van in nhan cua dong mon", () => {
    expect(chuThongSo([MON_1, "Size 4.75 · 3,67 g", true])).toBe(`${MON_1}: Size 4.75 · 3,67 g`);
    expect(chuThongSo([t.san_sang.tinh_trang, t.san_sang.co_san])).toBe(t.san_sang.co_san);
  });
});

describe("the Ready to ship — hien o moi bo cuc", () => {
  it.each(BO_CUC)("%s: khach thay Co san va tung mon", (boCuc) => {
    const html = renderToStaticMarkup(createElement(ThanCatalogue, { muc: [CUNG_VANG], g: gd({}, boCuc), t }));
    expect(html).toContain(t.san_sang.co_san);
    expect(html).toContain("Size 4.75 · 3,67 g");
    expect(html).toContain("Size 5 · 3,72 g");
  });
});
```

- [ ] **Step 3: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/thong-so-san-sang.test.ts`
Expected: FAIL — các mong đợi có `Có sẵn` / `Món 1` không khớp (`thongSo` chưa vẽ dòng Ready to ship).

- [ ] **Step 4: Sửa `thongSo()`**

Trong `src/app/catalogue/[slug]/bo-cuc-chung.tsx`, thay toàn bộ đoạn từ dòng `export function thongSo(` tới hết hàm `chuThongSo` (gồm chú thích của `DongThongSo` và `chuThongSo`):

```ts
export function thongSo(m: MucCatalogue, g: GiaoDienCatalogue, t: BoChu): DongThongSo[] {
  const tatCa: [boolean, string, string | null][] = [
    [g.hien.loaiSp, t.catalogue_sheet.cot_loai_sp, m.loaiSp],
    [g.hien.chatLieu, t.catalogue_sheet.cot_chat_lieu, m.chatLieu],
    [g.hien.mau, t.catalogue_sheet.cot_mau, m.mau],
    [g.hien.size, t.catalogue_sheet.cot_size, m.size],
    [g.hien.tlVang, t.catalogue_sheet.cot_tl_vang, gam(m.tlVang)],
  ];
  return [
    ...tatCa
      .filter((x): x is [boolean, string, string] => x[0] && x[2] !== null)
      .map(([, nhan, v]): DongThongSo => [nhan, v]),
    ...(m.thongSoThem ?? []).map((x): DongThongSo => [x.nhan, x.giaTri, true]),
  ];
}

/**
 * Mot dong thong so. Co `sale` khi day la dong sale tu go, va dau hieu do chi dung cho
 * MOT viec: bo cuc nao chi in GIA TRI (Danh sach, Luoi anh, ThongSoDong) thi dong sale
 * phai keo nhan theo, khong thi khach doc ra "Mien phi" tro troi giua mot hang thong so.
 */
export type DongThongSo = [nhan: string, giaTri: string, sale?: boolean];

/** Chu cho mot dong khi bo cuc khong ve nhan rieng — quy tac nam DUNG mot cho. */
export function chuThongSo([nhan, v, sale]: DongThongSo): string {
  return sale ? `${nhan}: ${v}` : v;
}
```

bằng:

```ts
export function thongSo(m: MucCatalogue, g: GiaoDienCatalogue, t: BoChu): DongThongSo[] {
  const tatCa: [boolean, string, string | null][] = [
    [g.hien.loaiSp, t.catalogue_sheet.cot_loai_sp, m.loaiSp],
    [g.hien.chatLieu, t.catalogue_sheet.cot_chat_lieu, m.chatLieu],
    [g.hien.mau, t.catalogue_sheet.cot_mau, m.mau],
    [g.hien.size, t.catalogue_sheet.cot_size, m.size],
    [g.hien.tlVang, t.catalogue_sheet.cot_tl_vang, gam(m.tlVang)],
  ];
  return [
    ...tatCa
      .filter((x): x is [boolean, string, string] => x[0] && x[2] !== null)
      .map(([, nhan, v]): DongThongSo => [nhan, v]),
    ...thongSoSanSang(m, g, t),
    ...(m.thongSoThem ?? []).map((x): DongThongSo => [x.nhan, x.giaTri, true]),
  ];
}

/**
 * Dong thong so cua the Ready to ship (02/12/2026). Mau khong co `sanSang` -> rong, nen
 * catalogue cu va mau tab Catalogue-OL khong doi mot dong nao.
 *
 *  - "Tinh trang: Co san" LUON hien: day la dieu khach can biet nhat ve the nay.
 *  - Mot mon: size da o dong Size phia tren (m.size); them dong Trong luong.
 *  - Nhieu mon: moi mon mot dong "Mon n". Gia tri phai TU DOC HIEU ("Size 4.75 ·
 *    3,67 g") vi mot so bo cuc chi in gia tri, va dong mon bat `kemNhan` de cac bo cuc
 *    do in ca "Mon 1:" — mat nhan thi khach khong biet mon nay het o dau.
 *
 * Trong luong theo cong tac g.hien.tlVang, size theo g.hien.size — cung cong tac voi
 * cot cua tab chinh: sale tat mot cho la tat ca hai.
 */
function thongSoSanSang(m: MucCatalogue, g: GiaoDienCatalogue, t: BoChu): DongThongSo[] {
  const mon = m.sanSang;
  if (!mon || mon.length === 0) return [];
  const ra: DongThongSo[] = [[t.san_sang.tinh_trang, t.san_sang.co_san]];

  if (mon.length === 1) {
    const tl = gam(mon[0].trongLuong);
    if (g.hien.tlVang && tl !== null) ra.push([t.san_sang.trong_luong, tl]);
    return ra;
  }

  // Chat lieu tung mon chi hien khi cac mon KHAC nhau — giong nhau thi dong Chat lieu
  // phia tren da noi roi.
  const khacChatLieu = new Set(mon.map((x) => x.chatLieu)).size > 1;
  mon.forEach((x, i) => {
    const phan = [
      khacChatLieu ? x.chatLieu : null,
      g.hien.size && x.size !== null ? `${t.catalogue_sheet.size_nhan} ${x.size}` : null,
      g.hien.tlVang ? gam(x.trongLuong) : null,
    ].filter((p): p is string => p !== null);
    if (phan.length > 0) {
      ra.push([t.san_sang.mon_so.replace("{n}", String(i + 1)), phan.join(" · "), true]);
    }
  });
  return ra;
}

/**
 * Mot dong thong so. `kemNhan` bat thi bo cuc chi in GIA TRI (Danh sach, Luoi anh,
 * ThongSoDong) van phai in ca nhan. Hai loai dong can no: dong sale tu go (khong thi
 * khach doc ra "Mien phi" tro troi giua mot hang thong so) va dong tung mon cua the
 * Ready to ship (khong thi khach khong biet mon nay het o dau).
 */
export type DongThongSo = [nhan: string, giaTri: string, kemNhan?: boolean];

/** Chu cho mot dong khi bo cuc khong ve nhan rieng — quy tac nam DUNG mot cho. */
export function chuThongSo([nhan, v, kemNhan]: DongThongSo): string {
  return kemNhan ? `${nhan}: ${v}` : v;
}
```

- [ ] **Step 5: Tóm tắt "Có sẵn" ở màn tạo catalogue**

Trong `src/app/catalogue/tao/tao-catalogue.tsx`, hàm `ThongSo`, thay:

```tsx
  const phan = [m.loaiSp, m.chatLieu, m.mau, m.size && `${t.catalogue_sheet.size_nhan} ${m.size}`]
    .filter((x): x is string => Boolean(x));
```

bằng:

```tsx
  // The Ready to ship ghi ro "Co san" va so mon: sale phai nhan ra ngay day la hang co
  // san, va the nhieu mon thi khong co mot size chung de hien.
  const sanSang = m.sanSang
    ? m.sanSang.length > 1
      ? `${t.san_sang.co_san} · ${t.san_sang.so_mon.replace("{n}", String(m.sanSang.length))}`
      : t.san_sang.co_san
    : null;
  const phan = [m.loaiSp, m.chatLieu, m.mau, m.size && `${t.catalogue_sheet.size_nhan} ${m.size}`, sanSang]
    .filter((x): x is string => Boolean(x));
```

- [ ] **Step 6: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app`
Expected: PASS toàn bộ `tests/app` (gồm `thong-so-them`, `bang-mau`, `bo-cuc-xu-huong` cũ và `thong-so-san-sang` mới).

- [ ] **Step 7: Kiểm kiểu**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx tsc --noEmit`
Expected: không có lỗi.

- [ ] **Step 8: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): thẻ khách ghi "Có sẵn" và từng món

thongSo() — nguồn thông số của cả 11 bố cục — thêm dòng Tình trạng: Có sẵn.
Thẻ một món thêm dòng Trọng lượng; thẻ nhiều món liệt kê Món 1, Món 2… với
size, trọng lượng và chất liệu khi các món khác vàng, giá trị tự đọc hiểu và
kèm nhãn ở bố cục chỉ in giá trị. Màn tạo catalogue ghi "Có sẵn · N món".

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add "src/app/catalogue/[slug]/bo-cuc-chung.tsx" src/app/catalogue/tao/tao-catalogue.tsx src/messages/vi.ts src/messages/en.ts tests/app/thong-so-san-sang.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 8: Bảng món Ready to ship — hàm lọc thuần + `BangSanSang`

**Files:**
- Create: `src/modules/sheet/san-sang.view.ts`
- Create: `src/app/admin/catalogue-sheet/o-bang.ts` (hằng lớp ô + `dinhDangGam` dùng chung cho hai bảng)
- Modify: `src/app/admin/catalogue-sheet/bang.tsx:13-26` (bỏ định nghĩa tại chỗ, import từ `o-bang.ts`)
- Create: `src/app/admin/catalogue-sheet/bang-san-sang.tsx`
- Modify: `src/app/admin/catalogue-sheet/chon-mau.tsx:113-124` (`OTich`)
- Modify: `src/messages/vi.ts`, `src/messages/en.ts` (thêm khoá vào `san_sang`)
- Test: `tests/modules/sheet/san-sang.view.test.ts`, `tests/app/bang-san-sang.test.ts`

**Interfaces:**
- Consumes: `DongSanSang`, `khoaSanSang` (Task 1); `tachTuKhoa(q: string | null): string[]` từ `catalogue.view.ts` và `chuanHoaTimKiem` từ `@/lib/vietnamese` (có sẵn).
- Produces:
  - `type BoLocSanSang = { q: string | null; loai: string | null; cl: string | null }`
  - `docBoLocSanSang(sp)`, `locSanSang(ds, loc)`, `cacGiaTri(ds, lay)`, `demThieuMa(ds)`, `dongLapSanSang(ds): Set<number>`, `urlSanSang(sp, doi: Record<string, string | null>): string`
  - `BangSanSang({ ds, t })` (server component, không async)
  - `OTich({ ma, nhan? })`

- [ ] **Step 1: Thêm chữ**

Trong `src/messages/vi.ts`, thay:

```ts
    so_mon: "{n} món",
  },
```

bằng:

```ts
    so_mon: "{n} món",
    // Tu day tro xuong: chu NOI BO, tren man READY TO SHIP.
    thieu_ma: "Thiếu mã — điền cột Mã để gửi khách",
    cung_ma: "Cùng mã",
    // {ma} = cot Ma cua mon.
    cung_ma_giai_thich: "Cùng mã {ma} — tích chọn ở dòng đầu của mã.",
    cot_ma: "Mã",
    cot_loai: "Loại",
    cot_trong_luong: "Trọng lượng (g)",
    cot_chi_tiet: "Chi tiết sản phẩm",
    cot_drive: "Drive",
    anh_tho: "Ảnh thô",
    anh_da_xu_ly: "Ảnh đã xử lý",
  },
```

Trong `src/messages/en.ts`, thay:

```ts
    so_mon: "{n} pieces",
  },
```

bằng:

```ts
    so_mon: "{n} pieces",
    thieu_ma: "No code — fill in the Mã column to send this",
    cung_ma: "Same code",
    cung_ma_giai_thich: "Same code {ma} — tick it on the code's first row.",
    cot_ma: "Code",
    cot_loai: "Type",
    cot_trong_luong: "Weight (g)",
    cot_chi_tiet: "Product details",
    cot_drive: "Drive",
    anh_tho: "Raw photos",
    anh_da_xu_ly: "Edited photos",
  },
```

- [ ] **Step 2: Viết test (thất bại)**

Tạo `tests/modules/sheet/san-sang.view.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import {
  cacGiaTri, demThieuMa, docBoLocSanSang, dongLapSanSang, locSanSang, urlSanSang,
} from "@/modules/sheet/san-sang.view";
import { bangSanSang } from "./fixtures/bang-san-sang";

const ds = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
const sku = (x: readonly { sku: string | null }[]) => x.map((d) => d.sku);
const KHONG = { q: null, loai: null, cl: null };

describe("docBoLocSanSang", () => {
  it("bo khoang trang; o rong la khong loc", () => {
    expect(docBoLocSanSang({ q: "  d90001 ", loai: "", cl: undefined }))
      .toEqual({ q: "d90001", loai: null, cl: null });
  });
});

describe("locSanSang", () => {
  it("khong loc gi thi giu nguyen thu tu sheet", () => {
    expect(sku(locSanSang(ds, KHONG))).toEqual(["900001", "900002", "900003", "900004", "900006"]);
  });

  it("tim theo ma, SKU, chi tiet — khong dau, khong hoa thuong, moi tu phai co", () => {
    expect(sku(locSanSang(ds, { ...KHONG, q: "d90001" }))).toEqual(["900001", "900002"]);
    expect(sku(locSanSang(ds, { ...KHONG, q: "900003" }))).toEqual(["900003"]);
    expect(sku(locSanSang(ds, { ...KHONG, q: "chain 18kw" }))).toEqual(["900004"]);
    expect(sku(locSanSang(ds, { ...KHONG, q: "ĐIARI" }))).toEqual(["900001", "900002"]);
  });

  it("loc Loai va Chat lieu dung gia tri", () => {
    expect(sku(locSanSang(ds, { ...KHONG, loai: "Chain" }))).toEqual(["900003", "900004"]);
    expect(sku(locSanSang(ds, { ...KHONG, cl: "18KW" }))).toEqual(["900001", "900002", "900004"]);
  });
});

describe("cacGiaTri", () => {
  it("gia tri khac nhau, xep theo chu cai, bo o trong", () => {
    expect(cacGiaTri(ds, (d) => d.loai)).toEqual(["Chain", "Earring", "Ring"]);
    expect(cacGiaTri(ds, (d) => d.size)).toEqual(["18inch", "20inch", "4.75", "5"]);
  });
});

describe("demThieuMa va dongLapSanSang", () => {
  it("dem mon khong ma", () => {
    expect(demThieuMa(ds)).toBe(1);
  });

  it("dong lap: cac dong SAU cua cung mot ma; mon khong ma khong tinh", () => {
    expect([...dongLapSanSang(ds)]).toEqual([5, 7]);
  });
});

describe("urlSanSang", () => {
  it("giu tham so dang co, doi tham so moi, luon o kieu xem Ready to ship", () => {
    expect(urlSanSang({ q: "d9", loai: "Ring", trang: "2" }, { trang: "3" }))
      .toBe("/admin/catalogue-sheet?q=d9&loai=Ring&trang=3&xem=san-sang");
  });

  it("gia tri null la bo tham so", () => {
    expect(urlSanSang({ q: "d9", xem: "san-sang" }, { q: null })).toBe("/admin/catalogue-sheet?xem=san-sang");
  });
});
```

Tạo `tests/app/bang-san-sang.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import { TM_THO_A, bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { BangSanSang } = await import("@/app/admin/catalogue-sheet/bang-san-sang");

const t = boChu("vi");
const conHang = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
const ve = (ds = conHang) => renderToStaticMarkup(createElement(BangSanSang, { ds, t }));
const dem = (html: string, chuoi: string) => html.split(chuoi).length - 1;

describe("BangSanSang", () => {
  it("moi ma DUNG MOT o tich, mang khoa rts:", () => {
    const html = ve();
    expect(dem(html, 'data-chon="rts:D90001"')).toBe(1);
    expect(dem(html, 'data-chon="rts:C90003"')).toBe(1);
    expect(dem(html, "data-chon=")).toBe(2);
  });

  it("dong sau cua cung ma ghi Cung ma", () => {
    expect(dem(ve(), `>${t.san_sang.cung_ma}<`)).toBe(2);
  });

  it("mon khong ma: khong o tich, ghi Thieu ma kem cach sua", () => {
    const html = ve(conHang.filter((d) => d.ma === null));
    expect(html).not.toContain("data-chon=");
    expect(html).toContain(t.san_sang.thieu_ma);
  });

  it("o tich doc ten bang MA, khong phai khoa noi bo rts:", () => {
    expect(ve()).toContain(`aria-label="${t.chia_se.chon_o_nhan.replace("{ma}", "D90001")}"`);
  });

  it("trong luong dau phay; chua co anh thi noi ro", () => {
    const html = ve();
    expect(html).toContain("3,67");
    expect(html).toContain(t.catalogue_sheet.chua_co_anh);
  });

  it("link Drive mo thu muc anh tho va anh da xu ly cho sale", () => {
    const html = ve();
    expect(html).toContain(`href="https://drive.google.com/drive/folders/${TM_THO_A}"`);
    expect(html).toContain(t.san_sang.anh_tho);
    expect(html).toContain(t.san_sang.anh_da_xu_ly);
  });
});
```

- [ ] **Step 3: Chạy test, thấy thất bại**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.view.test.ts tests/app/bang-san-sang.test.ts`
Expected: FAIL — không resolve được `@/modules/sheet/san-sang.view` và `@/app/admin/catalogue-sheet/bang-san-sang`.

- [ ] **Step 4: Viết `san-sang.view.ts`**

Tạo `src/modules/sheet/san-sang.view.ts`:

```ts
import { chuanHoaTimKiem } from "@/lib/vietnamese";
import { tachTuKhoa } from "./catalogue.view";
import { khoaSanSang, type DongSanSang } from "./san-sang.mapper";

/**
 * Loc va dem cho man READY TO SHIP (02/12/2026). Ham THUAN — test duoc.
 *
 * Bo loc gon, nam tren URL: q (tim), loai, cl (chat lieu). Khong dung chung bo loc tab
 * Catalogue-OL: bo do gan chat voi cot MO, SO, loai xoan, canh bao ma tab nay khong co.
 */

export type BoLocSanSang = { q: string | null; loai: string | null; cl: string | null };

function chuoi(v: string | undefined): string | null {
  const s = v?.trim();
  return s ? s : null;
}

export function docBoLocSanSang(sp: Record<string, string | undefined>): BoLocSanSang {
  return { q: chuoi(sp.q), loai: chuoi(sp.loai), cl: chuoi(sp.cl) };
}

/**
 * Tim tren SKU, ma va chuoi chi tiet — khong dau, khong hoa thuong, moi tu phai co
 * (giong o tim cua tab chinh). Loai va Chat lieu so khop dung gia tri.
 */
export function locSanSang(ds: readonly DongSanSang[], loc: BoLocSanSang): DongSanSang[] {
  const tuKhoa = tachTuKhoa(loc.q);
  return ds.filter((d) => {
    if (loc.loai !== null && d.loai !== loc.loai) return false;
    if (loc.cl !== null && d.chatLieu !== loc.cl) return false;
    if (tuKhoa.length === 0) return true;
    const kho = chuanHoaTimKiem(
      [d.sku, d.ma, d.chiTiet].filter((x): x is string => x !== null).join(" "),
    );
    return tuKhoa.every((tu) => kho.includes(tu));
  });
}

/** Gia tri khac nhau cua mot cot, xep theo chu cai tieng Viet — cho o chon. */
export function cacGiaTri(
  ds: readonly DongSanSang[],
  lay: (d: DongSanSang) => string | null,
): string[] {
  const tap = new Set<string>();
  for (const d of ds) {
    const v = lay(d);
    if (v !== null) tap.add(v);
  }
  return [...tap].sort((a, b) => a.localeCompare(b, "vi", { sensitivity: "base" }));
}

/** So mon chua gui khach duoc vi thieu ma (quyet dinh 3b). */
export function demThieuMa(ds: readonly DongSanSang[]): number {
  return ds.filter((d) => khoaSanSang(d) === null).length;
}

/**
 * So dong cua nhung mon LAP LAI mot ma da gap truoc do trong danh sach dang hien.
 *
 * Cung ly do voi dongLapMa cua tab chinh: hai o tich cung mot khoa thi tich cai nay
 * cai kia cung tich. Nen chi dong DAU cua moi ma co o tich, cac dong sau ghi "Cung ma".
 * Mon khong ma khong co khoa nen khong bao gio la dong lap.
 */
export function dongLapSanSang(ds: readonly DongSanSang[]): Set<number> {
  const daGap = new Set<string>();
  const lap = new Set<number>();
  for (const d of ds) {
    const k = khoaSanSang(d);
    if (k === null) continue;
    if (daGap.has(k)) lap.add(d.dongSheet);
    else daGap.add(k);
  }
  return lap;
}

/** URL cua man READY TO SHIP: giu tham so dang co, doi `doi` (null = bo), luon xem=san-sang. */
export function urlSanSang(
  sp: Record<string, string | undefined>,
  doi: Record<string, string | null>,
): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (v && k !== "xem" && !(k in doi)) q.set(k, v);
  for (const [k, v] of Object.entries(doi)) if (v) q.set(k, v);
  q.set("xem", "san-sang");
  return `/admin/catalogue-sheet?${q.toString()}`;
}
```

- [ ] **Step 5: `OTich` nhận nhãn đọc**

Trong `src/app/admin/catalogue-sheet/chon-mau.tsx`, thay:

```tsx
export function OTich({ ma }: { ma: string }) {
  const t = useChu();
  return (
    <input
      type="checkbox"
      data-chon={ma}
      defaultChecked={false}
      aria-label={t.chia_se.chon_o_nhan.replace("{ma}", ma)}
```

bằng:

```tsx
export function OTich({
  ma,
  nhan,
}: {
  ma: string;
  /** Ten doc cho nguoi dung. Mac dinh la chinh khoa; mon Ready to ship truyen cot Ma (khong co "rts:"). */
  nhan?: string;
}) {
  const t = useChu();
  return (
    <input
      type="checkbox"
      data-chon={ma}
      defaultChecked={false}
      aria-label={t.chia_se.chon_o_nhan.replace("{ma}", nhan ?? ma)}
```

- [ ] **Step 6: Tách hằng số ô bảng dùng chung — `o-bang.ts`**

Hai bảng (tab Catalogue-OL và Ready to ship) phải cùng kích thước ô. Chép hằng số sang tệp thứ hai là để chúng lệch nhau ở lần sửa sau, nên chuyển chúng ra một chỗ.

Tạo `src/app/admin/catalogue-sheet/o-bang.ts`:

```ts
/**
 * Lop o dung CHUNG cho moi bang cua man catalogue-sheet: bang tab Catalogue-OL
 * (bang.tsx) va bang Ready to ship (bang-san-sang.tsx). Hai bang dung canh nhau qua
 * thanh chon kieu xem, lech nhau mot nhip dem la thay ngay.
 *
 * Dem ngang 12px thay vi 16px va doc 10px thay vi 12px: 16 cot nhan voi 8px tiet kiem
 * la gan mot cot. Cham vao con so nay thi nho do lai be ngang bang.
 */
export const O_TIEU_DE =
  "whitespace-nowrap border-b border-hp-rule px-2.5 py-2.5 text-left " +
  "text-[11px] uppercase tracking-[0.14em] text-hp-muted";
export const O_DU_LIEU = "border-b border-hp-rule px-2.5 py-2.5 align-top text-hp-body";
export const O_GON = `${O_DU_LIEU} whitespace-nowrap`;
export const O_SO = `${O_GON} tabular-nums`;

/** Chuan tieng Viet dung dau phay thap phan, du bang tinh ghi dau cham. */
export function dinhDangGam(v: number | null): string | null {
  return v === null ? null : v.toFixed(2).replace(".", ",");
}
```

Trong `src/app/admin/catalogue-sheet/bang.tsx`:

a) Thay dòng:

```ts
import { anhThuNho } from "@/modules/sheet/anh-dai-dien";
```

bằng:

```ts
import { anhThuNho } from "@/modules/sheet/anh-dai-dien";
import { O_DU_LIEU, O_GON, O_SO, O_TIEU_DE, dinhDangGam } from "./o-bang";
```

b) Xoá nguyên đoạn định nghĩa tại chỗ (nay nằm ở `o-bang.ts`):

```ts
/** Chuan tieng Viet dung dau phay thap phan, du bang tinh ghi dau cham. */
function dinhDangGam(v: number | null): string | null {
  return v === null ? null : v.toFixed(2).replace(".", ",");
}

// Dem ngang 12px thay vi 16px va doc 10px thay vi 12px: 16 cot nhan voi 8px
// tiet kiem la gan mot cot. Cham vao con so nay thi nho do lai be ngang bang.
const O_TIEU_DE =
  "whitespace-nowrap border-b border-hp-rule px-2.5 py-2.5 text-left " +
  "text-[11px] uppercase tracking-[0.14em] text-hp-muted";
const O_DU_LIEU = "border-b border-hp-rule px-2.5 py-2.5 align-top text-hp-body";
const O_GON = `${O_DU_LIEU} whitespace-nowrap`;
const O_SO = `${O_GON} tabular-nums`;
```

Phần còn lại của `bang.tsx` giữ nguyên (vẫn dùng đúng các tên đó).

- [ ] **Step 7: Viết `BangSanSang`**

Tạo `src/app/admin/catalogue-sheet/bang-san-sang.tsx`:

```tsx
import { ImageOff } from "lucide-react";
import type { BoChu } from "@/messages";
import { khoaSanSang, type DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { dongLapSanSang } from "@/modules/sheet/san-sang.view";
import { AnhTai } from "@/ui/anh-tai";
import { OTich } from "./chon-mau";
import { O_DU_LIEU, O_GON, O_SO, O_TIEU_DE, dinhDangGam } from "./o-bang";

/**
 * Bang mon Ready to ship (02/12/2026). Moi MON mot dong — dung nhu tab tren sheet —
 * con o tich theo MA: mon cung ma chung mot the gui khach (anh chot 02/12/2026), nen
 * chi dong DAU cua moi ma co o tich, cac dong sau ghi "Cung ma".
 *
 * Chua co ngan chi tiet khi bam dong (ngoai pham vi lan nay), nen dong khong mang
 * data-dong va khong co con tro bam.
 */

const NHAN_NHO = "text-[10px] uppercase tracking-[0.14em] text-hp-muted";
const LIEN_KET =
  "whitespace-nowrap text-[11px] uppercase tracking-[0.14em] text-hp-muted " +
  "transition-colors duration-150 hover:text-hp-ink hover:underline";

export function BangSanSang({ ds, t }: { ds: DongSanSang[]; t: BoChu }) {
  const lap = dongLapSanSang(ds);
  const chu = (v: string | null) =>
    v === null ? <span className="text-hp-muted">{t.catalogue_sheet.o_trong}</span> : v;

  return (
    // Bang rong hon man hinh tu cuon trong khung cua no, khong day ca trang truot ngang.
    <div className="overflow-x-auto border border-hp-rule">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-hp-inset">
            <th className={O_TIEU_DE} aria-label={t.chia_se.tao_catalogue} />
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_anh}</th>
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_sku}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_ma}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_loai}</th>
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_chat_lieu}</th>
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_size}</th>
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_o_chu}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_trong_luong}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_chi_tiet}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_drive}</th>
          </tr>
        </thead>
        <tbody>
          {ds.map((d) => {
            const khoa = khoaSanSang(d);
            return (
              <tr key={d.dongSheet} className="bg-hp-card">
                <td className={`${O_DU_LIEU} w-px`}>
                  {khoa === null ? (
                    // Quyet dinh 3b: khong ma thi khong gui khach duoc — noi ro cach sua.
                    <span className={`block w-36 ${NHAN_NHO}`}>{t.san_sang.thieu_ma}</span>
                  ) : lap.has(d.dongSheet) ? (
                    <span
                      title={t.san_sang.cung_ma_giai_thich.replace("{ma}", d.ma ?? "")}
                      className={`whitespace-nowrap ${NHAN_NHO}`}
                    >
                      {t.san_sang.cung_ma}
                    </span>
                  ) : (
                    <OTich ma={khoa} nhan={d.ma ?? khoa} />
                  )}
                </td>
                <td className={O_DU_LIEU}>
                  <div className="flex h-11 w-11 items-center justify-center bg-hp-inset">
                    {d.anhDaiDien ? (
                      <AnhTai
                        src={`/api/anh-drive/${d.anhDaiDien}`}
                        alt={d.ma ?? d.sku ?? ""}
                        lop="h-full w-full object-contain"
                      />
                    ) : (
                      <span title={t.catalogue_sheet.chua_co_anh} className="text-hp-muted">
                        <ImageOff aria-hidden strokeWidth={1.5} className="h-4 w-4" />
                        <span className="sr-only">{t.catalogue_sheet.chua_co_anh}</span>
                      </span>
                    )}
                  </div>
                </td>
                <td className={O_SO}>{chu(d.sku)}</td>
                <td className={`${O_GON} text-hp-ink`}>{chu(d.ma)}</td>
                <td className={O_GON}>{chu(d.loai)}</td>
                <td className={O_GON}>{chu(d.chatLieu)}</td>
                <td className={O_GON}>{chu(d.size)}</td>
                <td className={O_DU_LIEU}>{chu(d.oChu)}</td>
                <td className={O_SO}>{chu(dinhDangGam(d.trongLuong))}</td>
                <td className={`${O_DU_LIEU} min-w-[16rem]`}>{chu(d.chiTiet)}</td>
                <td className={O_DU_LIEU}>
                  {d.urlThuMucTho === null && d.urlThuMuc === null ? (
                    chu(null)
                  ) : (
                    <span className="flex flex-col gap-1">
                      {d.urlThuMucTho && (
                        <a href={d.urlThuMucTho} target="_blank" rel="noreferrer" className={LIEN_KET}>
                          {t.san_sang.anh_tho}
                        </a>
                      )}
                      {d.urlThuMuc && (
                        <a href={d.urlThuMuc} target="_blank" rel="noreferrer" className={LIEN_KET}>
                          {t.san_sang.anh_da_xu_ly}
                        </a>
                      )}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 8: Chạy test, thấy qua**

Run: `cd /c/Users/pit010/catalogue-quote-system && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.view.test.ts tests/app/bang-san-sang.test.ts tests/modules/sheet/catalogue.view.test.ts && npx tsc --noEmit`
Expected: PASS cả ba tệp; `tsc` không lỗi (bảng cũ vẫn dùng đúng các tên import từ `o-bang.ts`).

- [ ] **Step 9: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): bảng món có sẵn cho sale

Mỗi món một dòng như trên sheet; ô tích theo mã, các dòng sau cùng mã ghi
"Cùng mã"; món thiếu mã không có ô tích và ghi cách sửa. Có link mở thư mục
ảnh thô và ảnh đã xử lý trên Drive. Hàm lọc, tìm không dấu, đếm và dựng URL
là hàm thuần có test.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add src/modules/sheet/san-sang.view.ts src/app/admin/catalogue-sheet/o-bang.ts src/app/admin/catalogue-sheet/bang.tsx src/app/admin/catalogue-sheet/bang-san-sang.tsx src/app/admin/catalogue-sheet/chon-mau.tsx src/messages/vi.ts src/messages/en.ts tests/modules/sheet/san-sang.view.test.ts tests/app/bang-san-sang.test.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 9: Màn READY TO SHIP — kiểu xem thứ ba, bộ lọc, dòng nguồn

**Files:**
- Create: `src/app/admin/catalogue-sheet/bo-loc-san-sang.tsx`
- Create: `src/app/admin/catalogue-sheet/san-sang.tsx`
- Modify: `src/app/admin/catalogue-sheet/page.tsx`
- Modify: `src/messages/vi.ts`, `src/messages/en.ts`

**Interfaces:**
- Consumes: `layDanhSachSanSang`, `DanhSachSanSang` (Task 5); `BangSanSang`, `docBoLocSanSang`, `locSanSang`, `cacGiaTri`, `demThieuMa`, `urlSanSang`, `BoLocSanSang` (Task 8); `catTrang`, `docTrang` (`catalogue.view.ts`), `PhanTrang` (`@/ui/phan-trang`), `ChonMau` (có sẵn).
- Produces: `/admin/catalogue-sheet?xem=san-sang`; `ThanhLocSanSang`, `ManSanSang`.

- [ ] **Step 1: Đọc tài liệu Next đi kèm (AGENTS.md)**

Đọc `node_modules/next/dist/docs/01-app/03-api-reference/02-components/form.md` (mục `action` là chuỗi: GET, điều hướng phía trình duyệt, thay toàn bộ query bằng các ô của form) và `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md` (`searchParams` là `Promise`). Nếu tài liệu nói khác cách dùng dưới đây thì làm theo tài liệu và ghi lại khác biệt trong báo cáo task.

- [ ] **Step 2: Thêm chữ**

Trong `src/messages/vi.ts`:

a) thay `    xem_luoi: "Lưới ảnh",` bằng:

```ts
    xem_luoi: "Lưới ảnh",
    xem_san_sang: "Ready to ship",
```

b) thay:

```ts
    anh_da_xu_ly: "Ảnh đã xử lý",
  },
```

bằng:

```ts
    anh_da_xu_ly: "Ảnh đã xử lý",
    // {luc} = moc Apps Script day tab len gan nhat, da dinh dang san.
    nguon_dong_bo: "Tab Ready to ship · cập nhật lúc {luc}",
    nguon_tep: "Tab Ready to ship · đọc từ tệp trên máy, không phải bản đồng bộ",
    chua_dong_bo: "Chưa đồng bộ tab Ready to ship",
    chua_dong_bo_giai_thich:
      "Danh sách hiện khoảng một phút sau khi bản Apps Script mới (có phần Ready to ship) chạy lần đầu.",
    trong: "Tab Ready to ship chưa có món nào còn hàng.",
    loi_doc: "Không đọc được tab Ready to ship. Tải lại trang để thử lại.",
    // {x} = so mon dang hien sau khi loc, {n} = tong so mon con hang.
    dem: "{x} / {n} món",
    dem_thieu_ma: "{n} món chưa gửi được vì thiếu mã",
    tim_nhan: "Tìm SKU, mã, chi tiết",
    loai_tat_ca: "Mọi loại",
    chat_lieu_tat_ca: "Mọi chất liệu",
    loc: "Lọc",
    xoa_loc: "Xoá lọc",
    khong_khop: "Không có món nào khớp bộ lọc.",
    pham_vi: "Hiện {tu}–{den} trong {tong} món",
  },
```

Trong `src/messages/en.ts`:

a) thay `    xem_luoi: "Image grid",` bằng:

```ts
    xem_luoi: "Image grid",
    xem_san_sang: "Ready to ship",
```

b) thay:

```ts
    anh_da_xu_ly: "Edited photos",
  },
```

bằng:

```ts
    anh_da_xu_ly: "Edited photos",
    nguon_dong_bo: "Ready to ship tab · updated {luc}",
    nguon_tep: "Ready to ship tab · read from a local file, not the synced copy",
    chua_dong_bo: "The Ready to ship tab hasn't synced yet",
    chua_dong_bo_giai_thich:
      "The list appears about a minute after the new Apps Script version (with the Ready to ship part) first runs.",
    trong: "No pieces in stock on the Ready to ship tab.",
    loi_doc: "Couldn't read the Ready to ship tab. Reload the page to try again.",
    dem: "{x} / {n} pieces",
    dem_thieu_ma: "{n} pieces can't be sent yet: no code",
    tim_nhan: "Search SKU, code, details",
    loai_tat_ca: "All types",
    chat_lieu_tat_ca: "All materials",
    loc: "Filter",
    xoa_loc: "Clear filters",
    khong_khop: "No pieces match the filters.",
    pham_vi: "Showing {tu}–{den} of {tong} pieces",
  },
```

- [ ] **Step 3: Viết bộ lọc**

Tạo `src/app/admin/catalogue-sheet/bo-loc-san-sang.tsx`:

```tsx
import Form from "next/form";
import Link from "next/link";
import type { BoChu } from "@/messages";
import type { BoLocSanSang } from "@/modules/sheet/san-sang.view";

/**
 * Bo loc gon cua man READY TO SHIP: o tim + Loai + Chat lieu, tat ca nam tren URL.
 *
 * <Form> cua Next voi action la chuoi: gui bang GET, dieu huong phia trinh duyet, van
 * chay khi chua nap JS. Gui form thi URL chi con cac o cua form — trang ve 1, dung y:
 * loc lai thi "trang 3" cu khong con nghia.
 */
const NHAN = "text-[11px] uppercase tracking-[0.14em] text-hp-muted";
const O =
  "border-0 border-b border-hp-rule bg-transparent px-0.5 py-1.5 text-sm text-hp-body " +
  "transition-colors duration-150 focus:border-b-2 focus:border-hp-pink focus:pb-[5px] " +
  "focus:outline-none";

export function ThanhLocSanSang({
  loc,
  loai,
  chatLieu,
  t,
}: {
  loc: BoLocSanSang;
  loai: string[];
  chatLieu: string[];
  t: BoChu;
}) {
  const dangLoc = loc.q !== null || loc.loai !== null || loc.cl !== null;
  return (
    <Form action="/admin/catalogue-sheet" className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-4">
      <input type="hidden" name="xem" value="san-sang" />
      <label className="flex min-w-[14rem] flex-1 flex-col gap-1">
        <span className={NHAN}>{t.san_sang.tim_nhan}</span>
        <input type="search" name="q" defaultValue={loc.q ?? ""} className={O} />
      </label>
      <label className="flex flex-col gap-1">
        <span className={NHAN}>{t.san_sang.cot_loai}</span>
        <select name="loai" defaultValue={loc.loai ?? ""} className={O}>
          <option value="">{t.san_sang.loai_tat_ca}</option>
          {loai.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className={NHAN}>{t.catalogue_sheet.cot_chat_lieu}</span>
        <select name="cl" defaultValue={loc.cl ?? ""} className={O}>
          <option value="">{t.san_sang.chat_lieu_tat_ca}</option>
          {chatLieu.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="border border-hp-ink px-5 py-2 text-[11px] uppercase tracking-[0.14em] text-hp-ink
                   transition-colors duration-150 hover:bg-hp-ink hover:text-hp-foundation"
      >
        {t.san_sang.loc}
      </button>
      {dangLoc && (
        <Link
          href="/admin/catalogue-sheet?xem=san-sang"
          className="pb-2 text-[11px] uppercase tracking-[0.14em] text-hp-muted
                     transition-colors duration-150 hover:text-hp-ink hover:underline"
        >
          {t.san_sang.xoa_loc}
        </Link>
      )}
    </Form>
  );
}
```

- [ ] **Step 4: Viết màn ghép**

Tạo `src/app/admin/catalogue-sheet/san-sang.tsx`:

```tsx
import type { BoChu } from "@/messages";
import type { DanhSachSanSang } from "@/modules/sheet/catalogue.service";
import { catTrang, docTrang } from "@/modules/sheet/catalogue.view";
import {
  cacGiaTri, demThieuMa, docBoLocSanSang, locSanSang, urlSanSang,
} from "@/modules/sheet/san-sang.view";
import { PhanTrang } from "@/ui/phan-trang";
import { BangSanSang } from "./bang-san-sang";
import { ThanhLocSanSang } from "./bo-loc-san-sang";
import { ChonMau } from "./chon-mau";

/**
 * Man READY TO SHIP: mon co san cua tab "Catalogue - OL Ready to ship" (02/12/2026).
 *
 * Boc trong ChonMau nhu bang va luoi: gio chon dung chung, nen sale tich mon co san o
 * day, mau thuong o TABLE, roi tao MOT catalogue tron ca hai (quyet dinh 6).
 */
export function ManSanSang({
  kq,
  sp,
  t,
}: {
  kq: DanhSachSanSang;
  sp: Record<string, string | undefined>;
  t: BoChu;
}) {
  if (!kq.coTep) {
    // Dong tieu de da noi "Chua dong bo"; o day noi khi nao danh sach se hien.
    return (
      <div className="border border-hp-rule bg-hp-card px-6 py-8">
        <p className="text-sm text-hp-body">{t.san_sang.chua_dong_bo_giai_thich}</p>
      </div>
    );
  }
  if (kq.ds.length === 0) return <p className="text-sm text-hp-muted">{t.san_sang.trong}</p>;

  const loc = docBoLocSanSang(sp);
  const daLoc = locSanSang(kq.ds, loc);
  const thieuMa = demThieuMa(daLoc);
  const { ds, trang, soTrang, tu, den } = catTrang(daLoc, docTrang(sp));

  return (
    <>
      <ThanhLocSanSang
        loc={loc}
        loai={cacGiaTri(kq.ds, (d) => d.loai)}
        chatLieu={cacGiaTri(kq.ds, (d) => d.chatLieu)}
        t={t}
      />

      <p className="mb-4 text-xs tabular-nums text-hp-muted">
        {t.san_sang.dem.replace("{x}", String(daLoc.length)).replace("{n}", String(kq.ds.length))}
        {thieuMa > 0 && (
          <span className="text-hp-ink">
            {" · "}
            {t.san_sang.dem_thieu_ma.replace("{n}", String(thieuMa))}
          </span>
        )}
      </p>

      {ds.length === 0 ? (
        <p className="text-sm text-hp-muted">{t.san_sang.khong_khop}</p>
      ) : (
        <ChonMau>
          <BangSanSang ds={ds} t={t} />
        </ChonMau>
      )}

      {daLoc.length > 0 && (
        <nav
          aria-label={t.catalogue_sheet.trang_nhan}
          className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4
                     border-t border-hp-rule pt-5"
        >
          <PhanTrang
            trang={trang}
            soTrang={soTrang}
            urlTrang={(n) => urlSanSang(sp, { trang: String(n) })}
            t={t}
          />
          <span className="ml-auto text-xs tabular-nums text-hp-muted">
            {t.san_sang.pham_vi
              .replace("{tu}", String(tu))
              .replace("{den}", String(den))
              .replace("{tong}", String(daLoc.length))}
          </span>
        </nav>
      )}
    </>
  );
}
```

- [ ] **Step 5: Nối vào `page.tsx`**

Trong `src/app/admin/catalogue-sheet/page.tsx`:

a) Thay dòng import:

```ts
import { layDanhSachCatalogue, nguonDangDung } from "@/modules/sheet/catalogue.service";
```

bằng:

```ts
import {
  layDanhSachCatalogue,
  layDanhSachSanSang,
  nguonDangDung,
  type DanhSachSanSang,
} from "@/modules/sheet/catalogue.service";
```

và thêm sau dòng `import { KetQuaLoc, NguonLoc } from "@/ui/vung-loc";`:

```ts
import { ManSanSang } from "./san-sang";
```

b) Thay:

```ts
/**
 * Hai kieu xem chung mot bo loc. Bang la mac dinh vi nguoi dung doi chieu voi
 * bang tinh; luoi anh de luot xem mau.
 */
type KieuXem = "bang" | "luoi";

function docKieuXem(v: string | undefined): KieuXem {
  return v === "luoi" ? "luoi" : "bang";
}
```

bằng:

```ts
/**
 * Hai kieu xem chung mot bo loc. Bang la mac dinh vi nguoi dung doi chieu voi
 * bang tinh; luoi anh de luot xem mau.
 *
 * "san-sang" (02/12/2026) la kieu thu ba nhung KHAC han: no doc tab Ready to ship,
 * co bo loc rieng, va khong dung toi bang dieu khien cua tab Catalogue-OL.
 */
type KieuXem = "bang" | "luoi" | "san-sang";

function docKieuXem(v: string | undefined): KieuXem {
  return v === "luoi" ? "luoi" : v === "san-sang" ? "san-sang" : "bang";
}

/**
 * Dong nguon cua man READY TO SHIP. Ba cau, ba hanh dong khac nhau: chua dong bo ->
 * dan script moi; tep tren may -> dang xem thu; co moc -> du lieu that, moi den dau.
 */
function moTaNguonSanSang(kq: DanhSachSanSang, t: BoChu): string {
  if (!kq.coTep) return t.san_sang.chua_dong_bo;
  if (kq.luc === null) return t.san_sang.nguon_tep;
  return t.san_sang.nguon_dong_bo.replace("{luc}", dinhDangLuc(new Date(kq.luc)));
}

/** Tieu de trang + dong nguon (null = khong co dong nguon). Dung chung cho moi kieu xem. */
function TieuDe({ t, moTa }: { t: BoChu; moTa: string | null }) {
  return (
    <div className="mb-10">
      {/* Chu hoa nen can gian chu rong hon chu thuong; 0.06em la muc du tho
          de tung chu tach ra ma chua roi thanh nhan eyebrow. */}
      <h1 className="font-title text-[32px] uppercase leading-none tracking-[0.06em] text-hp-ink">
        {t.catalogue_sheet.tieu_de}
      </h1>
      {moTa !== null && <p className="mt-3 text-xs text-hp-muted">{moTa}</p>}
      <div className="mt-5 h-px bg-hp-rule" />
    </div>
  );
}

/**
 * Thanh chon kieu xem — dung chung ca ba kieu. Kieu xem khong dung mau hong: ngan sach
 * hong da chi het cho vien focus o tim kiem va gach chan bo loc dang bat. O day phan
 * biet bang ink/muted. flex-wrap: ba link + nhan van vua man dien thoai.
 */
function ThanhKieuXem({
  sp,
  kieuXem,
  t,
}: {
  sp: Record<string, string | undefined>;
  kieuXem: KieuXem;
  t: BoChu;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
      <span className="text-[11px] uppercase tracking-[0.14em] text-hp-muted">
        {t.catalogue_sheet.xem_nhan}
      </span>
      {([
        ["bang", t.catalogue_sheet.xem_bang],
        ["luoi", t.catalogue_sheet.xem_luoi],
        ["san-sang", t.catalogue_sheet.xem_san_sang],
      ] as const).map(([gia_tri, nhan]) => (
        <Link
          key={gia_tri}
          href={urlDoiKieuXem(sp, gia_tri)}
          aria-current={kieuXem === gia_tri ? "page" : undefined}
          className={`border-b-2 pb-0.5 text-[11px] uppercase tracking-[0.14em]
                      transition-colors duration-150
                      ${kieuXem === gia_tri
                        ? "border-hp-ink text-hp-ink"
                        : "border-transparent text-hp-muted hover:text-hp-ink"}`}
        >
          {nhan}
        </Link>
      ))}
    </div>
  );
}
```

c) Trong `TrangCatalogueSheet`, ngay sau dòng `const kieuXem = docKieuXem(sp.xem);` thêm:

```tsx

  // READY TO SHIP doc tab rieng va KHONG dong toi tab Catalogue-OL: tab kia hong thi
  // man nay van dung duoc, va nguoc lai.
  if (kieuXem === "san-sang") {
    let kq: DanhSachSanSang | null = null;
    try {
      kq = await layDanhSachSanSang();
    } catch (loi) {
      console.error("[catalogue-sheet] loi doc tab Ready to ship:", loi);
    }
    return (
      <>
        <TieuDe t={t} moTa={kq === null ? null : moTaNguonSanSang(kq, t)} />
        <ThanhKieuXem sp={sp} kieuXem={kieuXem} t={t} />
        {kq === null
          ? <p className="text-sm text-hp-pink-strong">{t.san_sang.loi_doc}</p>
          : <ManSanSang kq={kq} sp={sp} t={t} />}
      </>
    );
  }
```

d) Trong JSX trả về cuối hàm, thay khối tiêu đề:

```tsx
      <div className="mb-10">
        {/* Chu hoa nen can gian chu rong hon chu thuong; 0.06em la muc du tho
            de tung chu tach ra ma chua roi thanh nhan eyebrow. */}
        <h1 className="font-title text-[32px] uppercase leading-none tracking-[0.06em] text-hp-ink">
          {t.catalogue_sheet.tieu_de}
        </h1>
        <p className="mt-3 text-xs text-hp-muted">{moTaNguon}</p>
        <div className="mt-5 h-px bg-hp-rule" />
      </div>
```

bằng:

```tsx
      <TieuDe t={t} moTa={moTaNguon} />
```

e) Thay nguyên khối thanh chọn kiểu xem:

```tsx
      {/* Kieu xem khong dung mau hong: ngan sach hong da chi het cho vien focus
          o tim kiem va gach chan bo loc dang bat. O day phan biet bang ink/muted. */}
      <div className="mb-6 flex items-baseline gap-6">
        <span className="text-[11px] uppercase tracking-[0.14em] text-hp-muted">
          {t.catalogue_sheet.xem_nhan}
        </span>
        {([
          ["bang", t.catalogue_sheet.xem_bang],
          ["luoi", t.catalogue_sheet.xem_luoi],
        ] as const).map(([gia_tri, nhan]) => (
          <Link
            key={gia_tri}
            href={urlDoiKieuXem(sp, gia_tri)}
            aria-current={kieuXem === gia_tri ? "page" : undefined}
            className={`border-b-2 pb-0.5 text-[11px] uppercase tracking-[0.14em]
                        transition-colors duration-150
                        ${kieuXem === gia_tri
                          ? "border-hp-ink text-hp-ink"
                          : "border-transparent text-hp-muted hover:text-hp-ink"}`}
          >
            {nhan}
          </Link>
        ))}
      </div>
```

bằng:

```tsx
      <ThanhKieuXem sp={sp} kieuXem={kieuXem} t={t} />
```

- [ ] **Step 6: Kiểm kiểu, lint, toàn bộ test**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx tsc --noEmit && npx eslint && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run`
Expected: `tsc` không lỗi; `eslint` 0 errors (chỉ 11 cảnh báo cũ); vitest báo mọi tệp qua (đọc nguyên dòng `Test Files` và `Tests`, không cắt output).

- [ ] **Step 7: Build**

Run (PowerShell, tiền cảnh, timeout 10 phút): `Set-Location C:\Users\pit010\catalogue-quote-system; npm run build`
Expected: build xong, route `/admin/catalogue-sheet` và `/api/dong-bo/san-sang` có trong bảng route.

- [ ] **Step 8: Commit**

`$S\commit-msg.txt`:

```text
feat(ready to ship): link READY TO SHIP cạnh TABLE và IMAGE GRID

Kiểu xem thứ ba ở /admin/catalogue-sheet?xem=san-sang: dòng nguồn "cập nhật
lúc …" hoặc "Chưa đồng bộ", bộ lọc gọn (tìm, Loại, Chất liệu) trên URL, số
đếm kèm số món thiếu mã, bảng món dùng chung giỏ chọn với hai kiểu xem kia,
phân trang. Màn này không đọc tab Catalogue-OL, tab đó hỏng không kéo theo.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add src/app/admin/catalogue-sheet/bo-loc-san-sang.tsx src/app/admin/catalogue-sheet/san-sang.tsx src/app/admin/catalogue-sheet/page.tsx src/messages/vi.ts src/messages/en.ts && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 10: Tài liệu vận hành

**Files:**
- Modify: `docs/dong-bo-apps-script.md` (sơ đồ, bảng cổng, mục mới, bảng sự cố, "Những chỗ cố ý")
- Modify: `docs/BAN-GIAO.md` (mục 8)
- Modify: `.env.example`

**Interfaces:** không có (chỉ tài liệu).

- [ ] **Step 1: `docs/dong-bo-apps-script.md`**

a) Trong sơ đồ "Cách nó chạy", thay dòng:

```
   │  mỗi PHÚT    — dongBoBang: đọc bảng tính Catalogue-OL, kèm chip Drive (~2 giây)
```

bằng:

```
   │  mỗi PHÚT    — dongBoBang: đọc bảng tính Catalogue-OL, kèm chip Drive (~2 giây),
   │                rồi tab "Catalogue - OL Ready to ship" (từ 02/12/2026)
```

và trong danh sách tệp Storage, sau dòng `                   dong-bo/trang-thai.json` thêm:

```
                   dong-bo/bang-san-sang.json, dong-bo/trang-thai-san-sang.json
```

b) Thay câu `Bốn cổng nhận:` bằng `Các cổng nhận:` và thêm dòng cuối bảng cổng:

```markdown
| `POST /api/dong-bo/san-sang` | Nhận bảng thô tab Ready to ship (từ 02/12/2026), kiểm bằng bộ đọc riêng trước khi lưu. Nhận cả bảng 0 món. |
```

đồng thời sửa hai dòng `thieu-thu-muc` và `thieu-anh` của bảng: thêm vào cuối ô mô tả câu "Gồm cả thư mục / ảnh của món Ready to ship **chưa bán**, xếp sau tab Catalogue-OL." Sửa câu `Cả bốn đều đòi khoá bí mật …` thành `Mọi cổng đều đòi khoá bí mật …` và `thì cả bốn TẮT hẳn` thành `thì mọi cổng TẮT hẳn`.

c) Thêm mục mới ngay trước dòng `---` đứng trước `## Cài đặt`:

```markdown
### Tab Ready to ship (từ 02/12/2026)

Màn `/admin/catalogue-sheet` có link **READY TO SHIP** cạnh TABLE và IMAGE GRID, hiện
các món còn hàng của tab "Catalogue - OL Ready to ship". Mỗi phút, ngay sau tab chính,
`dongBoBang` đọc tab này và đẩy lên `POST /api/dong-bo/san-sang`.

- **Tên tab viết sẵn trong script.** Chỉ khi tab đổi tên mới cần thêm Script Property
  `TAB_SAN_SANG` = tên mới.
- **Lỗi phần này không làm hỏng tab chính.** Tab đổi tên, mất cột bắt buộc hay web
  từ chối đều chỉ ghi một dòng `READY TO SHIP loi …` trong nhật ký; tab Catalogue-OL
  vẫn đồng bộ như thường, web giữ bản Ready to ship cũ.
- **Cột bắt buộc:** SKU, Mã, Chi tiết sản phẩm, Loại, Chất liệu, Hình đã xử lý. Dòng
  tiêu đề được tìm trong 5 dòng đầu, nên chèn thêm dòng trên cùng không sao.
- **Khoá là cột Mã.** Món cùng mã gộp một thẻ gửi khách, thẻ liệt kê từng món. Món
  chưa có mã vẫn hiện nhưng không chọn được; điền Mã là chọn được sau khoảng một phút.
- **Ô Sold có chữ = đã bán:** ẩn khỏi danh sách và không nạp ảnh nữa. Catalogue đã gửi
  khách giữ nguyên.
- **Ảnh tới khách chỉ lấy từ cột "Hình đã xử lý".** Thư mục ảnh thô (cột Link folder)
  chỉ là link mở Drive cho sale, không bao giờ được nạp lên web.
- **Kiểm:** Executions có dòng `Ready to ship khong doi (N mon)` hoặc
  `READY TO SHIP DA DOI -> da day N mon.`; màn READY TO SHIP ghi
  *"Tab Ready to ship · cập nhật lúc …"*.

```

d) Thêm bốn dòng vào cuối bảng "Kiểm tra và xử lý sự cố":

```markdown
| `READY TO SHIP loi (tab "…") … Khong doc duoc bang tinh (400)` | Tab Ready to ship bị đổi tên hoặc xoá | Đổi tên tab về như cũ, hoặc thêm Script Property `TAB_SAN_SANG` = tên mới |
| `READY TO SHIP loi … /api/dong-bo/san-sang tra ve 422` | Tab Ready to ship mất cột bắt buộc | Xem `chiTiet` trong log; đổi tên cột về như cũ hoặc báo để thêm tên mới vào `san-sang.mapper.ts` |
| Màn READY TO SHIP ghi "Chưa đồng bộ tab Ready to ship" | Script trên Google còn bản cũ | Dán lại `DongBo.gs` (mục "Cập nhật script") |
| Món hiện "Thiếu mã" | Ô Mã trên sheet trống | Điền cột Mã; khoảng một phút sau món chọn được |
```

e) Thêm vào cuối mục "Những chỗ cố ý làm như vậy":

```markdown
**Tab Ready to ship nhận bảng 0 món, tab chính thì không.** Tab chính rỗng gần như chắc
chắn là lỗi đọc. Tab hàng có sẵn rỗng là chuyện bình thường: bán hết hàng. Việc đọc nhầm
tab đã bị chặn bằng dòng tiêu đề bắt buộc, nên bảng 0 món chỉ có thể là tab thật đã hết
món.
```

- [ ] **Step 2: `docs/BAN-GIAO.md`**

Thêm vào cuối mục `## 8. Lưu ý vận hành`:

```markdown
**Tab Ready to ship (02/12/2026).** Màn `/admin/catalogue-sheet?xem=san-sang` đọc
`dong-bo/bang-san-sang.json` do Apps Script đẩy lên (xem `docs/dong-bo-apps-script.md`,
mục "Tab Ready to ship"). Khoá chọn của món là `rts:<Mã>`; thẻ gửi khách chỉ mang chất
liệu, size và trọng lượng từng món (`MonSanSang`), không bao giờ mang SKU, chuỗi chi
tiết, ổ chủ hay link Drive. Chạy thử trên máy với một tệp bảng thô: khai
`CATALOGUE_TEP_SAN_SANG=<đường dẫn tệp>`, biến này thắng bản đồng bộ. Trên Vercel
không khai biến này.
```

- [ ] **Step 3: `.env.example`**

Thêm ngay sau dòng `CATALOGUE_TEP_ANH_MAU=storage:mau/anh-thu-muc.json`:

```
# Tab Ready to ship (02/12/2026). TUY CHON, chi de xem thu tren may: duong dan tep JSON
# bang tho cua tab "Catalogue - OL Ready to ship". Khai thi no THANG ban Apps Script
# day len. Tren Vercel KHONG khai.
# CATALOGUE_TEP_SAN_SANG=
```

- [ ] **Step 4: Commit**

`$S\commit-msg.txt`:

```text
docs(ready to ship): vận hành đồng bộ tab Ready to ship

Cổng mới, cột bắt buộc, Script Property TAB_SAN_SANG, cách kiểm và bốn tình
huống sự cố; lý do tab này nhận bảng 0 món; biến xem thử
CATALOGUE_TEP_SAN_SANG.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```bash
cd /c/Users/pit010/catalogue-quote-system && git add docs/dong-bo-apps-script.md docs/BAN-GIAO.md .env.example && git commit -F "/c/Users/pit010/AppData/Local/Temp/claude/2e83dd329a8c348b/806191e9-eb82-4445-bac9-7c55a4c5987e/scratchpad/commit-msg.txt"
```

---

### Task 11: Kiểm trên máy, soát bằng mắt, đưa lên và kiểm thật — CONTROLLER

Task này do controller làm (không giao subagent): cần máy chủ cục bộ, trình duyệt, và các bước phải có anh.

**Files:**
- Create (không commit): `scripts/tmp-rts-mau.mts`, `scripts/tmp-rts-e2e.mts`
- Ảnh: chỉ trong `$S`

- [ ] **Step 1: Đối chiếu tiêu đề tab thật (chỉ đọc)**

Dùng Composio Google Sheets (`COMPOSIO_SEARCH_TOOLS` → công cụ đọc giá trị một vùng, chỉ đọc) đọc riêng vùng `'Catalogue - OL Ready to ship'!A1:N3`. Xác nhận dòng 3 có đủ sáu tiêu đề bắt buộc (SKU, Mã, Chi tiết sản phẩm, Loại, Chất Liệu, Hình đã xử lý) và tiêu đề cột thư mục ảnh thô bắt đầu bằng "Link folder". Lệch chữ nào thì sửa `COT` trong `san-sang.mapper.ts` + thêm test, rồi chạy lại Task 1 Step 6. Không lưu dữ liệu đọc được vào repo.

- [ ] **Step 2: Toàn bộ cổng kiểm**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx tsc --noEmit && npx eslint && node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run`
Expected: như Task 9 Step 6. Không cắt output.

- [ ] **Step 3: Tệp bảng thô mẫu cho máy chủ cục bộ**

Tạo `scripts/tmp-rts-mau.mts`:

```ts
// Ghi fixture bang-san-sang ra JSON de may chu cuc bo doc qua CATALOGUE_TEP_SAN_SANG.
// Tep tam — KHONG commit.
import { writeFileSync } from "node:fs";
import { bangSanSang } from "../tests/modules/sheet/fixtures/bang-san-sang";

writeFileSync(process.argv[2], JSON.stringify(bangSanSang), "utf8");
console.log(`Da ghi ${process.argv[2]}`);
```

Run (PowerShell): `$S = "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad"; Set-Location C:\Users\pit010\catalogue-quote-system; npx tsx scripts/tmp-rts-mau.mts "$S\rts-mau.json"`
Expected: `Da ghi …\rts-mau.json`.

- [ ] **Step 4: Chạy máy chủ cục bộ với tệp mẫu**

Build đã có từ Task 9 Step 7 (code đổi sau đó thì build lại). Kiểm cổng 3110 còn trống — lệnh sau phải KHÔNG in gì:

```powershell
Get-NetTCPConnection -LocalPort 3110 -State Listen -ErrorAction SilentlyContinue
```

Khởi động detached, cổng 3110:

```powershell
$S = "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad"; Start-Process cmd -ArgumentList '/c', "set CATALOGUE_TEP_SAN_SANG=$S\rts-mau.json&& npx next start -p 3110 > `"$S\server-3110.log`" 2>&1" -WorkingDirectory C:\Users\pit010\catalogue-quote-system -WindowStyle Hidden
```

Đợi tới khi trang đăng nhập trả về ĐÚNG app catalogue: `(curl.exe -s http://localhost:3110/login) -match "HUNG PHAT USA"` ra `True`.

- [ ] **Step 5: Script kiểm đầu-cuối + chụp ảnh**

Tạo `scripts/tmp-rts-e2e.mts`:

```ts
import { config } from "dotenv";
config({ path: ".env.local" });

import { join } from "node:path";
import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { createClient } from "@supabase/supabase-js";
import { chromium, type Browser, type Page } from "playwright";

/**
 * Kiem man READY TO SHIP tren may chu cuc bo (cong 3110) — tep TAM, KHONG commit.
 * Tai khoan tam va catalogue tam bi XOA trong finally; hen gio 10 phut.
 * Chay: npx tsx scripts/tmp-rts-e2e.mts <thu muc luu anh>
 */
const GOC = "http://localhost:3110";
const THU_MUC_ANH = process.argv[2];
const sql = postgres(process.env.DATABASE_URL!, { max: 1, prepare: false });
const kho = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const EMAIL = `tmp-rts-${randomBytes(4).toString("hex")}@ctyhp.vn`;
const MAT_KHAU = randomBytes(18).toString("base64url");

async function taoTaiKhoanTam(): Promise<string> {
  const { data, error } = await kho.auth.admin.createUser({ email: EMAIL, password: MAT_KHAU, email_confirm: true });
  if (error) throw error;
  await sql`insert into users (id, email, full_name, role) values (${data.user.id}, ${EMAIL}, ${"Kiểm tra RTS"}, 'admin')`;
  return data.user.id;
}

async function xoaTaiKhoanTam(id: string): Promise<void> {
  await sql`delete from catalogues where owner_id = ${id}`;
  await sql`delete from users where id = ${id}`;
  const { error } = await kho.auth.admin.deleteUser(id);
  if (error) console.error("[rts] khong xoa duoc tai khoan tam:", error.message);
}

function kiem(dieuKien: boolean, cau: string): void {
  if (!dieuKien) throw new Error(`HONG: ${cau}`);
  console.log(`  ok — ${cau}`);
}

async function dangNhap(page: Page): Promise<void> {
  await page.goto(`${GOC}/login`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Không đăng nhập được bằng Google\?/i }).click();
  await page.fill("#email", EMAIL);
  await page.fill("#mat_khau", MAT_KHAU);
  await page.getByRole("button", { name: /^Đăng nhập$/i }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 60_000 });
}

async function chay(trinhDuyet: Browser): Promise<void> {
  const ctx = await trinhDuyet.newContext({ viewport: { width: 1440, height: 900 }, locale: "vi-VN" });
  await ctx.addCookies([{ name: "ngon-ngu", value: "vi", url: GOC }]);
  const page = await ctx.newPage();
  await dangNhap(page);

  // 1. Danh sach Ready to ship
  await page.goto(`${GOC}/admin/catalogue-sheet?xem=san-sang`, { waitUntil: "networkidle" });
  kiem((await page.locator('input[data-chon="rts:D90001"]').count()) === 1, "D90001 dung mot o tich");
  kiem((await page.getByText("Cùng mã", { exact: true }).count()) === 2, "hai dong ghi Cung ma");
  kiem((await page.getByText("Thiếu mã — điền cột Mã để gửi khách").count()) === 1, "mon khong ma ghi Thieu ma");
  kiem((await page.getByText("900005").count()) === 0, "mon da ban bi an");
  await page.screenshot({ path: join(THU_MUC_ANH, "rts-1-danh-sach.png"), fullPage: true });

  // 2. Loc theo Chat lieu
  await page.goto(`${GOC}/admin/catalogue-sheet?xem=san-sang&cl=18KW`, { waitUntil: "networkidle" });
  kiem((await page.getByText("3 / 5 món").count()) === 1, "loc 18KW con 3 / 5 mon");

  // 3. Tich hai ma Ready to ship + mot mau tab Catalogue-OL, mo man tao catalogue
  await page.goto(`${GOC}/admin/catalogue-sheet?xem=san-sang`, { waitUntil: "networkidle" });
  await page.locator('input[data-chon="rts:D90001"]').check();
  await page.locator('input[data-chon="rts:C90003"]').check();
  await page.goto(`${GOC}/admin/catalogue-sheet`, { waitUntil: "networkidle" });
  const khoaChinh = await page.locator("input[data-chon]").first().getAttribute("data-chon");
  kiem(khoaChinh !== null && !khoaChinh.startsWith("rts:"), "co mot mau tab Catalogue-OL de tron");
  await page.locator(`input[data-chon="${khoaChinh}"]`).check();
  await page.goto(`${GOC}/catalogue/tao`, { waitUntil: "networkidle" });
  await page.getByText("Có sẵn · 2 món").first().waitFor({ timeout: 30_000 });
  await page.screenshot({ path: join(THU_MUC_ANH, "rts-2-tao.png"), fullPage: true });

  // 4. Tao catalogue tron qua API (cung phien dang nhap), mo trang khach
  const res = await page.request.post(`${GOC}/api/catalogue`, {
    data: {
      ten: "tmp-rts",
      chon: [{ ma: "rts:D90001", anh: [] }, { ma: "rts:C90003", anh: [] }, { ma: khoaChinh, anh: [] }],
    },
  });
  kiem(res.status() === 201, "tao catalogue tron 201");
  const { slug } = (await res.json()) as { slug: string };
  await page.goto(`${GOC}/catalogue/${slug}`, { waitUntil: "networkidle" });
  const html = await page.content();
  kiem(html.includes("Có sẵn"), "trang khach co Co san");
  kiem(html.includes("Size 4.75 · 3,67 g"), "trang khach liet ke mon 1 cua D90001");
  kiem(html.includes("18KY · Size 18inch · 54,05 g"), "the khac chat lieu ghi chat lieu tung mon");
  kiem(!html.includes("900001") && !html.includes("DIARI"), "khong lo SKU hay chuoi chi tiet");
  await page.screenshot({ path: join(THU_MUC_ANH, "rts-3-khach.png"), fullPage: true });

  // 5. Dien thoai
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${GOC}/admin/catalogue-sheet?xem=san-sang`, { waitUntil: "networkidle" });
  const truot = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  kiem(!truot, "dien thoai: ca trang khong truot ngang (bang tu cuon trong khung)");
  await page.screenshot({ path: join(THU_MUC_ANH, "rts-4-dien-thoai.png"), fullPage: true });
  await page.goto(`${GOC}/catalogue/${slug}`, { waitUntil: "networkidle" });
  await page.screenshot({ path: join(THU_MUC_ANH, "rts-5-khach-dien-thoai.png"), fullPage: true });

  await ctx.close();
}

async function main(): Promise<void> {
  const id = await taoTaiKhoanTam();
  const trinhDuyet = await chromium.launch();
  const henGio = setTimeout(() => {
    console.error("[rts] qua 10 phut — dong trinh duyet de don tai khoan tam");
    void trinhDuyet.close().catch(() => {});
  }, 10 * 60_000);
  henGio.unref();
  try {
    await chay(trinhDuyet);
    console.log("XONG — moi kiem tra deu qua.");
  } finally {
    await trinhDuyet.close();
    await xoaTaiKhoanTam(id);
    await sql.end();
  }
}

await main();
```

(Cookie `ngon-ngu` là `COOKIE_NGON_NGU` trong `src/messages/ngon-ngu.ts`.)

Run (PowerShell, tiền cảnh, timeout 15 phút): `$S = "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad"; Set-Location C:\Users\pit010\catalogue-quote-system; npx tsx scripts/tmp-rts-e2e.mts "$S"`
Expected: mọi dòng `ok — …` rồi `XONG — moi kiem tra deu qua.` Dòng `HONG: …` nào thì dùng superpowers:systematic-debugging, sửa, chạy lại cổng kiểm (Step 2) và script. Riêng kiểm "điện thoại: cả trang không trượt ngang": nếu phần tràn đến từ khung admin có sẵn (thanh đầu trang, menu) chứ không phải màn READY TO SHIP thì ghi lại để báo anh, không sửa khung chung trong kế hoạch này.

- [ ] **Step 6: Soát ảnh bằng mắt**

Mở năm ảnh `$S\rts-1-danh-sach.png` … `$S\rts-5-khach-dien-thoai.png` bằng Read. Soát: thanh kiểu xem có đủ ba link và READY TO SHIP được gạch chân; bảng thẳng hàng với kiểu bảng TABLE; chữ "Thiếu mã" không tràn ô; bộ lọc xuống dòng gọn ở 390px; thẻ khách đọc được ở cả bố cục mặc định lẫn điện thoại. Hỏng gì thì sửa ở task tương ứng (kèm test nếu là logic) rồi chạy lại Step 2 → Step 5.

- [ ] **Step 7: Dừng máy chủ, dọn tệp tạm**

```powershell
Get-NetTCPConnection -LocalPort 3110 -State Listen -ErrorAction SilentlyContinue | % { Stop-Process -Id $_.OwningProcess -Force }
Remove-Item C:\Users\pit010\catalogue-quote-system\scripts\tmp-rts-mau.mts, C:\Users\pit010\catalogue-quote-system\scripts\tmp-rts-e2e.mts
```

Kiểm: `git status --short` không còn tệp lạ (chỉ thay đổi đã commit).

- [ ] **Step 8: Báo anh, chờ lệnh "push"**

Gửi anh: tóm tắt các commit, kết quả cổng kiểm (số test), năm ảnh soát (ảnh từ dữ liệu giả, không có dữ liệu thật). Hỏi có push không. **Không push khi chưa có chữ "push" của anh.**

- [ ] **Step 9: Push (sau khi anh nói "push")**

```bash
cd /c/Users/pit010/catalogue-quote-system && git switch main && git pull --ff-only origin main && git merge --ff-only feat/ready-to-ship && git push origin main
```

`--ff-only` báo lỗi (main đã có commit mới) thì dừng, báo anh, không tự rebase hay merge thường. Push bằng tài khoản quocviet-IT. Gặp 404/403 thì xem lại credential của tài khoản, không đổi remote. Sau khi push, đợi Vercel deploy xong rồi mở `https://hpcatalogue.app/admin/catalogue-sheet?xem=san-sang`: phải ghi "Chưa đồng bộ tab Ready to ship" — đúng, vì script trên Google còn bản cũ.

- [ ] **Step 10: Anh dán script mới**

Nhờ anh: script.google.com → mở project đồng bộ → `Code.gs` → xoá hết → dán toàn bộ `google-apps-script/DongBo.gs` mới → **Save**. Không cần chạy lại `datLichChay`, không cần thêm Script Property.

- [ ] **Step 11: Kiểm thật trên production (chỉ đọc)**

Sau 1–2 phút:
1. Màn READY TO SHIP ghi "Tab Ready to ship · cập nhật lúc …"; số đếm "N / N món" với N = số dòng có dữ liệu của tab trừ dòng có Sold (ngày 02/12 tab có 206 món); dòng D10134 thứ hai ghi "Cùng mã"; 11 món ghi "Thiếu mã" và đầu bảng ghi "11 món chưa gửi được vì thiếu mã" (trừ khi sheet đã điền thêm mã).
2. Nhờ anh mở Executions: có dòng `READY TO SHIP DA DOI -> da day … mon.` ở lượt đầu, sau đó `Ready to ship khong doi (… mon)`; không có dòng `READY TO SHIP loi`.
3. Tạo thử một catalogue (tài khoản của anh hoặc sale, theo anh chọn): D10134 (nhiều món), C10003 (khác chất liệu), một mã một món (vd P11214) và một mẫu tab Catalogue-OL → mở link khách: thấy "Có sẵn", các dòng "Món 1, Món 2…", không thấy SKU hay chuỗi chi tiết. Mở lại một catalogue cũ: không đổi. Catalogue thử này anh tự khoá hoặc để hết hạn — không xoá giúp khi anh chưa bảo.
4. Món chưa có ảnh đã xử lý hiện "Chưa có ảnh" (ngày 02/12 cột "Hình đã xử lý" trống cả tab) — đúng thiết kế, không phải lỗi.

Ghi kết quả vào memory `catalogue-ready-to-ship.md` (commit, ngày LIVE, số liệu thật, bẫy nếu có).
