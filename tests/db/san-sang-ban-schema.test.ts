import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { getTableConfig } from "drizzle-orm/pg-core";
import { hanhDongBan, sanSangDaBan, sanSangNhatKyBan } from "@/db/schema";

/**
 * Hai bang cua nut Sold (04/12/2026). Kiem khai bao + tep migration, KHONG cham DB: bang
 * that chi co sau khi chay migration tren production — tests/db/rls.test.ts kiem RLS that.
 */

const THU_MUC = "src/db/migrations";
const tep = readdirSync(THU_MUC).find((f) => f.startsWith("0010_"));
const migration = tep === undefined ? "" : readFileSync(`${THU_MUC}/${tep}`, "utf8");

describe("bang nut Sold", () => {
  it("hai bang dung ten, deu bat RLS", () => {
    const a = getTableConfig(sanSangDaBan);
    const b = getTableConfig(sanSangNhatKyBan);
    expect([a.name, b.name]).toEqual(["san_sang_da_ban", "san_sang_nhat_ky_ban"]);
    expect([a.enableRLS, b.enableRLS]).toEqual([true, true]);
  });

  it("hanh dong chi co tich va bo_tich", () => {
    expect(hanhDongBan.enumValues).toEqual(["tich", "bo_tich"]);
  });

  it("xoa tai khoan KHONG xoa dau da ban hay nhat ky: SET NULL", () => {
    const fk = [
      ...getTableConfig(sanSangDaBan).foreignKeys,
      ...getTableConfig(sanSangNhatKyBan).foreignKeys,
    ];
    const theoTen = Object.fromEntries(fk.map((f) => [f.getName(), f.onDelete]));
    expect(Object.keys(theoTen).sort()).toEqual([
      "san_sang_da_ban_nguoi_ban_id_users_id_fk",
      "san_sang_nhat_ky_ban_nguoi_id_users_id_fk",
      "san_sang_nhat_ky_ban_sku_san_sang_da_ban_sku_fk",
    ]);
    expect(theoTen.san_sang_da_ban_nguoi_ban_id_users_id_fk).toBe("set null");
    expect(theoTen.san_sang_nhat_ky_ban_nguoi_id_users_id_fk).toBe("set null");
  });

  it("migration 0010: hai bang, RLS, thu quyen anon/authenticated, cho khoa toi da 5 giay", () => {
    expect(tep).toBe("0010_san_sang_da_ban.sql");
    expect(migration).toContain("SET LOCAL lock_timeout = '5s';--> statement-breakpoint");
    expect(migration).toContain('"hanh_dong_ban" AS ENUM(\'tich\', \'bo_tich\')');
    expect(migration).toContain('CREATE TABLE "san_sang_da_ban"');
    expect(migration).toContain('CREATE TABLE "san_sang_nhat_ky_ban"');
    expect(migration).toContain('ALTER TABLE "san_sang_da_ban" ENABLE ROW LEVEL SECURITY;');
    expect(migration).toContain('ALTER TABLE "san_sang_nhat_ky_ban" ENABLE ROW LEVEL SECURITY;');
    expect(migration).toContain(
      'REVOKE ALL ON TABLE "san_sang_da_ban", "san_sang_nhat_ky_ban" FROM anon, authenticated;',
    );
    expect(migration).toContain('"san_sang_nhat_ky_ban_sku_luc_idx"');
    expect(migration).toContain("DEFAULT clock_timestamp()");
  });
});
