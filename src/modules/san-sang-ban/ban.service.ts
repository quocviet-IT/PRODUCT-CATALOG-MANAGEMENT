import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, type Tx } from "@/db/client";
import { sanSangDaBan, sanSangNhatKyBan } from "@/db/schema";
import { dinhDangLucNgan } from "@/lib/date";
import {
  quyenBoTich,
  type MucLichSuBan,
  type NguoiThaoTac,
  type TrangThaiBan,
} from "./ban.model";

/**
 * Ghi va doc dau da ban cua READY TO SHIP (04/12/2026). Moi ham nhan `tx?` nhu cac service
 * khac — test chay trong giao dich roi huy. Truy van chay TUAN TU: pool Postgres cua app
 * chi co mot ket noi (max: 1).
 *
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-sold-design.md
 */

type Handle = Tx | typeof db;
const h = (tx?: Tx): Handle => tx ?? db;

/** Dung giao dich cua nguoi goi neu co, khong thi mo giao dich moi. */
function trongGiaoDich<T>(tx: Tx | undefined, fn: (t: Tx) => Promise<T>): Promise<T> {
  return tx ? fn(tx) : db.transaction(fn);
}

/** Nguoi dang bam, kem ten va email chep vao dong (con doc duoc khi tai khoan bi xoa). */
export type NguoiGhi = NguoiThaoTac & { ten: string; email: string };

export type KetQuaGhi =
  | { ok: true; trangThai: TrangThaiBan }
  | {
      ok: false;
      lyDo: "da_ban" | "chua_ban" | "khong_phai_nguoi_tich";
      trangThai: TrangThaiBan | null;
    };

/** Lich su trong ngan chi tiet: 20 dong moi nhat la du. */
export const SO_DONG_LICH_SU = 20;

const COT = {
  sku: sanSangDaBan.sku,
  daBan: sanSangDaBan.daBan,
  nguoiBanId: sanSangDaBan.nguoiBanId,
  nguoiBanTen: sanSangDaBan.nguoiBanTen,
  banLuc: sanSangDaBan.banLuc,
  soLanHoanTac: sanSangDaBan.soLanHoanTac,
};

/** Moi dong trang thai, ke ca dong da bo tich — vai tram dong la cung. */
export async function layTrangThaiBan(tx?: Tx): Promise<TrangThaiBan[]> {
  return h(tx).select(COT).from(sanSangDaBan);
}

export async function layMotTrangThaiBan(sku: string, tx?: Tx): Promise<TrangThaiBan | null> {
  const [tt] = await h(tx).select(COT).from(sanSangDaBan).where(eq(sanSangDaBan.sku, sku));
  return tt ?? null;
}

/**
 * Tich da ban. Nguoi bam truoc thang: UPDATE co dieu kien da_ban = false — hai sale bam cung
 * luc thi cau thu hai cho khoa dong, chay lai dieu kien, thay da_ban = true va khong cap nhat
 * dong nao.
 */
export async function tichDaBan(
  { sku, ma, nguoi }: { sku: string; ma: string | null; nguoi: NguoiGhi },
  tx?: Tx,
): Promise<KetQuaGhi> {
  return trongGiaoDich(tx, async (t) => {
    await t.insert(sanSangDaBan).values({ sku, ma }).onConflictDoNothing();
    const [moi] = await t
      .update(sanSangDaBan)
      .set({
        daBan: true,
        ma,
        nguoiBanId: nguoi.id,
        nguoiBanTen: nguoi.ten,
        nguoiBanEmail: nguoi.email,
        banLuc: sql`now()`,
        capNhatLuc: sql`now()`,
      })
      .where(and(eq(sanSangDaBan.sku, sku), eq(sanSangDaBan.daBan, false)))
      .returning(COT);
    if (moi === undefined) {
      return { ok: false, lyDo: "da_ban", trangThai: await layMotTrangThaiBan(sku, t) };
    }
    await t.insert(sanSangNhatKyBan).values({
      sku,
      ma,
      hanhDong: "tich",
      nguoiId: nguoi.id,
      nguoiTen: nguoi.ten,
      nguoiEmail: nguoi.email,
    });
    return { ok: true, trangThai: moi };
  });
}

/**
 * Bo tich. Khoa dong (FOR UPDATE) roi moi ap luat: hai lan bo tich cung luc thi lan sau thay
 * mon da ve chua ban (chua_ban), khong ghi hai dong nhat ky. Khong gioi han so lan
 * (04/12/2026); so_lan_hoan_tac van dem lan bo tich khong phai admin, chi de tra cuu.
 */
export async function boTichDaBan(
  { sku, nguoi }: { sku: string; nguoi: NguoiGhi },
  tx?: Tx,
): Promise<KetQuaGhi> {
  return trongGiaoDich(tx, async (t) => {
    const [dong] = await t
      .select({ ...COT, ma: sanSangDaBan.ma })
      .from(sanSangDaBan)
      .where(eq(sanSangDaBan.sku, sku))
      .for("update");
    if (dong === undefined) return { ok: false, lyDo: "chua_ban", trangThai: null };
    const { ma, ...cu } = dong;
    const q = quyenBoTich(cu, nguoi);
    if (q !== "duoc" && q !== "duoc_admin") return { ok: false, lyDo: q, trangThai: cu };

    const laAdmin = q === "duoc_admin";
    const [moi] = await t
      .update(sanSangDaBan)
      .set({
        daBan: false,
        nguoiBanId: null,
        nguoiBanTen: "",
        nguoiBanEmail: "",
        banLuc: null,
        soLanHoanTac: laAdmin ? cu.soLanHoanTac : cu.soLanHoanTac + 1,
        capNhatLuc: sql`now()`,
      })
      .where(eq(sanSangDaBan.sku, sku))
      .returning(COT);
    await t.insert(sanSangNhatKyBan).values({
      sku,
      ma,
      hanhDong: "bo_tich",
      nguoiId: nguoi.id,
      nguoiTen: nguoi.ten,
      nguoiEmail: nguoi.email,
      laAdmin,
      lanHoanTac: laAdmin ? null : moi.soLanHoanTac,
    });
    return { ok: true, trangThai: moi };
  });
}

/** 20 lan tich/bo tich moi nhat cua mot SKU, moi nhat truoc — khong kem email. */
export async function layLichSuBan(sku: string, tx?: Tx): Promise<MucLichSuBan[]> {
  const ds = await h(tx)
    .select({
      hanhDong: sanSangNhatKyBan.hanhDong,
      ten: sanSangNhatKyBan.nguoiTen,
      laAdmin: sanSangNhatKyBan.laAdmin,
      luc: sanSangNhatKyBan.luc,
    })
    .from(sanSangNhatKyBan)
    .where(eq(sanSangNhatKyBan.sku, sku))
    .orderBy(desc(sanSangNhatKyBan.luc), desc(sanSangNhatKyBan.id))
    .limit(SO_DONG_LICH_SU);
  return ds.map(({ luc, ...m }) => ({ ...m, lucHienThi: dinhDangLucNgan(luc) }));
}
