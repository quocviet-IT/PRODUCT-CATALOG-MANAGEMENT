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
    const cap = { ...ds[0], dongSheet: 12, ma: "D90012", sku: "108763,\n108764" };
    layDanhSachSanSang.mockResolvedValue({ ds: [...ds, cap], luc: null, coTep: true });
    const res = await GET(new Request(`http://x${duongDanChiTietSanSang(12, cap.ma, cap.sku)}`), {
      params: Promise.resolve({ dong: "12" }),
    });
    expect(res.status).toBe(200);
    expect(((await res.json()) as DuLieuChiTietSanSang).mon.sku).toBe("108763,\n108764");
  });
});
