import type { NoiDungCatalogue } from "./chia-se.model";

/**
 * Anh gui kem tin nhan (04/12/2026).
 *
 * Tin SMS chi co link hpcatalogue.app bi nha mang My tu choi; tin KEM MOT ANH (thanh
 * MMS) thi toi noi ca link lan anh — sale thu ngay 03/12. Anh chot: lay 1 anh san pham
 * co san cua chinh catalogue, khong dung anh moi.
 *
 * Tep thuan, khong cham DB: nut o trinh duyet va tuyen o may chu dung chung.
 */

/**
 * Canh dai toi da (px) cua anh gui kem. Du net tren dien thoai, du nhe de tin MMS khong
 * bi nha mang nen hay tu choi. Ban lon dang luu (CANH_DAI_ANH_LON) la 1400.
 *
 * Dat o day chu khong o route.ts: tep route cua Next 16 chi duoc export ham HTTP.
 */
export const CANH_DAI_ANH_GUI_KEM = 1200;

/** Chat luong JPEG (mozjpeg): giu anh vang khong vo khoi ma tep van nho. */
export const CHAT_LUONG_ANH_GUI_KEM = 82;

/**
 * fileId anh chinh cua mau DAU TIEN co anh, theo dung thu tu trinh bay.
 *
 * Anh chinh la anh[0]: thu tu anh do sale xep luc tao va dong bang trong noi_dung, nen
 * day cung la anh khach thay dau tien khi mo catalogue. Khong mau nao co anh: null.
 */
export function anhGuiKem(noiDung: NoiDungCatalogue): string | null {
  for (const m of noiDung.muc) {
    const dau = m.anh[0];
    if (dau) return dau.fileId;
  }
  return null;
}

/** Duong dan TUONG DOI cua anh gui kem — nut tai va hinh xem truoc cua link dung chung. */
export function duongDanAnhGuiKem(slug: string): string {
  return `/catalogue/${slug}/anh-gui-kem.jpg`;
}

/** Ten tep khi sale tai anh ve. */
export function tenTepAnhGuiKem(slug: string): string {
  return `hung-phat-${slug}.jpg`;
}
