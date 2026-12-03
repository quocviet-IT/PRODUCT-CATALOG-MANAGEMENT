import type { BoChu } from "@/messages";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import { AnhTai } from "@/ui/anh-tai";

/**
 * Thu vien anh cua ngan chi tiet: tieu de kem so anh, luoi anh vuong, va cau khi khong
 * co anh. Dung chung cho mau tab Catalogue-OL (ChiTietMau) va mon Ready to ship
 * (ChiTietSanSang) — tach tu ChiTietMau ngay 03/12/2026, markup giu nguyen.
 *
 * Cau khi trong do NOI GOI chon (chuKhiTrong): moi noi co nhung nguyen nhan rong rieng,
 * khac han nhau, khong duoc gop thanh mot cau chung. Doc thu muc hong thi la mot cau chung.
 *
 * Nhan `t` qua doi so vi duoc dung o ca trang server lan ngan client (xem ChiTietMau).
 */
export function ThuVienAnh({
  anh,
  loiAnh,
  chuKhiTrong,
  khiBamAnh,
  t,
}: {
  anh: readonly AnhTrongThuMuc[];
  /** True khi doc thu muc anh that bai — khac han voi thu muc rong. */
  loiAnh: boolean;
  chuKhiTrong: string;
  /** Co ham nay thi anh bam duoc de phong to; khong co thi anh chi de xem. */
  khiBamAnh?: (a: AnhTrongThuMuc) => void;
  t: BoChu;
}) {
  return (
    <>
      <div className="mt-8 mb-4 flex items-baseline gap-4">
        <h3 className="text-[11px] uppercase tracking-[0.14em] text-hp-muted">
          {t.catalogue_sheet.thu_vien_anh}
        </h3>
        {anh.length > 0 && (
          <span className="text-xs tabular-nums text-hp-muted">
            {t.catalogue_sheet.dem_anh.replace("{n}", String(anh.length))}
          </span>
        )}
      </div>

      {loiAnh ? (
        <p className="text-sm text-hp-muted">{t.catalogue_sheet.loi_doc_anh}</p>
      ) : anh.length === 0 ? (
        <p className="text-sm text-hp-muted">{chuKhiTrong}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {anh.map((a) => {
            const khung = (
              <>
                <div className="flex aspect-square items-center justify-center bg-hp-inset">
                  <AnhTai
                    src={`/api/anh-drive/${a.fileId}`}
                    alt={a.ten}
                    lop="h-full w-full object-contain"
                  />
                </div>
                <p className="truncate px-2 py-1.5 text-[10px] text-hp-muted" title={a.ten}>
                  {a.ten}
                </p>
              </>
            );
            return (
              <li key={a.fileId} className="border border-hp-rule bg-hp-card">
                {khiBamAnh ? (
                  <button
                    type="button"
                    onClick={() => khiBamAnh(a)}
                    aria-label={t.catalogue_sheet.phong_to.replace("{ten}", a.ten)}
                    className="block w-full cursor-zoom-in text-left transition-colors
                               duration-150 hover:bg-hp-inset"
                  >
                    {khung}
                  </button>
                ) : (
                  khung
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
