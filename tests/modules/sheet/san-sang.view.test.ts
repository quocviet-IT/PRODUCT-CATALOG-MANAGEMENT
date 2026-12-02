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
