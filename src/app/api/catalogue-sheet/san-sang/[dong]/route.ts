import { getSessionUser } from "@/auth/guard";
import { layAnhCuaMau, layDanhSachSanSang } from "@/modules/sheet/catalogue.service";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import type { DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { timMonSanSang } from "@/modules/sheet/san-sang.view";

/**
 * Chi tiet mot mon Ready to ship cho ngan truot (03/12/2026).
 *
 * So dong KHONG phai khoa ben: tab bi sua lien tuc trong ngay. Nen dong bam gui kem Ma va
 * SKU (?ma=&sku=); lech thi tim lai theo (Ma, SKU), khong ra DUNG MOT mon thi 409 — ngan
 * bao "bang vua thay doi". Mon da ban tu luc tai trang cung roi vao 409: dung nghia do.
 *
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-chi-tiet-design.md
 */

export type DuLieuChiTietSanSang = {
  mon: DongSanSang;
  /** Toan bo anh thu muc "Hinh da xu ly" — dung bo anh khach thay. */
  anh: AnhTrongThuMuc[];
  /** True khi doc thu muc anh that bai — khac han voi thu muc rong. */
  loiAnh: boolean;
};

const KHONG_DEM = { "Cache-Control": "private, no-store" };

export async function GET(
  req: Request,
  { params }: { params: Promise<{ dong: string }> },
): Promise<Response> {
  const user = await getSessionUser();
  if (user === null || !user.isActive) {
    return new Response(null, { status: 401, headers: KHONG_DEM });
  }

  const { dong } = await params;
  const so = Number(dong);
  if (!Number.isInteger(so) || so < 1) {
    return new Response(null, { status: 400, headers: KHONG_DEM });
  }

  let ds: DongSanSang[];
  try {
    ds = (await layDanhSachSanSang()).ds;
  } catch (loi) {
    console.error("[catalogue-sheet] loi doc tab Ready to ship o api chi tiet:", loi);
    return new Response(null, { status: 502, headers: KHONG_DEM });
  }

  const thamSo = new URL(req.url).searchParams;
  const mon = timMonSanSang(ds, so, thamSo.get("ma"), thamSo.get("sku"));
  if (mon === null) {
    return new Response(null, { status: 409, headers: KHONG_DEM });
  }

  // Thu vien anh hong khong duoc lam hong ca phan thong so.
  let anh: AnhTrongThuMuc[] = [];
  let loiAnh = false;
  if (mon.idThuMuc) {
    try {
      anh = await layAnhCuaMau(mon.idThuMuc);
    } catch (loi) {
      loiAnh = true;
      console.error(`[catalogue-sheet] loi doc thu muc anh ${mon.idThuMuc}:`, loi);
    }
  }

  const body: DuLieuChiTietSanSang = { mon, anh, loiAnh };
  return Response.json(body, { headers: KHONG_DEM });
}
