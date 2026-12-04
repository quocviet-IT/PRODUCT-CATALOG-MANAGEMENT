import { describe, expect, it } from "vitest";
import type { DongCatalogue } from "@/modules/sheet/catalogue.mapper";
import {
  SO_MUC_TOI_DA,
  docNoiDung,
  dungNoiDung,
  dungMucDeChon,
  chonDongTotNhat,
  khoaMau,
  chuanHoaSlug,
  dungSlug,
  maCuaSlug,
  phanTenCuaSlug,
  slugDoiTen,
  slugHopLe,
  DAI_GIOI_THIEU,
  DAI_GIA_TRI_THONG_SO,
  DAI_NHAN_THONG_SO,
  SO_THONG_SO_THEM,
  locThongSoThem,
  doiCho,
  sapXepMuc,
  tuoiVangCaoNhat,
  tenHienThi,
  cacTrongLuong,
  type NguonMau,
} from "@/modules/catalogue-share/chia-se.model";

function dong(v: Partial<DongCatalogue>): DongCatalogue {
  return {
    dongSheet: 1, maMau: null, sku: null, mo: null, so: null, chiTiet: null,
    chatLieu: null, tlVang: null, size: null, dongSp: null, loaiSp: null,
    mau: null, oChu: null, loaiXoan: null, fileIdAnh: null, idThuMuc: null,
    urlThuMuc: null, co: [], ...v,
  } as DongCatalogue;
}

const A = dong({
  dongSheet: 3, maMau: "D12741", sku: "108632", mo: "25.34648", so: "25.10006",
  chiTiet: "LGDRI: 14KY 7RD/0.326cts", chatLieu: "14K", mau: "Yellow",
  size: "10", tlVang: 2.78, loaiSp: "NHẪN", oChu: "bi mat",
  idThuMuc: "thumuc-a", urlThuMuc: "https://drive.google.com/drive/folders/thumuc-a",
  co: ["thieu-sku"],
});
const B = dong({ dongSheet: 4, maMau: "D11030", chatLieu: "18K", loaiSp: "LẮC" });

const NGUON: NguonMau[] = [
  { d: A, anh: [
    { fileId: "a1", ten: "anh 1.jpg" },
    { fileId: "a2", ten: "anh 2.jpg" },
    { fileId: "a3", ten: "anh 3.jpg" },
  ] },
  { d: B, anh: [{ fileId: "b1", ten: "b.jpg" }] },
];

describe("khoaMau", () => {
  it("dung ma mau khi co", () => {
    expect(khoaMau(A)).toBe("D12741");
  });
  it("lui ve so dong khi khong co ma mau", () => {
    expect(khoaMau(dong({ dongSheet: 9 }))).toBe("dong-9");
  });
});

describe("dungNoiDung", () => {
  it("giu dung nhung anh sale chon, theo THU TU sale xep (gop y 12/09/2026)", () => {
    // Anh dau la anh chinh o Lookbook / Trien lam / Tap chi: thu tu anh la y do cua
    // sale, khong phai thu tu thu muc Drive.
    const kq = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a3", "a1"] }]);
    expect(kq.muc).toHaveLength(1);
    expect(kq.muc[0].anh).toEqual([
      { fileId: "a3", ten: "anh 3.jpg" },
      { fileId: "a1", ten: "anh 1.jpg" },
    ]);
  });

  it("mot anh gui len hai lan chi giu lan dau", () => {
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a2", "a1", "a2"] }]).muc;
    expect(m.anh.map((a) => a.fileId)).toEqual(["a2", "a1"]);
  });

  it("loc fileId la ma van giu thu tu cua phan con lai", () => {
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["bia-dat", "a3", "b1", "a2"] }]).muc;
    expect(m.anh.map((a) => a.fileId)).toEqual(["a3", "a2"]);
  });

  it("giu THU TU sale da chon, khong sap lai theo bang tinh", () => {
    const kq = dungNoiDung(NGUON, [
      { ma: "D11030", anh: ["b1"] },
      { ma: "D12741", anh: ["a1"] },
    ]);
    expect(kq.muc.map((m) => m.maMau)).toEqual(["D11030", "D12741"]);
  });

  it("KHONG mang theo truong noi bo sang catalogue khach xem", () => {
    // Day la ranh gioi rieng tu, khong phai chi tiet trinh bay: mot truong lot
    // qua day la lo ma kho / canh bao chat luong du lieu cho khach hang.
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1"] }]).muc;
    for (const cam of ["sku", "mo", "so", "chiTiet", "co", "idThuMuc", "urlThuMuc", "oChu", "dongSheet"]) {
      expect(m).not.toHaveProperty(cam);
    }
    expect(Object.keys(m).sort()).toEqual(
      ["anh", "chatLieu", "loaiSp", "mau", "maMau", "size", "tlVang"].sort(),
    );
  });

  it("bo fileId khong co trong thu vien cua chinh mau do", () => {
    // Danh sach nay den tu trinh duyet nen khong tin duoc.
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1", "b1", "bia-dat"] }]).muc;
    expect(m.anh.map((a) => a.fileId)).toEqual(["a1"]);
  });

  it("bo lua chon tro toi mau khong ton tai", () => {
    expect(dungNoiDung(NGUON, [{ ma: "KHONG-CO", anh: [] }]).muc).toHaveLength(0);
  });

  it("chon trung mot mau hai lan chi ra mot muc", () => {
    const kq = dungNoiDung(NGUON, [
      { ma: "D12741", anh: ["a1"] },
      { ma: "D12741", anh: ["a2"] },
    ]);
    expect(kq.muc).toHaveLength(1);
    expect(kq.muc[0].anh.map((a) => a.fileId)).toEqual(["a1"]);
  });

  it("mau khong con anh nao van duoc giu — sale co the muon gui rieng thong so", () => {
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: [] }]).muc;
    expect(m.maMau).toBe("D12741");
    expect(m.anh).toEqual([]);
  });

  it("chan tran so muc", () => {
    const nhieu = Array.from({ length: SO_MUC_TOI_DA + 20 }, (_, i) => ({
      d: dong({ dongSheet: i + 1, maMau: `M${i}` }),
      anh: [],
    }));
    const chon = nhieu.map((n) => ({ ma: n.d.maMau!, anh: [] }));
    expect(dungNoiDung(nhieu, chon).muc).toHaveLength(SO_MUC_TOI_DA);
  });
});

describe("docNoiDung", () => {
  it("doc duoc ban ghi dung dinh dang", () => {
    const goc = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1"] }]);
    expect(docNoiDung(JSON.parse(JSON.stringify(goc)))).toEqual(goc);
  });
  it("tra null cho ban ghi hong, khong nem loi", () => {
    // Trang khach dang mo khong duoc sap vi mot ban ghi la.
    for (const xau of [null, undefined, 42, "x", {}, { phienBan: 2, muc: [] }, { phienBan: 1 }]) {
      expect(docNoiDung(xau)).toBeNull();
    }
  });
});

describe("tenHienThi", () => {
  it("dung ten sale dat khi co", () => {
    expect(tenHienThi("Chị Lan — nhẫn cưới", 7)).toBe("Chị Lan — nhẫn cưới");
  });
  it("bo trong thi goi theo so thu tu", () => {
    // Truoc day cho nay tra ve "Catalogue <ngay>", va hai catalogue tao cung
    // ngay mang y het mot ten. So thu tu thi khong bao gio trung.
    expect(tenHienThi("", 12)).toBe("Catalogue #12");
  });
  it("chuoi chi co khoang trang cung tinh la bo trong", () => {
    expect(tenHienThi("   ", 3)).toBe("Catalogue #3");
  });
  it("cat khoang trang thua o hai dau ten that", () => {
    expect(tenHienThi("  Anh Minh  ", 3)).toBe("Anh Minh");
  });
});

describe("chuanHoaSlug", () => {
  it("bo dau tieng Viet va ha chu thuong", () => {
    expect(chuanHoaSlug("Chị Lan — nhẫn cưới 18K")).toBe("chi-lan-nhan-cuoi-18k");
  });
  it("gop moi cum ky tu la thanh mot dau gach", () => {
    expect(chuanHoaSlug("A///B   C__D")).toBe("a-b-c-d");
  });
  it("khong de lai dau gach o hai dau", () => {
    expect(chuanHoaSlug("  --- Xin chao --- ")).toBe("xin-chao");
  });
  it("ten toan ky tu la thi tra ve rong", () => {
    expect(chuanHoaSlug("★★★")).toBe("");
    expect(chuanHoaSlug("   ")).toBe("");
  });
  it("cat bot ten qua dai ma khong de dau gach thua o cuoi", () => {
    const dai = chuanHoaSlug("a".repeat(50) + " " + "b".repeat(50));
    expect(dai.length).toBeLessThanOrEqual(60);
    expect(dai.endsWith("-")).toBe(false);
  });
});

describe("dungSlug", () => {
  it("ghep ten doc duoc voi duoi ngau nhien", () => {
    expect(dungSlug("Chị Lan — nhẫn cưới 18K", 16, "k3m9x2p4"))
      .toBe("chi-lan-nhan-cuoi-18k-k3m9x2p4");
  });
  it("khong dat ten thi goi theo so, trung voi ten hien tren trang", () => {
    expect(dungSlug("", 16, "k3m9x2p4")).toBe("catalogue-16-k3m9x2p4");
    expect(tenHienThi("", 16)).toBe("Catalogue #16");
  });
  it("ten toan ky tu la cung lui ve so, khong ra duong dan bat dau bang dau gach", () => {
    expect(dungSlug("★★★", 7, "aaaaaaaa")).toBe("catalogue-7-aaaaaaaa");
  });
  it("duong dan LUON con duoi ngau nhien — day la thu chan nguoi la mo nham", () => {
    // Neu bo duoi nay thi ai cung do duoc catalogue cua khach khac bang cach
    // doan ten. Duong dan phai co it nhat mot doan sau cung khong doan duoc.
    for (const ten of ["Chị Lan", "", "★"]) {
      expect(dungSlug(ten, 1, "zzzzzzzz").endsWith("-zzzzzzzz")).toBe(true);
    }
  });
});

describe("doi ten link (11/09/2026)", () => {
  // Sale muon doi "catalogue-65-abvbyxr2" thanh ten doc duoc sau khi da tao. Ma
  // cuoi la dinh danh that: doi ten chi doi phan ten, link cu tim lai bang ma.
  it("ma la cum sau dau gach cuoi, phan ten la phan truoc", () => {
    expect(maCuaSlug("chi-lan-nhan-cuoi-18k-k3m9x2p4")).toBe("k3m9x2p4");
    expect(phanTenCuaSlug("chi-lan-nhan-cuoi-18k-k3m9x2p4")).toBe("chi-lan-nhan-cuoi-18k");
  });

  it("slug doi cu khong co dau gach: ca chuoi la ma, phan ten rong", () => {
    // 18/42 catalogue that dang dung dang nay (12 ky tu lien).
    expect(maCuaSlug("zxhpnhyrtpu3")).toBe("zxhpnhyrtpu3");
    expect(phanTenCuaSlug("zxhpnhyrtpu3")).toBe("");
  });

  it("doi ten giu nguyen ma va bo dau tieng Viet", () => {
    expect(slugDoiTen("catalogue-65-abvbyxr2", "Dây chuyền khoen lật"))
      .toBe("day-chuyen-khoen-lat-abvbyxr2");
  });

  it("chu Đ viet hoa cung thanh d", () => {
    expect(slugDoiTen("x-abcdefgh", "ĐÔI BÔNG TAI")).toBe("doi-bong-tai-abcdefgh");
  });

  it("doi ten slug doi cu: ten dung truoc, van tim lai duoc bang ma cu", () => {
    const moi = slugDoiTen("zxhpnhyrtpu3", "Nhẫn cưới");
    expect(moi).toBe("nhan-cuoi-zxhpnhyrtpu3");
    expect(maCuaSlug(moi!)).toBe("zxhpnhyrtpu3");
  });

  it("doi ten nhieu lan ma van giu nguyen", () => {
    const lan1 = slugDoiTen("catalogue-65-abvbyxr2", "Dây chuyền")!;
    const lan2 = slugDoiTen(lan1, "Nhẫn cưới — chị Lan")!;
    expect(lan2).toBe("nhan-cuoi-chi-lan-abvbyxr2");
    expect(maCuaSlug(lan2)).toBe("abvbyxr2");
  });

  it("ten khong con chu hay so thi khong doi — khong bia ten thay sale", () => {
    expect(slugDoiTen("catalogue-65-abvbyxr2", "★★★")).toBeNull();
    expect(slugDoiTen("catalogue-65-abvbyxr2", "   ")).toBeNull();
  });

  it("ten dai van giu duong dan trong tran 80 ky tu cua trang khach", () => {
    // Trang /catalogue/[slug] tu choi duong dan dai hon 80 (DAI_SLUG_TOI_DA).
    const moi = slugDoiTen("zxhpnhyrtpu3", "Dây chuyền ".repeat(20))!;
    expect(moi.length).toBeLessThanOrEqual(80);
    expect(moi.endsWith("-zxhpnhyrtpu3")).toBe(true);
  });
});

describe("gioi thieu tung mau (gop y 11/09/2026)", () => {
  it("giu loi gioi thieu da cat khoang trang va cat do dai", () => {
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1"], gioiThieu: "  Dây đan tay  " }]).muc;
    expect(m.gioiThieu).toBe("Dây đan tay");
    const [dai] = dungNoiDung(NGUON, [{ ma: "D12741", anh: [], gioiThieu: "x".repeat(1000) }]).muc;
    expect(dai.gioiThieu).toHaveLength(DAI_GIOI_THIEU);
  });

  it("khong go gi thi KHONG co truong — hinh dang muc y nhu cu", () => {
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1"], gioiThieu: "   " }]).muc;
    expect(m).not.toHaveProperty("gioiThieu");
  });

  it("co gioi thieu thi ranh gioi rieng tu chi them dung truong do", () => {
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1"], gioiThieu: "Quà tặng" }]).muc;
    expect(Object.keys(m).sort()).toEqual(
      ["anh", "chatLieu", "gioiThieu", "loaiSp", "mau", "maMau", "size", "tlVang"].sort(),
    );
  });
});

describe("thong so sale tu dien (gop y kd01 18/09/2026)", () => {
  const dong = (nhan: string, giaTri: string) => ({ nhan, giaTri });

  it("cat khoang trang va cat do dai, giu dung thu tu sale go", () => {
    expect(locThongSoThem([dong("  Đá chính  ", "  Kim cương 5 ly  ")])).toEqual([
      { nhan: "Đá chính", giaTri: "Kim cương 5 ly" },
    ]);
    const [d] = locThongSoThem([dong("n".repeat(100), "v".repeat(300))]);
    expect(d.nhan).toHaveLength(DAI_NHAN_THONG_SO);
    expect(d.giaTri).toHaveLength(DAI_GIA_TRI_THONG_SO);
  });

  it("bỏ dòng thiếu một vế — một dòng thông số phải có cả nhãn lẫn giá trị", () => {
    expect(locThongSoThem([dong("Đá chính", "   "), dong("  ", "Kim cương"), dong("", "")])).toEqual([]);
  });

  it("chỉ nhận tối đa ba dòng", () => {
    const nhieu = Array.from({ length: 9 }, (_, i) => dong(`N${i}`, `V${i}`));
    expect(locThongSoThem(nhieu)).toHaveLength(SO_THONG_SO_THEM);
    expect(locThongSoThem(nhieu)[0]).toEqual({ nhan: "N0", giaTri: "V0" });
  });

  it("không gõ gì thì KHÔNG có trường — hình dạng mục y như cũ", () => {
    const [m] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1"], thongSoThem: [dong("  ", " ")] }]).muc;
    expect(m).not.toHaveProperty("thongSoThem");
    const [k] = dungNoiDung(NGUON, [{ ma: "D12741", anh: ["a1"] }]).muc;
    expect(k).not.toHaveProperty("thongSoThem");
  });

  it("có gõ thì ranh giới riêng tư chỉ thêm đúng trường đó", () => {
    const [m] = dungNoiDung(NGUON, [
      { ma: "D12741", anh: ["a1"], thongSoThem: [dong("Đá chính", "Kim cương")] },
    ]).muc;
    expect(m.thongSoThem).toEqual([{ nhan: "Đá chính", giaTri: "Kim cương" }]);
    expect(Object.keys(m).sort()).toEqual(
      ["anh", "chatLieu", "loaiSp", "mau", "maMau", "size", "thongSoThem", "tlVang"].sort(),
    );
  });
});

describe("sap xep nhanh va doi cho (gop y 11/09/2026)", () => {
  const m = (ma: string, loaiSp: string | null, chatLieu: string | null) => ({ ma, loaiSp, chatLieu });
  const ds = [
    m("A", "NHẪN", "14K"),
    m("B", "DÂY CHUYỀN", "18K, 14K"),
    m("C", null, null),
    m("D", "BÔNG TAI", "24K"),
    m("E", "DÂY CHUYỀN", "10K"),
  ];
  const ma = (x: { ma: string }[]) => x.map((y) => y.ma);

  it("loai san pham A→Z theo tieng Viet; cung loai giu thu tu; khong co loai xep cuoi", () => {
    expect(ma(sapXepMuc(ds, "loai-sp", []))).toEqual(["D", "B", "E", "A", "C"]);
  });

  it("loai vang cao → thap theo tuoi cao nhat; khong ghi tuoi vang xep cuoi", () => {
    expect(ma(sapXepMuc(ds, "loai-vang", []))).toEqual(["D", "B", "A", "E", "C"]);
  });

  it("thu tu luc tich chon: tro ve dung danh sach goc sau khi da sap", () => {
    const daSap = sapXepMuc(ds, "loai-sp", []);
    expect(ma(sapXepMuc(daSap, "da-chon", ["A", "B", "C", "D", "E"]))).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("khong sua danh sach dau vao", () => {
    const truoc = ma(ds);
    sapXepMuc(ds, "loai-vang", []);
    expect(ma(ds)).toEqual(truoc);
  });

  it("tuoi vang cao nhat trong cot Chat lieu", () => {
    expect(tuoiVangCaoNhat("18K, 14K")).toBe(18);
    expect(tuoiVangCaoNhat("14k")).toBe(14);
    expect(tuoiVangCaoNhat("Bạc 925")).toBeNull();
    expect(tuoiVangCaoNhat(null)).toBeNull();
  });

  it("doi cho: chuyen mot mau toi vi tri moi; ngoai bien hay trung vi tri thi giu nguyen", () => {
    expect(doiCho(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(doiCho(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    const goc = ["a", "b"];
    expect(doiCho(goc, 0, 5)).toBe(goc);
    expect(doiCho(goc, 1, 1)).toBe(goc);
  });
});

describe("nhieu dong cung mot ma mau", () => {
  const dong = (v: Partial<DongCatalogue>): DongCatalogue => ({
    dongSheet: 1, sku: null, maMau: "C10045", mo: null, so: null, dongSp: null,
    loaiSp: null, mau: null, oChu: null, chiTiet: null, chatLieu: null,
    loaiXoan: null, tlVang: null, size: null, fileIdAnh: null, urlThuMuc: null,
    idThuMuc: null, urlAnhConcept: null, urlClipTho: null, urlClipDaXuLy: null,
    tenClipDaXuLy: null, moTa1: null, moTa2: null, co: [], ...v,
  });
  const anh = (n: number) =>
    Array.from({ length: n }, (_, i) => ({ fileId: `f${i}`, ten: `${i}.jpg` }));

  it("chon dong CO ANH, khong phai dong cuoi", () => {
    // Truoc day ca hai cho deu dung new Map(...) — Map giu cai CUOI. Mau C10045
    // co dong 69 voi 4 anh va dong 615 voi thu muc rong, nen sale tich chon roi
    // mo ra thay "Mau nay chua co anh nao" trong khi anh van nam day.
    const nguon = [
      { d: dong({ dongSheet: 69 }), anh: anh(4) },
      { d: dong({ dongSheet: 615, tlVang: 21.67 }), anh: [] },
    ];
    const kq = dungMucDeChon(nguon);
    expect(kq).toHaveLength(1);
    expect(kq[0].anh).toHaveLength(4);
  });

  it("cung so anh thi chon dong khai bao day du hon", () => {
    const nguon = [
      { d: dong({ dongSheet: 5 }), anh: anh(2) },
      { d: dong({ dongSheet: 9, sku: "1", chatLieu: "18K", tlVang: 3, size: "6" }), anh: anh(2) },
    ];
    expect(dungMucDeChon(nguon)[0].chatLieu).toBe("18K");
  });

  it("bang nhau het thi lay dong DAU — ket qua phai on dinh", () => {
    const nguon = [
      { d: dong({ dongSheet: 40 }), anh: anh(1) },
      { d: dong({ dongSheet: 12 }), anh: anh(1) },
    ];
    expect(dungMucDeChon(nguon)[0].ma).toBe("C10045");
    expect(chonDongTotNhat(nguon)[0].d.dongSheet).toBe(12);
  });

  it("ma mau khac nhau thi giu nguyen tat ca", () => {
    const nguon = [
      { d: dong({ dongSheet: 1, maMau: "A" }), anh: [] },
      { d: dong({ dongSheet: 2, maMau: "B" }), anh: [] },
    ];
    expect(dungMucDeChon(nguon)).toHaveLength(2);
  });

  it("noi dung gui khach dung DUNG dong ma man hinh chon da hien", () => {
    // Hai cho lech nhau la sale xem truoc thay anh, khach mo link ra thay trong.
    const nguon = [
      { d: dong({ dongSheet: 69 }), anh: anh(4) },
      { d: dong({ dongSheet: 615 }), anh: [] },
    ];
    const hien = dungMucDeChon(nguon)[0];
    const noiDung = dungNoiDung(nguon, [{ ma: "C10045", anh: hien.anh.map((a) => a.fileId) }]);
    expect(noiDung.muc[0].anh).toHaveLength(4);
  });
});

describe("cacTrongLuong — doc trong luong ca kieu cu", () => {
  it("mang so giu nguyen; mot so thanh mang; con lai la rong", () => {
    expect(cacTrongLuong([3.67, 5.25])).toEqual([3.67, 5.25]);
    expect(cacTrongLuong(3.67)).toEqual([3.67]);
    expect(cacTrongLuong(null)).toEqual([]);
    expect(cacTrongLuong(undefined)).toEqual([]);
    expect(cacTrongLuong(["x", Number.NaN, 2])).toEqual([2]);
  });
});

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
