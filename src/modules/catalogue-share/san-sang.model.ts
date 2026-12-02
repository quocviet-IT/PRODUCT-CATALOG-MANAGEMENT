import type { DongCatalogue, MonSanSang } from "@/modules/sheet/catalogue.mapper";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import { khoaSanSang, type DongSanSang } from "@/modules/sheet/san-sang.mapper";
import type { NguonMau } from "./chia-se.model";

/**
 * Gom mon Ready to ship thanh the gui khach (02/12/2026). Ham THUAN — test duoc.
 *
 * Mon cung ma gop MOT the, the liet ke tung mon (anh chot quyet dinh 4). The dung
 * thanh mot NguonMau binh thuong de moi buoc sau — chon anh, loi gioi thieu, thu tu,
 * bo cuc, tao link — chay nguyen nhu mau tab Catalogue-OL.
 */

/** Mon theo khoa, CHI nhung khoa duoc hoi; bo mon da ban va mon khong co ma. */
export function nhomSanSang(
  ds: readonly DongSanSang[],
  canLay: ReadonlySet<string>,
): Map<string, DongSanSang[]> {
  const nhom = new Map<string, DongSanSang[]>();
  for (const d of ds) {
    if (d.daBan) continue;
    const k = khoaSanSang(d);
    if (k === null || !canLay.has(k)) continue;
    const cu = nhom.get(k);
    if (cu) cu.push(d);
    else nhom.set(k, [d]);
  }
  return nhom;
}

/** Cac gia tri khac nhau theo thu tu gap, noi bang ", ". Khong co gi -> null. */
function khacNhau(gt: readonly (string | null)[]): string | null {
  const ra: string[] = [];
  for (const v of gt) if (v !== null && !ra.includes(v)) ra.push(v);
  return ra.length > 0 ? ra.join(", ") : null;
}

/**
 * Mot the tu cac mon cung khoa. `mon` khong rong (nhomSanSang bao dam).
 *
 * Size chung chi co khi the co MOT mon: nhieu mon thi size nam o tung dong mon. TL vang
 * de null — "Trong luong" cua tab nay la tong trong luong mon, khong phai TL vang, va
 * khach thay no o dong mon (xem thongSo).
 *
 * Anh = hop thu muc "Hinh da xu ly" cua cac mon, theo thu tu dong, bo trung fileId.
 */
export function dungNguonSanSang(
  khoa: string,
  mon: readonly DongSanSang[],
  anhTheoThuMuc: Readonly<Record<string, readonly AnhTrongThuMuc[]>>,
): NguonMau {
  const dau = mon[0];
  const sanSang: MonSanSang[] = mon.map((m) => ({
    chatLieu: m.chatLieu, size: m.size, trongLuong: [...m.trongLuong],
  }));
  const d: DongCatalogue = {
    dongSheet: dau.dongSheet,
    sku: null,
    maMau: dau.ma,
    mo: null,
    so: null,
    dongSp: null,
    loaiSp: khacNhau(mon.map((m) => m.loai)),
    mau: null,
    oChu: null,
    chiTiet: null,
    chatLieu: khacNhau(mon.map((m) => m.chatLieu)),
    loaiXoan: null,
    tlVang: null,
    size: mon.length === 1 ? dau.size : null,
    fileIdAnh: null,
    urlThuMuc: null,
    idThuMuc: null,
    urlAnhConcept: null,
    urlClipTho: null,
    urlClipDaXuLy: null,
    tenClipDaXuLy: null,
    moTa1: null,
    moTa2: null,
    co: [],
    khoa,
    sanSang,
  };

  const anh: AnhTrongThuMuc[] = [];
  const daCo = new Set<string>();
  const daXet = new Set<string>();
  for (const m of mon) {
    if (!m.idThuMuc || daXet.has(m.idThuMuc)) continue;
    daXet.add(m.idThuMuc);
    for (const a of anhTheoThuMuc[m.idThuMuc] ?? []) {
      if (daCo.has(a.fileId)) continue;
      daCo.add(a.fileId);
      anh.push({ fileId: a.fileId, ten: a.ten });
    }
  }
  return { d, anh };
}
