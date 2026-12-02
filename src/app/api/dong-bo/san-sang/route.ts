import { createHash } from "node:crypto";
import { z } from "zod";
import type { OTho } from "@/modules/sheet/catalogue.mapper";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import {
  LoiChuaBatDongBo,
  docTrangThaiSanSang,
  ghiBangSanSang,
  ghiTrangThaiSanSang,
  kiemKhoa,
} from "@/modules/sheet/dong-bo";

/**
 * Nhan bang tho cua tab "Catalogue - OL Ready to ship" tu Apps Script (02/12/2026).
 *
 * Cung khuon voi /api/dong-bo/du-lieu: bang di qua DUNG mapper cua duong that truoc
 * khi ghi — tab doi ten cot thi hong NGAY o day (422, giu ban cu), luc con nguoi dang
 * nhin nhat ky script.
 *
 * Khac duy nhat: NHAN bang 0 mon. Ban het hang co san la chuyen binh thuong; doc nham
 * tab thi da bi chan boi dong tieu de bat buoc (mapper nem LoiThieuCot).
 */

const KHONG_LUU_DEM = { "Cache-Control": "private, no-store" };

const SO_DONG_TOI_DA = 5_000;
const SO_O_TOI_DA = 100;

const Than = z.object({
  hang: z.array(z.array(z.unknown()).max(SO_O_TOI_DA)).max(SO_DONG_TOI_DA),
});

export async function POST(req: Request): Promise<Response> {
  let hopLe: boolean;
  try {
    hopLe = kiemKhoa(req);
  } catch (loi) {
    if (loi instanceof LoiChuaBatDongBo) {
      console.error("[dong-bo]", loi.message);
      return Response.json({ loi: "chua_bat" }, { status: 503, headers: KHONG_LUU_DEM });
    }
    throw loi;
  }
  if (!hopLe) return new Response(null, { status: 401, headers: KHONG_LUU_DEM });

  let than: z.infer<typeof Than>;
  try {
    than = Than.parse(await req.json());
  } catch {
    return Response.json({ loi: "than_khong_hop_le" }, { status: 400, headers: KHONG_LUU_DEM });
  }

  let soDong: number;
  try {
    soDong = anhXaBangSanSang(than.hang as OTho[][]).length;
  } catch (loi) {
    const chiTiet = loi instanceof Error ? loi.message : String(loi);
    console.error("[dong-bo] tab Ready to ship khong qua duoc mapper:", chiTiet);
    return Response.json(
      { loi: "bang_khong_doc_duoc", chiTiet },
      { status: 422, headers: KHONG_LUU_DEM },
    );
  }

  const bam = createHash("sha256").update(JSON.stringify(than.hang)).digest("hex");
  const truoc = await docTrangThaiSanSang();
  const doiBang = truoc?.bam !== bam;
  if (doiBang) await ghiBangSanSang(than.hang);

  // Moc thoi gian cap nhat ca khi bang khong doi: dong "cap nhat luc ..." tren man
  // READY TO SHIP la cach nguoi dung biet dong bo con song.
  await ghiTrangThaiSanSang({ luc: new Date().toISOString(), soDong, bam });

  return Response.json({ soDong, doiBang }, { headers: KHONG_LUU_DEM });
}
