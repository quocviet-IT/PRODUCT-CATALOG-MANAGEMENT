import { FolderOpen, Images } from "lucide-react";
import type { BoChu } from "@/messages";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import type { DauBanXem, MucLichSuBan } from "@/modules/san-sang-ban/ban.model";
import type { DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { ThongSo } from "./chi-tiet-mau";
import { MucSold } from "./lich-su-ban";
import { dinhDangGam } from "./o-bang";
import { ThuVienAnh } from "./thu-vien-anh";

/**
 * Chi tiet mot mon Ready to ship trong ngan truot (03/12/2026). Chi trinh bay, khong doc
 * du lieu; nhan `t` qua doi so nhu ChiTietMau.
 *
 * Ngan CO SKU (anh chot 03/12/2026) du bang da an cot SKU tu 7581f77: mo ngan la de xem
 * ky mot mon, ke ca doi so SKU voi kho.
 *
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-chi-tiet-design.md
 */

/** "3,67 g" hay "3,67 g, 5,25 g" (cap nhan gop mot dong). Khong doc duoc so nao -> null. */
export function chuTrongLuong(ds: readonly number[]): string | null {
  return ds.length === 0 ? null : ds.map((x) => `${dinhDangGam(x)} g`).join(", ");
}

const LIEN_KET =
  "inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-hp-muted " +
  "transition-colors duration-150 hover:text-hp-ink";

export function ChiTietSanSang({
  d,
  anh,
  loiAnh,
  khiBamAnh,
  ban,
  loiBan,
  t,
}: {
  d: DongSanSang;
  anh: readonly AnhTrongThuMuc[];
  loiAnh: boolean;
  /** Co ham nay thi anh bam duoc de phong to; khong co thi anh chi de xem. */
  khiBamAnh?: (a: AnhTrongThuMuc) => void;
  /** Muc Sold (04/12/2026). Khong truyen = khong hien muc. */
  ban?: { dau: DauBanXem; lichSu: readonly MucLichSuBan[] } | null;
  loiBan?: boolean;
  t: BoChu;
}) {
  const lienKet = ([
    [d.urlThuMucTho, t.san_sang.mo_anh_tho, FolderOpen],
    [d.urlThuMuc, t.san_sang.mo_anh_da_xu_ly, Images],
  ] as const).filter((x): x is readonly [string, string, typeof FolderOpen] => x[0] !== null);

  return (
    <>
      <h2 className="font-title text-[28px] leading-none tracking-[0.02em] text-hp-ink">
        {d.ma ?? t.san_sang.thieu_ma_ngan}
      </h2>
      {/* Cap nhan gop mot dong co o Chi tiet hai dong: giu xuong dong, moi chiec mot dong. */}
      {d.chiTiet && (
        <p className="mt-3 whitespace-pre-line text-sm text-hp-body">{d.chiTiet}</p>
      )}
      <div className="mt-5 h-px bg-hp-rule" />

      <dl className="mt-6">
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_sku} gia_tri={d.sku} />
        <ThongSo t={t} nhan={t.san_sang.cot_loai} gia_tri={d.loai} />
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_chat_lieu} gia_tri={d.chatLieu} />
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_size} gia_tri={d.size} />
        <ThongSo t={t} nhan={t.catalogue_sheet.cot_o_chu} gia_tri={d.oChu} />
        <ThongSo t={t} nhan={t.san_sang.trong_luong} gia_tri={chuTrongLuong(d.trongLuong)} />
      </dl>

      {lienKet.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          {lienKet.map(([url, nhan, Icon]) => (
            <a key={nhan} href={url} target="_blank" rel="noreferrer" className={LIEN_KET}>
              <Icon aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
              {nhan}
            </a>
          ))}
        </div>
      )}

      <MucSold ban={ban ?? null} loiBan={loiBan ?? false} t={t} />

      <ThuVienAnh
        t={t}
        anh={anh}
        loiAnh={loiAnh}
        khiBamAnh={khiBamAnh}
        chuKhiTrong={
          d.idThuMuc === null ? t.san_sang.chua_co_thu_muc : t.san_sang.thu_muc_rong
        }
      />
    </>
  );
}
