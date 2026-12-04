"use server";

import { requireUser, type NguoiDung } from "@/auth/guard";
import {
  chuanHoaSku,
  dauBanTrong,
  tenHienThi,
  timMonTheoSku,
  xemDauBan,
  type KetQuaBan,
} from "@/modules/san-sang-ban/ban.model";
import {
  boTichDaBan,
  tichDaBan,
  type KetQuaGhi,
  type NguoiGhi,
} from "@/modules/san-sang-ban/ban.service";
import { layDanhSachSanSang } from "@/modules/sheet/catalogue.service";

/**
 * Nut Sold cua READY TO SHIP (04/12/2026). Trinh duyet chi gui SKU; Ma lay tu danh sach tren
 * may chu, khong tin trinh duyet. Khong revalidatePath: o Sold tu cap nhat theo dau tra ve,
 * phan con lai cua bang khong doi.
 */

function nguoiGhi(toi: NguoiDung): NguoiGhi {
  return {
    id: toi.id,
    mucQuyen: toi.mucQuyen,
    ten: tenHienThi(toi.fullName, toi.email),
    email: toi.email,
  };
}

function traVe(kq: KetQuaGhi, sku: string, toi: NguoiDung): KetQuaBan {
  const dau = kq.trangThai === null ? dauBanTrong(sku) : xemDauBan(kq.trangThai, toi);
  return kq.ok ? { ok: true, dau } : { ok: false, lyDo: kq.lyDo, dau };
}

export async function tichDaBanAction(skuTho: unknown): Promise<KetQuaBan> {
  const toi = await requireUser();
  const sku = chuanHoaSku(skuTho);
  if (sku === null) return { ok: false, lyDo: "sku_sai", dau: null };
  try {
    // Mon phai con tren tab va chi o DUNG MOT dong: mon van phong da go Sold tren sheet
    // hay SKU bi go trung thi khong tich.
    const tim = timMonTheoSku((await layDanhSachSanSang()).ds, sku);
    if ("loi" in tim) return { ok: false, lyDo: tim.loi, dau: null };
    return traVe(await tichDaBan({ sku, ma: tim.mon.ma, nguoi: nguoiGhi(toi) }), sku, toi);
  } catch (loi) {
    console.error("[ready to ship] loi ghi da ban:", loi);
    return { ok: false, lyDo: "loi_he_thong", dau: null };
  }
}

export async function boTichDaBanAction(skuTho: unknown): Promise<KetQuaBan> {
  const toi = await requireUser();
  const sku = chuanHoaSku(skuTho);
  if (sku === null) return { ok: false, lyDo: "sku_sai", dau: null };
  try {
    // Khong can mon con tren tab: van phong go Sold tren sheet roi thi nguoi tich van phai
    // bo duoc dau cua minh.
    return traVe(await boTichDaBan({ sku, nguoi: nguoiGhi(toi) }), sku, toi);
  } catch (loi) {
    console.error("[ready to ship] loi bo tich da ban:", loi);
    return { ok: false, lyDo: "loi_he_thong", dau: null };
  }
}
