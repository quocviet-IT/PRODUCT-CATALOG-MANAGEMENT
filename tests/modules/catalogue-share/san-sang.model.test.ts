import { describe, expect, it } from "vitest";
import { dungMucDeChon, dungNoiDung, khoaMau } from "@/modules/catalogue-share/chia-se.model";
import { dungNguonSanSang, nhomSanSang } from "@/modules/catalogue-share/san-sang.model";
import { anhXaBang } from "@/modules/sheet/catalogue.mapper";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import { bangMau } from "../sheet/fixtures/bang-mau";
import { TM_XU_LY_A, TM_XU_LY_B, bangSanSang } from "../sheet/fixtures/bang-san-sang";

const ds = anhXaBangSanSang(bangSanSang);
const TAT_CA = new Set(["rts:D90001", "rts:C90003", "rts:P90005"]);
const nhom = nhomSanSang(ds, TAT_CA);

describe("nhomSanSang", () => {
  it("gom mon theo ma, giu thu tu dong tren sheet", () => {
    expect([...nhom.keys()]).toEqual(["rts:D90001", "rts:C90003"]);
    expect(nhom.get("rts:D90001")!.map((d) => d.dongSheet)).toEqual([4, 5]);
  });

  it("bo mon da ban; chi lay khoa duoc hoi; mon khong ma khong vao nhom nao", () => {
    expect([...nhomSanSang(ds, new Set(["rts:P90005", "rts:D90001"])).keys()]).toEqual(["rts:D90001"]);
    expect(nhomSanSang(ds, new Set(["rts:", "rts:null"])).size).toBe(0);
  });
});

describe("dungNguonSanSang", () => {
  const anh = {
    [TM_XU_LY_A]: [{ fileId: "a1", ten: "1.jpg" }, { fileId: "chung", ten: "2.jpg" }],
    [TM_XU_LY_B]: [{ fileId: "chung", ten: "2.jpg" }, { fileId: "b1", ten: "3.jpg" }],
  };

  it("the nhieu mon cung chat lieu: ma lam tieu de, khong co size chung, liet ke tung mon", () => {
    const { d } = dungNguonSanSang("rts:D90001", nhom.get("rts:D90001")!, anh);
    expect(d).toMatchObject({
      khoa: "rts:D90001", maMau: "D90001", loaiSp: "Ring", chatLieu: "18KW", size: null,
      tlVang: null, sku: null, chiTiet: null, oChu: null, urlThuMuc: null, idThuMuc: null,
    });
    expect(d.sanSang).toEqual([
      { chatLieu: "18KW", size: "4.75", trongLuong: [3.67] },
      { chatLieu: "18KW", size: "5", trongLuong: [3.72] },
    ]);
    expect(khoaMau(d)).toBe("rts:D90001");
  });

  it("chat lieu khac nhau thi noi bang dau phay, theo thu tu dong", () => {
    expect(dungNguonSanSang("rts:C90003", nhom.get("rts:C90003")!, anh).d.chatLieu).toBe("18KY, 18KW");
  });

  it("the mot mon giu size cua mon do", () => {
    expect(dungNguonSanSang("rts:D90001", [ds[0]], anh).d.size).toBe("4.75");
  });

  it("anh = hop thu muc Hinh da xu ly cua cac mon, theo thu tu dong, bo trung fileId", () => {
    const haiThuMuc = [ds[0], { ...ds[1], idThuMuc: TM_XU_LY_B }];
    expect(dungNguonSanSang("rts:D90001", haiThuMuc, anh).anh.map((a) => a.fileId))
      .toEqual(["a1", "chung", "b1"]);
  });
});

describe("the Ready to ship qua ranh gioi khach", () => {
  const nguon = [dungNguonSanSang("rts:D90001", nhom.get("rts:D90001")!, {
    [TM_XU_LY_A]: [{ fileId: "a1", ten: "1.jpg" }],
  })];

  it("dungNoiDung chep DUNG ba truong moi mon, khong chep gi noi bo", () => {
    const { muc } = dungNoiDung(nguon, [{ ma: "rts:D90001", anh: ["a1"] }]);
    expect(muc).toHaveLength(1);
    expect(muc[0].maMau).toBe("D90001");
    expect(muc[0].sanSang).toEqual([
      { chatLieu: "18KW", size: "4.75", trongLuong: [3.67] },
      { chatLieu: "18KW", size: "5", trongLuong: [3.72] },
    ]);
    expect(Object.keys(muc[0]).sort()).toEqual(
      ["anh", "chatLieu", "loaiSp", "maMau", "mau", "sanSang", "size", "tlVang"],
    );
    const json = JSON.stringify(muc);
    expect(json).not.toContain("900001"); // SKU
    expect(json).not.toContain("DIARI"); // chuoi chi tiet
    expect(json).not.toContain("drive.google.com");
  });

  it("dungMucDeChon mang khoa rts: va danh sach mon", () => {
    const [m] = dungMucDeChon(nguon);
    expect(m.ma).toBe("rts:D90001");
    expect(m.sanSang).toHaveLength(2);
  });

  it("mau tab Catalogue-OL giu dung hinh dang cu — khong co truong sanSang", () => {
    const chinh = anhXaBang(bangMau)[0];
    const { muc } = dungNoiDung([{ d: chinh, anh: [] }], [{ ma: khoaMau(chinh), anh: [] }]);
    expect(muc).toHaveLength(1);
    expect("sanSang" in muc[0]).toBe(false);
    expect("sanSang" in dungMucDeChon([{ d: chinh, anh: [] }])[0]).toBe(false);
  });
});
