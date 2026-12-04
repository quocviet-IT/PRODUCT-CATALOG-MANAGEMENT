# READY TO SHIP: xem chi tiết món và ảnh to — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ở bảng READY TO SHIP (`/admin/catalogue-sheet?xem=san-sang`), bấm một dòng mở ngăn chi tiết bên phải (thông số, có SKU, thư viện ảnh "Hình đã xử lý"), bấm ảnh xem ảnh to — y như bảng chính. Làm theo bản thiết kế `docs/superpowers/specs/2026-12-03-ready-to-ship-chi-tiet-design.md`.

**Architecture:** Hàm thuần `timMonSanSang` tìm món theo số dòng, lệch thì tìm lại theo (Mã, SKU). Tuyến mới `GET /api/catalogue-sheet/san-sang/[dong]?ma=&sku=` trả món + ảnh, 409 khi không ra đúng một món. Cơ chế ngăn trượt của `NganChiTiet` tách thành `NganTruot<T>` dùng chung. `NganChiTiet` (bảng chính) thành lớp mỏng, giữ nguyên hành vi. `NganChiTietSanSang` mới bọc `BangSanSang`. Thư viện ảnh tách thành `ThuVienAnh` dùng chung cho `ChiTietMau` và `ChiTietSanSang` mới.

**Tech Stack:** Next.js 16.3.3 (App Router, route handler), React 19, Tailwind v4, TypeScript 5, Vitest (môi trường node, `react-dom/server`). Không có jsdom.

## Global Constraints

- Repo: `C:\Users\pit010\catalogue-quote-system`. Repo **CÔNG KHAI**: stage TỪNG FILE bằng đường dẫn, không bao giờ `git add -A` / `git add .`. Không đưa ID bảng tính, dữ liệu thật của tab hay ảnh chụp dữ liệu thật vào repo.
- Làm trên nhánh `feat/rts-chi-tiet` (cắt từ `main` ở `7581f77`). Anh đã cho phép commit từng task (03/12/2026). **Push và gộp vào `main` chỉ ở Task 7, sau khi HỎI LẠI anh**, bằng tài khoản quocviet-IT.
- Commit message tiếng Việt có dấu, viết bằng Write ra tệp UTF-8 `C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\commit-msg.txt` (Read trước nếu tệp đã có, rồi ghi đè), rồi `git commit -F "<đường dẫn đó>"`. Dòng cuối luôn là `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (repo catalogue mọi commit có trailer).
- Chú thích trong code viết KHÔNG DẤU (lối cả repo); tài liệu và chữ hiện trên giao diện có dấu. Mọi chữ hiện trên giao diện nằm trong `src/messages/vi.ts` và `src/messages/en.ts` (cùng bộ khoá — thiếu một khoá là `tsc` báo lỗi).
- AGENTS.md: trước khi viết route handler (Task 2), đọc `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` và `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`.
- Ngăn và tuyến mới là đồ **NỘI BỘ** (đã đăng nhập): tuyến trả 401 cho người chưa đăng nhập hoặc tài khoản bị khoá. Mọi phản hồi `Cache-Control: private, no-store`. Không đụng `MucCatalogue`, trang khách hay hàng đợi đồng bộ.
- Thư viện ảnh trong ngăn = toàn bộ thư mục cột "Hình đã xử lý" (đúng bộ ảnh khách thấy). Ảnh thô (cột "Link folder") chỉ có link mở Drive.
- Số dòng KHÔNG phải khoá bền: dòng bấm gửi kèm Mã và SKU. Máy chủ kiểm bằng `timMonSanSang`, không ra đúng một món thì 409.
- Ngăn bảng chính (`NganChiTiet`) phải giữ y hành vi cũ: cùng URL `/api/catalogue-sheet/<dong>`, cùng chữ, cùng Esc / nền tối / nút Đóng / focus / khung xương. Không sửa `src/app/api/catalogue-sheet/[dong]/route.ts`.
- Không thêm thư viện (không jsdom, không testing-library). Phần bấm → tải → mở ngăn → ảnh to được kiểm bằng trình duyệt ở Task 7 với dữ liệu giả.
- Test: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run [đường dẫn]`, chạy từ gốc repo. **Không cắt output** (không `tail`, không `head`); đọc dòng `Test Files` và `Tests`. Test component đặt tên `*.test.ts` (vitest chỉ nhận `.test.ts`), dùng `createElement` + `renderToStaticMarkup`. Có `vi.mock("@/messages/dung-chu")` khi cây có `AnhTai` / `OTich` / `NganTruot` / `KhungXemAnh` (module thật kéo theo server action).
- `npx tsc --noEmit` phải sạch. `npx eslint` phải 0 errors (có sẵn 11 cảnh báo cũ ở `products.service.ts`, `tests/lib/env.test.ts`).
- Fixture test là dữ liệu **giả** (`tests/modules/sheet/fixtures/bang-san-sang.ts`). Sau khi bỏ món đã bán, fixture còn 5 món theo thứ tự:
  - dòng 4: D90001 / 900001, có thư mục thô + "Hình đã xử lý", 3,67 g;
  - dòng 5: D90001 / 900002, không thư mục nào, 3,72 g;
  - dòng 6: C90003 / 900003, có "Hình đã xử lý", 54,05 g;
  - dòng 7: C90003 / 900004, không có trọng lượng;
  - dòng 9: không mã / 900006, Ổ chủ "RD 3mm".

## Cấu trúc tệp

| Tệp | Việc |
|---|---|
| `src/modules/sheet/san-sang.view.ts` | Thêm `timMonSanSang` và `duongDanChiTietSanSang` (thuần, dùng được ở trình duyệt) |
| `src/app/api/catalogue-sheet/san-sang/[dong]/route.ts` (mới) | Tuyến GET chi tiết một món + ảnh; kiểu `DuLieuChiTietSanSang` |
| `src/app/admin/catalogue-sheet/thu-vien-anh.tsx` (mới) | `ThuVienAnh`: lưới ảnh + đếm + câu rỗng/lỗi, tách từ `ChiTietMau` |
| `src/app/admin/catalogue-sheet/chi-tiet-mau.tsx` | Dùng `ThuVienAnh`; export `ThongSo` |
| `src/app/admin/catalogue-sheet/chi-tiet-san-sang.tsx` (mới) | `ChiTietSanSang` (trình bày một món), `chuTrongLuong` |
| `src/messages/vi.ts`, `src/messages/en.ts` | 9 khoá mới trong `san_sang` |
| `src/app/admin/catalogue-sheet/ngan-truot.tsx` (mới) | `NganTruot<T>`: cơ chế ngăn trượt dùng chung |
| `src/app/admin/catalogue-sheet/ngan-chi-tiet.tsx` | Thành lớp mỏng trên `NganTruot`, hành vi giữ nguyên |
| `src/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang.tsx` (mới) | `NganChiTietSanSang` |
| `src/app/admin/catalogue-sheet/bang-san-sang.tsx` | Dòng mang `data-dong` / `data-ma` / `data-sku` + con trỏ bấm |
| `src/app/admin/catalogue-sheet/san-sang.tsx` | Bọc bảng trong `NganChiTietSanSang` (bên trong `ChonMau`) |
| `tests/modules/sheet/san-sang.view.test.ts` | Test hai hàm mới |
| `tests/app/chi-tiet-san-sang-route.test.ts` (mới) | Test tuyến |
| `tests/app/chi-tiet-mau.test.ts` (mới) | Ghim thư viện ảnh của `ChiTietMau` trước khi tách |
| `tests/app/thu-vien-anh.test.ts` (mới) | Test `ThuVienAnh` |
| `tests/app/chi-tiet-san-sang.test.ts` (mới) | Test `ChiTietSanSang`, `chuTrongLuong` |
| `tests/app/ngan-truot.test.ts` (mới) | Hai ngăn lúc đóng: chỉ bọc danh sách, dựng được ở máy chủ |
| `tests/app/bang-san-sang.test.ts` | Dòng mang data-*; sửa test "không có cột SKU" |

---

### Task 1: Tìm món theo dòng, lệch thì theo (Mã, SKU); dựng URL chi tiết

**Files:**
- Modify: `src/modules/sheet/san-sang.view.ts` (chú thích đầu tệp + thêm 3 hàm cuối tệp)
- Test: `tests/modules/sheet/san-sang.view.test.ts`

**Interfaces:**
- Consumes: `DongSanSang` (`@/modules/sheet/san-sang.mapper`), đã import sẵn trong tệp.
- Produces (Task 2 và Task 5 dùng):
  - `timMonSanSang(ds: readonly DongSanSang[], dong: number, ma: string | null, sku: string | null): DongSanSang | null`
  - `duongDanChiTietSanSang(dong: number, ma: string | null, sku: string | null): string` → `/api/catalogue-sheet/san-sang/<dong>?ma=<…>&sku=<…>` (đã mã hoá; `null` thành chuỗi rỗng).

- [ ] **Step 1: Viết test hỏng**

Trong `tests/modules/sheet/san-sang.view.test.ts`, đổi khối import thành:

```ts
import {
  cacGiaTri, demThieuMa, docBoLocSanSang, dongLapSanSang, duongDanChiTietSanSang, locSanSang,
  timMonSanSang, urlSanSang,
} from "@/modules/sheet/san-sang.view";
```

Thêm vào CUỐI tệp:

```ts
describe("timMonSanSang", () => {
  // ds: dong 4 D90001/900001, 5 D90001/900002, 6 C90003/900003, 7 C90003/900004,
  // 9 khong ma/900006 (dong 8 da ban, da bo).
  const mon = (dongSheet: number, ma: string | null, sku: string | null) =>
    ({ ...ds[0], dongSheet, ma, sku });

  it("dong van dung mon: tra mon o dong do", () => {
    expect(timMonSanSang(ds, 5, "D90001", "900002")).toBe(ds[1]);
  });

  it("tab vua lui dong: (ma, SKU) van tim ra dung mot mon o dong khac", () => {
    // Dong 4 gio la mon khac; mon C90003/900003 van con, o dong 6.
    expect(timMonSanSang(ds, 4, "C90003", "900003")).toBe(ds[2]);
  });

  it("khong con mon nao co (ma, SKU) do — da ban hay da xoa: null", () => {
    expect(timMonSanSang(ds, 4, "D90001", "999999")).toBeNull();
    expect(timMonSanSang(ds, 8, "P90005", "900005")).toBeNull();
  });

  it("hai mon trung (ma, SKU), dong da lech: null — khong doan", () => {
    const trung = [mon(10, "X1", "1"), mon(11, "X1", "1")];
    expect(timMonSanSang(trung, 12, "X1", "1")).toBeNull();
  });

  it("hai mon trung (ma, SKU), dong van dung: tra mon o dong do", () => {
    const trung = [mon(10, "X1", "1"), mon(11, "X1", "1")];
    expect(timMonSanSang(trung, 11, "X1", "1")).toBe(trung[1]);
  });

  it("mon khong ma: null va chuoi rong la mot", () => {
    expect(ds[4].ma).toBeNull();
    expect(timMonSanSang(ds, 9, "", "900006")).toBe(ds[4]);
    expect(timMonSanSang(ds, 9, null, "900006")).toBe(ds[4]);
  });

  it("SKU cap nhan co xuong dong: \\r\\n tren sheet van khop \\n tu trinh duyet", () => {
    const cap = [mon(10, "D90010", "900101,\r\n900102")];
    expect(timMonSanSang(cap, 10, "D90010", "900101,\n900102")).toBe(cap[0]);
  });
});

describe("duongDanChiTietSanSang", () => {
  it("ma hoa ma va SKU — dau phay, xuong dong, chu co dau — doc lai dung tung chu", () => {
    const url = duongDanChiTietSanSang(12, "Đ90001", "900101,\n900102");
    expect(url.startsWith("/api/catalogue-sheet/san-sang/12?")).toBe(true);
    const q = new URL(url, "http://x").searchParams;
    expect(q.get("ma")).toBe("Đ90001");
    expect(q.get("sku")).toBe("900101,\n900102");
  });

  it("null thanh chuoi rong", () => {
    const q = new URL(duongDanChiTietSanSang(9, null, null), "http://x").searchParams;
    expect(q.get("ma")).toBe("");
    expect(q.get("sku")).toBe("");
  });
});
```

- [ ] **Step 2: Chạy test, phải hỏng**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.view.test.ts`
Expected: FAIL — `timMonSanSang is not a function` / `duongDanChiTietSanSang is not a function`; các test cũ vẫn PASS.

- [ ] **Step 3: Viết mã**

Trong `src/modules/sheet/san-sang.view.ts`, thay chú thích đầu tệp:

```ts
/**
 * Loc va dem cho man READY TO SHIP (02/12/2026). Ham THUAN — test duoc.
 *
 * Bo loc gon, nam tren URL: q (tim), loai, cl (chat lieu). Khong dung chung bo loc tab
 * Catalogue-OL: bo do gan chat voi cot MO, SO, loai xoan, canh bao ma tab nay khong co.
 */
```

bằng:

```ts
/**
 * Loc va dem cho man READY TO SHIP (02/12/2026). Ham THUAN — test duoc.
 *
 * Bo loc gon, nam tren URL: q (tim), loai, cl (chat lieu). Khong dung chung bo loc tab
 * Catalogue-OL: bo do gan chat voi cot MO, SO, loai xoan, canh bao ma tab nay khong co.
 *
 * Ngan chi tiet (client component) import tep nay de dung duongDanChiTietSanSang: o day
 * chi import module thuan, khong bao gio import module chi chay o may chu.
 */
```

Thêm vào CUỐI tệp:

```ts
/** Ma / SKU so khop: null nhu chuoi rong; moi khoang trang (ke ca xuong dong) gop lam mot. */
function cungChuoi(a: string | null, b: string | null): boolean {
  const gon = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
  return gon(a) === gon(b);
}

/**
 * Mon ma ngan chi tiet can mo (03/12/2026). So dong KHONG phai khoa ben: tab bi sua lien
 * tuc trong ngay (02/12/2026 hai dong gop mot, moi dong ben duoi lui len mot so). Nen dong
 * bam gui kem Ma va SKU cua no:
 *  - mon o dong `dong` co cung (Ma, SKU) -> mon do;
 *  - khong thi tim moi mon co cung (Ma, SKU): DUNG MOT -> mon do;
 *  - 0 hay nhieu hon mot -> null: khong doan, ngan bao "bang vua thay doi".
 *
 * Gop khoang trang khi so: SKU cap nhan co xuong dong, ma thuoc tinh HTML doi \r\n thanh \n.
 */
export function timMonSanSang(
  ds: readonly DongSanSang[],
  dong: number,
  ma: string | null,
  sku: string | null,
): DongSanSang | null {
  const khop = (d: DongSanSang) => cungChuoi(d.ma, ma) && cungChuoi(d.sku, sku);
  const taiDong = ds.find((d) => d.dongSheet === dong);
  if (taiDong && khop(taiDong)) return taiDong;
  const cung = ds.filter(khop);
  return cung.length === 1 ? cung[0] : null;
}

/**
 * URL doc chi tiet mot mon cho ngan truot. Ma va SKU di tren query, da ma hoa: SKU cap
 * nhan gop mot dong co dau phay va xuong dong. Tuyen doc lai bang searchParams.get().
 */
export function duongDanChiTietSanSang(
  dong: number,
  ma: string | null,
  sku: string | null,
): string {
  const q = new URLSearchParams({ ma: ma ?? "", sku: sku ?? "" });
  return `/api/catalogue-sheet/san-sang/${dong}?${q.toString()}`;
}
```

- [ ] **Step 4: Chạy test, phải qua**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/modules/sheet/san-sang.view.test.ts`
Expected: PASS toàn bộ tệp.

- [ ] **Step 5: Commit**

Ghi `commit-msg.txt` (Write):

```
feat(ready to ship): tìm lại món theo mã và SKU khi số dòng lệch

Tab Ready to ship bị sửa liên tục trong ngày nên số dòng không phải khoá bền.
timMonSanSang lấy món ở đúng dòng nếu cùng (Mã, SKU); lệch thì tìm lại, không ra
đúng một món thì trả null. duongDanChiTietSanSang dựng URL cho ngăn chi tiết.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```powershell
cd C:\Users\pit010\catalogue-quote-system
git add src/modules/sheet/san-sang.view.ts tests/modules/sheet/san-sang.view.test.ts
git status --short
git commit -F "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\commit-msg.txt"
```

---

### Task 2: Tuyến đọc chi tiết một món Ready to ship

**Files:**
- Create: `src/app/api/catalogue-sheet/san-sang/[dong]/route.ts`
- Test: `tests/app/chi-tiet-san-sang-route.test.ts`

**Interfaces:**
- Consumes:
  - `timMonSanSang`, `duongDanChiTietSanSang` (Task 1, `@/modules/sheet/san-sang.view`);
  - `layDanhSachSanSang(): Promise<{ ds: DongSanSang[]; luc: string | null; coTep: boolean }>` và `layAnhCuaMau(idThuMuc: string): Promise<AnhTrongThuMuc[]>` (`@/modules/sheet/catalogue.service`);
  - `getSessionUser()` (`@/auth/guard`).
- Produces (Task 5 dùng): `GET /api/catalogue-sheet/san-sang/<dong>?ma=&sku=` và `export type DuLieuChiTietSanSang = { mon: DongSanSang; anh: AnhTrongThuMuc[]; loiAnh: boolean }`.

Đoạn tĩnh `san-sang` đứng cạnh `[dong]` cùng cấp: Next ưu tiên đoạn tĩnh, nên tuyến bảng chính `/api/catalogue-sheet/<số>` không đổi.

- [ ] **Step 1: Đọc tài liệu Next (AGENTS.md)**

Đọc `node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md` và `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route.md`. Mã dưới đây theo đúng mẫu của `src/app/api/catalogue-sheet/[dong]/route.ts` (`params` là Promise). Nếu tài liệu báo khác, dừng lại và báo.

- [ ] **Step 2: Viết test hỏng**

Tạo `tests/app/chi-tiet-san-sang-route.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DuLieuChiTietSanSang } from "@/app/api/catalogue-sheet/san-sang/[dong]/route";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import { duongDanChiTietSanSang } from "@/modules/sheet/san-sang.view";
import { TM_XU_LY_A, bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";

/**
 * Chi tiet mot mon Ready to ship cho ngan truot (03/12/2026). So dong khong phai khoa
 * ben: may chu kiem lai bang (Ma, SKU) truoc khi tra mon.
 */

const getSessionUser = vi.fn();
const layDanhSachSanSang = vi.fn();
const layAnhCuaMau = vi.fn();
vi.mock("@/auth/guard", () => ({ getSessionUser }));
vi.mock("@/modules/sheet/catalogue.service", () => ({ layDanhSachSanSang, layAnhCuaMau }));

const { GET } = await import("@/app/api/catalogue-sheet/san-sang/[dong]/route");

const ds = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
const ANH = [
  { fileId: "anh-gia-1", ten: "D90001 (1).jpg" },
  { fileId: "anh-gia-2", ten: "D90001 (2).jpg" },
];

function goi(dong: string, ma: string | null, sku: string | null) {
  const q = new URLSearchParams({ ma: ma ?? "", sku: sku ?? "" });
  return GET(new Request(`http://x/api/catalogue-sheet/san-sang/${dong}?${q.toString()}`), {
    params: Promise.resolve({ dong }),
  });
}

beforeEach(() => {
  getSessionUser.mockReset().mockResolvedValue({ isActive: true, mucQuyen: "sale" });
  layDanhSachSanSang.mockReset().mockResolvedValue({ ds, luc: null, coTep: true });
  layAnhCuaMau.mockReset().mockResolvedValue(ANH);
});

describe("GET /api/catalogue-sheet/san-sang/[dong]", () => {
  it.each([
    ["chua dang nhap", null],
    ["tai khoan da bi khoa", { isActive: false, mucQuyen: "sale" }],
  ])("%s: 401, khong doc tab", async (_ten, nguoi) => {
    getSessionUser.mockResolvedValue(nguoi);
    const res = await goi("4", "D90001", "900001");
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(layDanhSachSanSang).not.toHaveBeenCalled();
  });

  it.each(["abc", "0", "-3", "1.5"])("dong %s khong phai so nguyen >= 1: 400", async (dong) => {
    const res = await goi(dong, "D90001", "900001");
    expect(res.status).toBe(400);
    expect(layDanhSachSanSang).not.toHaveBeenCalled();
  });

  it("200: mon dung dong kem toan bo anh thu muc Hinh da xu ly", async () => {
    const res = await goi("4", "D90001", "900001");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const body = (await res.json()) as DuLieuChiTietSanSang;
    expect(body.mon.sku).toBe("900001");
    expect(body.anh).toEqual(ANH);
    expect(body.loiAnh).toBe(false);
    expect(layAnhCuaMau).toHaveBeenCalledWith(TM_XU_LY_A);
  });

  it("dong da lech nhung (ma, SKU) con dung mot mon: 200 voi mon do", async () => {
    const res = await goi("4", "C90003", "900003");
    expect(res.status).toBe(200);
    expect(((await res.json()) as DuLieuChiTietSanSang).mon.dongSheet).toBe(6);
  });

  it("khong tim ra dung mot mon: 409 — bang vua thay doi", async () => {
    const res = await goi("4", "D90001", "999999");
    expect(res.status).toBe(409);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(layAnhCuaMau).not.toHaveBeenCalled();
  });

  it("doc tab hong: 502", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    layDanhSachSanSang.mockRejectedValue(new Error("het han"));
    const res = await goi("4", "D90001", "900001");
    expect(res.status).toBe(502);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    im.mockRestore();
  });

  it("doc thu muc anh hong: van 200, loiAnh, thong so con du", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    layAnhCuaMau.mockRejectedValue(new Error("drive"));
    const res = await goi("4", "D90001", "900001");
    expect(res.status).toBe(200);
    const body = (await res.json()) as DuLieuChiTietSanSang;
    expect(body.loiAnh).toBe(true);
    expect(body.anh).toEqual([]);
    expect(body.mon.ma).toBe("D90001");
    im.mockRestore();
  });

  it("mon chua dien Hinh da xu ly: khong doc Drive, anh rong, khong loi", async () => {
    const res = await goi("5", "D90001", "900002");
    expect(res.status).toBe(200);
    const body = (await res.json()) as DuLieuChiTietSanSang;
    expect(body.anh).toEqual([]);
    expect(body.loiAnh).toBe(false);
    expect(layAnhCuaMau).not.toHaveBeenCalled();
  });

  it("URL ngan dung (duongDanChiTietSanSang): SKU co dau phay va xuong dong van ra mon", async () => {
    const cap = { ...ds[0], dongSheet: 12, ma: "D90012", sku: "900101,\n900102" };
    layDanhSachSanSang.mockResolvedValue({ ds: [...ds, cap], luc: null, coTep: true });
    const res = await GET(new Request(`http://x${duongDanChiTietSanSang(12, cap.ma, cap.sku)}`), {
      params: Promise.resolve({ dong: "12" }),
    });
    expect(res.status).toBe(200);
    expect(((await res.json()) as DuLieuChiTietSanSang).mon.sku).toBe("900101,\n900102");
  });
});
```

- [ ] **Step 3: Chạy test, phải hỏng**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/chi-tiet-san-sang-route.test.ts`
Expected: FAIL — không nạp được `@/app/api/catalogue-sheet/san-sang/[dong]/route` (tệp chưa có).

- [ ] **Step 4: Viết mã**

Tạo `src/app/api/catalogue-sheet/san-sang/[dong]/route.ts`:

```ts
import { getSessionUser } from "@/auth/guard";
import { layAnhCuaMau, layDanhSachSanSang } from "@/modules/sheet/catalogue.service";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import type { DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { timMonSanSang } from "@/modules/sheet/san-sang.view";

/**
 * Chi tiet mot mon Ready to ship cho ngan truot (03/12/2026).
 *
 * So dong KHONG phai khoa ben: tab bi sua lien tuc trong ngay. Nen dong bam gui kem Ma va
 * SKU (?ma=&sku=); lech thi tim lai theo (Ma, SKU), khong ra DUNG MOT mon thi 409 — ngan
 * bao "bang vua thay doi". Mon da ban tu luc tai trang cung roi vao 409: dung nghia do.
 *
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-chi-tiet-design.md
 */

export type DuLieuChiTietSanSang = {
  mon: DongSanSang;
  /** Toan bo anh thu muc "Hinh da xu ly" — dung bo anh khach thay. */
  anh: AnhTrongThuMuc[];
  /** True khi doc thu muc anh that bai — khac han voi thu muc rong. */
  loiAnh: boolean;
};

const KHONG_DEM = { "Cache-Control": "private, no-store" };

export async function GET(
  req: Request,
  { params }: { params: Promise<{ dong: string }> },
): Promise<Response> {
  const user = await getSessionUser();
  if (user === null || !user.isActive) {
    return new Response(null, { status: 401, headers: KHONG_DEM });
  }

  const { dong } = await params;
  const so = Number(dong);
  if (!Number.isInteger(so) || so < 1) {
    return new Response(null, { status: 400, headers: KHONG_DEM });
  }

  let ds: DongSanSang[];
  try {
    ds = (await layDanhSachSanSang()).ds;
  } catch (loi) {
    console.error("[catalogue-sheet] loi doc tab Ready to ship o api chi tiet:", loi);
    return new Response(null, { status: 502, headers: KHONG_DEM });
  }

  const thamSo = new URL(req.url).searchParams;
  const mon = timMonSanSang(ds, so, thamSo.get("ma"), thamSo.get("sku"));
  if (mon === null) {
    return new Response(null, { status: 409, headers: KHONG_DEM });
  }

  // Thu vien anh hong khong duoc lam hong ca phan thong so.
  let anh: AnhTrongThuMuc[] = [];
  let loiAnh = false;
  if (mon.idThuMuc) {
    try {
      anh = await layAnhCuaMau(mon.idThuMuc);
    } catch (loi) {
      loiAnh = true;
      console.error(`[catalogue-sheet] loi doc thu muc anh ${mon.idThuMuc}:`, loi);
    }
  }

  const body: DuLieuChiTietSanSang = { mon, anh, loiAnh };
  return Response.json(body, { headers: KHONG_DEM });
}
```

- [ ] **Step 5: Chạy test, phải qua**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/chi-tiet-san-sang-route.test.ts`
Expected: PASS (13 test).

- [ ] **Step 6: Commit**

`commit-msg.txt`:

```
feat(ready to ship): đường đọc chi tiết một món kèm ảnh đã xử lý

GET /api/catalogue-sheet/san-sang/[dong]?ma=&sku= trả món và toàn bộ ảnh thư mục
"Hình đã xử lý". Chỉ người đã đăng nhập; số dòng lệch thì tìm lại theo (Mã, SKU),
không ra đúng một món thì 409. Đọc ảnh lỗi vẫn trả thông số (loiAnh).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```powershell
cd C:\Users\pit010\catalogue-quote-system
git add "src/app/api/catalogue-sheet/san-sang/[dong]/route.ts" tests/app/chi-tiet-san-sang-route.test.ts
git status --short
git commit -F "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\commit-msg.txt"
```

---

### Task 3: Tách thư viện ảnh khỏi `ChiTietMau` thành `ThuVienAnh`

Đây là tách mã thuần: `ChiTietMau` phải ra HTML y như cũ. Test ghim hành vi cũ viết TRƯỚC, chạy qua trên mã cũ, rồi mới tách.

**Files:**
- Create: `src/app/admin/catalogue-sheet/thu-vien-anh.tsx`
- Modify: `src/app/admin/catalogue-sheet/chi-tiet-mau.tsx`
- Test: `tests/app/chi-tiet-mau.test.ts` (mới, ghim hành vi cũ), `tests/app/thu-vien-anh.test.ts` (mới)

**Interfaces:**
- Produces (Task 4 dùng): `ThuVienAnh({ anh, loiAnh, chuKhiTrong, khiBamAnh?, t })`:
  - `anh: readonly AnhTrongThuMuc[]`;
  - `loiAnh: boolean`;
  - `chuKhiTrong: string` — câu khi không có ảnh, nơi gọi chọn;
  - `khiBamAnh?: (a: AnhTrongThuMuc) => void`;
  - `t: BoChu`.

  Markup y như khối thư viện cũ của `ChiTietMau`: tiêu đề + đếm, rồi lỗi / câu rỗng / lưới.

- [ ] **Step 1: Viết test ghim hành vi hiện tại của `ChiTietMau`**

Tạo `tests/app/chi-tiet-mau.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { DongCatalogue } from "@/modules/sheet/catalogue.mapper";
import type { NguonDuLieu } from "@/modules/sheet/catalogue.service";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { ChiTietMau } = await import("@/app/admin/catalogue-sheet/chi-tiet-mau");

/**
 * Ghim thu vien anh cua ChiTietMau TRUOC khi tach ThuVienAnh (03/12/2026): tach xong
 * phai y nhu cu — ba cau rong khac nhau, dem anh, nut phong to.
 */

const t = boChu("vi");
const ANH = [
  { fileId: "anh-gia-1", ten: "N90001 (1).jpg" },
  { fileId: "anh-gia-2", ten: "N90001 (2).jpg" },
];

function dong(v: Partial<DongCatalogue>): DongCatalogue {
  return {
    dongSheet: 3, sku: "900100", maMau: "N90001", mo: null, so: null, dongSp: null, loaiSp: null,
    mau: null, oChu: null, chiTiet: null, chatLieu: null, loaiXoan: null, tlVang: null,
    size: null, fileIdAnh: null, urlThuMuc: null, idThuMuc: "thu-muc-gia",
    urlAnhConcept: null, urlClipTho: null, urlClipDaXuLy: null, tenClipDaXuLy: null,
    moTa1: null, moTa2: null, co: [], ...v,
  };
}

function ve(
  d: DongCatalogue,
  p: { anh?: typeof ANH; loiAnh?: boolean; nguon?: NguonDuLieu; bam?: boolean } = {},
) {
  return renderToStaticMarkup(
    createElement(ChiTietMau, {
      d,
      t,
      anh: p.anh ?? [],
      loiAnh: p.loiAnh ?? false,
      nguon: p.nguon ?? "dong-bo",
      khiBamAnh: p.bam ? () => {} : undefined,
    }),
  );
}

describe("ChiTietMau — thu vien anh", () => {
  it("ba nguyen nhan rong, ba cau khac nhau", () => {
    expect(ve(dong({ idThuMuc: null }))).toContain(t.catalogue_sheet.chua_co_thu_muc);
    expect(ve(dong({}), { nguon: "mau" })).toContain(t.catalogue_sheet.thu_vien_ngoai_mau);
    expect(ve(dong({}))).toContain(t.catalogue_sheet.thu_muc_rong);
  });

  it("doc thu muc hong: bao loi, khong luoi anh", () => {
    const html = ve(dong({}), { loiAnh: true, anh: ANH });
    expect(html).toContain(t.catalogue_sheet.loi_doc_anh);
    expect(html).not.toContain("<ul");
  });

  it("co anh va khiBamAnh: dem anh, moi anh mot nut phong to", () => {
    const html = ve(dong({}), { anh: ANH, bam: true });
    expect(html).toContain(t.catalogue_sheet.dem_anh.replace("{n}", "2"));
    expect(html.split("<button").length - 1).toBe(2);
    expect(html).toContain(
      `aria-label="${t.catalogue_sheet.phong_to.replace("{ten}", "N90001 (1).jpg")}"`,
    );
  });

  it("khong co khiBamAnh: anh chi de xem, khong nut", () => {
    expect(ve(dong({}), { anh: ANH })).not.toContain("<button");
  });
});
```

- [ ] **Step 2: Chạy test trên mã CŨ, phải qua**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/chi-tiet-mau.test.ts`
Expected: PASS (4 test). Test này mô tả hành vi đang có: nếu hỏng thì sửa TEST cho đúng hành vi hiện tại, KHÔNG sửa mã.

Ngay sau đó, lưu HTML hiện tại của 4 trường hợp để so sau khi tách. Thêm TẠM vào cuối `tests/app/chi-tiet-mau.test.ts` một test chỉ chạy khi có biến môi trường `GHI_HTML` (Step 7 xoá nó đi):

```ts
it.skipIf(!process.env.GHI_HTML)("ghi HTML de so", async () => {
  const { writeFileSync } = await import("node:fs");
  const cacCa = [
    ve(dong({ idThuMuc: null })),
    ve(dong({}), { nguon: "mau" }),
    ve(dong({}), { loiAnh: true, anh: ANH }),
    ve(dong({}), { anh: ANH, bam: true }),
  ];
  writeFileSync(process.env.GHI_HTML!, cacCa.join("\n=====\n"));
});
```

Run (PowerShell):

```powershell
cd C:\Users\pit010\catalogue-quote-system
$env:GHI_HTML = "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\chi-tiet-mau-truoc.html"
node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/chi-tiet-mau.test.ts
Remove-Item Env:GHI_HTML
```

Expected: PASS 5 test, tệp `chi-tiet-mau-truoc.html` có 4 khối.

- [ ] **Step 3: Viết test hỏng cho `ThuVienAnh`**

Tạo `tests/app/thu-vien-anh.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { ThuVienAnh } = await import("@/app/admin/catalogue-sheet/thu-vien-anh");

const t = boChu("vi");
const RONG = "Câu rỗng do nơi gọi chọn";
const ANH = [
  { fileId: "anh-gia-1", ten: "N90001 (1).jpg" },
  { fileId: "anh-gia-2", ten: "N90001 (2).jpg" },
];

function ve(p: { anh?: typeof ANH; loiAnh?: boolean; bam?: boolean } = {}) {
  return renderToStaticMarkup(
    createElement(ThuVienAnh, {
      t,
      anh: p.anh ?? [],
      loiAnh: p.loiAnh ?? false,
      chuKhiTrong: RONG,
      khiBamAnh: p.bam ? () => {} : undefined,
    }),
  );
}

describe("ThuVienAnh", () => {
  it("khong co anh: dung cau noi goi truyen vao, khong dem", () => {
    const html = ve();
    expect(html).toContain(RONG);
    expect(html).not.toContain(t.catalogue_sheet.dem_anh.replace("{n}", "0"));
  });

  it("doc thu muc hong: cau loi chung, khong phai cau rong", () => {
    const html = ve({ loiAnh: true });
    expect(html).toContain(t.catalogue_sheet.loi_doc_anh);
    expect(html).not.toContain(RONG);
  });

  it("co anh: tieu de, dem, anh tai qua /api/anh-drive, khong nut khi khong co khiBamAnh", () => {
    const html = ve({ anh: ANH });
    expect(html).toContain(t.catalogue_sheet.thu_vien_anh);
    expect(html).toContain(t.catalogue_sheet.dem_anh.replace("{n}", "2"));
    expect(html).toContain('src="/api/anh-drive/anh-gia-1"');
    expect(html).not.toContain("<button");
  });

  it("co khiBamAnh: moi anh mot nut phong to", () => {
    const html = ve({ anh: ANH, bam: true });
    expect(html.split("<button").length - 1).toBe(2);
    expect(html).toContain(
      `aria-label="${t.catalogue_sheet.phong_to.replace("{ten}", "N90001 (2).jpg")}"`,
    );
  });
});
```

- [ ] **Step 4: Chạy test, phải hỏng**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/thu-vien-anh.test.ts`
Expected: FAIL — không nạp được `@/app/admin/catalogue-sheet/thu-vien-anh`.

- [ ] **Step 5: Tạo `ThuVienAnh`**

Tạo `src/app/admin/catalogue-sheet/thu-vien-anh.tsx`:

```tsx
import type { BoChu } from "@/messages";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import { AnhTai } from "@/ui/anh-tai";

/**
 * Thu vien anh cua ngan chi tiet: tieu de kem so anh, luoi anh vuong, va cau khi khong
 * co anh. Dung chung cho mau tab Catalogue-OL (ChiTietMau) va mon Ready to ship
 * (ChiTietSanSang) — tach tu ChiTietMau ngay 03/12/2026, markup giu nguyen.
 *
 * Cau khi trong do NOI GOI chon (chuKhiTrong): moi noi co nhung nguyen nhan rong rieng,
 * khac han nhau, khong duoc gop thanh mot cau chung. Doc thu muc hong thi la mot cau chung.
 *
 * Nhan `t` qua doi so vi duoc dung o ca trang server lan ngan client (xem ChiTietMau).
 */
export function ThuVienAnh({
  anh,
  loiAnh,
  chuKhiTrong,
  khiBamAnh,
  t,
}: {
  anh: readonly AnhTrongThuMuc[];
  /** True khi doc thu muc anh that bai — khac han voi thu muc rong. */
  loiAnh: boolean;
  chuKhiTrong: string;
  /** Co ham nay thi anh bam duoc de phong to; khong co thi anh chi de xem. */
  khiBamAnh?: (a: AnhTrongThuMuc) => void;
  t: BoChu;
}) {
  return (
    <>
      <div className="mt-8 mb-4 flex items-baseline gap-4">
        <h3 className="text-[11px] uppercase tracking-[0.14em] text-hp-muted">
          {t.catalogue_sheet.thu_vien_anh}
        </h3>
        {anh.length > 0 && (
          <span className="text-xs tabular-nums text-hp-muted">
            {t.catalogue_sheet.dem_anh.replace("{n}", String(anh.length))}
          </span>
        )}
      </div>

      {loiAnh ? (
        <p className="text-sm text-hp-muted">{t.catalogue_sheet.loi_doc_anh}</p>
      ) : anh.length === 0 ? (
        <p className="text-sm text-hp-muted">{chuKhiTrong}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {anh.map((a) => {
            const khung = (
              <>
                <div className="flex aspect-square items-center justify-center bg-hp-inset">
                  <AnhTai
                    src={`/api/anh-drive/${a.fileId}`}
                    alt={a.ten}
                    lop="h-full w-full object-contain"
                  />
                </div>
                <p className="truncate px-2 py-1.5 text-[10px] text-hp-muted" title={a.ten}>
                  {a.ten}
                </p>
              </>
            );
            return (
              <li key={a.fileId} className="border border-hp-rule bg-hp-card">
                {khiBamAnh ? (
                  <button
                    type="button"
                    onClick={() => khiBamAnh(a)}
                    aria-label={t.catalogue_sheet.phong_to.replace("{ten}", a.ten)}
                    className="block w-full cursor-zoom-in text-left transition-colors
                               duration-150 hover:bg-hp-inset"
                  >
                    {khung}
                  </button>
                ) : (
                  khung
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
```

- [ ] **Step 6: Cho `ChiTietMau` dùng `ThuVienAnh`**

Trong `src/app/admin/catalogue-sheet/chi-tiet-mau.tsx`:

1. Xoá dòng `import { AnhTai } from "@/ui/anh-tai";`, thêm `import { ThuVienAnh } from "./thu-vien-anh";`.
2. Thay TOÀN BỘ đoạn từ `<div className="mt-8 mb-4 flex items-baseline gap-4">` đến hết `</ul>\n      )}` (khối tiêu đề thư viện + `loiAnh ? … : anh.length === 0 ? … : <ul>…</ul>`) bằng:

```tsx
      <ThuVienAnh
        t={t}
        anh={anh}
        loiAnh={loiAnh}
        khiBamAnh={khiBamAnh}
        chuKhiTrong={
          // Ba nguyen nhan khac han nhau, khong duoc gop thanh mot cau chung.
          d.idThuMuc === null
            ? t.catalogue_sheet.chua_co_thu_muc
            : nguon === "mau"
              ? t.catalogue_sheet.thu_vien_ngoai_mau
              : t.catalogue_sheet.thu_muc_rong
        }
      />
```

Phần còn lại của `ChiTietMau` (tiêu đề, cờ, thông số, ba liên kết) giữ nguyên từng chữ.

- [ ] **Step 7: Chạy hai tệp test, phải qua; HTML phải y như cũ**

```powershell
cd C:\Users\pit010\catalogue-quote-system
node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/thu-vien-anh.test.ts tests/app/chi-tiet-mau.test.ts
$env:GHI_HTML = "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\chi-tiet-mau-sau.html"
node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/chi-tiet-mau.test.ts
Remove-Item Env:GHI_HTML
$S = "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad"
if ((Get-FileHash "$S\chi-tiet-mau-truoc.html").Hash -eq (Get-FileHash "$S\chi-tiet-mau-sau.html").Hash) { "GIONG HET" } else { "KHAC — dung lai, so hai tep" }
```

Expected: PASS cả hai tệp; dòng cuối in `GIONG HET`.

Sau đó XOÁ khối `it.skipIf(!process.env.GHI_HTML)("ghi HTML de so", …)` khỏi `tests/app/chi-tiet-mau.test.ts` (chỉ dùng để so một lần), rồi chạy lại tệp đó: PASS 4 test.

- [ ] **Step 8: Commit**

`commit-msg.txt`:

```
refactor(catalogue-sheet): tách thư viện ảnh khỏi ChiTietMau để dùng chung

ThuVienAnh (tiêu đề + đếm, lưới ảnh, câu rỗng/lỗi) tách nguyên khối từ ChiTietMau;
câu khi không có ảnh do nơi gọi chọn. HTML của ChiTietMau không đổi (đã so trước
và sau khi tách). Ngăn chi tiết Ready to ship sẽ dùng lại.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```powershell
cd C:\Users\pit010\catalogue-quote-system
git add src/app/admin/catalogue-sheet/thu-vien-anh.tsx src/app/admin/catalogue-sheet/chi-tiet-mau.tsx tests/app/thu-vien-anh.test.ts tests/app/chi-tiet-mau.test.ts
git status --short
git commit -F "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\commit-msg.txt"
```

---

### Task 4: Trình bày một món Ready to ship (`ChiTietSanSang`) + chữ mới

**Files:**
- Create: `src/app/admin/catalogue-sheet/chi-tiet-san-sang.tsx`
- Modify: `src/app/admin/catalogue-sheet/chi-tiet-mau.tsx` (chỉ thêm `export` cho `ThongSo`), `src/messages/vi.ts`, `src/messages/en.ts`
- Test: `tests/app/chi-tiet-san-sang.test.ts`

**Interfaces:**
- Consumes:
  - `ThuVienAnh` (Task 3);
  - `dinhDangGam(v: number | null): string | null` (`./o-bang`, trả "3,67", không có đơn vị);
  - `DongSanSang` (`@/modules/sheet/san-sang.mapper`).
- Produces (Task 5 dùng):
  - `ChiTietSanSang({ d, anh, loiAnh, khiBamAnh?, t })`:
    - `d: DongSanSang`;
    - `anh: readonly AnhTrongThuMuc[]`;
    - `loiAnh: boolean`;
    - `khiBamAnh?: (a: AnhTrongThuMuc) => void`;
    - `t: BoChu`.
  - `chuTrongLuong(ds: readonly number[]): string | null`.
  - Khoá chữ `t.san_sang.chi_tiet_mon`, `dang_tai_chi_tiet`, `loi_tai_chi_tiet`, `bang_vua_doi`, `thieu_ma_ngan`, `mo_anh_tho`, `mo_anh_da_xu_ly`, `chua_co_thu_muc`, `thu_muc_rong`.

Thông số theo thứ tự: SKU, Loại, Chất liệu, Size, Ổ chủ, Trọng lượng. Nhãn dùng lại khoá có sẵn: `catalogue_sheet.cot_sku`, `san_sang.cot_loai`, `catalogue_sheet.cot_chat_lieu`, `catalogue_sheet.cot_size`, `catalogue_sheet.cot_o_chu`, `san_sang.trong_luong`. Ô trống ghi "—" (việc của `ThongSo`).

Chuỗi Chi tiết sản phẩm giữ xuống dòng (`whitespace-pre-line`). Cặp nhẫn gộp một dòng có ô Chi tiết hai dòng, mỗi dòng một chiếc. Ngăn có chỗ, nên để mỗi chiếc một dòng cho dễ đọc. Bảng vẫn gộp vào một ô như cũ.

- [ ] **Step 1: Viết test hỏng**

Tạo `tests/app/chi-tiet-san-sang.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import { anhXaBangSanSang, type DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { TM_THO_A, TM_XU_LY_A, bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { ChiTietSanSang, chuTrongLuong } = await import(
  "@/app/admin/catalogue-sheet/chi-tiet-san-sang"
);

const t = boChu("vi");
const ds = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
/** Dong 4: D90001 / 900001, co thu muc tho + Hinh da xu ly, 3,67 g, O chu trong. */
const D4 = ds[0];
/** Dong 5: D90001 / 900002, khong thu muc nao. */
const D5 = ds[1];
/** Dong 9: khong ma. */
const KHONG_MA = ds[4];
const ANH = [
  { fileId: "anh-gia-1", ten: "D90001 (1).jpg" },
  { fileId: "anh-gia-2", ten: "D90001 (2).jpg" },
];

function ve(d: DongSanSang, p: { anh?: typeof ANH; loiAnh?: boolean; bam?: boolean } = {}) {
  return renderToStaticMarkup(
    createElement(ChiTietSanSang, {
      d,
      t,
      anh: p.anh ?? [],
      loiAnh: p.loiAnh ?? false,
      khiBamAnh: p.bam ? () => {} : undefined,
    }),
  );
}

describe("chuTrongLuong", () => {
  it("ghi du moi so theo thu tu, dau phay thap phan, kem g", () => {
    expect(chuTrongLuong([3.67, 5.25])).toBe("3,67 g, 5,25 g");
    expect(chuTrongLuong([54.05])).toBe("54,05 g");
  });

  it("khong doc duoc so nao: null (o hien —)", () => {
    expect(chuTrongLuong([])).toBeNull();
  });
});

describe("ChiTietSanSang", () => {
  it("tieu de la Ma; mon khong ma ghi Thieu ma", () => {
    expect(ve(D4)).toContain(">D90001</h2>");
    expect(KHONG_MA.ma).toBeNull();
    expect(ve(KHONG_MA)).toContain(`>${t.san_sang.thieu_ma_ngan}</h2>`);
  });

  it("ngan CO SKU (bang thi khong — anh chot 03/12/2026)", () => {
    const html = ve(D4);
    expect(html).toContain(`>${t.catalogue_sheet.cot_sku}</dt>`);
    expect(html).toContain(">900001</dd>");
  });

  it("thong so Loai, Chat lieu, Size, O chu, Trong luong; o trong ghi —", () => {
    const html = ve(D4);
    for (const nhan of [
      t.san_sang.cot_loai,
      t.catalogue_sheet.cot_chat_lieu,
      t.catalogue_sheet.cot_size,
      t.catalogue_sheet.cot_o_chu,
      t.san_sang.trong_luong,
    ]) {
      expect(html).toContain(`>${nhan}</dt>`);
    }
    expect(html).toContain(">Ring</dd>");
    expect(html).toContain(">18KW</dd>");
    expect(html).toContain(">4.75</dd>");
    expect(html).toContain(">3,67 g</dd>");
    // O chu cua dong 4 de trong.
    expect(html).toContain(`>${t.catalogue_sheet.o_trong}</span></dd>`);
  });

  it("cap nhan gop mot dong: trong luong ghi du hai so", () => {
    expect(ve({ ...D4, trongLuong: [3.67, 5.25] })).toContain(">3,67 g, 5,25 g</dd>");
  });

  it("link Drive: co link nao hien link do", () => {
    const html = ve(D4);
    expect(html).toContain(`href="https://drive.google.com/drive/folders/${TM_THO_A}"`);
    expect(html).toContain(`href="https://drive.google.com/drive/folders/${TM_XU_LY_A}"`);
    expect(html).toContain(t.san_sang.mo_anh_tho);
    expect(html).toContain(t.san_sang.mo_anh_da_xu_ly);
    const khongLink = ve(D5);
    expect(khongLink).not.toContain(t.san_sang.mo_anh_tho);
    expect(khongLink).not.toContain(t.san_sang.mo_anh_da_xu_ly);
  });

  it("thu vien: chua dien cot Hinh da xu ly", () => {
    expect(ve(D5)).toContain(t.san_sang.chua_co_thu_muc);
  });

  it("thu vien: co thu muc nhung chua co anh", () => {
    expect(ve(D4)).toContain(t.san_sang.thu_muc_rong);
  });

  it("thu vien: doc thu muc hong — bao loi, thong so van du", () => {
    const html = ve(D4, { loiAnh: true });
    expect(html).toContain(t.catalogue_sheet.loi_doc_anh);
    expect(html).toContain(">900001</dd>");
  });

  it("co anh: dem anh; nut phong to chi khi co khiBamAnh", () => {
    const xem = ve(D4, { anh: ANH });
    expect(xem).toContain(t.catalogue_sheet.dem_anh.replace("{n}", "2"));
    expect(xem).not.toContain("<button");
    const bam = ve(D4, { anh: ANH, bam: true });
    expect(bam).toContain(
      `aria-label="${t.catalogue_sheet.phong_to.replace("{ten}", "D90001 (1).jpg")}"`,
    );
  });
});
```

- [ ] **Step 2: Chạy test, phải hỏng**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/chi-tiet-san-sang.test.ts`
Expected: FAIL — không nạp được `@/app/admin/catalogue-sheet/chi-tiet-san-sang`.

- [ ] **Step 3: Thêm chữ**

`src/messages/vi.ts` — trong khối `san_sang`, ngay sau dòng `pham_vi: "Hiện {tu}–{den} trong {tong} món",` thêm:

```ts
    // Ngan chi tiet mon (03/12/2026) — chu NOI BO.
    chi_tiet_mon: "Chi tiết món",
    dang_tai_chi_tiet: "Đang tải chi tiết món",
    loi_tai_chi_tiet: "Không tải được chi tiết món. Thử lại giúp em.",
    bang_vua_doi: "Tab Ready to ship vừa thay đổi. Tải lại trang để mở đúng món.",
    thieu_ma_ngan: "Thiếu mã",
    mo_anh_tho: "Mở ảnh thô",
    mo_anh_da_xu_ly: "Mở ảnh đã xử lý",
    chua_co_thu_muc: "Món này chưa điền cột “Hình đã xử lý”.",
    thu_muc_rong: "Thư mục “Hình đã xử lý” của món này chưa có ảnh.",
```

`src/messages/en.ts` — trong khối `san_sang`, ngay sau dòng `pham_vi: "Showing {tu}–{den} of {tong} pieces",` thêm:

```ts
    chi_tiet_mon: "Piece details",
    dang_tai_chi_tiet: "Loading the piece details",
    loi_tai_chi_tiet: "Could not load the piece details. Please try again.",
    bang_vua_doi: "The Ready to ship tab has just changed. Reload the page to open the right piece.",
    thieu_ma_ngan: "No code",
    mo_anh_tho: "Open raw photos",
    mo_anh_da_xu_ly: "Open edited photos",
    chua_co_thu_muc: "The “Hình đã xử lý” column is empty for this piece.",
    thu_muc_rong: "The “Hình đã xử lý” folder for this piece has no photos yet.",
```

- [ ] **Step 4: Export `ThongSo`**

Trong `src/app/admin/catalogue-sheet/chi-tiet-mau.tsx`, đổi `function ThongSo(` thành `export function ThongSo(` và thêm chú thích ngay trên nó:

```tsx
/** Mot dong thong so cua ngan chi tiet. ChiTietSanSang (mon Ready to ship) dung lai. */
```

- [ ] **Step 5: Tạo `ChiTietSanSang`**

Tạo `src/app/admin/catalogue-sheet/chi-tiet-san-sang.tsx`:

```tsx
import { FolderOpen, Images } from "lucide-react";
import type { BoChu } from "@/messages";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import type { DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { ThongSo } from "./chi-tiet-mau";
import { dinhDangGam } from "./o-bang";
import { ThuVienAnh } from "./thu-vien-anh";

/**
 * Chi tiet mot mon Ready to ship trong ngan truot (03/12/2026). Chi trinh bay, khong doc
 * du lieu; nhan `t` qua doi so nhu ChiTietMau.
 *
 * Ngan CO SKU (anh chot 03/12/2026) du bang da an cot SKU tu 7581f77: mo ngan la de xem
 * ky mot mon, ke ca doi so SKU voi kho.
 *
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-chi-tiet-design.md
 */

/** "3,67 g" hay "3,67 g, 5,25 g" (cap nhan gop mot dong). Khong doc duoc so nao -> null. */
export function chuTrongLuong(ds: readonly number[]): string | null {
  return ds.length === 0 ? null : ds.map((x) => `${dinhDangGam(x)} g`).join(", ");
}

const LIEN_KET =
  "inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-hp-muted " +
  "transition-colors duration-150 hover:text-hp-ink";

export function ChiTietSanSang({
  d,
  anh,
  loiAnh,
  khiBamAnh,
  t,
}: {
  d: DongSanSang;
  anh: readonly AnhTrongThuMuc[];
  loiAnh: boolean;
  /** Co ham nay thi anh bam duoc de phong to; khong co thi anh chi de xem. */
  khiBamAnh?: (a: AnhTrongThuMuc) => void;
  t: BoChu;
}) {
  const lienKet = ([
    [d.urlThuMucTho, t.san_sang.mo_anh_tho, FolderOpen],
    [d.urlThuMuc, t.san_sang.mo_anh_da_xu_ly, Images],
  ] as const).filter((x): x is readonly [string, string, typeof FolderOpen] => x[0] !== null);

  return (
    <>
      <h2 className="font-title text-[28px] leading-none tracking-[0.02em] text-hp-ink">
        {d.ma ?? t.san_sang.thieu_ma_ngan}
      </h2>
      {/* Cap nhan gop mot dong co o Chi tiet hai dong: giu xuong dong, moi chiec mot dong. */}
      {d.chiTiet && (
        <p className="mt-3 whitespace-pre-line text-sm text-hp-body">{d.chiTiet}</p>
      )}
      <div className="mt-5 h-px bg-hp-rule" />

      <dl className="mt-6">
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_sku} gia_tri={d.sku} />
        <ThongSo t={t} nhan={t.san_sang.cot_loai} gia_tri={d.loai} />
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_chat_lieu} gia_tri={d.chatLieu} />
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_size} gia_tri={d.size} />
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_o_chu} gia_tri={d.oChu} />
        <ThongSo t={t} nhan={t.san_sang.trong_luong} gia_tri={chuTrongLuong(d.trongLuong)} />
      </dl>

      {lienKet.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          {lienKet.map(([url, nhan, Icon]) => (
            <a key={nhan} href={url} target="_blank" rel="noreferrer" className={LIEN_KET}>
              <Icon aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
              {nhan}
            </a>
          ))}
        </div>
      )}

      <ThuVienAnh
        t={t}
        anh={anh}
        loiAnh={loiAnh}
        khiBamAnh={khiBamAnh}
        chuKhiTrong={
          d.idThuMuc === null ? t.san_sang.chua_co_thu_muc : t.san_sang.thu_muc_rong
        }
      />
    </>
  );
}
```

- [ ] **Step 6: Chạy test, phải qua; kiểu phải sạch**

```powershell
cd C:\Users\pit010\catalogue-quote-system
node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/chi-tiet-san-sang.test.ts tests/app/chi-tiet-mau.test.ts tests/app/thu-vien-anh.test.ts
npx tsc --noEmit
```

Expected: PASS ba tệp; `tsc` không in lỗi (vi và en cùng bộ khoá).

- [ ] **Step 7: Commit**

`commit-msg.txt`:

```
feat(ready to ship): trình bày chi tiết món cho ngăn bên phải

ChiTietSanSang: tiêu đề là Mã (không mã thì "Thiếu mã"), chuỗi chi tiết giữ xuống
dòng, thông số có SKU, trọng lượng ghi đủ các số ("3,67 g, 5,25 g"), link ảnh thô
và ảnh đã xử lý, thư viện ảnh với hai câu rỗng riêng. Thêm 9 chữ vi/en.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```powershell
cd C:\Users\pit010\catalogue-quote-system
git add src/app/admin/catalogue-sheet/chi-tiet-san-sang.tsx src/app/admin/catalogue-sheet/chi-tiet-mau.tsx src/messages/vi.ts src/messages/en.ts tests/app/chi-tiet-san-sang.test.ts
git status --short
git commit -F "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\commit-msg.txt"
```

---

### Task 5: Ngăn trượt dùng chung `NganTruot<T>`; thêm `NganChiTietSanSang`

`NganTruot` là TOÀN BỘ phần trạng thái + giao diện của `NganChiTiet` hiện nay, chép nguyên (kể cả chú thích). Chỉ đổi những chỗ sau:

| Trong `NganChiTiet` cũ | Trong `NganTruot` |
|---|---|
| `dong: number \| null` (trạng thái) | `url: string \| null` |
| `` fetch(`/api/catalogue-sheet/${dong}`) `` | `fetch(url)` |
| `setDong(Number(o.dataset.dong))` | `setUrl(duongDan(o))` |
| `loi: boolean` | `loi: number \| null`: mã HTTP, `0` khi không tới được máy chủ |
| `t.catalogue_sheet.chi_tiet_mau` | `nhan` |
| `t.phan_hoi.dang_tai_chi_tiet` | `nhanDangTai` |
| `t.catalogue_sheet.loi_tai_chi_tiet` | `chuLoi(loi)` |
| `<ChiTietMau … />` | `ve(dl, khiBamAnh)` |
| `dl.anh` | `anhCua(dl)` |

**Files:**
- Create: `src/app/admin/catalogue-sheet/ngan-truot.tsx`, `src/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang.tsx`
- Modify: `src/app/admin/catalogue-sheet/ngan-chi-tiet.tsx` (viết lại thành lớp mỏng)
- Test: `tests/app/ngan-truot.test.ts`

**Interfaces:**
- Consumes:
  - `DuLieuChiTiet` (`@/app/api/catalogue-sheet/[dong]/route`, có sẵn: `{ dong: DongCatalogue; anh: AnhTrongThuMuc[]; loiAnh: boolean; nguon: NguonDuLieu }`);
  - `DuLieuChiTietSanSang` (Task 2);
  - `duongDanChiTietSanSang` (Task 1);
  - `ChiTietMau` (có sẵn);
  - `ChiTietSanSang` và các khoá chữ (Task 4).
- Produces (Task 6 dùng):
  - `NganChiTietSanSang({ children }: { children: ReactNode })`: bắt click trên phần tử có `data-dong`, đọc `data-ma` và `data-sku` của nó.
  - `NganChiTiet` giữ tên, props và hành vi cũ.

Chưa có môi trường DOM cho test nên test ở đây chỉ ghim trạng thái ĐÓNG. Nó cũng là test "dựng được ở máy chủ": client component vẫn được dựng HTML ở server trước, đụng `window` lúc render là hỏng. Bấm → tải → mở ngăn → ảnh to → Esc được kiểm bằng trình duyệt ở Task 7.

- [ ] **Step 1: Viết test hỏng**

Tạo `tests/app/ngan-truot.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { NganChiTiet } = await import("@/app/admin/catalogue-sheet/ngan-chi-tiet");
const { NganChiTietSanSang } = await import("@/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang");

const CAC_NGAN: [string, (p: { children: ReactNode }) => ReactNode][] = [
  ["NganChiTiet (tab Catalogue-OL)", NganChiTiet],
  ["NganChiTietSanSang (Ready to ship)", NganChiTietSanSang],
];

/**
 * Chua co moi truong DOM cho test (khong jsdom): o day ghim trang thai DONG — chi boc
 * danh sach, chua co nen toi, chua co hop thoai — va viec dung duoc HTML o may chu.
 * Bam dong -> tai -> mo ngan -> phong to anh duoc kiem bang trinh duyet (Task 7 ke hoach
 * 2026-12-03-ready-to-ship-chi-tiet).
 */
describe("ngan truot luc dong", () => {
  it.each(CAC_NGAN)("%s: chi boc danh sach", (_ten, Ngan) => {
    const html = renderToStaticMarkup(
      createElement(Ngan, { children: createElement("table", { id: "ds" }) }),
    );
    expect(html).toBe('<div><table id="ds"></table></div>');
  });
});
```

- [ ] **Step 2: Chạy test, phải hỏng**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/ngan-truot.test.ts`
Expected: FAIL — không nạp được `@/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang`.

- [ ] **Step 3: Tạo `NganTruot`**

Tạo `src/app/admin/catalogue-sheet/ngan-truot.tsx`:

```tsx
"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import { useChu } from "@/messages/dung-chu";
import { KhungXemAnh } from "@/ui/khung-xem-anh";
import { VungXuong, Xuong } from "@/ui/xuong";

/**
 * Ngan truot ben phai cua man catalogue-sheet: boc danh sach; bam mot dong (phan tu mang
 * data-dong) thi tai chi tiet va mo ngan; bam anh trong ngan thi xem anh to.
 *
 * Dung chung cho tab Catalogue-OL (NganChiTiet) va bang Ready to ship
 * (NganChiTietSanSang) — tach ngay 03/12/2026 de hai ngan khong bao gio lech nhau ve
 * Esc, nen toi, nut Dong, focus, khung xuong. Phan rieng cua moi ngan (URL, cach trinh
 * bay, cau loi) di qua doi so.
 *
 * Dung uy quyen su kien tren mot boc ngoai thay vi gan onClick vao tung dong: bang va
 * luoi deu la server component, khong the nhan ham callback. Moi dong chi can mang
 * data-dong.
 */
export function NganTruot<T>({
  children,
  duongDan,
  ve,
  anhCua,
  nhan,
  nhanDangTai,
  chuLoi,
}: {
  children: ReactNode;
  /** URL doc chi tiet, dung tu dong vua bam (phan tu mang data-dong). */
  duongDan: (o: HTMLElement) => string;
  /** Trinh bay du lieu da tai. Goi khiBamAnh(a) de mo anh a o khung xem anh to. */
  ve: (dl: T, khiBamAnh: (a: AnhTrongThuMuc) => void) => ReactNode;
  /** Bo anh khung xem anh to di qua lai — cung bo voi thu vien trong ngan. */
  anhCua: (dl: T) => readonly AnhTrongThuMuc[];
  /** Ten ngan cho trinh doc man hinh (aria-label). */
  nhan: string;
  /** Cau doc len trong luc tai. */
  nhanDangTai: string;
  /** Cau bao loi theo ma HTTP cua lan tai hong; 0 = khong toi duoc may chu. */
  chuLoi: (ma: number) => string;
}) {
  const t = useChu();
  const [url, setUrl] = useState<string | null>(null);
  const [dl, setDl] = useState<T | null>(null);
  const [dangTai, setDangTai] = useState(false);
  /** Ma HTTP cua lan tai hong (0 = loi mang); null = khong loi. */
  const [loi, setLoi] = useState<number | null>(null);
  /** Chi so trong anhCua(dl), khong phai tam anh: khung xem can biet no nam thu may. */
  const [viTriAnh, setViTriAnh] = useState<number | null>(null);
  const nutDong = useRef<HTMLButtonElement>(null);

  const dongNgan = useCallback(() => {
    setUrl(null);
    setDl(null);
    setLoi(null);
    setViTriAnh(null);
  }, []);

  // Escape dong lop tren cung truoc: dang phong to anh thi tra ve ngan, chua
  // phong to thi moi dong han ngan.
  //
  // Lop anh to tu bat Escape cua no (xem KhungXemAnh), nen o day chi can DUNG
  // LAI khi no dang mo. Truoc day ca hai cung xu ly mot phim trong mot ham, va
  // thu tu dung duoc la nho may — doi mot dong o cho khac la ngan dong theo anh.
  useEffect(() => {
    if (url === null) return;
    function batPhim(e: KeyboardEvent) {
      if (e.key !== "Escape" || viTriAnh !== null) return;
      dongNgan();
    }
    window.addEventListener("keydown", batPhim);
    return () => window.removeEventListener("keydown", batPhim);
  }, [url, dongNgan, viTriAnh]);

  useEffect(() => {
    if (url !== null) nutDong.current?.focus();
  }, [url, dl]);

  // Trang thai "dang tai" duoc dat ngay o cho bam, khong dat trong effect:
  // goi setState dong bo trong than effect gay render day chuyen.
  useEffect(() => {
    if (url === null) return;
    let con = true;
    fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(r.status)))
      .then((d) => con && setDl(d))
      .catch((ma: unknown) => con && setLoi(typeof ma === "number" ? ma : 0))
      .finally(() => con && setDangTai(false));
    return () => {
      con = false;
    };
  }, [url]);

  function batClick(e: React.MouseEvent) {
    const dich = e.target as HTMLElement;
    // Lien ket that (mo thu muc Drive) van phai hoat dong binh thuong.
    if (dich.closest("a")) return;
    // O tich chon mau nam ngay trong dong: bam vao no la y dinh "chon mau nay",
    // khong phai "mo chi tiet". Thieu dong nay thi moi lan tich la ngan bat ra.
    if (dich.closest("[data-chon]")) return;
    const o = dich.closest<HTMLElement>("[data-dong]");
    if (!o) return;
    e.preventDefault();
    setDl(null);
    setLoi(null);
    setDangTai(true);
    setUrl(duongDan(o));
  }

  return (
    <>
      <div onClick={batClick}>{children}</div>

      {url !== null && (
        <>
          {/* Nen mo: lop phu phang theo huong dan cho anh/nen ban, khong dung
              hieu ung truot vi he thiet ke chi cho phep chuyen dong mau. */}
          <div
            onClick={dongNgan}
            className="fixed inset-0 z-40 bg-hp-ink/50 transition-opacity duration-150"
            aria-hidden="true"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label={nhan}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl overflow-y-auto
                       border-l border-hp-rule bg-hp-foundation p-8
                       transition-opacity duration-150"
          >
            <button
              ref={nutDong}
              type="button"
              onClick={dongNgan}
              className="mb-6 flex items-center gap-1.5 text-[11px] uppercase
                         tracking-[0.14em] text-hp-muted transition-colors duration-150
                         hover:text-hp-ink"
            >
              <X aria-hidden strokeWidth={1.5} className="h-4 w-4" />
              {t.catalogue_sheet.dong_ngan}
            </button>

            {/* So sanh voi null cho ro: dl la kieu T tong quat, `dl &&` de TS tinh ca
                T vao gia tri bieu thuc va bao khong phai ReactNode. */}
            {dangTai && dl === null ? (
              /* Dung lai dung bo cuc cua trang chi tiet chu khong phai mot dong
                 chu: ngan truot cao gan het man hinh, mot dong chu don doc o
                 dinh de mot khoang trong lon ben duoi va trong nhu ngan bi hong. */
              <VungXuong nhan={nhanDangTai}>
                <Xuong lop="h-7 w-40" />
                <Xuong lop="mt-3 h-3 w-full max-w-sm" />
                <div className="mt-5 h-px bg-hp-rule" />
                <div className="mt-6 space-y-4">
                  {Array.from({ length: 7 }, (_, i) => (
                    <div key={i} className="border-b border-hp-rule pb-3">
                      <Xuong lop="h-2.5 w-20" />
                      <Xuong lop="mt-2 h-3 w-36" />
                    </div>
                  ))}
                </div>
                <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Array.from({ length: 6 }, (_, i) => (
                    <Xuong key={i} lop="aspect-square w-full" />
                  ))}
                </div>
              </VungXuong>
            ) : loi !== null ? (
              <p className="text-sm text-hp-pink-strong">{chuLoi(loi)}</p>
            ) : dl !== null ? (
              ve(dl, (a) => setViTriAnh(anhCua(dl).findIndex((x) => x.fileId === a.fileId)))
            ) : null}
          </aside>
        </>
      )}

      {viTriAnh !== null && dl !== null && (
        <KhungXemAnh
          anh={anhCua(dl)}
          viTri={viTriAnh}
          datViTri={setViTriAnh}
          dong={() => setViTriAnh(null)}
        />
      )}
    </>
  );
}
```

- [ ] **Step 4: Viết lại `NganChiTiet` thành lớp mỏng**

Thay TOÀN BỘ `src/app/admin/catalogue-sheet/ngan-chi-tiet.tsx` bằng:

```tsx
"use client";

import type { ReactNode } from "react";
import type { DuLieuChiTiet } from "@/app/api/catalogue-sheet/[dong]/route";
import { useChu } from "@/messages/dung-chu";
import { ChiTietMau } from "./chi-tiet-mau";
import { NganTruot } from "./ngan-truot";

/**
 * Ngan chi tiet cua tab Catalogue-OL (bang va luoi): bam mot dong (data-dong) mo ngan voi
 * ChiTietMau. Co che ngan (Esc, nen toi, focus, xem anh to) nam o NganTruot, dung chung
 * voi ngan Ready to ship.
 */
export function NganChiTiet({ children }: { children: ReactNode }) {
  const t = useChu();
  return (
    <NganTruot<DuLieuChiTiet>
      duongDan={(o) => `/api/catalogue-sheet/${Number(o.dataset.dong)}`}
      ve={(dl, khiBamAnh) => (
        <ChiTietMau
          t={t}
          d={dl.dong}
          anh={dl.anh}
          loiAnh={dl.loiAnh}
          nguon={dl.nguon}
          khiBamAnh={khiBamAnh}
        />
      )}
      anhCua={(dl) => dl.anh}
      nhan={t.catalogue_sheet.chi_tiet_mau}
      nhanDangTai={t.phan_hoi.dang_tai_chi_tiet}
      chuLoi={() => t.catalogue_sheet.loi_tai_chi_tiet}
    >
      {children}
    </NganTruot>
  );
}
```

- [ ] **Step 5: Tạo `NganChiTietSanSang`**

Tạo `src/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang.tsx`:

```tsx
"use client";

import type { ReactNode } from "react";
import type { DuLieuChiTietSanSang } from "@/app/api/catalogue-sheet/san-sang/[dong]/route";
import { useChu } from "@/messages/dung-chu";
import { duongDanChiTietSanSang } from "@/modules/sheet/san-sang.view";
import { ChiTietSanSang } from "./chi-tiet-san-sang";
import { NganTruot } from "./ngan-truot";

/**
 * Ngan chi tiet cua bang READY TO SHIP (03/12/2026): bam mot dong mo ngan voi
 * ChiTietSanSang, bam anh xem anh to — cung co che voi ngan tab Catalogue-OL (NganTruot).
 *
 * Dong bam gui kem Ma va SKU (data-ma, data-sku): so dong khong phai khoa ben, may chu
 * kiem lai. 409 = tab vua doi, khong tim ra dung mon -> bao tai lai trang.
 */
export function NganChiTietSanSang({ children }: { children: ReactNode }) {
  const t = useChu();
  return (
    <NganTruot<DuLieuChiTietSanSang>
      duongDan={(o) =>
        duongDanChiTietSanSang(
          Number(o.dataset.dong),
          o.dataset.ma ?? null,
          o.dataset.sku ?? null,
        )
      }
      ve={(dl, khiBamAnh) => (
        <ChiTietSanSang
          t={t}
          d={dl.mon}
          anh={dl.anh}
          loiAnh={dl.loiAnh}
          khiBamAnh={khiBamAnh}
        />
      )}
      anhCua={(dl) => dl.anh}
      nhan={t.san_sang.chi_tiet_mon}
      nhanDangTai={t.san_sang.dang_tai_chi_tiet}
      chuLoi={(ma) => (ma === 409 ? t.san_sang.bang_vua_doi : t.san_sang.loi_tai_chi_tiet)}
    >
      {children}
    </NganTruot>
  );
}
```

- [ ] **Step 6: Chạy test, kiểu và lint**

```powershell
cd C:\Users\pit010\catalogue-quote-system
node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/ngan-truot.test.ts tests/app/chi-tiet-san-sang.test.ts tests/app/chi-tiet-mau.test.ts
npx tsc --noEmit
npx eslint src/app/admin/catalogue-sheet tests/app/ngan-truot.test.ts
```

Expected: PASS; `tsc` sạch; `eslint` 0 lỗi, không cảnh báo mới. Luật `react-hooks` có thể báo setState trong effect. Mã trên đặt mọi setState đồng bộ ở `batClick` / `dongNgan`, giống tệp cũ. Nếu vẫn báo, dừng lại và báo nguyên văn, không tắt luật.

- [ ] **Step 7: Commit**

`commit-msg.txt`:

```
refactor(catalogue-sheet): ngăn trượt dùng chung, thêm ngăn chi tiết Ready to ship

Phần trạng thái và giao diện của NganChiTiet chuyển nguyên sang NganTruot<T>
(Esc, nền tối, nút Đóng, focus, khung xương, xem ảnh to). NganChiTiet thành lớp
mỏng, hành vi bảng chính không đổi. NganChiTietSanSang gửi kèm Mã và SKU của dòng,
409 thì báo tab vừa thay đổi.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```powershell
cd C:\Users\pit010\catalogue-quote-system
git add src/app/admin/catalogue-sheet/ngan-truot.tsx src/app/admin/catalogue-sheet/ngan-chi-tiet.tsx src/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang.tsx tests/app/ngan-truot.test.ts
git status --short
git commit -F "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\commit-msg.txt"
```

---

### Task 6: Bảng READY TO SHIP bấm được, màn bọc ngăn

**Files:**
- Modify: `src/app/admin/catalogue-sheet/bang-san-sang.tsx` (chú thích đầu tệp + thẻ `<tr>`), `src/app/admin/catalogue-sheet/san-sang.tsx` (chú thích + bọc)
- Test: `tests/app/bang-san-sang.test.ts`

**Interfaces:**
- Consumes: `NganChiTietSanSang` (Task 5). Nó đọc `o.dataset.dong`, `o.dataset.ma`, `o.dataset.sku` của phần tử `[data-dong]` được bấm.
- Produces: dòng `<tr data-dong={d.dongSheet} data-ma={d.ma ?? ""} data-sku={d.sku ?? ""} className="cursor-pointer bg-hp-card transition-colors duration-150 hover:bg-hp-inset">`. Lớp y như dòng bảng chính (`bang.tsx`).

- [ ] **Step 1: Viết test hỏng + sửa test "không có cột SKU"**

Trong `tests/app/bang-san-sang.test.ts`, thay test:

```ts
  it("khong co cot SKU: sale gui khach theo ma (anh bao an 03/12/2026)", () => {
    const html = ve();
    expect(html).not.toContain(`>${t.catalogue_sheet.cot_sku}<`);
    for (const sku of ["900001", "900002", "900003", "900004"]) expect(html).not.toContain(sku);
  });
```

bằng (SKU giờ nằm trong thuộc tính `data-sku` cho ngăn, nhưng vẫn không thành ô nào):

```ts
  it("khong co cot SKU: sale gui khach theo ma (anh bao an 03/12/2026)", () => {
    const html = ve();
    expect(html).not.toContain(`>${t.catalogue_sheet.cot_sku}<`);
    // SKU chi nam trong thuoc tinh data-sku cho ngan chi tiet, khong thanh o nao.
    for (const sku of ["900001", "900002", "900003", "900004"]) {
      expect(html).not.toContain(`>${sku}<`);
    }
  });

  it("moi dong bam duoc: mang data-dong, data-ma, data-sku cho ngan chi tiet", () => {
    const html = ve();
    const LOP =
      'class="cursor-pointer bg-hp-card transition-colors duration-150 hover:bg-hp-inset"';
    expect(html).toContain(`<tr data-dong="4" data-ma="D90001" data-sku="900001" ${LOP}>`);
    // Mon khong ma: data-ma rong — may chu coi rong va null la mot.
    expect(html).toContain(`<tr data-dong="9" data-ma="" data-sku="900006" ${LOP}>`);
  });
```

- [ ] **Step 2: Chạy test, phải hỏng**

Run: `node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/bang-san-sang.test.ts`
Expected: FAIL đúng một test — "moi dong bam duoc…" (chưa có `data-dong`); test "khong co cot SKU" PASS.

- [ ] **Step 3: Sửa bảng**

Trong `src/app/admin/catalogue-sheet/bang-san-sang.tsx`, thay đoạn chú thích:

```ts
 * Chua co ngan chi tiet khi bam dong (ngoai pham vi lan nay), nen dong khong mang
 * data-dong va khong co con tro bam.
```

bằng:

```ts
 * Bam mot dong mo ngan chi tiet (03/12/2026, NganChiTietSanSang boc o san-sang.tsx): dong
 * mang data-dong kem data-ma va data-sku — so dong khong phai khoa ben, may chu kiem lai
 * bang (Ma, SKU). Bam o tich hay link Drive thi khong mo ngan.
```

Thay:

```tsx
              <tr key={d.dongSheet} className="bg-hp-card">
```

bằng:

```tsx
              <tr
                key={d.dongSheet}
                data-dong={d.dongSheet}
                data-ma={d.ma ?? ""}
                data-sku={d.sku ?? ""}
                className="cursor-pointer bg-hp-card transition-colors duration-150 hover:bg-hp-inset"
              >
```

- [ ] **Step 4: Bọc bảng trong ngăn**

Trong `src/app/admin/catalogue-sheet/san-sang.tsx`:

1. Thêm import `import { NganChiTietSanSang } from "./ngan-chi-tiet-san-sang";` (đặt sau `import { ChonMau } from "./chon-mau";`).
2. Trong chú thích đầu hàm `ManSanSang`, sau câu "…tạo MOT catalogue tron ca hai (quyet dinh 6)." thêm:

```ts
 *
 * Bam mot dong mo ngan chi tiet + anh to (NganChiTietSanSang, 03/12/2026) — boc BEN TRONG
 * ChonMau, cung thu tu voi bang tab Catalogue-OL.
```

3. Thay:

```tsx
        <ChonMau>
          <BangSanSang ds={ds} t={t} />
        </ChonMau>
```

bằng:

```tsx
        <ChonMau>
          <NganChiTietSanSang>
            <BangSanSang ds={ds} t={t} />
          </NganChiTietSanSang>
        </ChonMau>
```

- [ ] **Step 5: Chạy test, kiểu, lint**

```powershell
cd C:\Users\pit010\catalogue-quote-system
node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run tests/app/bang-san-sang.test.ts tests/app/ngan-truot.test.ts
npx tsc --noEmit
npx eslint src/app/admin/catalogue-sheet tests/app/bang-san-sang.test.ts
```

Expected: PASS; `tsc` sạch; `eslint` 0 lỗi.

- [ ] **Step 6: Commit**

`commit-msg.txt`:

```
feat(ready to ship): bấm dòng mở ngăn chi tiết, bấm ảnh xem ảnh to

Dòng bảng READY TO SHIP mang số dòng, Mã và SKU, có con trỏ bấm và đổi nền khi rê
chuột như bảng chính. Màn bọc bảng trong NganChiTietSanSang (bên trong ChonMau).
Ô tích và link Drive trên dòng vẫn làm việc của nó, không mở ngăn.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```

```powershell
cd C:\Users\pit010\catalogue-quote-system
git add src/app/admin/catalogue-sheet/bang-san-sang.tsx src/app/admin/catalogue-sheet/san-sang.tsx tests/app/bang-san-sang.test.ts
git status --short
git commit -F "C:\Users\pit010\AppData\Local\Temp\claude\2e83dd329a8c348b\806191e9-eb82-4445-bac9-7c55a4c5987e\scratchpad\commit-msg.txt"
```

---

### Task 7 (người điều phối, không giao subagent): kiểm toàn nhánh, xem tận mắt, xin push

- [ ] **Step 1: Kiểm toàn bộ**

```powershell
cd C:\Users\pit010\catalogue-quote-system
node --env-file=C:/Users/pit010/catalogue-quote-system/.env.local node_modules/vitest/vitest.mjs run
npx tsc --noEmit
npx eslint
```

Expected: mọi test PASS (test `tests/modules/media` gọi Supabase thật, có lúc "fetch failed" — chạy lại là qua); `tsc` sạch; `eslint` 0 lỗi, đúng 11 cảnh báo cũ.

- [ ] **Step 2: Review toàn nhánh** — subagent review (sonnet) trên `git merge-base main HEAD`..`HEAD`, kèm danh sách Minor đã ghi trong sổ tiến độ. Sửa các mục Critical/Important bằng MỘT subagent sửa.

- [ ] **Step 3: Build** — kiểm không có `next start` / `next dev` nào đang chạy trong repo này, rồi `npx next build` (chạy nền, hẹn giờ dài). Expected: build xong, có tuyến `ƒ /api/catalogue-sheet/san-sang/[dong]`.

- [ ] **Step 4: Xem tận mắt bằng dữ liệu giả (không đăng nhập, không ghi gì lên production)**

  1. Tạo tạm `src/app/tmp-ngan/page.tsx` (KHÔNG commit). Trang không nằm dưới `/admin` nên không cần đăng nhập. Nó dựng:
     - `ManSanSang` với các món của fixture `tests/modules/sheet/fixtures/bang-san-sang.ts`;
     - thêm một dòng giả của bảng chính bọc trong `NganChiTiet`, để kiểm ngăn bảng chính sau khi tách.
  2. `next dev` cổng 3110. Kiểm cổng còn trống trước; kiểm sẵn sàng bằng nội dung trang.
  3. Mở trình duyệt trong app, vào `http://localhost:3110/tmp-ngan`.
  4. Trước khi bấm, vá trong trang (công cụ JavaScript):
     - `window.fetch`: `/api/catalogue-sheet/san-sang/…` trả `DuLieuChiTietSanSang` giả có 3 ảnh; riêng dòng 7 trả 409; `/api/catalogue-sheet/<n>` trả `DuLieuChiTiet` giả;
     - `Element.prototype.setAttribute`: `src` bắt đầu bằng `/api/anh-drive/` đổi sang ảnh vẽ bằng canvas, có chữ "Ảnh giả n".
  5. Kiểm từng việc:
     - bấm dòng 4 → ngăn mở đúng món, có SKU, có thư viện → chụp màn hình;
     - bấm ảnh → ảnh to, qua lại được → chụp màn hình;
     - Esc → về ngăn; Esc → đóng ngăn;
     - tích ô chọn → ngăn không mở;
     - bấm dòng 7 → câu "Tab Ready to ship vừa thay đổi…";
     - bấm dòng bảng chính → ngăn `ChiTietMau` như cũ.
  6. Xoá `src/app/tmp-ngan/`, dừng `next dev`. `git status --short` phải sạch, trừ các tệp đã ignore.

  Ảnh chụp chỉ để trong thư mục tạm của phiên, không vào repo.

- [ ] **Step 5: Hỏi anh** — gửi anh ảnh chụp (dữ liệu giả) và tóm tắt, hỏi có push không. Chưa có câu trả lời "push" thì DỪNG ở đây.

- [ ] **Step 6: Sau khi anh đồng ý**
  - `git checkout main`, `git merge --ff-only feat/rts-chi-tiet`, `git push origin main` (quocviet-IT).
  - Chờ Vercel báo Ready cho đúng commit.
  - Xem nhật ký Vercel: tuyến mới trả 200.
  - Nhờ anh mở READY TO SHIP trên production, bấm một dòng và một ảnh.
  - Xoá nhánh `feat/rts-chi-tiet` đã gộp. Cập nhật ghi nhớ.
