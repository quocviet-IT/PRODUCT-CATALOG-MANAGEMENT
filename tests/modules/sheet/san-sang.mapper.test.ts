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
    expect(tachTrongLuong("DIARI:WHT 1RD/0.009ct 3.67gr D10134 Size 4.75")).toEqual([3.67]);
    expect(tachTrongLuong("3.72g D10134")).toEqual([3.72]);
    expect(tachTrongLuong("18KY CHAIN 54.05GR")).toEqual([54.05]);
    expect(tachTrongLuong("RING 2gr")).toEqual([2]);
  });

  it("o Chi tiet co nhieu chiec (cap nhan gop mot dong) thi lay DU, theo thu tu", () => {
    expect(tachTrongLuong(
      "DIARI:WHT 1RD/0.009ct 3.67gr D10134 Size 4.75,\nDIARI:WHT 1RD/0.013ct 5.25gr D10134 Size 8",
    )).toEqual([3.67, 5.25]);
  });

  it("nhan dau phay thap phan", () => {
    expect(tachTrongLuong("3,67gr")).toEqual([3.67]);
  });

  it("khong doan: go thieu chu g, co khoang trang, hay chu cai theo sau", () => {
    expect(tachTrongLuong("18KW CHAIN 6.47R")).toEqual([]);
    expect(tachTrongLuong("PENDANT 5.20 GM")).toEqual([]);
    expect(tachTrongLuong("3.5gram")).toEqual([]);
    expect(tachTrongLuong(null)).toEqual([]);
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
      trongLuong: [3.67],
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
    expect(ds.map((d) => d.trongLuong)).toEqual([[3.67], [3.72], [54.05], [], [2.1], [1.5]]);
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
    expect(ds[5]).toMatchObject({ sku: "900006", ma: null, oChu: "RD 3mm", trongLuong: [1.5] });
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

  it("cot Sold la bat buoc: mat cot thi tu choi ca tab, khong coi moi mon la con hang", () => {
    const boSold = bangSanSang.map((h, i) =>
      i === 2 ? h.map((x) => (x.formattedValue === "Sold" ? {} : x)) : h);
    expect(() => anhXaBangSanSang(boSold)).toThrow(LoiThieuCot);
    expect(() => anhXaBangSanSang(boSold)).toThrow(/Sold/);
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
