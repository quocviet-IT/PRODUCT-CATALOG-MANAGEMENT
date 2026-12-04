import type { BoChu } from "@/messages";
import {
  SO_LAN_HOAN_TAC_TOI_DA,
  type DauBanXem,
  type MucLichSuBan,
} from "@/modules/san-sang-ban/ban.model";

/**
 * Muc "Sold" trong ngan chi tiet mon Ready to ship (04/12/2026): trang thai hien tai va lich
 * su moi nhat truoc. Chi trinh bay — tich / bo tich nam o cot Sold cua bang, khong o day.
 */

const TIEU_DE = "text-[11px] uppercase tracking-[0.14em] text-hp-muted";

export function chuLichSu(m: MucLichSuBan, t: BoChu): string {
  const c = t.san_sang;
  if (m.hanhDong === "tich") return c.lich_su_tich.replace("{ten}", m.ten);
  if (m.laAdmin) return c.lich_su_bo_tich_admin.replace("{ten}", m.ten);
  return c.lich_su_bo_tich
    .replace("{ten}", m.ten)
    .replace("{n}", String(m.lanHoanTac ?? ""))
    .replace("{toi_da}", String(SO_LAN_HOAN_TAC_TOI_DA));
}

export function MucSold({
  ban,
  loiBan,
  t,
}: {
  ban: { dau: DauBanXem; lichSu: readonly MucLichSuBan[] } | null;
  loiBan: boolean;
  t: BoChu;
}) {
  // Mon khong co SKU: khong co dau da ban de noi.
  if (ban === null && !loiBan) return null;
  return (
    <section className="mt-6">
      <h3 className={TIEU_DE}>{t.san_sang.muc_sold}</h3>
      {ban === null ? (
        <p className="mt-2 text-sm text-hp-pink-strong">{t.san_sang.loi_doc_lich_su}</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-hp-ink">
            {ban.dau.daBan
              ? t.san_sang.da_ban_boi
                  .replace("{ten}", ban.dau.ten)
                  .replace("{luc}", ban.dau.lucHienThi ?? "")
              : t.san_sang.chua_ban}
          </p>
          {ban.lichSu.length > 0 && (
            <ol className="mt-3 space-y-1 text-xs tabular-nums text-hp-body">
              {ban.lichSu.map((m, i) => (
                <li key={i}>{`${m.lucHienThi} · ${chuLichSu(m, t)}`}</li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
