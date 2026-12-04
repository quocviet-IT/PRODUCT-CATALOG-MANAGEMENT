import sharp from "sharp";
import { CANH_DAI_ANH_LON, layAnhSheet } from "@/modules/media/anh-drive";
import { slugHopLe } from "@/modules/catalogue-share/chia-se.model";
import { timCatalogue } from "@/modules/catalogue-share/tim-catalogue.service";
import { conMoDuoc } from "@/modules/catalogue-share/hieu-luc.model";
import {
  CANH_DAI_ANH_GUI_KEM,
  CHAT_LUONG_ANH_GUI_KEM,
  anhGuiKem,
  tenTepAnhGuiKem,
} from "@/modules/catalogue-share/anh-gui-kem.model";

/**
 * Khong cache, ke ca ket qua thanh cong: khoa link la anh phai dung NGAY, nhu trang
 * khach. Moi lan dung chi ton mot lan doc Storage va mot lan doi dinh dang.
 */
const KHONG_LUU_DEM = "private, no-store";

function phanHoiRong(status: number): Response {
  return new Response(null, { status, headers: { "Cache-Control": KHONG_LUU_DEM } });
}

/**
 * Anh san pham de sale dinh kem vao tin nhan, va cung la hinh xem truoc cua link.
 *
 * TUYEN NAY PHAI CONG KHAI nhu trang khach: may khach va dich vu dung hinh xem truoc
 * (iMessage, Zalo, WhatsApp) khong co phien dang nhap. Dung them cong dang nhap vao day.
 *
 * Tra JPEG chu khong tra WebP nhu /api/anh-drive: JPEG la dang moi may va moi nha mang
 * nhan trong tin MMS, WebP thi khong chac.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  if (!slugHopLe(slug)) return phanHoiRong(404);

  // Khong thay, da khoa, het han, khong co anh: CUNG mot kieu 404 — khong noi ro ly do,
  // cung luat voi trang khach, de khong ai do duoc link nao tung co that.
  const c = await timCatalogue(slug);
  if (!c || !conMoDuoc(c.hetHanLuc, c.khoaLuc, new Date())) return phanHoiRong(404);
  const fileId = anhGuiKem(c.noiDung);
  if (!fileId) return phanHoiRong(404);

  try {
    const goc = await layAnhSheet(fileId, CANH_DAI_ANH_LON);
    const anh = await sharp(goc)
      .resize({
        width: CANH_DAI_ANH_GUI_KEM,
        height: CANH_DAI_ANH_GUI_KEM,
        fit: "inside",
        withoutEnlargement: true,
      })
      // JPEG khong co kenh trong suot; khong lot nen thi phan trong suot ra mau den.
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: CHAT_LUONG_ANH_GUI_KEM, mozjpeg: true })
      .toBuffer();
    return new Response(new Uint8Array(anh), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(anh.byteLength),
        // Slug HIEN TAI: link cu sau khi doi ten van tai ve dung ten moi.
        "Content-Disposition": `inline; filename="${tenTepAnhGuiKem(c.slug)}"`,
        "Cache-Control": KHONG_LUU_DEM,
      },
    });
  } catch (loi) {
    // Khong lo van ban loi tho cua libvips/Drive ra ngoai, nhung phai de lai dau vet.
    console.error(`[anh-gui-kem] loi dung anh cho slug=${c.slug}:`, loi);
    return phanHoiRong(502);
  }
}
