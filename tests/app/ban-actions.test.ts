import { beforeEach, describe, expect, it, vi } from "vitest";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import type { TrangThaiBan } from "@/modules/san-sang-ban/ban.model";
import { bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";

/**
 * Server action cua nut Sold (04/12/2026). Trinh duyet chi gui SKU; Ma lay tu tab tren may
 * chu. DB va tab deu thay bang ham gia.
 */

const requireUser = vi.fn();
const layDanhSachSanSang = vi.fn();
const tichDaBan = vi.fn();
const boTichDaBan = vi.fn();
vi.mock("@/auth/guard", () => ({ requireUser }));
vi.mock("@/modules/sheet/catalogue.service", () => ({ layDanhSachSanSang }));
vi.mock("@/modules/san-sang-ban/ban.service", () => ({ tichDaBan, boTichDaBan }));

const { tichDaBanAction, boTichDaBanAction } = await import(
  "@/app/admin/catalogue-sheet/ban-actions"
);

const ds = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
const LAN = {
  id: "00000000-0000-4000-8000-00000000a001",
  email: "lan@vi-du.test",
  fullName: "Lan",
  role: "sale",
  mucQuyen: "sale",
  isActive: true,
};
const NGUOI_GHI = { id: LAN.id, mucQuyen: "sale", ten: "Lan", email: "lan@vi-du.test" };
const MAI_ID = "00000000-0000-4000-8000-00000000a002";

/** Mac dinh: Lan da tich 900001 luc 14:32 03/12 gio Viet Nam. */
function tt(p: Partial<TrangThaiBan> = {}): TrangThaiBan {
  return {
    sku: "900001",
    daBan: true,
    nguoiBanId: LAN.id,
    nguoiBanTen: "Lan",
    banLuc: new Date("2026-12-03T07:32:00Z"),
    soLanHoanTac: 0,
    ...p,
  };
}

const SKU_SAI: [string, unknown][] = [
  ["undefined", undefined],
  ["so", 42],
  ["chi khoang trang", "   "],
  ["201 ky tu", "9".repeat(201)],
];

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue(LAN);
  layDanhSachSanSang.mockReset().mockResolvedValue({ ds, luc: null, coTep: true });
  tichDaBan.mockReset();
  boTichDaBan.mockReset();
});

describe("tichDaBanAction", () => {
  it.each(SKU_SAI)("SKU sai (%s): sku_sai, khong doc tab, khong ghi", async (_ten, sku) => {
    expect(await tichDaBanAction(sku)).toEqual({ ok: false, lyDo: "sku_sai", dau: null });
    expect(layDanhSachSanSang).not.toHaveBeenCalled();
    expect(tichDaBan).not.toHaveBeenCalled();
  });

  it("SKU khong con tren tab: khong_con_tren_tab, khong ghi", async () => {
    expect(await tichDaBanAction("999999")).toEqual({
      ok: false,
      lyDo: "khong_con_tren_tab",
      dau: null,
    });
    expect(tichDaBan).not.toHaveBeenCalled();
  });

  it("SKU o hai dong tren tab: sku_trung, khong ghi", async () => {
    layDanhSachSanSang.mockResolvedValue({
      ds: [...ds, { ...ds[0], dongSheet: 99 }],
      luc: null,
      coTep: true,
    });
    expect(await tichDaBanAction("900001")).toEqual({ ok: false, lyDo: "sku_trung", dau: null });
    expect(tichDaBan).not.toHaveBeenCalled();
  });

  it("tich duoc: Ma lay tu tab, ten tu ho ten; tra dau cho nguoi bam", async () => {
    tichDaBan.mockResolvedValue({ ok: true, trangThai: tt() });
    const kq = await tichDaBanAction(" 900001 ");
    expect(tichDaBan).toHaveBeenCalledWith({ sku: "900001", ma: "D90001", nguoi: NGUOI_GHI });
    expect(kq).toEqual({
      ok: true,
      dau: {
        sku: "900001",
        daBan: true,
        ten: "Lan",
        lucHienThi: "14:32 03/12",
        boTich: "duoc",
      },
    });
  });

  it("nguoi khac tich truoc: da_ban kem dau cua nguoi do", async () => {
    tichDaBan.mockResolvedValue({
      ok: false,
      lyDo: "da_ban",
      trangThai: tt({ nguoiBanId: MAI_ID, nguoiBanTen: "Mai" }),
    });
    expect(await tichDaBanAction("900001")).toEqual({
      ok: false,
      lyDo: "da_ban",
      dau: {
        sku: "900001",
        daBan: true,
        ten: "Mai",
        lucHienThi: "14:32 03/12",
        boTich: "khong",
      },
    });
  });

  it("loi DB: loi_he_thong, co ghi log", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    tichDaBan.mockRejectedValue(new Error("mat ket noi"));
    expect(await tichDaBanAction("900001")).toEqual({
      ok: false,
      lyDo: "loi_he_thong",
      dau: null,
    });
    expect(im).toHaveBeenCalled();
    im.mockRestore();
  });
});

describe("boTichDaBanAction", () => {
  it.each(SKU_SAI)("SKU sai (%s): sku_sai, khong ghi", async (_ten, sku) => {
    expect(await boTichDaBanAction(sku)).toEqual({ ok: false, lyDo: "sku_sai", dau: null });
    expect(boTichDaBan).not.toHaveBeenCalled();
  });

  it("khong can mon con tren tab; tra dau moi", async () => {
    boTichDaBan.mockResolvedValue({
      ok: true,
      trangThai: tt({
        sku: "123456",
        daBan: false,
        nguoiBanId: null,
        nguoiBanTen: "",
        banLuc: null,
        soLanHoanTac: 1,
      }),
    });
    const kq = await boTichDaBanAction("123456");
    expect(layDanhSachSanSang).not.toHaveBeenCalled();
    expect(boTichDaBan).toHaveBeenCalledWith({ sku: "123456", nguoi: NGUOI_GHI });
    expect(kq).toEqual({
      ok: true,
      dau: { sku: "123456", daBan: false, ten: "", lucHienThi: null, boTich: "khong" },
    });
  });

  it("chua ai tich (chua co dong): chua_ban kem dau trong", async () => {
    boTichDaBan.mockResolvedValue({ ok: false, lyDo: "chua_ban", trangThai: null });
    expect(await boTichDaBanAction("900002")).toEqual({
      ok: false,
      lyDo: "chua_ban",
      dau: { sku: "900002", daBan: false, ten: "", lucHienThi: null, boTich: "khong" },
    });
  });

  it("sale khac bo tich: khong_phai_nguoi_tich, dau van da ban kem ten nguoi tich", async () => {
    boTichDaBan.mockResolvedValue({
      ok: false,
      lyDo: "khong_phai_nguoi_tich",
      trangThai: tt({ nguoiBanId: MAI_ID, nguoiBanTen: "Mai", soLanHoanTac: 7 }),
    });
    expect(await boTichDaBanAction("900001")).toMatchObject({
      ok: false,
      lyDo: "khong_phai_nguoi_tich",
      dau: { daBan: true, ten: "Mai", boTich: "khong" },
    });
  });

  it("loi DB: loi_he_thong", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    boTichDaBan.mockRejectedValue(new Error("mat ket noi"));
    expect(await boTichDaBanAction("900001")).toEqual({
      ok: false,
      lyDo: "loi_he_thong",
      dau: null,
    });
    im.mockRestore();
  });
});
