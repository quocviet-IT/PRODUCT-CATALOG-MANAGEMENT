"use client";

import { useId, useOptimistic, useState, useTransition } from "react";
import type { BoChu } from "@/messages";
import { useChu } from "@/messages/dung-chu";
import type { DauBanXem, LyDoBan } from "@/modules/san-sang-ban/ban.model";
import { useDauBan } from "./dau-ban";

/**
 * O Sold cua mot dong READY TO SHIP (04/12/2026). Chi o nay la client — bang van la server
 * component. 05/12/2026 anh doi nut Sold + nut Bo tich thanh MOT o tich: da ban thi tich vao.
 * Chieu cung ngay anh bo luon chu "Da ban" canh o ("chi de o tich") — tieu de cot da ghi
 * Sold; ten cho trinh doc man hinh nam o aria-label. Ba dang: thieu SKU (chu mo, khong o),
 * chua ban (o trong), da ban (o da tich + ten · gio).
 *
 * O da tich bam lai = bo tich, chi khi NGUOI XEM duoc bo (nguoi tich hoac admin); nguoi khac
 * thay o mo, khong bam duoc, re chuot hien ly do. Moi lan doi deu hoi xac nhan bang hop thoai
 * cua trinh duyet; bam Huy thi o giu nguyen (o dieu khien bang dau.daBan, khong tu doi).
 * Trong luc luu, o giu dung y nguoi vua bam (useOptimistic + oHienThi): thieu cai nay React
 * tra o ve trang thai cu cho toi khi may chu tra loi — tich xong o trong lai roi moi tich
 * (thay tren trinh duyet 05/12/2026).
 *
 * Bam o (ca phan dem quanh o) trong dong KHONG mo ngan chi tiet: NganTruot bo qua click
 * trong [data-o-sold]. data-da-ban chi co khi da ban: dong to nen bang has-[[data-da-ban]].
 *
 * Dien thoai (duoi sm): bang tran khung nen moi cot lay be rong nho nhat cua no. O nay hep
 * lai (6rem) va cho "ten · gio" xuong dong, de cot Sold nam trong man hinh ma khong phai
 * keo ngang (do bang Playwright 04/12/2026, khung 390px).
 */

const NHAN_NHO = "text-[10px] uppercase tracking-[0.14em] text-hp-muted";
// Cung kich thuoc + mau voi o tich chon mau (OTich) o cot dau cua bang.
const O_TICH = "h-4 w-4 shrink-0 cursor-pointer accent-hp-ink disabled:cursor-not-allowed";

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
    return c.xac_nhan_tich.replace("{mon}", mon);
  }
  if (dau.boTich === "duoc_admin") return c.xac_nhan_bo_tich_admin.replace("{mon}", mon);
  return c.xac_nhan_bo_tich.replace("{mon}", mon);
}

/**
 * O dang hien the nao. dangDoi = viec dang luu (null = khong luu gi): trong luc luu o theo y
 * nguoi vua bam va an "ten · gio" (gio moi chua co, gio cu khong con dung).
 */
export function oHienThi(
  dau: DauBanXem,
  dangDoi: "tich" | "boTich" | null,
): { tich: boolean; hienTen: boolean } {
  if (dangDoi !== null) return { tich: dangDoi === "tich", hienTen: false };
  return { tich: dau.daBan, hienTen: dau.daBan };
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
  // Viec dang luu; tu ve null khi luu xong (het transition).
  const [dangDoi, datDangDoi] = useOptimistic<"tich" | "boTich" | null>(null);
  // Ly do o khoa cho trinh doc man hinh: title chi hien khi re chuot.
  const idLyDo = useId();

  if (sku === null) {
    return (
      <span title={t.san_sang.thieu_sku_giai_thich} className={`whitespace-nowrap ${NHAN_NHO}`}>
        {t.san_sang.thieu_sku}
      </span>
    );
  }

  const s = sku;
  const dau = dauCua(s);
  const mon = tenMon(ma, s, t);
  // Mon nguoi khac da tich: o da tich nhung khong bo duoc.
  const khongDuocBo = dau.daBan && dau.boTich === "khong";
  const khoa = dangGui || !docDuoc || khongDuocBo;
  const hien = oHienThi(dau, dangDoi);

  function doi() {
    const loai = dau.daBan ? "boTich" : "tich";
    if (!window.confirm(cauXacNhan(loai, dau, laAdmin, mon, t))) return;
    setLoi(null);
    batDau(async () => {
      datDangDoi(loai);
      const kq = await thucHien(loai, s);
      setLoi(kq.ok ? null : chuLyDo(kq.lyDo, kq.dau, t));
    });
  }

  return (
    <div className="flex min-w-[6rem] flex-col items-start gap-1 sm:min-w-[7.5rem]">
      <label
        data-o-sold
        data-da-ban={hien.tich || undefined}
        title={khongDuocBo ? t.san_sang.chi_nguoi_tich : undefined}
        className={
          // Dem ngang 6px (bu bang le am): vung bam rong hon o 16px ma o khong xe dich.
          "-mx-1.5 inline-flex items-center gap-2 px-1.5 py-1 text-[11px] uppercase " +
          "tracking-[0.14em] whitespace-nowrap " +
          (khoa ? "cursor-not-allowed text-hp-muted" : "cursor-pointer text-hp-ink")
        }
      >
        <input
          type="checkbox"
          checked={hien.tich}
          disabled={khoa}
          onChange={doi}
          aria-label={t.san_sang.o_sold_nhan.replace("{mon}", mon)}
          aria-describedby={khongDuocBo ? idLyDo : undefined}
          className={O_TICH}
        />
        {/* Chi hien LUC dang luu: binh thuong canh o khong co chu nao. */}
        {dangGui && <span>{t.san_sang.dang_luu}</span>}
      </label>
      {hien.hienTen && (
        <span
          className="text-xs text-hp-body sm:whitespace-nowrap"
          title={khongDuocBo ? t.san_sang.chi_nguoi_tich : undefined}
        >
          {`${dau.ten} · ${dau.lucHienThi ?? ""}`}
        </span>
      )}
      {khongDuocBo && (
        <span id={idLyDo} className="sr-only">
          {t.san_sang.chi_nguoi_tich}
        </span>
      )}
      {loi !== null && (
        <p role="status" className="max-w-[12rem] text-xs text-hp-pink-strong">
          {loi}
        </p>
      )}
    </div>
  );
}
