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
const mon = (chatLieu: string, size: string | null, trongLuong: number[]) =>
  ({ chatLieu, size, trongLuong });

function gd(hien?: Partial<GiaoDienCatalogue["hien"]>, boCuc: BoCuc = "danh-sach"): GiaoDienCatalogue {
  return { ...GIAO_DIEN_MAC_DINH, boCuc, hien: { ...GIAO_DIEN_MAC_DINH.hien, ...hien } };
}

const MOT_MON: MucCatalogue = {
  maMau: "P90010", loaiSp: "Pendant", chatLieu: "14KY", mau: null, size: "16inch", tlVang: null,
  anh: [], sanSang: [mon("14KY", "16inch", [2.1])],
};
const CUNG_VANG: MucCatalogue = {
  maMau: "D90001", loaiSp: "Ring", chatLieu: "18KW", mau: null, size: null, tlVang: null,
  anh: [{ fileId: "a-1", ten: "IMG_1.jpg" }],
  sanSang: [mon("18KW", "4.75", [3.67]), mon("18KW", "5", [3.72])],
};
const KHAC_VANG: MucCatalogue = {
  maMau: "C90003", loaiSp: "Chain", chatLieu: "18KY, 18KW", mau: null, size: null, tlVang: null,
  anh: [], sanSang: [mon("18KY", "18inch", [54.05]), mon("18KW", "20inch", [])],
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

  it("cap nhan gop mot dong: ghi DU cac trong luong, theo thu tu", () => {
    const cap: MucCatalogue = { ...MOT_MON, size: "4.75, 8", sanSang: [mon("18KW", "4.75, 8", [3.67, 5.25])] };
    expect(thongSo(cap, gd(), t)).toContainEqual([t.san_sang.trong_luong, "3,67 g, 5,25 g"]);
  });

  it("catalogue da luu truoc ban sua (trongLuong la MOT so hay null) van hien dung", () => {
    const cu = (tl: unknown): MucCatalogue =>
      ({ ...MOT_MON, sanSang: [{ chatLieu: "14KY", size: "16inch", trongLuong: tl }] }) as unknown as MucCatalogue;
    expect(thongSo(cu(2.1), gd(), t)).toContainEqual([t.san_sang.trong_luong, "2,10 g"]);
    expect(thongSo(cu(null), gd(), t).map(([nhan]) => nhan)).not.toContain(t.san_sang.trong_luong);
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

describe("the khong co anh — van hien o moi bo cuc", () => {
  const KHONG_ANH: MucCatalogue = { ...CUNG_VANG, anh: [] };
  it.each(BO_CUC)("%s: khach thay ma va Co san du mau chua co anh", (boCuc) => {
    const html = renderToStaticMarkup(createElement(ThanCatalogue, { muc: [KHONG_ANH], g: gd({}, boCuc), t }));
    expect(html).toContain("D90001");
    expect(html).toContain(t.san_sang.co_san);
  });

  it("luoi: mau khong anh chiem DUNG MOT o, khung nen khong co the anh", () => {
    const html = renderToStaticMarkup(createElement(ThanCatalogue, { muc: [KHONG_ANH], g: gd({}, "luoi"), t }));
    expect(html.split("<li").length - 1).toBe(1);
    expect(html).not.toContain("data-anh=");
  });
});
