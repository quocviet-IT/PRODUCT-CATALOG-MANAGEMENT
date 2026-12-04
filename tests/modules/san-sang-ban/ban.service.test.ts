import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { Tx } from "@/db/client";
import { sanSangDaBan, sanSangNhatKyBan, users } from "@/db/schema";
import type { MucQuyen } from "@/modules/nguoi-dung/nguoi-dung.model";
import {
  boTichDaBan,
  layLichSuBan,
  layMotTrangThaiBan,
  layTrangThaiBan,
  tichDaBan,
  type NguoiGhi,
} from "@/modules/san-sang-ban/ban.service";
import { withRollback } from "../../helpers/db";

/**
 * Chay tren DB that trong giao dich roi huy (withRollback) — khong de lai dong nao.
 * Nguoi dung gia tao ngay trong giao dich (email duoi .test); SKU gia "TEST-<uuid>".
 */

async function taoNguoi(tx: Tx, ten: string, mucQuyen: MucQuyen): Promise<NguoiGhi> {
  const id = randomUUID();
  const email = `${ten.toLowerCase()}-${id.slice(0, 8)}@vi-du.test`;
  await tx.insert(users).values({ id, email, fullName: ten, role: mucQuyen });
  return { id, mucQuyen, ten, email };
}

const skuGia = () => `TEST-${randomUUID()}`;

function nhatKy(tx: Tx, sku: string) {
  return tx.select().from(sanSangNhatKyBan).where(eq(sanSangNhatKyBan.sku, sku));
}

describe("tichDaBan", () => {
  it("lan dau: da ban, giu ten nguoi tich, ghi mot dong nhat ky tich", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const sku = skuGia();
      const kq = await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      expect(kq.ok).toBe(true);
      expect(kq.trangThai).toMatchObject({
        sku,
        daBan: true,
        nguoiBanId: lan.id,
        nguoiBanTen: "Lan",
        soLanHoanTac: 0,
      });
      expect(kq.trangThai?.banLuc).toBeInstanceOf(Date);
      const [dong] = await tx.select().from(sanSangDaBan).where(eq(sanSangDaBan.sku, sku));
      expect(dong).toMatchObject({ ma: "D90001", nguoiBanEmail: lan.email });
      const nk = await nhatKy(tx, sku);
      expect(nk).toHaveLength(1);
      expect(nk[0]).toMatchObject({
        ma: "D90001",
        hanhDong: "tich",
        nguoiId: lan.id,
        nguoiTen: "Lan",
        nguoiEmail: lan.email,
        laAdmin: false,
        lanHoanTac: null,
      });
    });
  });

  it("nguoi thu hai tich sau: da_ban, dau van cua nguoi dau, khong them nhat ky", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const mai = await taoNguoi(tx, "Mai", "sale");
      const sku = skuGia();
      await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      const kq = await tichDaBan({ sku, ma: "D90001", nguoi: mai }, tx);
      expect(kq).toMatchObject({
        ok: false,
        lyDo: "da_ban",
        trangThai: { daBan: true, nguoiBanId: lan.id, nguoiBanTen: "Lan" },
      });
      expect(await nhatKy(tx, sku)).toHaveLength(1);
    });
  });
});

describe("boTichDaBan", () => {
  it("nguoi tich bo 3 lan (nhat ky lan 1..3); lan thu 4 het_luot, dau giu nguyen", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const sku = skuGia();
      for (const lanThu of [1, 2, 3]) {
        await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
        const kq = await boTichDaBan({ sku, nguoi: lan }, tx);
        expect(kq).toMatchObject({
          ok: true,
          trangThai: {
            daBan: false,
            nguoiBanId: null,
            nguoiBanTen: "",
            banLuc: null,
            soLanHoanTac: lanThu,
          },
        });
      }
      await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      const kq = await boTichDaBan({ sku, nguoi: lan }, tx);
      expect(kq).toMatchObject({
        ok: false,
        lyDo: "het_luot",
        trangThai: { daBan: true, nguoiBanId: lan.id, soLanHoanTac: 3 },
      });
      const boTich = (await nhatKy(tx, sku)).filter((d) => d.hanhDong === "bo_tich");
      expect(boTich.map((d) => d.lanHoanTac).sort()).toEqual([1, 2, 3]);
      expect(boTich.every((d) => d.laAdmin === false)).toBe(true);
    });
  });

  it("sale khac nguoi tich: khong_phai_nguoi_tich, dau giu nguyen, khong ghi nhat ky", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const mai = await taoNguoi(tx, "Mai", "sale");
      const sku = skuGia();
      await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      const kq = await boTichDaBan({ sku, nguoi: mai }, tx);
      expect(kq).toMatchObject({
        ok: false,
        lyDo: "khong_phai_nguoi_tich",
        trangThai: { daBan: true, nguoiBanId: lan.id },
      });
      expect(await nhatKy(tx, sku)).toHaveLength(1);
    });
  });

  it("admin bo tich: khong tang luot, nhat ky la_admin va lan_hoan_tac NULL — ke ca khi het luot", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const sep = await taoNguoi(tx, "Hoa", "admin");
      const sku = skuGia();
      for (let i = 0; i < 3; i++) {
        await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
        await boTichDaBan({ sku, nguoi: lan }, tx);
      }
      await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      const kq = await boTichDaBan({ sku, nguoi: sep }, tx);
      expect(kq).toMatchObject({ ok: true, trangThai: { daBan: false, soLanHoanTac: 3 } });
      const cuoi = (await nhatKy(tx, sku)).filter((d) => d.nguoiId === sep.id);
      expect(cuoi).toHaveLength(1);
      expect(cuoi[0]).toMatchObject({
        hanhDong: "bo_tich",
        laAdmin: true,
        lanHoanTac: null,
        nguoiTen: "Hoa",
      });
    });
  });

  it("chua tung co dong: chua_ban, trangThai null; da bo tich roi: chua_ban kem trang thai", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const sku = skuGia();
      expect(await boTichDaBan({ sku, nguoi: lan }, tx)).toEqual({
        ok: false,
        lyDo: "chua_ban",
        trangThai: null,
      });
      await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      await boTichDaBan({ sku, nguoi: lan }, tx);
      expect(await boTichDaBan({ sku, nguoi: lan }, tx)).toMatchObject({
        ok: false,
        lyDo: "chua_ban",
        trangThai: { daBan: false, soLanHoanTac: 1 },
      });
    });
  });
});

describe("doc", () => {
  it("lich su: moi nhat truoc, gio Viet Nam, khong kem email", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const sep = await taoNguoi(tx, "Hoa", "admin");
      const sku = skuGia();
      await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      await boTichDaBan({ sku, nguoi: lan }, tx);
      await tichDaBan({ sku, ma: "D90001", nguoi: lan }, tx);
      await boTichDaBan({ sku, nguoi: sep }, tx);
      const ls = await layLichSuBan(sku, tx);
      expect(ls.map((m) => [m.hanhDong, m.ten, m.laAdmin, m.lanHoanTac])).toEqual([
        ["bo_tich", "Hoa", true, null],
        ["tich", "Lan", false, null],
        ["bo_tich", "Lan", false, 1],
        ["tich", "Lan", false, null],
      ]);
      for (const m of ls) expect(m.lucHienThi).toMatch(/^\d{2}:\d{2} \d{2}\/\d{2}$/);
      expect(JSON.stringify(ls)).not.toContain("@");
    });
  });

  it("layTrangThaiBan co ca dong da bo tich; layMotTrangThaiBan tra null khi chua co dong", async () => {
    await withRollback(async (tx) => {
      const lan = await taoNguoi(tx, "Lan", "sale");
      const a = skuGia();
      const b = skuGia();
      await tichDaBan({ sku: a, ma: "D90001", nguoi: lan }, tx);
      await tichDaBan({ sku: b, ma: "C90003", nguoi: lan }, tx);
      await boTichDaBan({ sku: b, nguoi: lan }, tx);
      const tatCa = await layTrangThaiBan(tx);
      expect(tatCa.find((x) => x.sku === a)).toMatchObject({ daBan: true, soLanHoanTac: 0 });
      expect(tatCa.find((x) => x.sku === b)).toMatchObject({ daBan: false, soLanHoanTac: 1 });
      expect(await layMotTrangThaiBan(a, tx)).toMatchObject({ sku: a, daBan: true });
      expect(await layMotTrangThaiBan(skuGia(), tx)).toBeNull();
    });
  });
});
