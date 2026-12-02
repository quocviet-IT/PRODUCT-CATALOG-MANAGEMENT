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
