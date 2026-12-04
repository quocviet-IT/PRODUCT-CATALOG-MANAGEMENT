import { ImageOff } from "lucide-react";
import type { BoChu } from "@/messages";
import { khoaSanSang, type DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { dongLapSanSang } from "@/modules/sheet/san-sang.view";
import { AnhTai } from "@/ui/anh-tai";
import { OTich } from "./chon-mau";
import { NutBan } from "./nut-ban";
import { O_DU_LIEU, O_GON, O_SO, O_TIEU_DE, dinhDangGam } from "./o-bang";

/**
 * Bang mon Ready to ship (02/12/2026). Moi MON mot dong — dung nhu tab tren sheet —
 * con o tich theo MA: mon cung ma chung mot the gui khach (anh chot 02/12/2026), nen
 * chi dong DAU cua moi ma co o tich, cac dong sau ghi "Cung ma".
 *
 * Bam mot dong mo ngan chi tiet (03/12/2026, NganChiTietSanSang boc o san-sang.tsx): dong
 * mang data-dong kem data-ma va data-sku — so dong khong phai khoa ben, may chu kiem lai
 * bang (Ma, SKU). Bam o tich hay link Drive thi khong mo ngan.
 *
 * KHONG co cot SKU (anh bao an 03/12/2026): sale chon va gui khach theo MA. O tim
 * van khop SKU — ai cam so SKU tu kho van tim ra dong cua no.
 *
 * Cot Sold ngay sau cot Ma (04/12/2026): o client NutBan, can DauBanProvider boc ngoai
 * (san-sang.tsx). Dong da ban to nen nhat bang has-[[data-da-ban]] — bang van la server
 * component.
 */

const NHAN_NHO = "text-[10px] uppercase tracking-[0.14em] text-hp-muted";
const LIEN_KET =
  "whitespace-nowrap text-[11px] uppercase tracking-[0.14em] text-hp-muted " +
  "transition-colors duration-150 hover:text-hp-ink hover:underline";

export function BangSanSang({ ds, t }: { ds: DongSanSang[]; t: BoChu }) {
  const lap = dongLapSanSang(ds);
  const chu = (v: string | null) =>
    v === null ? <span className="text-hp-muted">{t.catalogue_sheet.o_trong}</span> : v;

  return (
    // Bang rong hon man hinh tu cuon trong khung cua no, khong day ca trang truot ngang.
    <div className="overflow-x-auto border border-hp-rule">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-hp-inset">
            <th className={O_TIEU_DE} aria-label={t.chia_se.tao_catalogue} />
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_anh}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_ma}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_sold}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_loai}</th>
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_chat_lieu}</th>
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_size}</th>
            <th className={O_TIEU_DE}>{t.catalogue_sheet.cot_o_chu}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_trong_luong}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_chi_tiet}</th>
            <th className={O_TIEU_DE}>{t.san_sang.cot_drive}</th>
          </tr>
        </thead>
        <tbody>
          {ds.map((d) => {
            const khoa = khoaSanSang(d);
            return (
              <tr
                key={d.dongSheet}
                data-dong={d.dongSheet}
                data-ma={d.ma ?? ""}
                data-sku={d.sku ?? ""}
                className="cursor-pointer bg-hp-card transition-colors duration-150 hover:bg-hp-inset has-[[data-da-ban]]:bg-hp-inset/60"
              >
                <td className={`${O_DU_LIEU} w-px`}>
                  {khoa === null ? (
                    // Quyet dinh 3b: khong ma thi khong gui khach duoc — noi ro cach sua.
                    // Dien thoai: hep (w-20, xuong nhieu dong) de cot Sold con trong man hinh.
                    <span className={`block w-20 sm:w-36 ${NHAN_NHO}`}>{t.san_sang.thieu_ma}</span>
                  ) : lap.has(d.dongSheet) ? (
                    <span
                      title={t.san_sang.cung_ma_giai_thich.replace("{ma}", d.ma ?? "")}
                      className={`whitespace-nowrap ${NHAN_NHO}`}
                    >
                      {t.san_sang.cung_ma}
                    </span>
                  ) : (
                    <OTich ma={khoa} nhan={d.ma ?? khoa} />
                  )}
                </td>
                <td className={O_DU_LIEU}>
                  <div className="flex h-11 w-11 items-center justify-center bg-hp-inset">
                    {d.anhDaiDien ? (
                      <AnhTai
                        src={`/api/anh-drive/${d.anhDaiDien}`}
                        alt={d.ma ?? d.sku ?? ""}
                        lop="h-full w-full object-contain"
                      />
                    ) : (
                      <span title={t.catalogue_sheet.chua_co_anh} className="text-hp-muted">
                        <ImageOff aria-hidden strokeWidth={1.5} className="h-4 w-4" />
                        <span className="sr-only">{t.catalogue_sheet.chua_co_anh}</span>
                      </span>
                    )}
                  </div>
                </td>
                <td className={`${O_GON} text-hp-ink`}>{chu(d.ma)}</td>
                <td className={O_DU_LIEU}>
                  <NutBan sku={d.sku} ma={d.ma} />
                </td>
                <td className={O_GON}>{chu(d.loai)}</td>
                <td className={O_GON}>{chu(d.chatLieu)}</td>
                <td className={O_GON}>{chu(d.size)}</td>
                <td className={O_DU_LIEU}>{chu(d.oChu)}</td>
                <td className={O_SO}>
                  {chu(d.trongLuong.length === 0 ? null : d.trongLuong.map((x) => dinhDangGam(x)).join(" / "))}
                </td>
                <td className={`${O_DU_LIEU} min-w-[16rem]`}>{chu(d.chiTiet)}</td>
                <td className={O_DU_LIEU}>
                  {d.urlThuMucTho === null && d.urlThuMuc === null ? (
                    chu(null)
                  ) : (
                    <span className="flex flex-col gap-1">
                      {d.urlThuMucTho && (
                        <a href={d.urlThuMucTho} target="_blank" rel="noreferrer" className={LIEN_KET}>
                          {t.san_sang.anh_tho}
                        </a>
                      )}
                      {d.urlThuMuc && (
                        <a href={d.urlThuMuc} target="_blank" rel="noreferrer" className={LIEN_KET}>
                          {t.san_sang.anh_da_xu_ly}
                        </a>
                      )}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
