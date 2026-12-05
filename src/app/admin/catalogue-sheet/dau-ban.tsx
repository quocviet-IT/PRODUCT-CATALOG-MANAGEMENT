"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { DuLieuDauBan } from "@/app/api/catalogue-sheet/san-sang/da-ban/route";
import { useChu } from "@/messages/dung-chu";
import { dauBanTrong, type DauBanXem, type KetQuaBan } from "@/modules/san-sang-ban/ban.model";
import { boTichDaBanAction, tichDaBanAction } from "./ban-actions";

/**
 * Dau da ban cua bang READY TO SHIP o trinh duyet (04/12/2026): bang SKU -> DauBanXem.
 *
 * Du lieu dau do trang doc o may chu; sau do tai lai khi tab hien lai (visibilitychange,
 * focus) va moi 60 giay khi tab dang hien — sale thay mon nguoi khac vua tich ma khong phai
 * tai trang. Ket qua tich/bo tich ghi de o cua mon do ngay.
 *
 * Hanh dong nhan qua doi so (mac dinh la server action that): trang chay thu dung ban gia.
 */

export const DUONG_DAN_DAU_BAN = "/api/catalogue-sheet/san-sang/da-ban";
export const CHU_KY_TAI_LAI_MS = 60_000;

export type HanhDongBan = {
  tich: (sku: string) => Promise<KetQuaBan>;
  boTich: (sku: string) => Promise<KetQuaBan>;
  /** null khi doc hong. */
  taiLai: () => Promise<DauBanXem[] | null>;
};

const MAC_DINH: HanhDongBan = {
  tich: tichDaBanAction,
  boTich: boTichDaBanAction,
  taiLai: async () => {
    try {
      const r = await fetch(DUONG_DAN_DAU_BAN, { cache: "no-store" });
      return r.ok ? ((await r.json()) as DuLieuDauBan).dau : null;
    } catch {
      return null;
    }
  },
};

type GiaTri = {
  /** False khi chua doc duoc lan nao — o tich Sold khoa. */
  docDuoc: boolean;
  laAdmin: boolean;
  dauCua: (sku: string) => DauBanXem;
  thucHien: (loai: "tich" | "boTich", sku: string) => Promise<KetQuaBan>;
};

const NguCanh = createContext<GiaTri | null>(null);

function thanhBang(ds: readonly DauBanXem[] | null): Map<string, DauBanXem> {
  return new Map((ds ?? []).map((d) => [d.sku, d]));
}

export function DauBanProvider({
  dauDau,
  laAdmin,
  hanhDong = MAC_DINH,
  children,
}: {
  /** null = may chu doc hong luc tai trang. */
  dauDau: DauBanXem[] | null;
  laAdmin: boolean;
  hanhDong?: HanhDongBan;
  children?: ReactNode;
}) {
  const [bang, setBang] = useState(() => thanhBang(dauDau));
  const [docDuoc, setDocDuoc] = useState(dauDau !== null);
  // Trang dung lai o may chu (doi bo loc, sang trang) gui dauDau MOI: lay theo no.
  const [goc, setGoc] = useState(dauDau);
  if (goc !== dauDau) {
    setGoc(dauDau);
    setBang(thanhBang(dauDau));
    setDocDuoc(dauDau !== null);
  }

  // Moi lan ghi tang so nay. Lan tai lai bat dau TRUOC mot lan ghi mang du lieu cu: bo.
  const soLanGhi = useRef(0);
  const dangTai = useRef(false);

  const taiLai = useCallback(async () => {
    if (dangTai.current) return;
    dangTai.current = true;
    const truoc = soLanGhi.current;
    try {
      const ds = await hanhDong.taiLai();
      if (ds !== null && soLanGhi.current === truoc) {
        setBang(thanhBang(ds));
        setDocDuoc(true);
      }
    } finally {
      dangTai.current = false;
    }
  }, [hanhDong]);

  useEffect(() => {
    const khiHien = () => {
      if (document.visibilityState === "visible") void taiLai();
    };
    document.addEventListener("visibilitychange", khiHien);
    window.addEventListener("focus", khiHien);
    const hen = window.setInterval(khiHien, CHU_KY_TAI_LAI_MS);
    return () => {
      document.removeEventListener("visibilitychange", khiHien);
      window.removeEventListener("focus", khiHien);
      window.clearInterval(hen);
    };
  }, [taiLai]);

  const thucHien = useCallback(
    async (loai: "tich" | "boTich", sku: string): Promise<KetQuaBan> => {
      let kq: KetQuaBan;
      try {
        kq = await (loai === "tich" ? hanhDong.tich(sku) : hanhDong.boTich(sku));
      } catch {
        // Mat mang / may chu khong tra loi: o giu nguyen.
        return { ok: false, lyDo: "loi_he_thong", dau: null };
      }
      const dau = kq.dau;
      if (dau !== null) {
        soLanGhi.current += 1;
        setBang((cu) => new Map(cu).set(dau.sku, dau));
      }
      return kq;
    },
    [hanhDong],
  );

  const dauCua = useCallback((sku: string) => bang.get(sku) ?? dauBanTrong(sku), [bang]);

  return (
    <NguCanh.Provider value={{ docDuoc, laAdmin, dauCua, thucHien }}>{children}</NguCanh.Provider>
  );
}

export function useDauBan(): GiaTri {
  const g = useContext(NguCanh);
  if (g === null) throw new Error("useDauBan phai nam trong DauBanProvider");
  return g;
}

/** Dong bao loi tren bang khi chua doc duoc dau da ban lan nao. */
export function ThongBaoDocSold() {
  const t = useChu();
  const { docDuoc } = useDauBan();
  if (docDuoc) return null;
  return (
    <p role="status" className="mb-4 text-xs text-hp-pink-strong">
      {t.san_sang.loi_doc_sold}
    </p>
  );
}
