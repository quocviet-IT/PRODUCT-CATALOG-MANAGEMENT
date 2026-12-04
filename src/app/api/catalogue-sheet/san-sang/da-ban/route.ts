import { getSessionUser } from "@/auth/guard";
import { xemDauBan, type DauBanXem } from "@/modules/san-sang-ban/ban.model";
import { layTrangThaiBan } from "@/modules/san-sang-ban/ban.service";

/**
 * Dau da ban cua moi mon cho NGUOI DANG XEM (04/12/2026). Trang READY TO SHIP goi lai khi tab
 * hien lai va moi 60 giay, de sale thay mon nguoi khac vua tich ma khong phai tai trang.
 */

export type DuLieuDauBan = { dau: DauBanXem[] };

const KHONG_DEM = { "Cache-Control": "private, no-store" };

export async function GET(): Promise<Response> {
  const user = await getSessionUser();
  if (user === null || !user.isActive) {
    return new Response(null, { status: 401, headers: KHONG_DEM });
  }
  try {
    const body: DuLieuDauBan = {
      dau: (await layTrangThaiBan()).map((tt) => xemDauBan(tt, user)),
    };
    return Response.json(body, { headers: KHONG_DEM });
  } catch (loi) {
    console.error("[ready to ship] loi doc dau da ban:", loi);
    return new Response(null, { status: 502, headers: KHONG_DEM });
  }
}
