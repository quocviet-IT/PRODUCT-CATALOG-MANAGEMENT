import { dinhDangLucNgan } from "@/lib/date";
import type { MucQuyen } from "@/modules/nguoi-dung/nguoi-dung.model";

/**
 * Luat cua nut Sold o READY TO SHIP (04/12/2026). Ham THUAN — khong cham DB, khong cham
 * Supabase — nen moi luat kiem duoc bang test.
 *
 * Anh chot 03/12/2026: chi NGUOI DA TICH bo tich duoc, toi da 3 lan moi mon (dem chung moi
 * nguoi); admin luon bo duoc va khong tinh luot. Het 3 lan thi lan tich ke tiep la chot.
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-sold-design.md
 */

export const SO_LAN_HOAN_TAC_TOI_DA = 3;

/** Mot dong bang san_sang_da_ban, chi cac cot luat can. */
export type TrangThaiBan = {
  sku: string;
  daBan: boolean;
  nguoiBanId: string | null;
  nguoiBanTen: string;
  banLuc: Date | null;
  soLanHoanTac: number;
};

/** Nguoi dang bam hay dang xem — tap con cua NguoiDung (auth/guard). */
export type NguoiThaoTac = { id: string; mucQuyen: MucQuyen };

export type QuyenBoTich =
  | "chua_ban"
  | "duoc_admin"
  | "khong_phai_nguoi_tich"
  | "het_luot"
  | "duoc";

/** Thu tu kiem la mot phan cua luat: admin dung TRUOC "khong phai nguoi tich" va "het luot". */
export function quyenBoTich(tt: TrangThaiBan | null, nguoi: NguoiThaoTac): QuyenBoTich {
  if (tt === null || !tt.daBan) return "chua_ban";
  if (nguoi.mucQuyen === "admin") return "duoc_admin";
  // Tai khoan nguoi tich bi xoa -> nguoiBanId NULL -> khong ai khop: chi admin bo duoc.
  if (tt.nguoiBanId !== nguoi.id) return "khong_phai_nguoi_tich";
  if (tt.soLanHoanTac >= SO_LAN_HOAN_TAC_TOI_DA) return "het_luot";
  return "duoc";
}

/** So lan bo tich con lai cua MON (khong phai cua mot nguoi). Chua co dong = 3. */
export function conLaiHoanTac(tt: TrangThaiBan | null): number {
  return Math.max(0, SO_LAN_HOAN_TAC_TOI_DA - (tt?.soLanHoanTac ?? 0));
}

/** Ten hien thi: ho ten da cat khoang trang; rong thi lay phan truoc @ cua email. */
export function tenHienThi(fullName: string, email: string): string {
  return fullName.trim() || email.split("@")[0];
}

/**
 * Dau da ban cua MOT mon nhu MOT nguoi xem thay — thu duy nhat xuong trinh duyet. Khong co
 * id hay email cua ai: trinh duyet chi can ten, gio, va nguoi DANG XEM co bo tich duoc khong.
 */
export type DauBanXem = {
  sku: string;
  daBan: boolean;
  /** Ten nguoi dang giu dau da ban; "" khi chua ban. */
  ten: string;
  /** "14:32 03/12" gio Viet Nam, dinh dang san o may chu; null khi chua ban. */
  lucHienThi: string | null;
  /** So lan bo tich con lai cua mon. */
  conLai: number;
  boTich: "duoc" | "duoc_admin" | "khong";
};

export function xemDauBan(tt: TrangThaiBan, nguoiXem: NguoiThaoTac): DauBanXem {
  const q = quyenBoTich(tt, nguoiXem);
  return {
    sku: tt.sku,
    daBan: tt.daBan,
    ten: tt.daBan ? tt.nguoiBanTen : "",
    lucHienThi: tt.daBan && tt.banLuc ? dinhDangLucNgan(tt.banLuc) : null,
    conLai: conLaiHoanTac(tt),
    boTich: q === "duoc" || q === "duoc_admin" ? q : "khong",
  };
}

/** Mon chua ai tich bao gio (chua co dong trong bang). */
export function dauBanTrong(sku: string): DauBanXem {
  return {
    sku,
    daBan: false,
    ten: "",
    lucHienThi: null,
    conLai: SO_LAN_HOAN_TAC_TOI_DA,
    boTich: "khong",
  };
}

/** Mot dong lich su trong ngan chi tiet — da bo id va email. */
export type MucLichSuBan = {
  hanhDong: "tich" | "bo_tich";
  ten: string;
  laAdmin: boolean;
  /** Lan bo tich thu may (1..3); null voi lan tich va lan admin. */
  lanHoanTac: number | null;
  lucHienThi: string;
};

export type LyDoBan =
  | "da_ban"
  | "chua_ban"
  | "khong_phai_nguoi_tich"
  | "het_luot"
  | "khong_con_tren_tab"
  | "sku_trung"
  | "sku_sai"
  | "loi_he_thong";

/** Ket qua server action tra ve trinh duyet. dau = trang thai moi nhat cua mon neu doc duoc. */
export type KetQuaBan =
  | { ok: true; dau: DauBanXem }
  | { ok: false; lyDo: LyDoBan; dau: DauBanXem | null };

/** SKU dai nhat nhan tu trinh duyet. */
const SKU_TOI_DA = 200;

/**
 * SKU tu trinh duyet: phai la chuoi, cat khoang trang hai dau (nhu mapper), 1..200 ky tu.
 * KHONG gop khoang trang hay xuong dong o giua: "108763,\n108764" la MOT SKU (cap nhan).
 */
export function chuanHoaSku(tho: unknown): string | null {
  if (typeof tho !== "string") return null;
  const s = tho.trim();
  return s.length >= 1 && s.length <= SKU_TOI_DA ? s : null;
}

/** Tim DUNG MOT mon mang SKU nay tren tab (so sanh y het). */
export function timMonTheoSku<T extends { sku: string | null }>(
  ds: readonly T[],
  sku: string,
): { mon: T } | { loi: "khong_con_tren_tab" | "sku_trung" } {
  const khop = ds.filter((d) => d.sku === sku);
  if (khop.length === 0) return { loi: "khong_con_tren_tab" };
  if (khop.length > 1) return { loi: "sku_trung" };
  return { mon: khop[0] };
}
