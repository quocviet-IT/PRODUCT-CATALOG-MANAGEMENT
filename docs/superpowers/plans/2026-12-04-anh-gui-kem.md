# Ảnh gửi kèm link catalogue — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nút "Ảnh gửi kèm" đưa cho sale 1 ảnh sản phẩm (JPEG) của chính catalogue và chép sẵn tin nhắn, để tin gửi khách thành MMS và không bị nhà mạng Mỹ chặn link; cùng ảnh đó làm hình xem trước (og:image) của link.

**Architecture:** Một model thuần chọn ảnh (ảnh chính của mẫu đầu tiên có ảnh). Một route handler công khai `GET /catalogue/[slug]/anh-gui-kem.jpg` tìm catalogue theo đúng luật của trang khách, lấy ảnh WebP 1400px từ bộ đệm Storage và đổi sang JPEG bằng sharp. `generateMetadata` của trang khách khai og:image trỏ tới tuyến đó. Nút client `NutAnhGuiKem` là thẻ `<a download>` đặt cạnh "Chép tin nhắn".

**Tech Stack:** Next.js 16 App Router (route handler, generateMetadata), React 19, TypeScript strict, sharp 0.35, Vitest (môi trường node, render bằng `renderToStaticMarkup`), lucide-react.

Spec: `docs/superpowers/specs/2026-12-04-anh-gui-kem-design.md`.

## Global Constraints

- Repo **CÔNG KHAI**: không đưa dữ liệu thật vào mã, test hay tài liệu (link khách, tên khách, tên nhân viên, SKU, mã bảng tính). Dùng giá trị giả như slug `day-chuyen-mau-ab12cd34`, fileId `anhChinh0001`.
- Chú thích trong mã: tiếng Việt **không dấu**. Chữ hiện trên giao diện chỉ nằm trong `src/messages/vi.ts` và `src/messages/en.ts`, hai tệp có đúng cùng bộ khoá (TypeScript bắt lỗi khi thiếu khoá).
- Stage **từng tệp theo đường dẫn**; không bao giờ `git add -A` hay `git add .`. Không push. Mỗi commit kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Next 16: tệp `route.ts` chỉ được export hàm HTTP (và cấu hình tuyến) — hằng số đặt trong module. Không chắc API nào thì đọc `node_modules/next/dist/docs/`.
- Tuyến ảnh công khai: **không** import `@/auth/guard`.
- Mọi phản hồi của tuyến ảnh: `Cache-Control: private, no-store`. Slug sai dạng, không thấy, đã khoá, đã hết hạn, không có ảnh → **cùng một kiểu 404, thân rỗng**.
- Ảnh JPEG: nguồn `layAnhSheet(fileId, CANH_DAI_ANH_LON)`; thu vào khung `CANH_DAI_ANH_GUI_KEM = 1200`, không phóng to; ảnh có kênh trong suốt lót nền trắng `#ffffff`; `jpeg({ quality: CHAT_LUONG_ANH_GUI_KEM /* 82 */, mozjpeg: true })`.
- Tên tệp: `hung-phat-<slug>.jpg`. Đường dẫn ảnh: `/catalogue/<slug>/anh-gui-kem.jpg`.
- Lệnh: `npx vitest run <tệp>`, `npx tsc --noEmit` (tsc kiểm cả thư mục `tests/`), `npx eslint <tệp>`. Trong Git Bash, đặt đường dẫn có `[slug]` trong ngoặc kép.

## Cấu trúc tệp

| Tệp | Việc |
|---|---|
| `src/modules/catalogue-share/anh-gui-kem.model.ts` (mới) | Chọn ảnh, đường dẫn, tên tệp, hai hằng số cỡ/chất lượng. Thuần, dùng được ở client. |
| `src/modules/catalogue-share/chia-se.model.ts` | Thêm `slugHopLe` (chuyển từ `page.tsx`). |
| `src/modules/catalogue-share/tim-catalogue.service.ts` (mới) | `timCatalogue` (chuyển từ `page.tsx`): khớp slug, không thì theo mã cuối. |
| `src/app/catalogue/[slug]/anh-gui-kem.jpg/route.ts` (mới) | Tuyến trả JPEG. |
| `src/lib/goc-yeu-cau.ts` (mới) | Gốc (giao thức + tên miền) của yêu cầu, từ header. |
| `src/auth/actions.ts` | Dùng `gocYeuCau` thay hàm `layGoc` riêng. |
| `src/app/catalogue/[slug]/page.tsx` | Dùng hàm chung; `generateMetadata` khai og:image. |
| `src/app/admin/catalogue/nut-chep.tsx` | Thêm `NutAnhGuiKem`. |
| `src/app/admin/catalogue/page.tsx`, `src/app/catalogue/tao/tao-catalogue.tsx` | Đặt nút cạnh "Chép tin nhắn". |
| `src/messages/vi.ts`, `src/messages/en.ts` | Chữ của nút. |

---

### Task 1: Luật tìm catalogue dùng chung + chọn ảnh gửi kèm

**Files:**
- Create: `src/modules/catalogue-share/anh-gui-kem.model.ts`
- Create: `src/modules/catalogue-share/tim-catalogue.service.ts`
- Modify: `src/modules/catalogue-share/chia-se.model.ts` (thêm `slugHopLe` ngay sau hàm `maCuaSlug`, khoảng dòng 312–315)
- Modify: `src/app/catalogue/[slug]/page.tsx:1-41` (bỏ bản riêng, import bản chung — không đổi hành vi)
- Test: `tests/modules/catalogue-share/anh-gui-kem.model.test.ts` (mới), `tests/modules/catalogue-share/tim-catalogue.service.test.ts` (mới), `tests/modules/catalogue-share/chia-se.model.test.ts` (thêm khối `slugHopLe`)

**Interfaces:**
- Consumes: `NoiDungCatalogue`, `MucCatalogue`, `maCuaSlug` (`chia-se.model.ts`); `layTheoSlug`, `layTheoMa`, `CatalogueDaLuu` (`chia-se.service.ts`).
- Produces:
  - `anhGuiKem(noiDung: NoiDungCatalogue): string | null`
  - `duongDanAnhGuiKem(slug: string): string` → `/catalogue/${slug}/anh-gui-kem.jpg`
  - `tenTepAnhGuiKem(slug: string): string` → `hung-phat-${slug}.jpg`
  - `CANH_DAI_ANH_GUI_KEM = 1200`, `CHAT_LUONG_ANH_GUI_KEM = 82`
  - `slugHopLe(s: string): boolean` (trong `chia-se.model.ts`)
  - `timCatalogue(slug: string): Promise<CatalogueDaLuu | null>` (trong `tim-catalogue.service.ts`)

- [ ] **Step 1: Viết test hỏng — model chọn ảnh**

Tạo `tests/modules/catalogue-share/anh-gui-kem.model.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import type { MucCatalogue, NoiDungCatalogue } from "@/modules/catalogue-share/chia-se.model";
import {
  anhGuiKem,
  duongDanAnhGuiKem,
  tenTepAnhGuiKem,
} from "@/modules/catalogue-share/anh-gui-kem.model";

/** Mot mau chi mang anh — cac truong khac khong lien quan toi viec chon anh. */
function muc(...fileIds: string[]): MucCatalogue {
  return {
    maMau: null,
    loaiSp: null,
    chatLieu: null,
    mau: null,
    size: null,
    tlVang: null,
    anh: fileIds.map((fileId) => ({ fileId, ten: `${fileId}.jpg` })),
  };
}

function noiDung(...ds: MucCatalogue[]): NoiDungCatalogue {
  return { phienBan: 1, muc: ds };
}

describe("anhGuiKem", () => {
  it("lay anh chinh (anh dau) cua mau dau tien", () => {
    expect(anhGuiKem(noiDung(muc("anhA1", "anhA2"), muc("anhB1")))).toBe("anhA1");
  });

  it("mau dau khong co anh: lay anh chinh cua mau ke tiep co anh", () => {
    expect(anhGuiKem(noiDung(muc(), muc(), muc("anhC1", "anhC2")))).toBe("anhC1");
  });

  it("khong mau nao co anh: null", () => {
    expect(anhGuiKem(noiDung(muc(), muc()))).toBeNull();
    expect(anhGuiKem(noiDung())).toBeNull();
  });
});

describe("duong dan va ten tep anh gui kem", () => {
  it("duong dan tuong doi nam duoi trang khach cua catalogue", () => {
    expect(duongDanAnhGuiKem("day-chuyen-mau-ab12cd34")).toBe(
      "/catalogue/day-chuyen-mau-ab12cd34/anh-gui-kem.jpg",
    );
  });

  it("ten tep mang ten thuong hieu va slug", () => {
    expect(tenTepAnhGuiKem("day-chuyen-mau-ab12cd34")).toBe(
      "hung-phat-day-chuyen-mau-ab12cd34.jpg",
    );
  });
});
```

- [ ] **Step 2: Viết test hỏng — luật tìm catalogue**

Tạo `tests/modules/catalogue-share/tim-catalogue.service.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

const layTheoSlug = vi.fn();
const layTheoMa = vi.fn();
vi.mock("@/modules/catalogue-share/chia-se.service", () => ({ layTheoSlug, layTheoMa }));

const { timCatalogue } = await import("@/modules/catalogue-share/tim-catalogue.service");

beforeEach(() => {
  layTheoSlug.mockReset();
  layTheoMa.mockReset();
});

describe("timCatalogue", () => {
  it("khop nguyen duong dan: tra ngay, khong tim theo ma", async () => {
    layTheoSlug.mockResolvedValue({ slug: "day-chuyen-mau-ab12cd34" });
    expect(await timCatalogue("day-chuyen-mau-ab12cd34")).toEqual({ slug: "day-chuyen-mau-ab12cd34" });
    expect(layTheoMa).not.toHaveBeenCalled();
  });

  it("khong khop duong dan: tim theo ma cuoi (link cu sau khi sale doi ten)", async () => {
    layTheoSlug.mockResolvedValue(null);
    layTheoMa.mockResolvedValue({ slug: "ten-moi-ab12cd34" });
    expect(await timCatalogue("ten-cu-ab12cd34")).toEqual({ slug: "ten-moi-ab12cd34" });
    expect(layTheoMa).toHaveBeenCalledWith("ab12cd34");
  });

  it("khong thay o ca hai cach: null", async () => {
    layTheoSlug.mockResolvedValue(null);
    layTheoMa.mockResolvedValue(null);
    expect(await timCatalogue("khong-co-ab12cd34")).toBeNull();
  });
});
```

- [ ] **Step 3: Viết test hỏng — `slugHopLe`**

Trong `tests/modules/catalogue-share/chia-se.model.test.ts`, thêm `slugHopLe,` vào danh sách import từ `@/modules/catalogue-share/chia-se.model` (ngay sau dòng `slugDoiTen,`), rồi thêm khối này vào CUỐI tệp:

```ts
describe("slugHopLe", () => {
  it("nhan ca slug doi moi (ten-ma) lan slug doi cu (12 ky tu lien)", () => {
    expect(slugHopLe("day-chuyen-mau-ab12cd34")).toBe(true);
    expect(slugHopLe("zxhpnhyrtpu3")).toBe(true);
  });

  it("tu choi duong dan bay: chu hoa, dau cach, dau cham, gach o dau/cuoi, gach doi, rong", () => {
    for (const xau of ["Day-chuyen", "co khoang", "../bi-mat", "a.b", "-dau", "cuoi-", "a--b", ""]) {
      expect(slugHopLe(xau)).toBe(false);
    }
  });

  it("toi da 80 ky tu", () => {
    expect(slugHopLe("a".repeat(80))).toBe(true);
    expect(slugHopLe("a".repeat(81))).toBe(false);
  });
});
```

- [ ] **Step 4: Chạy test, xác nhận hỏng**

Run: `npx vitest run tests/modules/catalogue-share/anh-gui-kem.model.test.ts tests/modules/catalogue-share/tim-catalogue.service.test.ts tests/modules/catalogue-share/chia-se.model.test.ts`
Expected: FAIL — hai tệp đầu báo không tìm thấy module; tệp thứ ba báo `slugHopLe is not a function` (các test cũ trong tệp vẫn qua).

- [ ] **Step 5: Viết model chọn ảnh**

Tạo `src/modules/catalogue-share/anh-gui-kem.model.ts`:

```ts
import type { NoiDungCatalogue } from "./chia-se.model";

/**
 * Anh gui kem tin nhan (04/12/2026).
 *
 * Tin SMS chi co link hpcatalogue.app bi nha mang My tu choi; tin KEM MOT ANH (thanh
 * MMS) thi toi noi ca link lan anh — sale thu ngay 03/12. Anh chot: lay 1 anh san pham
 * co san cua chinh catalogue, khong dung anh moi.
 *
 * Tep thuan, khong cham DB: nut o trinh duyet va tuyen o may chu dung chung.
 */

/**
 * Canh dai toi da (px) cua anh gui kem. Du net tren dien thoai, du nhe de tin MMS khong
 * bi nha mang nen hay tu choi. Ban lon dang luu (CANH_DAI_ANH_LON) la 1400.
 *
 * Dat o day chu khong o route.ts: tep route cua Next 16 chi duoc export ham HTTP.
 */
export const CANH_DAI_ANH_GUI_KEM = 1200;

/** Chat luong JPEG (mozjpeg): giu anh vang khong vo khoi ma tep van nho. */
export const CHAT_LUONG_ANH_GUI_KEM = 82;

/**
 * fileId anh chinh cua mau DAU TIEN co anh, theo dung thu tu trinh bay.
 *
 * Anh chinh la anh[0]: thu tu anh do sale xep luc tao va dong bang trong noi_dung, nen
 * day cung la anh khach thay dau tien khi mo catalogue. Khong mau nao co anh: null.
 */
export function anhGuiKem(noiDung: NoiDungCatalogue): string | null {
  for (const m of noiDung.muc) {
    const dau = m.anh[0];
    if (dau) return dau.fileId;
  }
  return null;
}

/** Duong dan TUONG DOI cua anh gui kem — nut tai va hinh xem truoc cua link dung chung. */
export function duongDanAnhGuiKem(slug: string): string {
  return `/catalogue/${slug}/anh-gui-kem.jpg`;
}

/** Ten tep khi sale tai anh ve. */
export function tenTepAnhGuiKem(slug: string): string {
  return `hung-phat-${slug}.jpg`;
}
```

- [ ] **Step 6: Chuyển `slugHopLe` vào model**

Trong `src/modules/catalogue-share/chia-se.model.ts`, ngay SAU hàm `maCuaSlug` (kết thúc bằng `return i === -1 ? slug : slug.slice(i + 1);\n}`), chèn:

```ts

/**
 * Dang duong dan hop le: cac cum chu-so noi bang dau gach.
 *
 * Chan o day de mot duong dan bay khong di toi tan cau lenh SQL. Nhan CA HAI
 * doi: slug cu (12 ky tu lien, vi du "zxhpnhyrtpu3") va slug moi
 * ("chi-lan-nhan-cuoi-k3m9x2p4") — link cu da nam trong may khach hang tuan,
 * khong bao gio duoc phep hong.
 *
 * Khong the trung "tao": moi slug moi deu ket thuc bang "-<8 ky tu>", va
 * Next.js uu tien doan tinh /catalogue/tao hon doan dong nay.
 *
 * Trang khach va tuyen anh gui kem dung CHUNG ham nay (chuyen tu page.tsx 04/12/2026).
 */
const DANG_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAI_SLUG_TOI_DA = 80;

export function slugHopLe(s: string): boolean {
  return s.length <= DAI_SLUG_TOI_DA && DANG_SLUG.test(s);
}
```

- [ ] **Step 7: Tạo `timCatalogue` dùng chung**

Tạo `src/modules/catalogue-share/tim-catalogue.service.ts`:

```ts
import { layTheoMa, layTheoSlug, type CatalogueDaLuu } from "./chia-se.service";
import { maCuaSlug } from "./chia-se.model";

/**
 * Catalogue cua mot duong dan khach mo.
 *
 * Khop nguyen duong dan truoc; khong khop thi tim theo MA o cuoi — link cu sau khi sale
 * doi ten link van phai mo duoc (xem layTheoMa).
 *
 * Tach khoi page.tsx (04/12/2026) de trang khach va tuyen anh gui kem dung CHUNG mot
 * luat tim: hai noi tim hai kieu thi se co ngay mot link mo duoc trang ma khong ra anh.
 */
export async function timCatalogue(slug: string): Promise<CatalogueDaLuu | null> {
  return (await layTheoSlug(slug)) ?? (await layTheoMa(maCuaSlug(slug)));
}
```

- [ ] **Step 8: Trang khách dùng bản chung (không đổi hành vi)**

Trong `src/app/catalogue/[slug]/page.tsx`:

Thay hai dòng import

```ts
import { layTheoMa, layTheoSlug } from "@/modules/catalogue-share/chia-se.service";
import { maCuaSlug } from "@/modules/catalogue-share/chia-se.model";
```

bằng

```ts
import { slugHopLe } from "@/modules/catalogue-share/chia-se.model";
import { timCatalogue } from "@/modules/catalogue-share/tim-catalogue.service";
```

Rồi XOÁ toàn bộ khối từ dòng `/**` mở đầu chú thích `Dang duong dan hop le: cac cum chu-so noi bang dau gach.` cho tới hết hàm `async function timCatalogue(slug: string) { ... }` (gồm `DANG_SLUG`, `DAI_SLUG_TOI_DA`, `slugHopLe`, chú thích `Khop nguyen duong dan truoc...` và `timCatalogue`). Phần còn lại của tệp (`generateMetadata`, `TrangKhachXem`) giữ nguyên — chúng gọi `slugHopLe` và `timCatalogue` đúng như cũ.

- [ ] **Step 9: Chạy test, xác nhận qua**

Run: `npx vitest run tests/modules/catalogue-share/anh-gui-kem.model.test.ts tests/modules/catalogue-share/tim-catalogue.service.test.ts tests/modules/catalogue-share/chia-se.model.test.ts`
Expected: PASS hết.

Run: `npx tsc --noEmit`
Expected: không lỗi.

Run: `npx eslint src/modules/catalogue-share/anh-gui-kem.model.ts src/modules/catalogue-share/tim-catalogue.service.ts src/modules/catalogue-share/chia-se.model.ts "src/app/catalogue/[slug]/page.tsx"`
Expected: không lỗi.

- [ ] **Step 10: Commit**

```bash
git add src/modules/catalogue-share/anh-gui-kem.model.ts src/modules/catalogue-share/tim-catalogue.service.ts src/modules/catalogue-share/chia-se.model.ts "src/app/catalogue/[slug]/page.tsx" tests/modules/catalogue-share/anh-gui-kem.model.test.ts tests/modules/catalogue-share/tim-catalogue.service.test.ts tests/modules/catalogue-share/chia-se.model.test.ts
git commit -F - <<'EOF'
refactor(link catalogue): luật tìm catalogue và chọn ảnh gửi kèm dùng chung

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 2: Tuyến trả ảnh JPEG gửi kèm

**Files:**
- Create: `src/app/catalogue/[slug]/anh-gui-kem.jpg/route.ts`
- Test: `tests/app/anh-gui-kem-route.test.ts`

**Interfaces:**
- Consumes (Task 1): `slugHopLe(s: string): boolean` từ `@/modules/catalogue-share/chia-se.model`; `timCatalogue(slug: string): Promise<CatalogueDaLuu | null>` từ `@/modules/catalogue-share/tim-catalogue.service`; `anhGuiKem`, `tenTepAnhGuiKem`, `CANH_DAI_ANH_GUI_KEM`, `CHAT_LUONG_ANH_GUI_KEM` từ `@/modules/catalogue-share/anh-gui-kem.model`. Có sẵn: `layAnhSheet(fileId: string, canhDai?: number): Promise<Buffer>` (trả WebP) và `CANH_DAI_ANH_LON = 1400` từ `@/modules/media/anh-drive`; `conMoDuoc(hetHanLuc: Date, khoaLuc: Date | null, bayGio: Date): boolean` từ `@/modules/catalogue-share/hieu-luc.model`.
- Produces: `GET(req: Request, ctx: { params: Promise<{ slug: string }> }): Promise<Response>` tại `/catalogue/<slug>/anh-gui-kem.jpg`. Task 3 và Task 4 chỉ dùng đường dẫn này qua `duongDanAnhGuiKem`.

- [ ] **Step 1: Viết test hỏng**

Tạo `tests/app/anh-gui-kem-route.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { docGiaoDien } from "@/modules/catalogue-share/giao-dien.model";
import type { CatalogueDaLuu } from "@/modules/catalogue-share/chia-se.service";
import type { MucCatalogue } from "@/modules/catalogue-share/chia-se.model";

const timCatalogue = vi.fn();
vi.mock("@/modules/catalogue-share/tim-catalogue.service", () => ({ timCatalogue }));

const layAnhSheet = vi.fn();
// Ban gia phai khai DU nhung gi tuyen import tu module nay.
vi.mock("@/modules/media/anh-drive", () => ({
  layAnhSheet,
  CANH_DAI_ANH_SHEET: 600,
  CANH_DAI_ANH_LON: 1400,
  CO_ANH_HOP_LE: [600, 1400],
}));

const { GET } = await import("@/app/catalogue/[slug]/anh-gui-kem.jpg/route");

const NGAY = 86_400_000;
const SLUG = "day-chuyen-mau-ab12cd34";

function muc(...fileIds: string[]): MucCatalogue {
  return {
    maMau: null,
    loaiSp: null,
    chatLieu: null,
    mau: null,
    size: null,
    tlVang: null,
    anh: fileIds.map((fileId) => ({ fileId, ten: `${fileId}.jpg` })),
  };
}

function catalogue(sua: Partial<CatalogueDaLuu> = {}): CatalogueDaLuu {
  const bayGio = Date.now();
  return {
    slug: SLUG,
    ten: "Day chuyen mau",
    so: 1,
    taoLuc: new Date(bayGio - NGAY),
    noiDung: { phienBan: 1, muc: [muc("anhChinh0001", "anhPhu00002"), muc("anhMauHai003")] },
    giaoDien: docGiaoDien({}),
    hetHanLuc: new Date(bayGio + 30 * NGAY),
    khoaLuc: null,
    ...sua,
  };
}

/** Anh WebP that dung bang sharp — tuyen phai doi duoc no sang JPEG that. */
function webp(rong: number, cao: number, trongSuot = false): Promise<Buffer> {
  return sharp({
    create: {
      width: rong,
      height: cao,
      channels: trongSuot ? 4 : 3,
      background: trongSuot ? { r: 0, g: 0, b: 0, alpha: 0 } : { r: 201, g: 162, b: 39 },
    },
  })
    .webp()
    .toBuffer();
}

const goi = (slug: string) =>
  GET(new Request(`http://x/catalogue/${slug}/anh-gui-kem.jpg`), {
    params: Promise.resolve({ slug }),
  });

beforeEach(() => {
  timCatalogue.mockReset();
  layAnhSheet.mockReset();
});

describe("GET /catalogue/[slug]/anh-gui-kem.jpg", () => {
  it("tra JPEG cua anh chinh mau dau, thu vao canh dai 1200", async () => {
    timCatalogue.mockResolvedValue(catalogue());
    layAnhSheet.mockResolvedValue(await webp(1400, 1050));

    const res = await goi(SLUG);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/jpeg");
    expect(layAnhSheet).toHaveBeenCalledWith("anhChinh0001", 1400);

    const than = Buffer.from(await res.arrayBuffer());
    expect([than[0], than[1]]).toEqual([0xff, 0xd8]);
    expect(res.headers.get("Content-Length")).toBe(String(than.byteLength));
    const meta = await sharp(than).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(["jpeg", 1200, 900]);
  });

  it("anh nho hon khung: giu nguyen co, khong phong to", async () => {
    timCatalogue.mockResolvedValue(catalogue());
    layAnhSheet.mockResolvedValue(await webp(600, 450));
    const than = Buffer.from(await (await goi(SLUG)).arrayBuffer());
    const meta = await sharp(than).metadata();
    expect([meta.width, meta.height]).toEqual([600, 450]);
  });

  it("anh co kenh trong suot: lot nen trang, khong ra nen den", async () => {
    timCatalogue.mockResolvedValue(catalogue());
    layAnhSheet.mockResolvedValue(await webp(8, 8, true));
    const than = Buffer.from(await (await goi(SLUG)).arrayBuffer());
    const { data } = await sharp(than).raw().toBuffer({ resolveWithObject: true });
    expect(Math.min(data[0], data[1], data[2])).toBeGreaterThanOrEqual(250);
  });

  it("ten tep theo slug HIEN TAI, ke ca khi mo bang ten link cu", async () => {
    timCatalogue.mockResolvedValue(catalogue({ slug: "ten-moi-ab12cd34" }));
    layAnhSheet.mockResolvedValue(await webp(40, 30));
    const res = await goi("ten-cu-ab12cd34");
    expect(res.headers.get("Content-Disposition")).toBe(
      'inline; filename="hung-phat-ten-moi-ab12cd34.jpg"',
    );
  });

  it("khong luu dem: khoa link la anh dung ngay", async () => {
    timCatalogue.mockResolvedValue(catalogue());
    layAnhSheet.mockResolvedValue(await webp(40, 30));
    expect((await goi(SLUG)).headers.get("Cache-Control")).toBe("private, no-store");
  });

  it("slug sai dang: 404, khong cham DB", async () => {
    for (const xau of ["Day-Chuyen", "../bi-mat", "a".repeat(81)]) {
      expect((await goi(xau)).status).toBe(404);
    }
    expect(timCatalogue).not.toHaveBeenCalled();
  });

  it("khong thay, da khoa, het han, khong co anh: cung mot kieu 404 rong", async () => {
    const bayGio = Date.now();
    const truongHop: (CatalogueDaLuu | null)[] = [
      null,
      catalogue({ khoaLuc: new Date(bayGio - 1000) }),
      catalogue({ hetHanLuc: new Date(bayGio - 1000) }),
      catalogue({ noiDung: { phienBan: 1, muc: [muc(), muc()] } }),
    ];
    for (const c of truongHop) {
      timCatalogue.mockResolvedValueOnce(c);
      const res = await goi(SLUG);
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("");
      expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    }
    expect(layAnhSheet).not.toHaveBeenCalled();
  });

  it("lay anh loi: 502 rong, khong cache, khong lo loi tho", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    timCatalogue.mockResolvedValue(catalogue());
    layAnhSheet.mockRejectedValue(new Error("Drive sap"));
    const res = await goi(SLUG);
    expect(res.status).toBe(502);
    expect(await res.text()).toBe("");
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    im.mockRestore();
  });

  it("tuyen cong khai: khong import cong dang nhap", async () => {
    const nguon = await readFile("src/app/catalogue/[slug]/anh-gui-kem.jpg/route.ts", "utf8");
    expect(nguon).not.toContain("@/auth/guard");
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận hỏng**

Run: `npx vitest run tests/app/anh-gui-kem-route.test.ts`
Expected: FAIL — không tìm thấy module `@/app/catalogue/[slug]/anh-gui-kem.jpg/route`.

- [ ] **Step 3: Viết tuyến**

Tạo `src/app/catalogue/[slug]/anh-gui-kem.jpg/route.ts`:

```ts
import sharp from "sharp";
import { CANH_DAI_ANH_LON, layAnhSheet } from "@/modules/media/anh-drive";
import { slugHopLe } from "@/modules/catalogue-share/chia-se.model";
import { timCatalogue } from "@/modules/catalogue-share/tim-catalogue.service";
import { conMoDuoc } from "@/modules/catalogue-share/hieu-luc.model";
import {
  CANH_DAI_ANH_GUI_KEM,
  CHAT_LUONG_ANH_GUI_KEM,
  anhGuiKem,
  tenTepAnhGuiKem,
} from "@/modules/catalogue-share/anh-gui-kem.model";

/**
 * Khong cache, ke ca ket qua thanh cong: khoa link la anh phai dung NGAY, nhu trang
 * khach. Moi lan dung chi ton mot lan doc Storage va mot lan doi dinh dang.
 */
const KHONG_LUU_DEM = "private, no-store";

function phanHoiRong(status: number): Response {
  return new Response(null, { status, headers: { "Cache-Control": KHONG_LUU_DEM } });
}

/**
 * Anh san pham de sale dinh kem vao tin nhan, va cung la hinh xem truoc cua link.
 *
 * TUYEN NAY PHAI CONG KHAI nhu trang khach: may khach va dich vu dung hinh xem truoc
 * (iMessage, Zalo, WhatsApp) khong co phien dang nhap. Dung them cong dang nhap vao day.
 *
 * Tra JPEG chu khong tra WebP nhu /api/anh-drive: JPEG la dang moi may va moi nha mang
 * nhan trong tin MMS, WebP thi khong chac.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  if (!slugHopLe(slug)) return phanHoiRong(404);

  // Khong thay, da khoa, het han, khong co anh: CUNG mot kieu 404 — khong noi ro ly do,
  // cung luat voi trang khach, de khong ai do duoc link nao tung co that.
  const c = await timCatalogue(slug);
  if (!c || !conMoDuoc(c.hetHanLuc, c.khoaLuc, new Date())) return phanHoiRong(404);
  const fileId = anhGuiKem(c.noiDung);
  if (!fileId) return phanHoiRong(404);

  try {
    const goc = await layAnhSheet(fileId, CANH_DAI_ANH_LON);
    const anh = await sharp(goc)
      .resize({
        width: CANH_DAI_ANH_GUI_KEM,
        height: CANH_DAI_ANH_GUI_KEM,
        fit: "inside",
        withoutEnlargement: true,
      })
      // JPEG khong co kenh trong suot; khong lot nen thi phan trong suot ra mau den.
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: CHAT_LUONG_ANH_GUI_KEM, mozjpeg: true })
      .toBuffer();
    return new Response(new Uint8Array(anh), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(anh.byteLength),
        // Slug HIEN TAI: link cu sau khi doi ten van tai ve dung ten moi.
        "Content-Disposition": `inline; filename="${tenTepAnhGuiKem(c.slug)}"`,
        "Cache-Control": KHONG_LUU_DEM,
      },
    });
  } catch (loi) {
    // Khong lo van ban loi tho cua libvips/Drive ra ngoai, nhung phai de lai dau vet.
    console.error(`[anh-gui-kem] loi dung anh cho slug=${c.slug}:`, loi);
    return phanHoiRong(502);
  }
}
```

- [ ] **Step 4: Chạy test, xác nhận qua**

Run: `npx vitest run tests/app/anh-gui-kem-route.test.ts`
Expected: PASS hết (9 test).

Run: `npx tsc --noEmit`
Expected: không lỗi.

Run: `npx eslint "src/app/catalogue/[slug]/anh-gui-kem.jpg/route.ts" tests/app/anh-gui-kem-route.test.ts`
Expected: không lỗi.

- [ ] **Step 5: Commit**

```bash
git add "src/app/catalogue/[slug]/anh-gui-kem.jpg/route.ts" tests/app/anh-gui-kem-route.test.ts
git commit -F - <<'EOF'
feat(link catalogue): tuyến ảnh JPEG gửi kèm tin nhắn

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 3: Hình xem trước của link (og:image)

**Files:**
- Create: `src/lib/goc-yeu-cau.ts`
- Modify: `src/auth/actions.ts:3-19` (bỏ `layGoc` riêng, dùng `gocYeuCau`)
- Modify: `src/app/catalogue/[slug]/page.tsx` (`generateMetadata`)
- Test: `tests/lib/goc-yeu-cau.test.ts` (mới), `tests/app/catalogue-xem-truoc.test.ts` (mới)

**Interfaces:**
- Consumes (Task 1): `anhGuiKem(noiDung): string | null`, `duongDanAnhGuiKem(slug): string` từ `@/modules/catalogue-share/anh-gui-kem.model`; `timCatalogue`, `slugHopLe` (đã được `page.tsx` import ở Task 1).
- Produces: `gocYeuCau(): Promise<string>` trong `src/lib/goc-yeu-cau.ts` — ví dụ `"https://hpcatalogue.app"`, `"http://localhost:3000"`.

- [ ] **Step 1: Viết test hỏng — gốc của yêu cầu**

Tạo `tests/lib/goc-yeu-cau.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";

let h = new Headers();
vi.mock("next/headers", () => ({ headers: async () => h }));

const { gocYeuCau } = await import("@/lib/goc-yeu-cau");

describe("gocYeuCau", () => {
  it("sau proxy cua Vercel: lay x-forwarded-host va x-forwarded-proto", async () => {
    h = new Headers({
      host: "noi-bo.local",
      "x-forwarded-host": "hpcatalogue.app",
      "x-forwarded-proto": "https",
    });
    expect(await gocYeuCau()).toBe("https://hpcatalogue.app");
  });

  it("chay thu tren may: host localhost thi giao thuc http", async () => {
    h = new Headers({ host: "localhost:3000" });
    expect(await gocYeuCau()).toBe("http://localhost:3000");
  });

  it("ten mien that khong kem giao thuc: mac dinh https", async () => {
    h = new Headers({ host: "hpcatalogue.app" });
    expect(await gocYeuCau()).toBe("https://hpcatalogue.app");
  });
});
```

- [ ] **Step 2: Viết test hỏng — metadata của trang khách**

Tạo `tests/app/catalogue-xem-truoc.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { boChu } from "@/messages";
import { docGiaoDien } from "@/modules/catalogue-share/giao-dien.model";
import type { CatalogueDaLuu } from "@/modules/catalogue-share/chia-se.service";
import type { MucCatalogue } from "@/modules/catalogue-share/chia-se.model";

let h = new Headers();
vi.mock("next/headers", () => ({ headers: async () => h }));

const timCatalogue = vi.fn();
vi.mock("@/modules/catalogue-share/tim-catalogue.service", () => ({ timCatalogue }));

const { generateMetadata } = await import("@/app/catalogue/[slug]/page");

const NGAY = 86_400_000;
const SLUG = "day-chuyen-mau-ab12cd34";
const MAC_DINH = boChu("vi").catalogue_sheet.tieu_de;

function muc(...fileIds: string[]): MucCatalogue {
  return {
    maMau: null,
    loaiSp: null,
    chatLieu: null,
    mau: null,
    size: null,
    tlVang: null,
    anh: fileIds.map((fileId) => ({ fileId, ten: `${fileId}.jpg` })),
  };
}

function catalogue(sua: Partial<CatalogueDaLuu> = {}): CatalogueDaLuu {
  const bayGio = Date.now();
  return {
    slug: SLUG,
    ten: "Day chuyen mau",
    so: 1,
    taoLuc: new Date(bayGio - NGAY),
    noiDung: { phienBan: 1, muc: [muc("anhChinh0001")] },
    giaoDien: docGiaoDien({}),
    hetHanLuc: new Date(bayGio + 30 * NGAY),
    khoaLuc: null,
    ...sua,
  };
}

const goi = (slug: string) => generateMetadata({ params: Promise.resolve({ slug }) });

beforeEach(() => {
  timCatalogue.mockReset();
  h = new Headers({
    host: "noi-bo.local",
    "x-forwarded-host": "hpcatalogue.app",
    "x-forwarded-proto": "https",
  });
});

describe("hinh xem truoc cua link catalogue (og:image)", () => {
  it("link mo va co anh: og:image la anh gui kem, tren dung ten mien khach dang mo", async () => {
    timCatalogue.mockResolvedValue(catalogue());
    expect(await goi(SLUG)).toEqual({
      title: "Day chuyen mau",
      openGraph: {
        title: "Day chuyen mau",
        images: [
          { url: `https://hpcatalogue.app/catalogue/${SLUG}/anh-gui-kem.jpg`, type: "image/jpeg" },
        ],
      },
    });
  });

  it("mo bang ten link cu: anh tro toi slug hien tai", async () => {
    timCatalogue.mockResolvedValue(catalogue({ slug: "ten-moi-ab12cd34" }));
    expect(await goi("ten-cu-ab12cd34")).toMatchObject({
      openGraph: {
        images: [
          {
            url: "https://hpcatalogue.app/catalogue/ten-moi-ab12cd34/anh-gui-kem.jpg",
            type: "image/jpeg",
          },
        ],
      },
    });
  });

  it("link da khoa hoac het han: chi tieu de mac dinh, khong lo ten va anh", async () => {
    const bayGio = Date.now();
    for (const c of [
      catalogue({ khoaLuc: new Date(bayGio - 1000) }),
      catalogue({ hetHanLuc: new Date(bayGio - 1000) }),
    ]) {
      timCatalogue.mockResolvedValueOnce(c);
      expect(await goi(SLUG)).toEqual({ title: MAC_DINH });
    }
  });

  it("catalogue khong co anh nao: giu tieu de, khong khai og:image", async () => {
    timCatalogue.mockResolvedValue(catalogue({ noiDung: { phienBan: 1, muc: [muc()] } }));
    expect(await goi(SLUG)).toEqual({ title: "Day chuyen mau" });
  });

  it("slug sai dang: tieu de mac dinh, khong cham DB", async () => {
    expect(await goi("../bi-mat")).toEqual({ title: MAC_DINH });
    expect(timCatalogue).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Chạy test, xác nhận hỏng**

Run: `npx vitest run tests/lib/goc-yeu-cau.test.ts tests/app/catalogue-xem-truoc.test.ts`
Expected: FAIL — `tests/lib/goc-yeu-cau.test.ts` báo không tìm thấy module `@/lib/goc-yeu-cau`; trong `tests/app/catalogue-xem-truoc.test.ts`, test "link mo va co anh" và "mo bang ten link cu" hỏng vì metadata chưa có `openGraph` (ba test còn lại đã qua vì hành vi cũ giữ nguyên).

- [ ] **Step 4: Viết `gocYeuCau`**

Tạo `src/lib/goc-yeu-cau.ts`:

```ts
import { headers } from "next/headers";

/**
 * Goc (giao thuc + ten mien) ma nguoi dung dang mo: hpcatalogue.app, ban xem thu cua
 * Vercel, hay localhost khi chay thu.
 *
 * Phai lay tu header chu khong ghi cung:
 * - Dang nhap Google tra nguoi dung ve dung dia chi nay; ghi cung mot cai thi dang nhap
 *   tu may nha se nhay sang ban that.
 * - Hinh xem truoc cua link catalogue phai nam o dung ten mien khach dang mo.
 */
export async function gocYeuCau(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const giaoThuc = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${giaoThuc}://${host}`;
}
```

- [ ] **Step 5: Đăng nhập dùng hàm chung**

Trong `src/auth/actions.ts`:

Thay dòng `import { headers } from "next/headers";` bằng `import { gocYeuCau } from "@/lib/goc-yeu-cau";`.

Xoá nguyên khối chú thích `Dia chi goc that su nguoi dung dang mo ...` cùng hàm `async function layGoc(): Promise<string> { ... }` (dòng 7–19).

Trong `dangNhapGoogle`, thay `redirectTo: \`${await layGoc()}/auth/callback\`,` bằng:

```ts
      redirectTo: `${await gocYeuCau()}/auth/callback`,
```

Không còn chỗ nào khác trong tệp dùng `headers` hay `layGoc`.

- [ ] **Step 6: Khai og:image trong `generateMetadata`**

Trong `src/app/catalogue/[slug]/page.tsx`, thêm hai import (đặt sau dòng import `conMoDuoc`):

```ts
import { anhGuiKem, duongDanAnhGuiKem } from "@/modules/catalogue-share/anh-gui-kem.model";
import { gocYeuCau } from "@/lib/goc-yeu-cau";
```

Trong `generateMetadata`, thay dòng cuối

```ts
  return { title: c.ten };
```

bằng

```ts
  // Hinh xem truoc (04/12/2026): cung mot anh voi nut "Anh gui kem" cua sale. Chi khai
  // khi link con mo — link da dong thi khong lo anh, cung nhu khong lo ten. URL phai
  // tuyet doi, tren dung ten mien khach dang mo.
  if (!anhGuiKem(c.noiDung)) return { title: c.ten };
  const goc = await gocYeuCau();
  return {
    title: c.ten,
    openGraph: {
      title: c.ten,
      images: [{ url: `${goc}${duongDanAnhGuiKem(c.slug)}`, type: "image/jpeg" }],
    },
  };
```

- [ ] **Step 7: Chạy test, xác nhận qua**

Run: `npx vitest run tests/lib/goc-yeu-cau.test.ts tests/app/catalogue-xem-truoc.test.ts`
Expected: PASS hết (8 test).

Run: `npx tsc --noEmit`
Expected: không lỗi.

Run: `npx eslint src/lib/goc-yeu-cau.ts src/auth/actions.ts "src/app/catalogue/[slug]/page.tsx" tests/lib/goc-yeu-cau.test.ts tests/app/catalogue-xem-truoc.test.ts`
Expected: không lỗi.

- [ ] **Step 8: Commit**

```bash
git add src/lib/goc-yeu-cau.ts src/auth/actions.ts "src/app/catalogue/[slug]/page.tsx" tests/lib/goc-yeu-cau.test.ts tests/app/catalogue-xem-truoc.test.ts
git commit -F - <<'EOF'
feat(link catalogue): hình xem trước của link là ảnh gửi kèm

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

### Task 4: Nút "Ảnh gửi kèm"

**Files:**
- Modify: `src/app/admin/catalogue/nut-chep.tsx` (thêm `NutAnhGuiKem`)
- Modify: `src/messages/vi.ts:458-459`, `src/messages/en.ts:433-434` (khối `danh_sach_catalogue`)
- Modify: `src/app/admin/catalogue/page.tsx:14` và `:211` (đặt nút trong mỗi dòng)
- Modify: `src/app/catalogue/tao/tao-catalogue.tsx:15` và `:527` (đặt nút ở màn hình vừa tạo)
- Test: `tests/app/nut-anh-gui-kem.test.ts` (mới)

**Interfaces:**
- Consumes (Task 1): `duongDanAnhGuiKem(slug)`, `tenTepAnhGuiKem(slug)` từ `@/modules/catalogue-share/anh-gui-kem.model`. Có sẵn: `duongDanCatalogue`, `tinNhanGuiKhach` (`duong-dan.model.ts`); `useGocLink` (`@/ui/goc-link`); `useChu` (`@/messages/dung-chu`); `TrangThaiLink = "mo" | "khoa" | "het-han"` (`hieu-luc.model.ts`); `DongDanhSach.trangThai: TrangThaiLink`.
- Produces: `NutAnhGuiKem({ slug, trangThai = "mo" }: { slug: string; trangThai?: TrangThaiLink })` — trả `null` khi `trangThai !== "mo"`.

- [ ] **Step 1: Viết test hỏng**

Tạo `tests/app/nut-anh-gui-kem.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { NutAnhGuiKem } = await import("@/app/admin/catalogue/nut-chep");

/**
 * Nut "Anh gui kem" (04/12/2026). Khong co DOM: o day ghim HTML. Bam that (chep tin,
 * tai ve tren may tinh, mo tab moi tren dien thoai) kiem bang trinh duyet.
 */

const t = boChu("vi").danh_sach_catalogue;
const SLUG = "day-chuyen-mau-ab12cd34";

describe("NutAnhGuiKem", () => {
  it("tro toi anh JPEG cua dung catalogue va dat ten tep khi tai ve", () => {
    const html = renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG }));
    expect(html).toContain(`href="/catalogue/${SLUG}/anh-gui-kem.jpg"`);
    expect(html).toContain(`download="hung-phat-${SLUG}.jpg"`);
    expect(html).toContain(t.anh_gui_kem);
  });

  it("co goi y cach dung o title", () => {
    const html = renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG }));
    expect(html).toContain(`title="${t.anh_gui_kem_goi_y}"`);
  });

  it("link con mo: hien nut", () => {
    const html = renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG, trangThai: "mo" }));
    expect(html).toContain(t.anh_gui_kem);
  });

  it("link da khoa hoac het han: khong hien nut (tuyen anh tra 404)", () => {
    for (const trangThai of ["khoa", "het-han"] as const) {
      expect(renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG, trangThai }))).toBe("");
    }
  });
});
```

- [ ] **Step 2: Chạy test, xác nhận hỏng**

Run: `npx vitest run tests/app/nut-anh-gui-kem.test.ts`
Expected: FAIL — `NutAnhGuiKem` chưa có (element type undefined), và `t.anh_gui_kem` chưa có.

- [ ] **Step 3: Thêm chữ (vi + en)**

Trong `src/messages/vi.ts`, khối `danh_sach_catalogue`, thay hai dòng

```ts
    chep_tin_nhan: "Chép tin nhắn",
    chep_tin_nhan_goi_y: "Chép sẵn tin SMS tiếng Anh: tên Hung Phat, link và câu Reply STOP. Dán vào ứng dụng nhắn tin thay cho việc gửi mỗi cái link — nhà mạng Mỹ hay chặn tin chỉ có link.",
```

bằng

```ts
    chep_tin_nhan: "Chép tin nhắn",
    chep_tin_nhan_goi_y: "Chép sẵn tin SMS tiếng Anh: tên Hung Phat, link và câu Reply STOP. Dán vào ứng dụng nhắn tin thay cho việc gửi mỗi cái link — nhà mạng Mỹ hay chặn tin chỉ có link. Đính kèm thêm 1 ảnh (nút Ảnh gửi kèm) để tin tới nơi.",
    anh_gui_kem: "Ảnh gửi kèm",
    anh_gui_kem_goi_y: "Tải 1 ảnh sản phẩm của catalogue (JPEG) và chép sẵn tin nhắn. Dán tin vào ứng dụng nhắn tin rồi đính kèm ảnh: tin có ảnh thì nhà mạng Mỹ thường không chặn link.",
    da_chep_tin_nhan: "Đã chép tin nhắn",
```

Trong `src/messages/en.ts`, khối `danh_sach_catalogue`, thay hai dòng

```ts
    chep_tin_nhan: "Copy text message",
    chep_tin_nhan_goi_y: "Copies a ready-to-send SMS: the Hung Phat name, the link and Reply STOP. Paste it into your texting app instead of sending the link alone — US carriers often block link-only texts.",
```

bằng

```ts
    chep_tin_nhan: "Copy text message",
    chep_tin_nhan_goi_y: "Copies a ready-to-send SMS: the Hung Phat name, the link and Reply STOP. Paste it into your texting app instead of sending the link alone — US carriers often block link-only texts. Attach one photo too (Photo to attach) so the text gets through.",
    anh_gui_kem: "Photo to attach",
    anh_gui_kem_goi_y: "Downloads one product photo from this catalogue (JPEG) and copies the text message. Paste the text into your texting app and attach the photo: US carriers usually deliver texts with a photo even when they block the link alone.",
    da_chep_tin_nhan: "Message copied",
```

(Không dùng dấu nháy đơn, nháy kép hay `&` trong các câu này: React mã hoá chúng trong thuộc tính `title`, test so nguyên văn sẽ lệch.)

- [ ] **Step 4: Viết `NutAnhGuiKem`**

Trong `src/app/admin/catalogue/nut-chep.tsx`:

Thay khối import đầu tệp

```ts
import { useState, type ComponentType } from "react";
import { Check, Copy, MessageSquareText } from "lucide-react";
import { useChu } from "@/messages/dung-chu";
import { useGocLink } from "@/ui/goc-link";
import { duongDanCatalogue, tinNhanGuiKhach } from "@/modules/catalogue-share/duong-dan.model";
```

bằng

```ts
import { useState, type ComponentType, type MouseEvent } from "react";
import { Check, Copy, ImageDown, MessageSquareText } from "lucide-react";
import { useChu } from "@/messages/dung-chu";
import { useGocLink } from "@/ui/goc-link";
import { duongDanCatalogue, tinNhanGuiKhach } from "@/modules/catalogue-share/duong-dan.model";
import { duongDanAnhGuiKem, tenTepAnhGuiKem } from "@/modules/catalogue-share/anh-gui-kem.model";
import type { TrangThaiLink } from "@/modules/catalogue-share/hieu-luc.model";
```

Rồi chèn hàm sau ngay SAU hàm `NutChepTinNhan` (trước `function NutChepChu`):

```tsx
/**
 * Anh san pham de dinh kem vao tin nhan, kem tin nhan chep san (04/12/2026).
 *
 * Tin chi co link hpcatalogue.app bi nha mang My tu choi, con tin KEM MOT ANH (MMS) thi
 * toi noi ca link lan anh — sale thu ngay 03/12. Nut nay dua dung mot anh JPEG cua
 * catalogue (tuyen /catalogue/<slug>/anh-gui-kem.jpg) va chep san tin nhu NutChepTinNhan.
 *
 * May dung chuot: the <a download> tai tep ve. Man hinh cam ung: mo anh o tab moi de nhan
 * giu luu vao Anh hoac chia se — tai ve tren dien thoai thi tep nam trong ung dung Tep,
 * ung dung nhan tin kho tim.
 *
 * Link da khoa hay het han thi tuyen anh tra 404, nen nut tu an. Quyet dinh nam TRONG nut
 * de moi cho dat nut theo cung mot luat.
 */
export function NutAnhGuiKem({
  slug,
  trangThai = "mo",
}: {
  slug: string;
  trangThai?: TrangThaiLink;
}) {
  const t = useChu();
  const goc = useGocLink();
  const [xong, setXong] = useState(false);
  if (trangThai !== "mo") return null;

  const duongDan = duongDanAnhGuiKem(slug);

  async function chepTin() {
    try {
      await navigator.clipboard.writeText(tinNhanGuiKhach(duongDanCatalogue(goc, slug)));
      setXong(true);
      setTimeout(() => setXong(false), 2000);
    } catch {
      // Trinh duyet tu choi clipboard: anh van tai ve binh thuong, sale chep tin bang nut
      // "Chep tin nhan" ben canh — khong bao loi o day.
    }
  }

  function bam(e: MouseEvent<HTMLAnchorElement>) {
    // Chep TRUOC moi viec khac, ngay trong luot bam: Safari chi cho ghi clipboard khi
    // con nam trong thao tac cua nguoi dung.
    void chepTin();
    if (window.matchMedia("(pointer: coarse)").matches) {
      e.preventDefault();
      window.open(duongDan, "_blank", "noopener");
    }
  }

  return (
    <a
      href={duongDan}
      download={tenTepAnhGuiKem(slug)}
      onClick={bam}
      title={t.danh_sach_catalogue.anh_gui_kem_goi_y}
      className={NUT}
    >
      {/* Doi han icon chu khong chi doi chu, giong cac nut chep ben canh. */}
      {xong
        ? <Check aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
        : <ImageDown aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />}
      {xong ? t.danh_sach_catalogue.da_chep_tin_nhan : t.danh_sach_catalogue.anh_gui_kem}
    </a>
  );
}
```

- [ ] **Step 5: Đặt nút ở danh sách và ở màn hình vừa tạo**

Trong `src/app/admin/catalogue/page.tsx`, thay

```ts
import { NutChep, NutChepTinNhan } from "./nut-chep";
```

bằng

```ts
import { NutAnhGuiKem, NutChep, NutChepTinNhan } from "./nut-chep";
```

và thay

```tsx
                      <NutChepTinNhan slug={c.slug} />
```

bằng

```tsx
                      <NutChepTinNhan slug={c.slug} />
                      <NutAnhGuiKem slug={c.slug} trangThai={c.trangThai} />
```

Trong `src/app/catalogue/tao/tao-catalogue.tsx`, thay

```ts
import { NutChepTinNhan } from "@/app/admin/catalogue/nut-chep";
```

bằng

```ts
import { NutAnhGuiKem, NutChepTinNhan } from "@/app/admin/catalogue/nut-chep";
```

và thay

```tsx
        <NutChepTinNhan slug={slug} />
```

bằng

```tsx
        <NutChepTinNhan slug={slug} />
        <NutAnhGuiKem slug={slug} />
```

- [ ] **Step 6: Chạy test, xác nhận qua**

Run: `npx vitest run tests/app/nut-anh-gui-kem.test.ts`
Expected: PASS hết (4 test).

Run: `npx tsc --noEmit`
Expected: không lỗi.

Run: `npx eslint src/app/admin/catalogue/nut-chep.tsx src/app/admin/catalogue/page.tsx src/app/catalogue/tao/tao-catalogue.tsx src/messages/vi.ts src/messages/en.ts tests/app/nut-anh-gui-kem.test.ts`
Expected: không lỗi.

- [ ] **Step 7: Commit**

```bash
git add src/app/admin/catalogue/nut-chep.tsx src/app/admin/catalogue/page.tsx src/app/catalogue/tao/tao-catalogue.tsx src/messages/vi.ts src/messages/en.ts tests/app/nut-anh-gui-kem.test.ts
git commit -F - <<'EOF'
feat(link catalogue): nút Ảnh gửi kèm cạnh Chép tin nhắn

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
```

---

## Kiểm tra cuối (controller tự làm, không giao subagent)

1. `npx vitest run` (toàn bộ), `npx tsc --noEmit`, `npx eslint`, `npx next build` — tất cả xanh. Xem nguyên văn kết quả, không cắt bớt.
2. Chạy bản dev, gọi tuyến ảnh với một catalogue thật đang mở (chỉ đọc; không ghi slug thật vào repo hay báo cáo công khai): 200, `image/jpeg`, cạnh dài ≤ 1200, đo dung lượng (mục tiêu dưới khoảng 300 KB). Link khoá/hết hạn → 404.
3. Mở HTML trang khách của catalogue đó: có `<meta property="og:image" content="http://localhost:3000/catalogue/<slug>/anh-gui-kem.jpg">`.
4. Trang tạm `src/app/tmp-anh-gui-kem/page.tsx` (thư mục `src/app/tmp-*` đã bị git bỏ qua) vẽ `NutChepTinNhan` + `NutAnhGuiKem` ở trạng thái mở/khoá: chụp ảnh trên máy tính và khung điện thoại; bấm thử — máy tính tải tệp `hung-phat-<slug>.jpg`, điện thoại mở tab mới. Xong thì xoá trang tạm và `.next/dev`.
5. Gửi QV ảnh chụp nút và ảnh mẫu thật; hỏi trước khi push lên `main`.
