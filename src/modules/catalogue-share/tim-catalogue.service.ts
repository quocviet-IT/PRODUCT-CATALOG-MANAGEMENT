import { layTheoMa, layTheoSlug, type CatalogueDaLuu } from "./chia-se.service";
import { maCuaSlug } from "./chia-se.model";

/**
 * Catalogue cua mot duong dan khach mo.
 *
 * Khop nguyen duong dan truoc; khong khop thi tim theo MA o cuoi — link cu sau khi sale
 * doi ten link van phai mo duoc (xem layTheoMa).
 *
 * Tach khoi page.tsx (04/12/2026) de trang khach va tuyen anh gui kem dung CHUNG mot
 * luat tim: hai noi tim hai kieu thi se co ngay mot link mo duoc trang ma khong ra anh.
 */
export async function timCatalogue(slug: string): Promise<CatalogueDaLuu | null> {
  return (await layTheoSlug(slug)) ?? (await layTheoMa(maCuaSlug(slug)));
}
