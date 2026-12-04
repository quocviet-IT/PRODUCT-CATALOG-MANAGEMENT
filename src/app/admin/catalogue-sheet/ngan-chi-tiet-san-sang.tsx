"use client";

import type { ReactNode } from "react";
import type { DuLieuChiTietSanSang } from "@/app/api/catalogue-sheet/san-sang/[dong]/route";
import { useChu } from "@/messages/dung-chu";
import { duongDanChiTietSanSang } from "@/modules/sheet/san-sang.view";
import { ChiTietSanSang } from "./chi-tiet-san-sang";
import { NganTruot } from "./ngan-truot";

/**
 * Ngan chi tiet cua bang READY TO SHIP (03/12/2026): bam mot dong mo ngan voi
 * ChiTietSanSang, bam anh xem anh to — cung co che voi ngan tab Catalogue-OL (NganTruot).
 *
 * Dong bam gui kem Ma va SKU (data-ma, data-sku): so dong khong phai khoa ben, may chu
 * kiem lai. 409 = tab vua doi, khong tim ra dung mon -> bao tai lai trang.
 */
export function NganChiTietSanSang({ children }: { children: ReactNode }) {
  const t = useChu();
  return (
    <NganTruot<DuLieuChiTietSanSang>
      duongDan={(o) =>
        duongDanChiTietSanSang(
          Number(o.dataset.dong),
          o.dataset.ma ?? null,
          o.dataset.sku ?? null,
        )
      }
      ve={(dl, khiBamAnh) => (
        <ChiTietSanSang
          t={t}
          d={dl.mon}
          anh={dl.anh}
          loiAnh={dl.loiAnh}
          khiBamAnh={khiBamAnh}
          ban={dl.ban}
          loiBan={dl.loiBan}
        />
      )}
      anhCua={(dl) => dl.anh}
      nhan={t.san_sang.chi_tiet_mon}
      nhanDangTai={t.san_sang.dang_tai_chi_tiet}
      chuLoi={(ma) => (ma === 409 ? t.san_sang.bang_vua_doi : t.san_sang.loi_tai_chi_tiet)}
    >
      {children}
    </NganTruot>
  );
}
