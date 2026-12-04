"use client";

import { useState, useTransition } from "react";
import type { BoChu } from "@/messages";
import { useChu } from "@/messages/dung-chu";
import {
  SO_LAN_HOAN_TAC_TOI_DA,
  type DauBanXem,
  type LyDoBan,
} from "@/modules/san-sang-ban/ban.model";
import { useDauBan } from "./dau-ban";

/**
 * O Sold cua mot dong READY TO SHIP (04/12/2026). Chi o nay la client — bang van la server
 * component. Ba dang: thieu SKU (chu mo), chua ban (nut Sold), da ban (nhan + ten · gio, kem
 * nut Bo tich khi NGUOI XEM duoc bo).
 *
 * Moi lan bam deu hoi xac nhan bang hop thoai cua trinh duyet. Bam nut trong dong KHONG mo
 * ngan chi tiet: NganTruot bo qua click trong button.
 *
 * Dien thoai (duoi sm): bang tran khung nen moi cot lay be rong nho nhat cua no. O nay hep
 * lai (6rem) va cho "ten · gio", "Bo tich (con n)" xuong dong, de cot Sold nam trong man
 * hinh ma khong phai keo ngang (do bang Playwright 04/12/2026, khung 390px).
 */

const NHAN_NHO = "text-[10px] uppercase tracking-[0.14em] text-hp-muted";
const NUT_SOLD =
  "border border-hp-ink px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-hp-ink " +
  "transition-colors duration-150 hover:bg-hp-ink hover:text-hp-foundation " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent " +
  "disabled:hover:text-hp-ink";
const NUT_BO_TICH =
  "text-left text-[11px] uppercase tracking-[0.14em] text-hp-muted sm:whitespace-nowrap " +
  "transition-colors duration-150 hover:text-hp-ink hover:underline " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:no-underline";

/** "D90001 (SKU 900001)" — ten mon trong hop xac nhan. */
export function tenMon(ma: string | null, sku: string, t: BoChu): string {
  return `${ma ?? t.san_sang.thieu_ma_ngan} (SKU ${sku})`;
}

export function cauXacNhan(
  loai: "tich" | "boTich",
  dau: DauBanXem,
  laAdmin: boolean,
  mon: string,
  t: BoChu,
): string {
  const c = t.san_sang;
  if (loai === "tich") {
    if (laAdmin) return c.xac_nhan_tich_admin.replace("{mon}", mon);
    if (dau.conLai === 0) return c.xac_nhan_tich_cuoi.replace("{mon}", mon);
    return c.xac_nhan_tich.replace("{mon}", mon).replace("{n}", String(dau.conLai));
  }
  if (dau.boTich === "duoc_admin") return c.xac_nhan_bo_tich_admin.replace("{mon}", mon);
  return c.xac_nhan_bo_tich
    .replace("{mon}", mon)
    .replace("{n}", String(Math.max(0, dau.conLai - 1)));
}

/**
 * Chu bao loi duoi nut. null = khong bao: mon da duoc nguoi khac bo tich truoc thi o tu ve
 * "chua ban" la du.
 */
export function chuLyDo(lyDo: LyDoBan, dau: DauBanXem | null, t: BoChu): string | null {
  const c = t.san_sang;
  switch (lyDo) {
    case "chua_ban":
      return null;
    case "da_ban":
      return c.loi_da_ban
        .replace("{ten}", dau?.ten ?? "")
        .replace("{luc}", dau?.lucHienThi ?? "");
    case "khong_con_tren_tab":
      return c.loi_khong_con;
    case "sku_trung":
      return c.loi_sku_trung;
    case "het_luot":
      return c.loi_het_luot.replace("{n}", String(SO_LAN_HOAN_TAC_TOI_DA));
    case "khong_phai_nguoi_tich":
      return c.loi_khong_phai_nguoi_tich.replace("{ten}", dau?.ten ?? "");
    case "sku_sai":
    case "loi_he_thong":
      return c.loi_luu;
  }
}

export function NutBan({ sku, ma }: { sku: string | null; ma: string | null }) {
  const t = useChu();
  const { docDuoc, laAdmin, dauCua, thucHien } = useDauBan();
  const [dangGui, batDau] = useTransition();
  const [loi, setLoi] = useState<string | null>(null);

  if (sku === null) {
    return (
      <span title={t.san_sang.thieu_sku_giai_thich} className={`whitespace-nowrap ${NHAN_NHO}`}>
        {t.san_sang.thieu_sku}
      </span>
    );
  }

  const s = sku;
  const dau = dauCua(s);
  const khoa = dangGui || !docDuoc;

  function bam(loai: "tich" | "boTich") {
    if (!window.confirm(cauXacNhan(loai, dau, laAdmin, tenMon(ma, s, t), t))) return;
    setLoi(null);
    batDau(async () => {
      const kq = await thucHien(loai, s);
      setLoi(kq.ok ? null : chuLyDo(kq.lyDo, kq.dau, t));
    });
  }

  const viSaoKhongBo =
    dau.conLai === 0
      ? t.san_sang.loi_het_luot.replace("{n}", String(SO_LAN_HOAN_TAC_TOI_DA))
      : t.san_sang.chi_nguoi_tich;

  return (
    <div className="flex min-w-[6rem] flex-col items-start gap-1.5 sm:min-w-[7.5rem]">
      {dau.daBan ? (
        <>
          <span
            data-da-ban
            className="whitespace-nowrap bg-hp-ink px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-hp-foundation"
          >
            {t.san_sang.da_ban}
          </span>
          <span
            className="text-xs text-hp-body sm:whitespace-nowrap"
            title={dau.boTich === "khong" ? viSaoKhongBo : undefined}
          >
            {`${dau.ten} · ${dau.lucHienThi ?? ""}`}
          </span>
          {dau.boTich !== "khong" && (
            <button type="button" onClick={() => bam("boTich")} disabled={khoa} className={NUT_BO_TICH}>
              {dangGui
                ? t.san_sang.dang_luu
                : dau.boTich === "duoc_admin"
                  ? t.san_sang.bo_tich
                  : t.san_sang.bo_tich_con.replace("{n}", String(dau.conLai))}
            </button>
          )}
        </>
      ) : (
        <button type="button" onClick={() => bam("tich")} disabled={khoa} className={NUT_SOLD}>
          {dangGui ? t.san_sang.dang_luu : t.san_sang.nut_sold}
        </button>
      )}
      {loi !== null && (
        <p role="status" className="max-w-[12rem] text-xs text-hp-pink-strong">
          {loi}
        </p>
      )}
    </div>
  );
}
