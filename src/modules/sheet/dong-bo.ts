import "server-only";
import { timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";
import { ghiTep, taiVe } from "@/modules/media/storage";
import type { OTho } from "./catalogue.mapper";
import {
  KHOA_ANH_THU_MUC,
  KHOA_BANG,
  KHOA_BANG_SAN_SANG,
  KHOA_LUC_THU_MUC,
  KHOA_THU_MUC_DA_XOA,
  KHOA_THU_MUC_HONG,
  KHOA_TRANG_THAI,
  KHOA_TRANG_THAI_SAN_SANG,
} from "./dong-bo.khoa";
import { anhXaBangSanSang, type DongSanSang } from "./san-sang.mapper";
import { mocSauKhiGop, tronBanDo } from "./thu-muc-can-liet-ke";

/**
 * Nhan du lieu do Google Apps Script day sang.
 *
 * VI SAO CO DUONG NAY: Workspace cua cong ty cam chia se ra ngoai ten mien, nen
 * khong moi duoc tai khoan may vao Drive; va bat uy quyen toan mien thi phai
 * vao Admin Console. Apps Script chay BEN TRONG Google voi tu cach chinh nhan
 * vien, chi goi RA ngoai — khong dinh chinh sach nao ca.
 *
 * He qua: Vercel khong giu mot thong tin dang nhap Google nao. Do la mat bao
 * mat tot hon ca hai duong kia, khong phai mot su danh doi.
 */

export {
  KHOA_ANH_THU_MUC,
  KHOA_BANG,
  KHOA_BANG_SAN_SANG,
  KHOA_LUC_THU_MUC,
  KHOA_THU_MUC_DA_XOA,
  KHOA_THU_MUC_HONG,
  KHOA_TRANG_THAI,
  KHOA_TRANG_THAI_SAN_SANG,
} from "./dong-bo.khoa";

export class LoiChuaBatDongBo extends Error {
  constructor() {
    super("Chưa khai báo DONG_BO_SECRET nên đường đồng bộ đang tắt.");
    this.name = "LoiChuaBatDongBo";
  }
}

/**
 * Kiem tra khoa bi mat trong header Authorization.
 *
 * So sanh bang timingSafeEqual chu khong bang `===`: so sanh chuoi thuong dung
 * lai o ky tu dau tien khac nhau, nen thoi gian tra loi ro ri do dai tien to
 * dung. Voi mot cong mo cong khai ra Internet thi do la mot ro ri that.
 *
 * KHONG khai DONG_BO_SECRET thi duong nay TAT han — khong bao gio duoc phep
 * hieu "thieu khoa" thanh "khong can khoa".
 */
export function kiemKhoa(req: Request): boolean {
  const mong = getEnv().DONG_BO_SECRET;
  if (!mong) throw new LoiChuaBatDongBo();

  const dua = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(dua, "utf8");
  const b = Buffer.from(mong, "utf8");
  // timingSafeEqual nem loi khi hai ben khac do dai, nen phai chan truoc — va
  // do dai khoa khong phai thu can giau.
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * So anh toi da luu cho MOT thu muc Drive.
 *
 * Day la tran tren cua "mot mau co bao nhieu anh" trong ca he thong: dong bo
 * khong bao gio ghi qua ngan nay, nen khong tuyen nao o phia sau duoc phep tu
 * choi mot con so nho hon. /api/catalogue tung dat rieng tran 40 voi ghi chu
 * "thu vien lon nhat hien co la 8" — dung o thoi bang tinh con nho, nhung sau
 * khi dong bo quet het 1.462 thu muc Drive thi thu muc lon nhat co 166 anh va
 * 112 thu muc vuot 40. Ket qua: 7,7% mau khong tao duoc link, loi 400, va
 * khong ai biet vi sao. Mot con so, mot cho.
 */
export const SO_ANH_MOI_THU_MUC = 500;

export type TrangThaiDongBo = {
  luc: string;
  soDong: number;
  soThuMuc: number;
  soAnh: number;
  /**
   * Van tay cua bang tho lan truoc. Duong dong bo chay moi phut, ma bang tinh
   * thi ca ngay khong ai dong toi — so van tay de biet co dang ghi de tep 110 KB
   * hay khong. Vang mat o cac ban chup cu, nen phai la tuy chon.
   */
  bam?: string;
};

export async function ghiBang(hang: unknown[][]): Promise<void> {
  await ghiTep(KHOA_BANG, Buffer.from(JSON.stringify(hang), "utf8"), "application/json");
}

export async function ghiAnhThuMuc(bang: Record<string, unknown[]>): Promise<void> {
  await ghiTep(
    KHOA_ANH_THU_MUC,
    Buffer.from(JSON.stringify(bang), "utf8"),
    "application/json",
  );
}

export async function ghiTrangThai(t: TrangThaiDongBo): Promise<void> {
  await ghiTep(
    KHOA_TRANG_THAI,
    Buffer.from(JSON.stringify(t), "utf8"),
    "application/json",
  );
}

/**
 * Doc moc dong bo gan nhat. Tra null khi chua co lan nao — man hinh dua vao
 * day de biet nen bao "dang doc bang tinh", "dong bo luc ..." hay "du lieu mau".
 *
 * Khong bao gio nem loi: mot man hinh khong duoc trang chi vi khong doc noi
 * mot dong chu trang thai.
 */
export async function docTrangThai(): Promise<TrangThaiDongBo | null> {
  try {
    const buf = await taiVe(KHOA_TRANG_THAI);
    const t = JSON.parse(buf.toString("utf8")) as TrangThaiDongBo;
    return typeof t?.luc === "string" ? t : null;
  } catch {
    return null;
  }
}

/**
 * Doc ban do thu muc -> danh sach anh hien co. Tra {} khi chua co lan nao.
 *
 * Khong bao gio nem loi: cong gop them thu muc phai chay duoc ngay ca khi chua
 * co gi de gop vao.
 */
export async function docAnhThuMuc(): Promise<Record<string, unknown[]>> {
  try {
    const buf = await taiVe(KHOA_ANH_THU_MUC);
    const b = JSON.parse(buf.toString("utf8")) as unknown;
    return typeof b === "object" && b !== null ? (b as Record<string, unknown[]>) : {};
  } catch {
    return {};
  }
}

/**
 * Doc moc liet ke gan nhat cua tung thu muc (idThuMuc -> ISO). Tra {} khi chua co.
 *
 * Chi giu nhung gia tri la CHUOI NGAY GIO doc duoc. Tep hong hay mot gia tri la
 * thi thu muc do coi nhu chua co moc — tuc la se duoc liet ke lai, dung ve phia
 * an toan. Khong bao gio nem loi.
 */
export async function docLucThuMuc(): Promise<Record<string, string>> {
  try {
    const b = JSON.parse((await taiVe(KHOA_LUC_THU_MUC)).toString("utf8")) as unknown;
    if (typeof b !== "object" || b === null || Array.isArray(b)) return {};
    const kq: Record<string, string> = {};
    for (const [k, v] of Object.entries(b as Record<string, unknown>)) {
      if (typeof v === "string" && Number.isFinite(Date.parse(v))) kq[k] = v;
    }
    return kq;
  } catch {
    return {};
  }
}

export async function ghiLucThuMuc(luc: Record<string, string>): Promise<void> {
  await ghiTep(KHOA_LUC_THU_MUC, Buffer.from(JSON.stringify(luc), "utf8"), "application/json");
}

/**
 * GOP them thu muc vao ban do da co, khong ghi de ca ban do.
 *
 * Vi sao phai gop: bang tinh tung co 1.476 thu muc anh, ma liet ke chung bang
 * DriveApp mat khoang 1,2 giay moi cai — hon nua tieng cho ca luot, trong khi
 * Apps Script cat ngang o 6 phut. Nen viec liet ke phai chia thanh nhieu luot,
 * va moi luot chi mang ve mot phan. Ghi de o day la moi luot xoa sach cong cua
 * luot truoc, va ban do khong bao gio day.
 *
 * Tu 11/09/2026 thu muc con duoc liet ke LAI moi 30 phut (xem
 * thu-muc-can-liet-ke.ts), nen mot mang rong gui len KHONG duoc xoa danh sach
 * dang co anh — co the chi la Drive truc trac. Quy tac do nam o tronBanDo().
 */
export async function gopAnhThuMuc(
  them: Record<string, unknown[]>,
  loi: readonly string[] = [],
  daXoa: readonly string[] = [],
): Promise<{ tong: number; themMoi: number; soAnh: number; giuLai: number }> {
  const cu = await docAnhThuMuc();
  const { banDo, daGhi, giuLai } = tronBanDo(cu, them);
  let themMoi = 0;
  for (const k of daGhi) if (!(k in cu)) themMoi++;

  // Thu muc da vao Thung rac: XOA danh sach anh, du no dang co anh.
  //
  // Day la cho duy nhat duoc phep di qua chot tronBanDo, va co ly do. Chot do
  // giu danh sach cu khi nhan mang rong vi mang rong la tin hieu MO HO — khong
  // phan biet duoc "rong that" voi "Drive truc trac". Con "thu muc da vao Thung
  // rac" la tin hieu CHAC CHAN: script doc duoc thu muc va thay co isTrashed.
  // Giu lai o day la de anh cua mot thu muc khong con ton tai tiep tuc nam tren
  // web va lot vao catalogue gui khach — dung cai da xay ra voi G10323.
  const bayGio = new Date().toISOString();
  const daGhiTatCa = [...daGhi];
  for (const id of daXoa) {
    banDo[id] = [];
    if (!daGhiTatCa.includes(id)) daGhiTatCa.push(id);
  }
  await ghiAnhThuMuc(banDo);

  // Danh dau cho man quan tri. Giu moc PHAT HIEN DAU TIEN — nguoi doc can biet
  // "bi xoa tu bao gio", khong phai "lan cuoi he thong nhin thay".
  const daXoaTruoc = await docThuMucDaXoa();
  const banDaXoa = { ...daXoaTruoc };
  for (const id of daGhi) delete banDaXoa[id];
  for (const id of daXoa) banDaXoa[id] ??= bayGio;
  await ghiThuMucDaXoa(banDaXoa);

  // Thu muc script BAO LOI di chung duong voi thu muc bi giu lai: khong ghi gi
  // vao ban do, nhung van tinh la mot luot hong. Khac biet duy nhat — va la ly
  // do phai tach ra — la thu muc CHUA co trong ban do: truoc day script gui
  // mang rong cho ca truong hop khong mo duoc, va mang rong do bi ghi thanh
  // "thu muc nay rong", dong bang no vinh vien. Dung 15 ma G103xx da dinh.
  const hongLuotNay = [...giuLai, ...loi];

  // Cap moc cho thu muc ghi duoc, VA cho thu muc hong qua nhieu luot lien tiep.
  // Khong cap moc cho cai thu hai la de no mai mai "qua han" — ma hang doi xep
  // cu nhat truoc, nen no dung dau moi luot va chan het phan con lai. Xem
  // mocSauKhiGop.
  const hongTruoc = await docThuMucHong();
  const { capMoc, hong } = mocSauKhiGop(daGhiTatCa, hongLuotNay, hongTruoc);
  await ghiThuMucHong(hong);

  if (capMoc.length > 0) {
    const luc = await docLucThuMuc();
    for (const k of capMoc) luc[k] = bayGio;
    await ghiLucThuMuc(luc);
  }

  // Dem NGAY TAI DAY tren ban do vua gop. Truoc day tuyen goi ham nay xong lai
  // tai VE nguyen tep mot lan nua chi de dem — ba luot cham kho thay vi hai,
  // tren mot tep chi to dan theo so thu muc (0,12 MB hoi 65 thu muc, 0,85 MB o
  // 534). Apps Script cat mot loi goi UrlFetch o khoang mot phut, nen moi giay
  // thua o day deu di ve phia lam luot dong bo chet.
  let soAnh = 0;
  for (const ds of Object.values(banDo)) soAnh += ds.length;

  return { tong: Object.keys(banDo).length, themMoi, soAnh, giuLai: hongLuotNay.length };
}

/**
 * Doc so luot hong lien tiep cua tung thu muc. Tra {} khi chua co.
 *
 * Chi giu so nguyen duong doc duoc: tep hong hay gia tri la thi thu muc do coi
 * nhu chua hong lan nao — tuc la duoc thu lai ngay, dung ve phia an toan.
 * Khong bao gio nem loi.
 */
export async function docThuMucHong(): Promise<Record<string, number>> {
  try {
    const b = JSON.parse((await taiVe(KHOA_THU_MUC_HONG)).toString("utf8")) as unknown;
    if (typeof b !== "object" || b === null || Array.isArray(b)) return {};
    const kq: Record<string, number> = {};
    for (const [k, v] of Object.entries(b as Record<string, unknown>)) {
      if (typeof v === "number" && Number.isInteger(v) && v > 0) kq[k] = v;
    }
    return kq;
  } catch {
    return {};
  }
}

export async function ghiThuMucHong(hong: Record<string, number>): Promise<void> {
  await ghiTep(KHOA_THU_MUC_HONG, Buffer.from(JSON.stringify(hong), "utf8"), "application/json");
}

/**
 * Doc danh sach thu muc da bi bo vao Thung rac (idThuMuc -> ISO phat hien dau
 * tien). Tra {} khi chua co. Chi giu gia tri la chuoi ngay gio doc duoc. Khong
 * bao gio nem loi.
 */
export async function docThuMucDaXoa(): Promise<Record<string, string>> {
  try {
    const b = JSON.parse((await taiVe(KHOA_THU_MUC_DA_XOA)).toString("utf8")) as unknown;
    if (typeof b !== "object" || b === null || Array.isArray(b)) return {};
    const kq: Record<string, string> = {};
    for (const [k, v] of Object.entries(b as Record<string, unknown>)) {
      if (typeof v === "string" && Number.isFinite(Date.parse(v))) kq[k] = v;
    }
    return kq;
  } catch {
    return {};
  }
}

export async function ghiThuMucDaXoa(ds: Record<string, string>): Promise<void> {
  await ghiTep(KHOA_THU_MUC_DA_XOA, Buffer.from(JSON.stringify(ds), "utf8"), "application/json");
}

// ---------------------------------------------------------------------------
// Tab "Catalogue - OL Ready to ship" (02/12/2026)
// ---------------------------------------------------------------------------

export type TrangThaiSanSang = {
  luc: string;
  /** So dong mon tren tab, tinh ca mon da ban. */
  soDong: number;
  /** Van tay sha256 cua bang tho — de chi ghi khi bang doi. */
  bam: string;
};

export async function ghiBangSanSang(hang: unknown[][]): Promise<void> {
  await ghiTep(KHOA_BANG_SAN_SANG, Buffer.from(JSON.stringify(hang), "utf8"), "application/json");
}

export async function ghiTrangThaiSanSang(t: TrangThaiSanSang): Promise<void> {
  await ghiTep(KHOA_TRANG_THAI_SAN_SANG, Buffer.from(JSON.stringify(t), "utf8"), "application/json");
}

/** Moc lan day gan nhat. null khi chua co lan nao. Khong bao gio nem loi. */
export async function docTrangThaiSanSang(): Promise<TrangThaiSanSang | null> {
  try {
    const t = JSON.parse((await taiVe(KHOA_TRANG_THAI_SAN_SANG)).toString("utf8")) as TrangThaiSanSang;
    return typeof t?.luc === "string" ? t : null;
  } catch {
    return null;
  }
}

/**
 * Cac mon Ready to ship CHUA BAN trong ban chup gan nhat — cho hai hang doi thu muc va
 * anh. [] khi chua co tep (chua dan script moi — trang thai BINH THUONG, nen khong ghi
 * loi) hay tep khong phai bang. Khong bao gio nem loi: hang doi cua tab Catalogue-OL
 * khong duoc dung lai vi tab phu.
 */
export async function docMonSanSangConHang(): Promise<DongSanSang[]> {
  try {
    const hang = JSON.parse((await taiVe(KHOA_BANG_SAN_SANG)).toString("utf8")) as unknown;
    if (!Array.isArray(hang)) return [];
    return anhXaBangSanSang(hang as OTho[][]).filter((d) => !d.daBan);
  } catch {
    return [];
  }
}
