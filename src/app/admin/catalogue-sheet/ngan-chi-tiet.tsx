"use client";

import type { ReactNode } from "react";
import type { DuLieuChiTiet } from "@/app/api/catalogue-sheet/[dong]/route";
import { useChu } from "@/messages/dung-chu";
import { ChiTietMau } from "./chi-tiet-mau";
import { NganTruot } from "./ngan-truot";

/**
 * Ngan chi tiet cua tab Catalogue-OL (bang va luoi): bam mot dong (data-dong) mo ngan voi
 * ChiTietMau. Co che ngan (Esc, nen toi, focus, xem anh to) nam o NganTruot, dung chung
 * voi ngan Ready to ship.
 */
export function NganChiTiet({ children }: { children: ReactNode }) {
  const t = useChu();
  return (
    <NganTruot<DuLieuChiTiet>
      duongDan={(o) => `/api/catalogue-sheet/${Number(o.dataset.dong)}`}
      ve={(dl, khiBamAnh) => (
        <ChiTietMau
          t={t}
          d={dl.dong}
          anh={dl.anh}
          loiAnh={dl.loiAnh}
          nguon={dl.nguon}
          khiBamAnh={khiBamAnh}
        />
      )}
      anhCua={(dl) => dl.anh}
      nhan={t.catalogue_sheet.chi_tiet_mau}
      nhanDangTai={t.phan_hoi.dang_tai_chi_tiet}
      chuLoi={() => t.catalogue_sheet.loi_tai_chi_tiet}
    >
      {children}
    </NganTruot>
  );
}
