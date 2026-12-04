import { describe, expect, it } from "vitest";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import {
  cacGiaTri, demThieuMa, docBoLocSanSang, dongLapSanSang, duongDanChiTietSanSang, locSanSang,
  timMonSanSang, urlSanSang,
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
