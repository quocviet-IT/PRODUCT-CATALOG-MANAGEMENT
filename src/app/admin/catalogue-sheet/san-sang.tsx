import type { BoChu } from "@/messages";
import type { DauBanXem } from "@/modules/san-sang-ban/ban.model";
import type { DanhSachSanSang } from "@/modules/sheet/catalogue.service";
import { catTrang, docTrang } from "@/modules/sheet/catalogue.view";
import {
  cacGiaTri, demThieuMa, docBoLocSanSang, locSanSang, urlSanSang,
} from "@/modules/sheet/san-sang.view";
import { PhanTrang } from "@/ui/phan-trang";
import { BangSanSang } from "./bang-san-sang";
import { ThanhLocSanSang } from "./bo-loc-san-sang";
import { ChonMau } from "./chon-mau";
import { DauBanProvider, ThongBaoDocSold } from "./dau-ban";
import { NganChiTietSanSang } from "./ngan-chi-tiet-san-sang";

/**
 * Man READY TO SHIP: mon co san cua tab "Catalogue - OL Ready to ship" (02/12/2026).
 *
 * Boc trong ChonMau nhu bang va luoi: gio chon dung chung, nen sale tich mon co san o
 * day, mau thuong o TABLE, roi tao MOT catalogue tron ca hai (quyet dinh 6).
 *
 * Bam mot dong mo ngan chi tiet + anh to (NganChiTietSanSang, 03/12/2026) — boc BEN TRONG
 * ChonMau, cung thu tu voi bang tab Catalogue-OL.
 *
 * Nut Sold (04/12/2026): DauBanProvider boc ngoai ChonMau, giu dau da ban cua moi SKU.
 */
export function ManSanSang({
  kq,
  sp,
  t,
  dauBan,
  laAdmin,
}: {
  kq: DanhSachSanSang;
  sp: Record<string, string | undefined>;
  t: BoChu;
  /** Dau da ban cho nguoi dang xem; null = may chu doc hong (o tich Sold khoa). */
  dauBan: DauBanXem[] | null;
  laAdmin: boolean;
}) {
  if (!kq.coTep) {
    // Dong tieu de da noi "Chua dong bo"; o day noi khi nao danh sach se hien.
    return (
      <div className="border border-hp-rule bg-hp-card px-6 py-8">
        <p className="text-sm text-hp-body">{t.san_sang.chua_dong_bo_giai_thich}</p>
      </div>
    );
  }
  if (kq.ds.length === 0) return <p className="text-sm text-hp-muted">{t.san_sang.trong}</p>;

  const loc = docBoLocSanSang(sp);
  const daLoc = locSanSang(kq.ds, loc);
  const thieuMa = demThieuMa(daLoc);
  const { ds, trang, soTrang, tu, den } = catTrang(daLoc, docTrang(sp));

  return (
    <>
      <ThanhLocSanSang
        loc={loc}
        loai={cacGiaTri(kq.ds, (d) => d.loai)}
        chatLieu={cacGiaTri(kq.ds, (d) => d.chatLieu)}
        t={t}
      />

      <p className="mb-4 text-xs tabular-nums text-hp-muted">
        {t.san_sang.dem.replace("{x}", String(daLoc.length)).replace("{n}", String(kq.ds.length))}
        {thieuMa > 0 && (
          <span className="text-hp-ink">
            {" · "}
            {t.san_sang.dem_thieu_ma.replace("{n}", String(thieuMa))}
          </span>
        )}
      </p>

      {ds.length === 0 ? (
        <p className="text-sm text-hp-muted">{t.san_sang.khong_khop}</p>
      ) : (
        <DauBanProvider dauDau={dauBan} laAdmin={laAdmin}>
          <ThongBaoDocSold />
          <ChonMau>
            <NganChiTietSanSang>
              <BangSanSang ds={ds} t={t} />
            </NganChiTietSanSang>
          </ChonMau>
        </DauBanProvider>
      )}

      {daLoc.length > 0 && (
        <nav
          aria-label={t.catalogue_sheet.trang_nhan}
          className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4
                     border-t border-hp-rule pt-5"
        >
          <PhanTrang
            trang={trang}
            soTrang={soTrang}
            urlTrang={(n) => urlSanSang(sp, { trang: String(n) })}
            t={t}
          />
          <span className="ml-auto text-xs tabular-nums text-hp-muted">
            {t.san_sang.pham_vi
              .replace("{tu}", String(tu))
              .replace("{den}", String(den))
              .replace("{tong}", String(daLoc.length))}
          </span>
        </nav>
      )}
    </>
  );
}
