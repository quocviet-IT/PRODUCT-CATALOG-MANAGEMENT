import { describe, it, expect } from "vitest";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { sql } from "@/db/client";
import * as schema from "@/db/schema";

/**
 * Data API cua Supabase (PostgREST) mo moi bang cua schema public cho ai cam khoa
 * publishable — va Supabase coi khoa do la CONG KHAI DUOC. Cai chan duy nhat la RLS.
 * Phat hien 03/12/2026: ca 8 bang khong bat RLS, vai tro anon co toan quyen doc/sua/xoa.
 *
 * Ung dung khong dung Data API: no noi Postgres bang vai tro `postgres` (chu bang,
 * vuot RLS), nen bat RLS khong kem policy nao = chan Data API ma khong chan ung dung.
 */
const bangs = (Object.values(schema) as unknown[]).filter((x): x is PgTable => x instanceof PgTable);

describe("khoa Data API", () => {
  it("doc duoc het cac bang trong schema", () => {
    expect(bangs.length).toBeGreaterThanOrEqual(8);
  });

  it.each(bangs.map((b) => [getTableConfig(b).name, b] as const))(
    "bang %s danh dau bat RLS trong schema.ts",
    (_ten, b) => {
      expect(getTableConfig(b).enableRLS).toBe(true);
    },
  );

  it("tren DB: moi bang public bat RLS, anon/authenticated khong co quyen gi", async () => {
    const rows = await sql<{ bang: string; rls: boolean; anon: boolean; auth: boolean }[]>`
      select c.relname as bang,
             c.relrowsecurity as rls,
             has_table_privilege('anon', c.oid, 'select,insert,update,delete,truncate,references,trigger') as anon,
             has_table_privilege('authenticated', c.oid, 'select,insert,update,delete,truncate,references,trigger') as auth
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
    `;
    expect(rows.length).toBeGreaterThanOrEqual(8);
    expect(rows.filter((r) => !r.rls || r.anon || r.auth)).toEqual([]);
  });

  it("tren DB: bang tao sau nay khong tu cap quyen cho anon/authenticated", async () => {
    const rows = await sql<{ quyen: string }[]>`
      select coalesce(defaclacl::text, '') as quyen
      from pg_default_acl
      where defaclrole = 'postgres'::regrole
        and defaclnamespace = 'public'::regnamespace
        and defaclobjtype in ('r', 'S')
    `;
    for (const r of rows) {
      expect(r.quyen).not.toMatch(/\banon=/);
      expect(r.quyen).not.toMatch(/\bauthenticated=/);
    }
  });

  // Supabase canh bao "Extension in Public": ham cua extension nam o public thi Data API
  // mo thanh RPC cho ai cam khoa publishable goi. 04/12/2026 pg_trgm con nam o public
  // (31 ham) — migration 0011 doi no sang schema extensions.
  it("tren DB: khong extension nao nam o schema public", async () => {
    const rows = await sql<{ ten: string }[]>`
      select extname as ten from pg_extension
      where extnamespace = 'public'::regnamespace
    `;
    expect(rows.map((r) => r.ten)).toEqual([]);
  });
});
