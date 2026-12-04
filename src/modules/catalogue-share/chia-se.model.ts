import { boDau } from "@/lib/vietnamese";
import type { DongCatalogue, MonSanSang } from "@/modules/sheet/catalogue.mapper";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";

/**
 * Kieu du lieu cua mot catalogue gui khach, va ham thuan dung no.
 *
 * KHONG cham co so du lieu, khong cham mang. Nho vay moi quy tac "khach duoc
 * thay gi" deu kiem tra duoc bang test thay vi phai mo trinh duyet.
 */

export type AnhTrongCatalogue = { fileId: string; ten: string };

/**
 * Mot muc trong catalogue khach xem.
 *
 * Danh sach truong nay la RANH GIOI RIENG TU, khong phai tien tay chep tu
 * DongCatalogue. Nhung thu CO TINH bi bo lai: sku, mo, so (ma kho noi bo),
 * chiTiet (chuoi ky thuat kieu "DIARI: 18KW 11RD/0.637cts"), co (canh bao
 * chat luong du lieu), idThuMuc va urlThuMuc (loi vao Drive cong ty).
 * Them truong vao day la mot quyet dinh ve rieng tu, khong phai viec go them
 * mot dong cho tien.
 */
export type MucCatalogue = {
  maMau: string | null;
  loaiSp: string | null;
  chatLieu: string | null;
  mau: string | null;
  size: string | null;
  tlVang: number | null;
  anh: AnhTrongCatalogue[];
  /**
   * Loi gioi thieu SALE tu viet cho khach (gop y 11/09/2026). Khong phai du lieu
   * noi bo nao chep sang, nen duoc phep o ranh gioi nay. Chi co khi sale co go —
   * catalogue cu va mau khong ai viet gi thi khong co truong nay.
   */
  gioiThieu?: string;
  /**
   * Thong so SALE tu go them cho mau nay (gop y kd01 18/09/2026: "them mot o de sale tu
   * dien thong so san pham cho khach"). Bang tinh khong co moi thu — da chinh, khac ten,
   * han bao hanh — nen sale phai go duoc tay. Nhu gioiThieu: do sale viet chu khong phai
   * du lieu noi bo chep sang, va chi co khi ho co go.
   */
  thongSoThem?: ThongSoThem[];
  /**
   * Co truong nay = the hang CO SAN (tab Ready to ship, 02/12/2026): khach thay "Co
   * san" va tung mon. Moi mon chi ba truong cua MonSanSang — quyet dinh rieng tu da
   * chot, khong phai du lieu noi bo chep sang. Catalogue cu khong co truong nay.
   */
  sanSang?: MonSanSang[];
};

/** Mot dong thong so sale go tay: nhan trai, gia tri phai — hien nhu cac thong so khac. */
export type ThongSoThem = { nhan: string; giaTri: string };

/**
 * Gioi han cua thong so tu dien. Ba dong: du cho vai chi tiet quan trong, khong bien
 * khung thong so thanh mot bai viet (da co gioiThieu cho viec do). Nhan ngan vi no dung
 * canh "CHAT LIEU", "TL VANG (G)"; gia tri dai hon mot chut cho "Kim cuong 5 ly, 3 vien".
 */
export const SO_THONG_SO_THEM = 3;
export const DAI_NHAN_THONG_SO = 24;
export const DAI_GIA_TRI_THONG_SO = 80;

/**
 * Cat va loc thong so tu dien — MOT noi quyet dinh hinh dang, dung chung cho may chu
 * (dungNoiDung) va ban Xem truoc. Hai noi thi chung se lech nhau, va luc do xem truoc
 * noi doi voi sale.
 *
 * Bo dong thieu mot ve: mot dong thong so khong co nhan thi khach doc ra mot gia tri
 * tro troi, con nhan khong co gia tri la mot nhan rong.
 */
export function locThongSoThem(
  ds: readonly Partial<ThongSoThem>[] | undefined,
): ThongSoThem[] {
  return (ds ?? [])
    .map((x) => ({
      nhan: (x?.nhan ?? "").trim().slice(0, DAI_NHAN_THONG_SO),
      giaTri: (x?.giaTri ?? "").trim().slice(0, DAI_GIA_TRI_THONG_SO),
    }))
    .filter((x) => x.nhan !== "" && x.giaTri !== "")
    .slice(0, SO_THONG_SO_THEM);
}

/**
 * phienBan de sau nay doi hinh dang van doc duoc catalogue cu. Catalogue da
 * gui cho khach thi khong sua duoc nua — no nam trong tin nhan Zalo cua ho —
 * nen bat buoc phai doc duoc mai ve sau.
 */
export type NoiDungCatalogue = { phienBan: 1; muc: MucCatalogue[] };

/** Mot lua chon cua sale: mot mau, kem nhung anh ho giu lai va loi gioi thieu neu co. */
export type LuaChon = {
  ma: string;
  anh: string[];
  gioiThieu?: string;
  thongSoThem?: Partial<ThongSoThem>[];
};

/** Nguon de dung anh chup: dong bang tinh + thu vien anh cua no. */
export type NguonMau = { d: DongCatalogue; anh: AnhTrongThuMuc[] };

/**
 * Khoa dinh danh mot mau xuyen suot phien lam viec cua sale.
 *
 * Dung MA MAU chu khong dung so dong: bang tinh bi chen/xoa dong thuong xuyen,
 * chi can mot dong moi o giua la moi so dong ben duoi lech het, va gio hang
 * cua sale tro sang nhung mau khac ma khong bao gi.
 *
 * Dong khong co ma mau moi phai lui ve so dong — chap nhan duoc vi do la dong
 * du lieu chua hoan chinh, va no cung khong ton tai lau.
 */
export function khoaMau(d: DongCatalogue): string {
  // The Ready to ship mang khoa dat san "rts:<ma>" — xem khoaSanSang.
  return d.khoa ?? d.maMau ?? `dong-${d.dongSheet}`;
}

/**
 * Chep tung mon qua DUNG ba truong duoc phep — khong spread: DongCatalogue la du lieu
 * noi bo, mot truong them vao do sau nay khong duoc tu lot qua ranh gioi khach.
 */
/**
 * Trong luong cua mot mon Ready to ship, DOC tu du lieu catalogue. Catalogue luu truoc
 * 02/12/2026 toi giu MOT so (hay null); tu do la mang. Doc ca hai, bo gia tri rac.
 */
export function cacTrongLuong(v: unknown): number[] {
  if (Array.isArray(v)) return v.filter((x): x is number => typeof x === "number" && Number.isFinite(x));
  return typeof v === "number" && Number.isFinite(v) ? [v] : [];
}

function chepMon(ds: readonly MonSanSang[]): MonSanSang[] {
  return ds.map((m) => ({ chatLieu: m.chatLieu, size: m.size, trongLuong: cacTrongLuong(m.trongLuong) }));
}

export const SO_MUC_TOI_DA = 100;

/**
 * Dung noi dung catalogue tu lua chon cua sale.
 *
 * Giu THU TU sale da chon, khong sap xep lai: ho xep mau theo y do khi tu van.
 *
 * Loc anh theo thu vien that su cua mau. Danh sach fileId den tu trinh duyet
 * nen khong tin duoc — khong loc thi mot yeu cau nguy tao co the nhet fileId
 * bat ky vao anh chup, bien catalogue thanh cho tro toi tep la.
 */
export function dungNoiDung(nguon: NguonMau[], chon: LuaChon[]): NoiDungCatalogue {
  // Cung mot phep chon dong voi man hinh chon (chonDongTotNhat): sale xem
  // truoc thay gi thi khach phai thay dung the.
  const theoKhoa = new Map(chonDongTotNhat(nguon).map((n) => [khoaMau(n.d), n]));
  const muc: MucCatalogue[] = [];
  const daCo = new Set<string>();

  for (const c of chon) {
    if (muc.length >= SO_MUC_TOI_DA) break;
    // Chon trung mot mau hai lan thi chi lay lan dau — khach khong can thay
    // cung mot chiec nhan hai lan.
    if (daCo.has(c.ma)) continue;
    const n = theoKhoa.get(c.ma);
    if (!n) continue;
    daCo.add(c.ma);

    // Anh theo THU TU sale xep (gop y 12/09/2026), khong theo thu muc Drive: anh dau la
    // anh chinh o Lookbook / Trien lam / Tap chi. Van chi nhan fileId co trong thu vien
    // that cua chinh mau nay, va moi anh mot lan.
    const thuVien = new Map(n.anh.map((a) => [a.fileId, a]));
    const daLay = new Set<string>();
    const anh: AnhTrongCatalogue[] = [];
    for (const id of c.anh) {
      const a = thuVien.get(id);
      if (!a || daLay.has(id)) continue;
      daLay.add(id);
      anh.push({ fileId: a.fileId, ten: a.ten });
    }
    // Loi gioi thieu: cat khoang trang va do dai O DAY, khong tin trinh duyet. Rong
    // thi khong ghi truong — mau khong ai viet gi giu dung hinh dang cu.
    const gioiThieu = (c.gioiThieu ?? "").trim().slice(0, DAI_GIOI_THIEU);
    const thongSoThem = locThongSoThem(c.thongSoThem);
    muc.push({
      maMau: n.d.maMau,
      loaiSp: n.d.loaiSp,
      chatLieu: n.d.chatLieu,
      mau: n.d.mau,
      size: n.d.size,
      tlVang: n.d.tlVang,
      anh,
      ...(gioiThieu ? { gioiThieu } : {}),
      ...(thongSoThem.length > 0 ? { thongSoThem } : {}),
      ...(n.d.sanSang ? { sanSang: chepMon(n.d.sanSang) } : {}),
    });
  }

  return { phienBan: 1, muc };
}

/** Loi gioi thieu mot mau: vai cau cho khach, khong phai mot bai viet. */
export const DAI_GIOI_THIEU = 300;

/**
 * Cach "Sap xep nhanh" o khung Thu tu trinh bay. "da-chon" = thu tu luc tich chon.
 * Anh chot 12/09/2026: chi loai san pham va loai vang.
 */
export const CACH_SAP_NHANH = ["da-chon", "loai-sp", "loai-vang"] as const;
export type CachSapNhanh = (typeof CACH_SAP_NHANH)[number];

/** Tuoi vang cao nhat ghi trong cot Chat lieu ("18K, 14K" -> 18). Khong ghi tuoi -> null. */
export function tuoiVangCaoNhat(chatLieu: string | null): number | null {
  if (!chatLieu) return null;
  const so = [...chatLieu.matchAll(/(\d{1,2})\s*K/gi)].map((x) => Number(x[1]));
  return so.length > 0 ? Math.max(...so) : null;
}

/**
 * Sap lai danh sach mau MOT LAN theo tieu chi — sau do sale van keo chinh tay.
 *
 * On dinh (Array.sort on dinh tu ES2019): hai mau bang nhau giu thu tu dang co.
 * Tra ve mang MOI, khong sua mang dau vao (do la state cua React).
 */
export function sapXepMuc<T extends { ma: string; loaiSp: string | null; chatLieu: string | null }>(
  ds: T[],
  cach: CachSapNhanh,
  thuTuGoc: string[],
): T[] {
  const ra = [...ds];
  if (cach === "da-chon") {
    const goc = new Map(thuTuGoc.map((ma, i) => [ma, i]));
    const viTri = (x: T) => goc.get(x.ma) ?? Number.MAX_SAFE_INTEGER;
    return ra.sort((a, b) => viTri(a) - viTri(b));
  }
  if (cach === "loai-sp") {
    return ra.sort((a, b) => {
      if (a.loaiSp === b.loaiSp) return 0;
      if (a.loaiSp === null) return 1;
      if (b.loaiSp === null) return -1;
      return a.loaiSp.localeCompare(b.loaiSp, "vi", { sensitivity: "base" });
    });
  }
  const tuoi = (x: T) => tuoiVangCaoNhat(x.chatLieu) ?? -1;
  return ra.sort((a, b) => tuoi(b) - tuoi(a));
}

/**
 * Chuyen phan tu o vi tri `tu` toi vi tri `den`. Vi tri ngoai bien hay trung nhau thi
 * tra LAI CHINH mang cu — nguoi goi so sanh === de biet co gi doi khong.
 */
export function doiCho<T>(ds: T[], tu: number, den: number): T[] {
  if (tu === den || tu < 0 || den < 0 || tu >= ds.length || den >= ds.length) return ds;
  const ra = [...ds];
  const [x] = ra.splice(tu, 1);
  ra.splice(den, 0, x);
  return ra;
}

/**
 * Ten hien cho nguoi doc.
 *
 * Sale duoc quyen khong dat ten — luc tu van gap gap, go them mot cai ten la
 * mot buoc thua. Khi do he thong goi no bang SO THU TU do co so du lieu cap.
 *
 * Truoc day ten mac dinh la "Catalogue <ngay>", va hai catalogue tao cung mot
 * ngay mang y het mot cai ten: mo danh sach ra khong biet cai nao la cai nao.
 * So thu tu thi khong bao gio trung, ke ca khi hai nguoi bam cung mot luc.
 */
export function tenHienThi(ten: string, so: number): string {
  const t = ten.trim();
  return t === "" ? `Catalogue #${so}` : t;
}

/** Do dai toi da cua PHAN TEN trong duong dan. Du de doc, khong lam dai link. */
export const DAI_PHAN_TEN = 60;

/**
 * Doi mot cau tieng Viet thanh phan duong dan doc duoc: bo dau, chu thuong,
 * moi cum ky tu khong phai chu-so thanh mot dau gach.
 *
 * Tra ve chuoi RONG khi khong con gi (ten toan ky tu la, hay toan emoji) —
 * nguoi goi phai tu lo truong hop do.
 */
export function chuanHoaSlug(s: string): string {
  return boDau(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, DAI_PHAN_TEN)
    // Cat theo do dai co the de lai mot dau gach o cuoi.
    .replace(/-+$/g, "");
}

/**
 * Duong dan cua mot catalogue: <phan doc duoc>-<duoi ngau nhien>.
 *
 * Vi sao van phai co duoi ngau nhien du da co phan doc duoc: link nay gui rieng
 * cho MOT khach. Neu duong dan doan duoc (vi du chi la so thu tu, hay dung ten
 * khach khong kem gi) thi mot nguoi co the mo catalogue cua nguoi khac chi bang
 * cach sua thanh dia chi.
 *
 * Catalogue khong dat ten thi goi theo so — trung voi cach no hien tren trang.
 */
export function dungSlug(ten: string, so: number, duoi: string): string {
  const phanTen = chuanHoaSlug(ten) || `catalogue-${so}`;
  return `${phanTen}-${duoi}`;
}

/**
 * Ma khong doan duoc cua mot duong dan: cum ky tu sau dau gach CUOI CUNG.
 *
 * Day moi la phan DINH DANH cua catalogue — phan ten dung truoc chi de doc. Nho
 * vay sale doi ten link duoc ma link cu da gui khach van tim ra dung catalogue:
 * hai duong dan cung ma la cung mot catalogue.
 *
 * Slug doi cu ("zxhpnhyrtpu3", 12 ky tu lien, khong dau gach): ca chuoi la ma.
 */
export function maCuaSlug(slug: string): string {
  const i = slug.lastIndexOf("-");
  return i === -1 ? slug : slug.slice(i + 1);
}

/**
 * Dang duong dan hop le: cac cum chu-so noi bang dau gach.
 *
 * Chan o day de mot duong dan bay khong di toi tan cau lenh SQL. Nhan CA HAI
 * doi: slug cu (12 ky tu lien, vi du "zxhpnhyrtpu3") va slug moi
 * ("chi-lan-nhan-cuoi-k3m9x2p4") — link cu da nam trong may khach hang tuan,
 * khong bao gio duoc phep hong.
 *
 * Khong the trung "tao": moi slug moi deu ket thuc bang "-<8 ky tu>", va
 * Next.js uu tien doan tinh /catalogue/tao hon doan dong nay.
 *
 * Trang khach va tuyen anh gui kem dung CHUNG ham nay (chuyen tu page.tsx 04/12/2026).
 */
const DANG_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DAI_SLUG_TOI_DA = 80;

export function slugHopLe(s: string): boolean {
  return s.length <= DAI_SLUG_TOI_DA && DANG_SLUG.test(s);
}

/** Phan ten doc duoc cua duong dan, de dien san vao o doi ten. Slug doi cu: rong. */
export function phanTenCuaSlug(slug: string): string {
  const i = slug.lastIndexOf("-");
  return i === -1 ? "" : slug.slice(0, i);
}

/**
 * Ma ngan nhat duoc dem di tim catalogue. Ma that dai 8 (slug moi) hoac 12 (slug
 * doi cu); chan duoi 8 de mot duong dan go bay kieu "abc-x" khong thanh mot lan do
 * tren ca bang.
 */
export const DAI_MA_TOI_THIEU = 8;

/**
 * Duong dan moi khi sale doi ten link: ten moi + GIU NGUYEN ma cu.
 *
 * null khi ten moi khong con chu hay so nao sau khi bo dau (toan ky tu la, toan
 * emoji) — khong tu bia mot ten thay sale.
 */
export function slugDoiTen(slugCu: string, tenLink: string): string | null {
  const phanTen = chuanHoaSlug(tenLink);
  return phanTen ? `${phanTen}-${maCuaSlug(slugCu)}` : null;
}

/** Mot muc tren man hinh tao catalogue: nhu muc khach xem, kem TOAN BO thu vien. */
export type MucDeChon = MucCatalogue & { ma: string };

/**
 * Nhieu dong bang tinh CUNG mot ma mau thi chon lay MOT dong.
 *
 * VI SAO CO TINH HUONG NAY: khoa chon la ma mau (xem khoaMau), nhung bang tinh
 * co 202/1.591 ma mau trai tren nhieu dong — cung mot mau, khac trong luong hay
 * khac size. Man hinh chon va trang khach deu hien MOT the cho moi ma.
 *
 * VI SAO PHAI CHON CO CHU DICH: truoc day hai cho deu dung
 * `new Map(nguon.map(n => [khoaMau(n.d), n]))`, ma Map thi giu lai cai CUOI
 * CUNG. Dong cuoi trong bang tinh khong co ly do gi de la dong tot nhat — va
 * that su thi mau C10045 co hai dong: dong 69 co thu muc 4 anh, dong 615 co
 * mot thu muc rong. Sale tich chon, mo ra thay "Mau nay chua co anh nao",
 * trong khi anh van nam day. Bon ma mau dang bi nhu vay.
 *
 * Thu tu uu tien: CO ANH truoc — day la thu nguoi dung mat khi chon nham dong;
 * roi den dong khai bao day du hon; cuoi cung la dong dau trong bang tinh, de
 * ket qua on dinh chu khong doi theo tung lan doc.
 */
function doDayDu(d: DongCatalogue): number {
  return [d.sku, d.so, d.mo, d.chiTiet, d.loaiSp, d.dongSp, d.chatLieu, d.mau, d.size,
          d.tlVang, d.moTa1, d.moTa2, d.urlThuMuc]
    .filter((v) => v !== null && v !== "").length;
}

export function chonDongTotNhat(nguon: NguonMau[]): NguonMau[] {
  const nhom = new Map<string, NguonMau[]>();
  for (const n of nguon) {
    const k = khoaMau(n.d);
    const cu = nhom.get(k);
    if (cu) cu.push(n);
    else nhom.set(k, [n]);
  }

  return [...nhom.values()].map((ds) =>
    ds.reduce((tot, n) =>
      n.anh.length !== tot.anh.length ? (n.anh.length > tot.anh.length ? n : tot)
      : doDayDu(n.d) !== doDayDu(tot.d) ? (doDayDu(n.d) > doDayDu(tot.d) ? n : tot)
      : n.d.dongSheet < tot.d.dongSheet ? n : tot,
    ),
  );
}

/**
 * Du lieu cho man hinh tao catalogue.
 *
 * Dung CHUNG hinh dang voi muc khach xem — khong phai de tiet kiem code, ma de
 * sale nhin thay dung nhung gi khach se thay. Neu man nay hien them cot noi bo
 * thi sale se tuong khach cung thay chung.
 */
export function dungMucDeChon(nguon: NguonMau[]): MucDeChon[] {
  return chonDongTotNhat(nguon).map(({ d, anh }) => ({
    ma: khoaMau(d),
    maMau: d.maMau,
    loaiSp: d.loaiSp,
    chatLieu: d.chatLieu,
    mau: d.mau,
    size: d.size,
    tlVang: d.tlVang,
    anh: anh.map((a) => ({ fileId: a.fileId, ten: a.ten })),
    ...(d.sanSang ? { sanSang: chepMon(d.sanSang) } : {}),
  }));
}

/**
 * Doc lai noi dung tu cot JSONB. Du lieu trong cot do la thu CHINH ta ghi ra,
 * nhung van phai kiem: mot ban ghi cu hong hoac bi sua tay khong duoc phep lam
 * sap trang khach dang mo.
 */
export function docNoiDung(tho: unknown): NoiDungCatalogue | null {
  if (typeof tho !== "object" || tho === null) return null;
  const o = tho as { phienBan?: unknown; muc?: unknown };
  if (o.phienBan !== 1 || !Array.isArray(o.muc)) return null;
  return { phienBan: 1, muc: o.muc as MucCatalogue[] };
}
