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
