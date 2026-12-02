/** Mot o cua Sheets API, chi giu bon truong ma man hinh nay can. */
export type OTho = {
  formattedValue?: string;
  userEnteredValue?: { formulaValue?: string; numberValue?: number };
  hyperlink?: string;
  /**
   * "Chip" Drive — thu nguoi dung chen bang @ hoac keo tep tu Drive vao o.
   * Google KHONG dat lien ket cua chip vao truong hyperlink, no nam rieng o
   * day. Bang tinh dung ca hai kieu trong cung mot cot, nen thieu truong nay
   * la mat lien ket cua nhung dong dung chip ma khong bao loi gi.
   */
  chipRuns?: { chip?: { richLinkProperties?: { uri?: string; mimeType?: string } } }[];
};

export type CoBatThuong =
  | "thieu-sku" | "thieu-anh" | "thieu-mo-ta" | "trung" | "tl-vang-lech"
  /** Thu muc anh cot Q da bi bo vao Thung rac — xem thu-muc-da-xoa.ts. */
  | "thu-muc-da-xoa";

/**
 * Mot mon hang co san trong the Ready to ship (02/12/2026). BA truong nay — va chi ba
 * truong nay — duoc phep toi tay khach (anh chot quyet dinh 2 va 4): trong luong dung
 * nhu sheet ghi, size va chat lieu tung mon. SKU, chuoi chi tiet, o chu, lien ket
 * Drive KHONG nam o day. trongLuong la MANG (cap nhan gop mot dong co hai). Catalogue luu
 * truoc 02/12/2026 toi co the con la MOT so hay null — doc qua cacTrongLuong().
 */
export type MonSanSang = { chatLieu: string | null; size: string | null; trongLuong: number[] };

export type DongCatalogue = {
  dongSheet: number;
  sku: string | null;
  maMau: string | null;
  mo: string | null;
  so: string | null;
  /** Cot DONG SP: "Complete", "Trơn". KHAC hoan toan voi dongSheet. */
  dongSp: string | null;
  /** Cot LOAI SP: "NHẪN", "DÂY CHUYỀN", "LẮC"... */
  loaiSp: string | null;
  /** Cot MAU: "Yellow", "White". */
  mau: string | null;
  oChu: string | null;
  chiTiet: string | null;
  chatLieu: string | null;
  loaiXoan: "lab" | "tu-nhien" | null;
  tlVang: number | null;
  size: string | null;
  fileIdAnh: string | null;
  urlThuMuc: string | null;
  /** ID thu muc Drive chua TOAN BO anh cua mau, tach tu urlThuMuc. */
  idThuMuc: string | null;
  /**
   * Anh thu nho tren luoi: anh DAU TIEN trong thu muc cot "Hinh da xu ly".
   * Mapper KHONG dat truong nay — dich vu gan sau khi doc ban do anh (xem
   * anh-dai-dien.ts). undefined = nguon khong co ban do anh; null = da tinh,
   * thu muc khong co anh.
   */
  anhDaiDien?: string | null;
  /**
   * So anh trong thu muc cot "Hinh da xu ly". Mapper KHONG dat truong nay —
   * dich vu gan sau khi doc ban do anh, cung luc voi anhDaiDien.
   *
   * Luon la mot SO khi da gan: thu muc rong, thu muc chua liet ke va dong khong
   * co thu muc deu ra 0. Ba truong hop do khac nhau ve nguyen nhan nhung giong
   * nhau ve thu nguoi xem thay — khong co anh nao.
   */
  soAnh?: number;
  /** Cot "Hinh raw - concept": thu muc anh y tuong, tach hoan toan voi anh mau. */
  urlAnhConcept: string | null;
  /** Cot "Source clip tho": thu muc video quay tho. */
  urlClipTho: string | null;
  /**
   * Cot "Clip da xu ly" (cot R): MOT tep video .mp4 da dung xong, thuong gan
   * bang chip Drive. Giu ca ten hien tren o ("C10068.mp4") — do la thu nguoi
   * dung nhan ra tren bang tinh — lan lien ket de mo clip.
   */
  urlClipDaXuLy: string | null;
  tenClipDaXuLy: string | null;
  /**
   * Hai cot mo ta bang chu cua nguoi ban hang: "Dây mân côi", "Nhẫn band xoàn
   * lab"... Day la NGON NGU NGUOI TA GO khi tim, chu khong phai ma hang — nen
   * chung phai nam trong vung tim kiem.
   */
  moTa1: string | null;
  moTa2: string | null;
  co: CoBatThuong[];
  /**
   * Khoa chon dat san. CHI the Ready to ship co (02/12/2026): khoa "rts:<ma>" khong
   * suy ra duoc tu maMau / dongSheet nhu dong tab Catalogue-OL. Xem khoaMau.
   */
  khoa?: string;
  /** Cac mon cua the Ready to ship, theo thu tu dong tren sheet. */
  sanSang?: MonSanSang[];
};

export class LoiThieuCot extends Error {
  constructor(public readonly cotThieu: string[]) {
    super(`Bảng tính thiếu cột bắt buộc: ${cotThieu.join(", ")}`);
    this.name = "LoiThieuCot";
  }
}

/**
 * Mot o tieu de trong bang that chua ky tu xuong dong ("TL VANG\n (gr)").
 * So khop truc tiep se truot, nen phai chuan hoa truoc khi doi chieu.
 */
export function chuanHoaTieuDe(s: string): string {
  // Chuan NFC truoc: Sheets API co the tra tieu de co dau duoi dang to hop
  // NFD (chu cai + dau rieng). Khong chuan hoa thi so khop chuoi truot ngay
  // ca khi mat ky tu nhin giong het nhau.
  return s.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Moi truong logic nhan nhieu ten tieu de. Tab khac co the bo phan "(gr)",
 * nen liet ke ca hai thay vi cot chet mot chuoi.
 */
const COT = {
  sku:      { ten: "SKU",         batBuoc: true,  nhan: ["sku"] },
  mo:       { ten: "MO",          batBuoc: true,  nhan: ["mo"] },
  chiTiet:  { ten: "Chi tiết SP", batBuoc: true,  nhan: ["chi tiết sp"] },
  maMau:    { ten: "MÃ MẪU",      batBuoc: true,  nhan: ["mã mẫu"] },
  chatLieu: { ten: "CHẤT LIỆU",   batBuoc: true,  nhan: ["chất liệu"] },
  tlVang:   { ten: "TL VÀNG",     batBuoc: true,  nhan: ["tl vàng (gr)", "tl vàng"] },
  hinh:     { ten: "HÌNH",        batBuoc: true,  nhan: ["hình"] },
  size:     { ten: "SIZE",        batBuoc: false, nhan: ["size"] },
  so:       { ten: "SO",          batBuoc: false, nhan: ["so"] },
  oChu:     { ten: "Ổ chủ",       batBuoc: false, nhan: ["ổ chủ"] },
  mau:      { ten: "MÀU",         batBuoc: false, nhan: ["màu"] },
  // Bang tinh doi ten HAI cot nay va TRAO CHO cho nhau (07/09/2026):
  //   gia tri "Complete" truoc o cot LOAI, gio o cot DONG SP
  //   gia tri "NHAN"     truoc o cot DONG, gio o cot LOAI SP
  // Ten moi dung nghia hon nen dat ten truong theo no. Van nhan ten cu de bang
  // chua kip doi van doc duoc.
  dongSp:   { ten: "DÒNG SP",     batBuoc: false, nhan: ["dòng sp", "loại"] },
  loaiSp:   { ten: "LOẠI SP",     batBuoc: false, nhan: ["loại sp", "dòng"] },
  // "FOLDER HINH" da doi ten thanh "Hinh raw - luu mau" (07/09/2026). Nhan ca hai
  // ten: mat cot nay la ca thu vien anh o trang chi tiet chet lang le.
  thuMuc:   { ten: "FOLDER HÌNH", batBuoc: false, nhan: ["hình raw - lưu mẫu", "folder hình"] },
  // Anh da chinh sua, dep hon anh chup tho. Uu tien hon `thuMuc` — xem
  // urlThuMuc ben duoi.
  thuMucDaXuLy: { ten: "Hình đã xử lý", batBuoc: false, nhan: ["hình đã xử lý"] },
  // Hai cot nay bang tinh da co tu lau nhung he thong khong doc — nguoi dung
  // bao "thieu cot so voi sheet" (08/09/2026). Deu la lien ket Drive, deu co
  // the la chip hay hyperlink nhu cot tren.
  anhConcept: { ten: "Hình raw - concept", batBuoc: false, nhan: ["hình raw - concept"] },
  clipTho:    { ten: "Source clip thô",    batBuoc: false, nhan: ["source clip thô", "source clip tho"] },
  // Cot R, clip dung xong cua tung mau (11/09/2026). Chip hay hyperlink deu doc.
  clipDaXuLy: { ten: "Clip đã xử lý",      batBuoc: false, nhan: ["clip đã xử lý", "clip da xu ly"] },
  // Hai cot mo ta. Nguoi dung bao tim "day man coi" khong ra gi (09/09/2026):
  // ca hai cot deu chua bao gio duoc doc vao he thong.
  moTa1:      { ten: "Mô tả 1",            batBuoc: false, nhan: ["mô tả 1"] },
  moTa2:      { ten: "Mô tả 2",            batBuoc: false, nhan: ["mô tả 2"] },
} as const;

type TenTruong = keyof typeof COT;

const DONG_TIEU_DE = 1; // chi so 0-based; dong 1 cua bang la bang tieu de gop o
const HE_SO_CARAT_SANG_GRAM = 0.2;
const NGUONG_LECH_TL_VANG = 0.005; // cot hien thi lam tron hai chu so thap phan

export function tachFileIdAnh(congThuc: string | undefined): string | null {
  if (!congThuc) return null;
  const m = /^=IMAGE\(.*?\/d\/([A-Za-z0-9_-]+)/i.exec(congThuc);
  return m ? m[1] : null;
}

export function tachIdThuMuc(url: string | null): string | null {
  if (!url) return null;
  const m = /\/folders\/([A-Za-z0-9_-]+)/.exec(url);
  return m ? m[1] : null;
}

export function tachSize(chiTiet: string | null): string | null {
  if (!chiTiet) return null;
  const m = /Size:\s*(\S+)/i.exec(chiTiet);
  return m ? m[1] : null;
}

export function tinhTlVangSuyRa(chiTiet: string | null): number | null {
  if (!chiTiet) return null;
  const gr = /([\d.]+)\s*gr\b/i.exec(chiTiet);
  if (!gr) return null;
  const cts = [...chiTiet.matchAll(/([\d.]+)\s*cts\b/gi)].map((m) => Number(m[1]));
  const tongCts = cts.reduce((a, b) => a + b, 0);
  return Number(gr[1]) - HE_SO_CARAT_SANG_GRAM * tongCts;
}

export function chu(o: OTho | undefined): string | null {
  const v = o?.formattedValue?.trim();
  return v ? v : null;
}

/**
 * Lien ket cua mot o, du no duoc tao kieu nao.
 *
 * Cot FOLDER HINH cua bang tinh dung CA HAI kieu: nhung dong cu la lien ket
 * thuong (hyperlink), nhung dong moi la chip Drive (chipRuns). Doc mot kieu
 * thoi thi mot nua so dong mat thu vien anh ma khong co dau hieu gi.
 */
export function lienKet(o: OTho | undefined): string | null {
  if (o?.hyperlink) return o.hyperlink;
  for (const run of o?.chipRuns ?? []) {
    const uri = run.chip?.richLinkProperties?.uri;
    if (uri) return uri;
  }
  return null;
}

export function anhXaBang(hang: OTho[][]): DongCatalogue[] {
  const tieuDe = (hang[DONG_TIEU_DE] ?? []).map((o) => chuanHoaTieuDe(o.formattedValue ?? ""));

  const viTri = {} as Record<TenTruong, number>;
  const thieu: string[] = [];
  for (const [khoa, dinhNghia] of Object.entries(COT) as [TenTruong, typeof COT[TenTruong]][]) {
    const i = tieuDe.findIndex((t) => (dinhNghia.nhan as readonly string[]).includes(t));
    viTri[khoa] = i;
    if (i === -1 && dinhNghia.batBuoc) thieu.push(dinhNghia.ten);
  }
  if (thieu.length > 0) throw new LoiThieuCot(thieu);

  const lay = (h: OTho[], khoa: TenTruong): OTho | undefined =>
    viTri[khoa] === -1 ? undefined : h[viTri[khoa]];

  const ds: DongCatalogue[] = [];
  for (let i = DONG_TIEU_DE + 1; i < hang.length; i++) {
    const h = hang[i] ?? [];
    const sku = chu(lay(h, "sku"));
    const maMau = chu(lay(h, "maMau"));
    const mo = chu(lay(h, "mo"));
    const chiTiet = chu(lay(h, "chiTiet"));
    // CHI cot "Hinh da xu ly" — KHONG lui ve cot "Hinh raw - luu mau" nua.
    //
    // Truoc 11/09/2026 co duong lui: luc chuyen (09/09) cot da xu ly moi co 7/71
    // mau, doi han la 64 mau mat thu vien anh. Nay tab Catalogue-OL da lam lai,
    // 12/12 dong deu co cot da xu ly, va cong ty chot: chi dong bo va chi hien
    // anh DA XU LY. Giu duong lui la de anh raw lot vao catalogue gui khach moi
    // khi mot dong quen dien cot Q — dung thu vua duoc yeu cau bo.
    const urlThuMuc = lienKet(lay(h, "thuMucDaXuLy"));
    const fileIdAnh = tachFileIdAnh(lay(h, "hinh")?.userEnteredValue?.formulaValue);

    // includeGridData=true tra ca dong trong nhung con dinh dang (border,
    // mau nen do da to tu truoc). Bo qua truoc khi gop nhom trung, khong thi
    // moi dong trong bien thanh mot the toan null va con bi gan nham co "trung"
    // vi tat ca cung chia se khoa rong giong nhau.
    if (sku === null && maMau === null && mo === null && chiTiet === null && fileIdAnh === null) {
      continue;
    }

    // formattedValue la chuoi DA HIEN THI theo locale bang tinh (vi du "2,78"
    // o locale Viet). Number("2,78") ra NaN nen phai uu tien userEnteredValue
    // .numberValue — gia tri so goc, khong phu thuoc cach hien thi — va chi
    // lui ve doc chuoi khi khong co (o thuc su rong).
    const oTlVang = lay(h, "tlVang");
    const tlVangSo = oTlVang?.userEnteredValue?.numberValue;
    const tlVangThoc = chu(oTlVang);
    const tlVang = tlVangSo !== undefined ? tlVangSo
      : tlVangThoc === null ? null : Number(tlVangThoc);

    const dong: DongCatalogue = {
      dongSheet: i + 1,
      sku,
      maMau,
      mo,
      so: chu(lay(h, "so")),
      dongSp: chu(lay(h, "dongSp")),
      loaiSp: chu(lay(h, "loaiSp")),
      mau: chu(lay(h, "mau")),
      oChu: chu(lay(h, "oChu")),
      chiTiet,
      chatLieu: chu(lay(h, "chatLieu")),
      urlAnhConcept: lienKet(lay(h, "anhConcept")),
      urlClipTho: lienKet(lay(h, "clipTho")),
      urlClipDaXuLy: lienKet(lay(h, "clipDaXuLy")),
      tenClipDaXuLy: chu(lay(h, "clipDaXuLy")),
      moTa1: chu(lay(h, "moTa1")),
      moTa2: chu(lay(h, "moTa2")),
      loaiXoan: chiTiet === null ? null
        : /^LGDRI/i.test(chiTiet) ? "lab"
        : /^DIARI/i.test(chiTiet) ? "tu-nhien"
        : null,
      tlVang: tlVang !== null && Number.isFinite(tlVang) ? tlVang : null,
      size: chu(lay(h, "size")) ?? tachSize(chiTiet),
      fileIdAnh,
      urlThuMuc,
      idThuMuc: tachIdThuMuc(urlThuMuc),
      co: [],
    };

    if (dong.sku === null) dong.co.push("thieu-sku");
    if (dong.fileIdAnh === null) dong.co.push("thieu-anh");
    if (dong.chiTiet === null) dong.co.push("thieu-mo-ta");

    const suyRa = tinhTlVangSuyRa(chiTiet);
    if (suyRa !== null && dong.tlVang !== null
        && Math.abs(suyRa - dong.tlVang) > NGUONG_LECH_TL_VANG) {
      dong.co.push("tl-vang-lech");
    }

    ds.push(dong);
  }

  // Co "trung" gan cho MOI dong trong nhom, khong phai chi ban sao thu hai:
  // nguoi doc can thay ca hai de biet nen giu dong nao.
  // Khoa trung la cap (MA MAU, MO) theo dung spec. Dung JSON.stringify thay vi
  // noi chuoi bang dau cach: noi chuoi co the khien hai cap gia tri khac nhau
  // tao ra cung mot khoa (vi du maMau="A" + mo="B C" trung voi maMau="A B" +
  // mo="C"), con JSON.stringify giu ranh gioi tung phan tu ro rang.
  const dem = new Map<string, number>();
  const khoaTrung = (d: DongCatalogue) => JSON.stringify([d.maMau, d.mo]);
  for (const d of ds) dem.set(khoaTrung(d), (dem.get(khoaTrung(d)) ?? 0) + 1);
  for (const d of ds) if ((dem.get(khoaTrung(d)) ?? 0) > 1) d.co.push("trung");

  return ds;
}
