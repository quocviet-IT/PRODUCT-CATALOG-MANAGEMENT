import {
  LoiThieuCot,
  chu,
  chuanHoaTieuDe,
  lienKet,
  tachIdThuMuc,
  type OTho,
} from "./catalogue.mapper";

/**
 * Doc tab "Catalogue - OL Ready to ship" (them 02/12/2026). Ham THUAN — test duoc.
 *
 * Tab nay khac tab Catalogue-OL o ba cho, va ca ba la ly do co mapper rieng:
 *  - moi dong la mot MON HANG THAT (mot SKU), nhieu mon co the chung mot ma;
 *  - tieu de cot nam o dong 3 chu khong o dong 2, va sheet hay chen dong tren cung;
 *  - khong co cot trong luong: trong luong nam trong chuoi Chi tiet san pham.
 *
 * Thiet ke: docs/superpowers/specs/2026-12-02-ready-to-ship-design.md
 */

export type DongSanSang = {
  /** So dong 1-based tren sheet. */
  dongSheet: number;
  sku: string | null;
  /** Cot "Ma" — goc cua khoa chon, xem khoaSanSang. */
  ma: string | null;
  /** Chuoi ky thuat noi bo. KHONG BAO GIO duoc toi tay khach. */
  chiTiet: string | null;
  loai: string | null;
  chatLieu: string | null;
  /** Dung nhu o Size — khong lui ve "Size ..." trong chuoi chi tiet. */
  size: string | null;
  oChu: string | null;
  /**
   * Gram, MOI so tach tu chiTiet theo tachTrongLuong, theo thu tu. Cap nhan gop mot dong
   * tren sheet co hai (anh chot 02/12/2026: ghi du, khong tach mon). [] = khong doc duoc.
   */
  trongLuong: number[];
  /** Cot "Link folder/drive luu tru hinh anh/clip": anh THO, chi sale mo tren Drive. */
  urlThuMucTho: string | null;
  /** Cot "Hinh da xu ly": nguon anh DUY NHAT duoc phep toi tay khach. */
  urlThuMuc: string | null;
  idThuMuc: string | null;
  daBan: boolean;
  /** Gan sau boi ganAnhSanSang. undefined = chua gan; null = thu muc khong co anh. */
  anhDaiDien?: string | null;
  soAnh?: number;
};

/** Moi khoa Ready to ship bat dau bang tien to nay. */
export const TIEN_TO_KHOA_SAN_SANG = "rts:";

/**
 * Khoa chon cua mot mon: "rts:" + cot Ma.
 *
 * Mon KHONG co ma thi KHONG co khoa — khong tich duoc, khong vao gio, khong vao
 * catalogue (anh chot 02/12/2026): trang khach lay ma lam tieu de the, thieu ma thi
 * khach thay "— Chua co ma mau —".
 *
 * Tien to tach han khoa hai tab: khoa tab Catalogue-OL la MA MAU hoac "dong-<n>",
 * khong bao gio co dau hai cham — ke ca ma C10086 co mat o ca hai tab.
 */
export function khoaSanSang(d: Pick<DongSanSang, "ma">): string | null {
  return d.ma ? `${TIEN_TO_KHOA_SAN_SANG}${d.ma}` : null;
}

export function laKhoaSanSang(khoa: string): boolean {
  return khoa.startsWith(TIEN_TO_KHOA_SAN_SANG);
}

/**
 * Trong luong: MOI so dung LIEN truoc "gr" hoac "g" (khong phan biet hoa
 * thuong), ngay sau khong phai chu cai; dau cham hay dau phay thap phan.
 * Cap nhan gop mot dong (o Chi tiet hai dong) cho ra hai so, theo thu tu.
 *
 * "3.67gr" -> 3.67; "3.72g" -> 3.72; "54.05GR" -> 54.05; "6.47R" (go thieu chu g)
 * -> null. KHONG doan: khach thay dung con so sheet ghi, hoac khong thay gi. Khong
 * tru phan kim cuong (anh chot 02/12/2026) — khac tinhTlVangSuyRa cua tab chinh.
 */
const TRONG_LUONG = /(\d+(?:[.,]\d+)?)(?:gr|g)(?![a-z])/gi;

export function tachTrongLuong(chiTiet: string | null): number[] {
  if (!chiTiet) return [];
  const ra: number[] = [];
  for (const m of chiTiet.matchAll(TRONG_LUONG)) {
    const so = Number(m[1].replace(",", "."));
    if (Number.isFinite(so)) ra.push(so);
  }
  return ra;
}

type DinhNghiaCot = {
  ten: string;
  batBuoc: boolean;
  nhan: readonly string[];
  /** Khop moi tieu de BAT DAU bang chuoi nay — cho tieu de dai, hay bi sua chu. */
  tienTo?: string;
};

const COT = {
  sku:       { ten: "SKU",               batBuoc: true,  nhan: ["sku"] },
  ma:        { ten: "Mã",                batBuoc: true,  nhan: ["mã"] },
  chiTiet:   { ten: "Chi tiết sản phẩm", batBuoc: true,  nhan: ["chi tiết sản phẩm"] },
  loai:      { ten: "Loại",              batBuoc: true,  nhan: ["loại"] },
  chatLieu:  { ten: "Chất liệu",         batBuoc: true,  nhan: ["chất liệu"] },
  // Bat buoc: mat cot nay la ca tab mat anh ma khong ai hay.
  thuMuc:    { ten: "Hình đã xử lý",     batBuoc: true,  nhan: ["hình đã xử lý"] },
  size:      { ten: "Size",              batBuoc: false, nhan: ["size"] },
  oChu:      { ten: "Ổ chủ",             batBuoc: false, nhan: ["ổ chủ"] },
  thuMucTho: { ten: "Link folder",       batBuoc: false, nhan: [], tienTo: "link folder" },
  // Bat buoc (anh chot 02/12/2026 sau review): mat cot nay thi moi mon thanh "con hang"
  // va mon DA BAN lot vao catalogue gui khach. Doi ten cot thi web tra 422, giu ban cu.
  sold:      { ten: "Sold",              batBuoc: true,  nhan: ["sold"] },
} satisfies Record<string, DinhNghiaCot>;

type TenTruong = keyof typeof COT;

/** Quet tieu de trong 5 dong dau: sheet chen them dong tren cung van doc dung. */
const SO_DONG_TIM_TIEU_DE = 5;

function chuanHoaDong(h: OTho[] | undefined): string[] {
  return (h ?? []).map((o) => chuanHoaTieuDe(o?.formattedValue ?? ""));
}

function khop(t: string, cot: DinhNghiaCot): boolean {
  return cot.nhan.includes(t) || (cot.tienTo !== undefined && t.startsWith(cot.tienTo));
}

export function anhXaBangSanSang(hang: OTho[][]): DongSanSang[] {
  let iTieuDe = -1;
  for (let i = 0; i < Math.min(SO_DONG_TIM_TIEU_DE, hang.length); i++) {
    const td = chuanHoaDong(hang[i]);
    if (td.includes("sku") && td.includes("chi tiết sản phẩm")) {
      iTieuDe = i;
      break;
    }
  }
  // Khong thay dong tieu de: doc nham tab, hay tab bi xoa trang. Bao bang ten hai cot
  // dung de nhan ra dong tieu de — tuyen nhan se tra 422 va giu ban cu.
  if (iTieuDe === -1) throw new LoiThieuCot([COT.sku.ten, COT.chiTiet.ten]);

  const tieuDe = chuanHoaDong(hang[iTieuDe]);
  const viTri = {} as Record<TenTruong, number>;
  const thieu: string[] = [];
  for (const [khoa, dn] of Object.entries(COT) as [TenTruong, DinhNghiaCot][]) {
    const i = tieuDe.findIndex((t) => khop(t, dn));
    viTri[khoa] = i;
    if (i === -1 && dn.batBuoc) thieu.push(dn.ten);
  }
  if (thieu.length > 0) throw new LoiThieuCot(thieu);

  const lay = (h: OTho[], khoa: TenTruong): OTho | undefined =>
    viTri[khoa] === -1 ? undefined : h[viTri[khoa]];

  const ds: DongSanSang[] = [];
  for (let i = iTieuDe + 1; i < hang.length; i++) {
    const h = hang[i] ?? [];
    const sku = chu(lay(h, "sku"));
    const ma = chu(lay(h, "ma"));
    const chiTiet = chu(lay(h, "chiTiet"));
    // Dong trong con dinh dang (vien, mau nen), co khi con ca so STT.
    if (sku === null && ma === null && chiTiet === null) continue;

    const urlThuMuc = lienKet(lay(h, "thuMuc"));
    // "FALSE" la o tich chua tich — neu sheet doi cot Sold sang o tich thi khong duoc
    // bien ca tab thanh "da ban".
    const sold = chu(lay(h, "sold"));
    ds.push({
      dongSheet: i + 1,
      sku,
      ma,
      chiTiet,
      loai: chu(lay(h, "loai")),
      chatLieu: chu(lay(h, "chatLieu")),
      size: chu(lay(h, "size")),
      oChu: chu(lay(h, "oChu")),
      trongLuong: tachTrongLuong(chiTiet),
      urlThuMucTho: lienKet(lay(h, "thuMucTho")),
      urlThuMuc,
      idThuMuc: tachIdThuMuc(urlThuMuc),
      daBan: sold !== null && sold.toUpperCase() !== "FALSE",
    });
  }
  return ds;
}

/**
 * Gan anh dai dien + so anh tu ban do thu muc -> anh. Cung quy tac voi ganAnhDaiDien
 * cua tab chinh (anh DAU TIEN cua thu muc "Hinh da xu ly"); viet rieng vi mon Ready to
 * ship khong co cot HINH va khong co co canh bao.
 */
export function ganAnhSanSang(
  ds: readonly DongSanSang[],
  banDo: Readonly<Record<string, readonly { fileId: string }[]>>,
): DongSanSang[] {
  return ds.map((d) => {
    const anh = d.idThuMuc ? (banDo[d.idThuMuc] ?? []) : [];
    return { ...d, anhDaiDien: anh[0]?.fileId ?? null, soAnh: anh.length };
  });
}
