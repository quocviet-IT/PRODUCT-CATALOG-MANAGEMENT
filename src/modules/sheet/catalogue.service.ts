import { readFile } from "node:fs/promises";
import { getEnv } from "@/lib/env";
import { ganAnhDaiDien } from "./anh-dai-dien";
import { ganCoThuMucDaXoa } from "./thu-muc-da-xoa";
import { anhXaBang, type DongCatalogue, type OTho } from "./catalogue.mapper";
import { docBangTho } from "./sheet.client";
import { lietKeAnhTrongThuMuc, type AnhTrongThuMuc } from "./drive.client";
import {
  KHOA_THU_MUC_DA_XOA,
  KHOA_TRANG_THAI_SAN_SANG,
  NGUON_BANG_DONG_BO,
  NGUON_BANG_SAN_SANG_DONG_BO,
} from "./dong-bo.khoa";
import { anhXaBangSanSang, ganAnhSanSang, type DongSanSang } from "./san-sang.mapper";

/**
 * mau       — tep JSON tren dia, dung khi xem thu
 * dong-bo   — ban chup that do Google Apps Script day len (xem dong-bo.ts)
 * bang-tinh — goi thang Google Sheets API
 */
export type NguonDuLieu = "mau" | "dong-bo" | "bang-tinh";

/** Tien to bao rang gia tri la KHOA trong Supabase Storage, khong phai duong dan tep. */
const TIEN_TO_STORAGE = "storage:";

/**
 * Doc tep du lieu mau. Chap nhan hai dang nguon:
 *   - duong dan tep tren dia            -> chay tren may nha
 *   - "storage:<khoa>" trong Storage    -> chay tren Vercel
 *
 * Vi sao khong commit thang tep vao repo: no chua ma hang, trong luong vang va
 * ID tep Drive cua cong ty — du lieu kinh doanh khong thuoc ve lich su git, va
 * sua no thi phai deploy lai. De trong Storage thi doi du lieu la xong.
 *
 * Nap module storage bang import dong, khong phai import dau tep: storage.ts
 * dung client Supabase ngay luc nap, nen import tinh se bat MOI nguoi dung
 * catalogue.service phai co cau hinh Supabase — ke ca khi doc tep tren dia.
 */
async function docTepMau(nguon: string): Promise<string> {
  if (nguon.startsWith(TIEN_TO_STORAGE)) {
    const { taiVe } = await import("@/modules/media/storage");
    const buf = await taiVe(nguon.slice(TIEN_TO_STORAGE.length));
    return buf.toString("utf8");
  }
  return readFile(nguon, "utf8");
}

// Do tre nguoi dung cam nhan duoc = chu ky day cua Apps Script + bo dem nay.
// Script day bang tinh moi phut, nen giu bo dem o 60 giay la tu bien mot phut
// thanh hai. 20 giay van gom duoc nhieu lan mo trang lien tiep vao mot lan doc.
export const HAN_BO_DEM_MS = 20_000;

let boDem: { luc: number; ds: DongCatalogue[] } | null = null;

/** Chi dung trong test. Xoa ca bo dem tab Ready to ship. */
export function xoaBoDem(): void {
  boDem = null;
  boDemSanSang = null;
}

/**
 * CATALOGUE_SHEET_ID la tuy chon o muc getEnv() (xem src/lib/env.ts) de
 * thieu no khong lam sap ca ung dung. Day la noi DUY NHAT thuc su can no,
 * nen tu kiem tra va nem loi co ten rieng.
 */
export class LoiThieuSheetId extends Error {
  constructor() {
    super("Thiếu cấu hình CATALOGUE_SHEET_ID.");
    this.name = "LoiThieuSheetId";
  }
}

/**
 * Doc bang tho tu tep JSON thay vi goi Google. Chi dung khi chua co service
 * account, de xem duoc man hinh that voi du lieu that.
 *
 * Tep nay KHONG duoc commit: no chua ma hang, trong luong vang va ID tep Drive
 * cua cong ty. Xem .gitignore.
 */
async function docBangTuTep(nguon: string): Promise<OTho[][]> {
  return JSON.parse(await docTepMau(nguon)) as OTho[][];
}

/**
 * Nguon du lieu dang dung. Trang hien thi cho nguoi dung biet, vi mot man hinh
 * chay bang du lieu mau ma trong y het ban that la cach de nguoi ta nham nhat.
 *
 * Ba trang thai, khong phai hai: ban do Apps Script day len cung di qua duong
 * "tep mau" ve mat ky thuat, nhung do la du lieu THAT cua bang tinh. Goi no la
 * "du lieu mau" thi dong chu tro thanh loi noi doi.
 */
export function nguonDangDung(): NguonDuLieu {
  const nguon = getEnv().CATALOGUE_TEP_MAU;
  if (!nguon) return "bang-tinh";
  return nguon === NGUON_BANG_DONG_BO ? "dong-bo" : "mau";
}

export async function layDanhSachCatalogue(): Promise<DongCatalogue[]> {
  if (boDem !== null && Date.now() - boDem.luc < HAN_BO_DEM_MS) return boDem.ds;

  const env = getEnv();
  // Di qua DUNG mot mapper nhu duong that, chi khac cho lay bang tho.
  // Nho vay man hinh xem thu khong bao gio lech voi man hinh chay that.
  let tho: OTho[][];
  if (env.CATALOGUE_TEP_MAU) {
    tho = await docBangTuTep(env.CATALOGUE_TEP_MAU);
  } else {
    if (!env.CATALOGUE_SHEET_ID) throw new LoiThieuSheetId();
    tho = await docBangTho(env.CATALOGUE_SHEET_ID, env.CATALOGUE_SHEET_TAB);
  }
  let ds = anhXaBang(tho);

  // Anh thu nho = anh dau tien thu muc cot "Hinh da xu ly" (xem anh-dai-dien.ts).
  // Chi khi nguon co ban do anh. Doc hong thi van tra danh sach — mot man hinh
  // khong duoc trang chi vi thieu anh thu nho; luoi se lui ve cot HINH.
  if (env.CATALOGUE_TEP_ANH_MAU) {
    try {
      const banDo = JSON.parse(
        await docTepMau(env.CATALOGUE_TEP_ANH_MAU),
      ) as Record<string, AnhTrongThuMuc[]>;
      ds = ganAnhDaiDien(ds, banDo);
    } catch (loi) {
      console.error("[catalogue] khong doc duoc ban do anh de gan anh thu nho:", loi);
    }
  }

  // Co "thu muc da bi xoa". CHI khi du lieu den tu duong dong bo — tep mau tren
  // dia khong co khai niem nay.
  //
  // Nuot loi khong ghi nhat ky: tep chi duoc tao khi Apps Script lan dau gap mot
  // thu muc trong Thung rac, nen "khong co tep" la trang thai BINH THUONG va la
  // trang thai pho bien nhat. Ghi console.error o day la moi lan mo man hinh lai
  // de lai mot dong loi gia.
  if (nguonDangDung() === "dong-bo") {
    try {
      const daXoa = JSON.parse(
        await docTepMau(`${TIEN_TO_STORAGE}${KHOA_THU_MUC_DA_XOA}`),
      ) as Record<string, string>;
      ds = ganCoThuMucDaXoa(ds, daXoa);
    } catch {
      // chua co thu muc nao bi xoa
    }
  }

  // Chi ghi bo dem SAU khi ca ba buoc thanh cong — khong dem ket qua loi.
  boDem = { luc: Date.now(), ds };
  return ds;
}

// ---------------------------------------------------------------------------
// Tab "Catalogue - OL Ready to ship" (02/12/2026)
// ---------------------------------------------------------------------------

export type DanhSachSanSang = {
  /** Mon CON HANG (da bo dong co Sold), theo thu tu dong tren sheet. */
  ds: DongSanSang[];
  /** Moc Apps Script day tab len gan nhat (ISO hop le) — chi co o nguon dong bo. */
  luc: string | null;
  /** false = chua co tep nao de doc: chua dan script moi, hay chua khai bien. */
  coTep: boolean;
};

let boDemSanSang: { luc: number; kq: DanhSachSanSang } | null = null;

/**
 * Nguon cua tab Ready to ship. CATALOGUE_TEP_SAN_SANG THANG neu co khai — de xem thu
 * tren may bang mot tep, ke ca khi bang chinh dang doc ban dong bo. Khong khai: nguon
 * chinh la dong bo -> tep Apps Script day len; con lai -> chua co gi de doc.
 */
function nguonSanSang(): string | null {
  const tep = getEnv().CATALOGUE_TEP_SAN_SANG;
  if (tep) return tep;
  return nguonDangDung() === "dong-bo" ? NGUON_BANG_SAN_SANG_DONG_BO : null;
}

/** Moc lan day gan nhat. Khong doc duoc hay khong phai ngay gio thi null. */
async function docLucSanSang(): Promise<string | null> {
  try {
    const t = JSON.parse(
      await docTepMau(`${TIEN_TO_STORAGE}${KHOA_TRANG_THAI_SAN_SANG}`),
    ) as { luc?: unknown };
    return typeof t.luc === "string" && Number.isFinite(Date.parse(t.luc)) ? t.luc : null;
  } catch {
    return null;
  }
}

export async function layDanhSachSanSang(): Promise<DanhSachSanSang> {
  if (boDemSanSang !== null && Date.now() - boDemSanSang.luc < HAN_BO_DEM_MS) {
    return boDemSanSang.kq;
  }

  const nguon = nguonSanSang();
  let tho: string | null = null;
  if (nguon !== null) {
    try {
      tho = await docTepMau(nguon);
    } catch {
      // "Chua co tep" la trang thai BINH THUONG truoc khi anh dan script moi — man
      // hinh noi "Chua dong bo", khong ghi loi moi lan mo trang.
      tho = null;
    }
  }

  let kq: DanhSachSanSang;
  if (tho === null) {
    kq = { ds: [], luc: null, coTep: false };
  } else {
    // Tep CO ma doc hong thi nem: tuyen nhan da kiem bang chinh mapper nay truoc khi
    // ghi, nen day la loi that, trang phai bao.
    let ds = anhXaBangSanSang(JSON.parse(tho) as OTho[][]);
    const env = getEnv();
    if (env.CATALOGUE_TEP_ANH_MAU) {
      try {
        const banDo = JSON.parse(
          await docTepMau(env.CATALOGUE_TEP_ANH_MAU),
        ) as Record<string, AnhTrongThuMuc[]>;
        ds = ganAnhSanSang(ds, banDo);
      } catch (loi) {
        console.error("[catalogue] khong doc duoc ban do anh cho tab Ready to ship:", loi);
      }
    }
    kq = {
      ds: ds.filter((d) => !d.daBan),
      luc: nguon === NGUON_BANG_SAN_SANG_DONG_BO ? await docLucSanSang() : null,
      coTep: true,
    };
  }

  boDemSanSang = { luc: Date.now(), kq };
  return kq;
}

// ---------------------------------------------------------------------------
// Anh cua mot mau: toan bo tep trong thu muc ma cot "Hinh da xu ly" tro toi.
// ---------------------------------------------------------------------------

/** Danh sach thu muc doi cham hon bang tinh nhieu, nen dem lau hon. */
const HAN_BO_DEM_ANH_MS = 10 * 60_000;

const boDemAnh = new Map<string, { luc: number; ds: AnhTrongThuMuc[] }>();

/** Chi dung trong test. */
export function xoaBoDemAnh(): void {
  boDemAnh.clear();
}

export async function layAnhCuaMau(idThuMuc: string): Promise<AnhTrongThuMuc[]> {
  const cu = boDemAnh.get(idThuMuc);
  if (cu && Date.now() - cu.luc < HAN_BO_DEM_ANH_MS) return cu.ds;

  const env = getEnv();
  let ds: AnhTrongThuMuc[];
  if (env.CATALOGUE_TEP_ANH_MAU) {
    // Cung co che voi CATALOGUE_TEP_MAU: xem thu duoc khi chua co service account.
    // Thu muc khong co trong tep mau thi tra ve rong, khong nem loi — trang chi
    // tiet van hien thong tin, chi thieu thu vien anh.
    const bang = JSON.parse(
      await docTepMau(env.CATALOGUE_TEP_ANH_MAU),
    ) as Record<string, AnhTrongThuMuc[]>;
    ds = bang[idThuMuc] ?? [];
  } else {
    ds = await lietKeAnhTrongThuMuc(idThuMuc);
  }

  boDemAnh.set(idThuMuc, { luc: Date.now(), ds });
  return ds;
}
