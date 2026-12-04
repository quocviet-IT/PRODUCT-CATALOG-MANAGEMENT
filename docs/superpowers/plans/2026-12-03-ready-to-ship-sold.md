# READY TO SHIP: nút Sold — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every row of READY TO SHIP (`/admin/catalogue-sheet?xem=san-sang`) gets a Sold button: a sale ticks the piece they closed, the system stores who and when, and a piece can be unticked at most 3 times (admins always, not counted).

**Architecture:** Two new tables keyed by SKU (current state + append-only log) behind a pure rules module (`ban.model.ts`) and a DB service (`ban.service.ts`). The browser reaches them through two server actions (tick / untick), one GET route (refresh) and the existing item-detail route (history). The table stays a server component; only the Sold cell (`NutBan`) is client, fed by a `DauBanProvider` that holds SKU → state and refreshes on focus and every 60 s.

**Tech Stack:** Next.js 16 App Router (server actions, route handlers), React 19, Tailwind v4 (`hp-*` tokens), Drizzle ORM 0.45 + drizzle-kit 0.31 on Supabase Postgres, Vitest (node env, no DOM).

**Spec:** `docs/superpowers/specs/2026-12-03-ready-to-ship-sold-design.md`

## Global Constraints

- Repo is PUBLIC. Stage files one by one (`git add <path>`); never `git add -A` / `git add .`. No real data: fake SKUs `9000xx`, fake e-mails `…@vi-du.test`, fake names (Lan, Mai, Hoa). Never write a spreadsheet ID.
- Every commit message ends with the line `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (after a blank line). Write the message to a file and use `git commit -F <file>`.
- Do NOT push, merge, or run `npm run db:migrate` / `drizzle-kit migrate` / `drizzle-kit push`. The controller runs the migration.
- DB tests run against the PRODUCTION database inside `withRollback` (tests/helpers/db.ts) — never write to the DB outside it.
- DB queries run sequentially (`await` one after another). Never `Promise.all` over queries: the app's Postgres pool has `max: 1`.
- Every new table calls `.enableRLS()` (tests/db/rls.test.ts enforces it on the real DB).
- Permission checks use `mucQuyen` ('admin' | 'sale'), never `role`.
- `"use server"` files export only async functions.
- Code comments: Vietnamese WITHOUT diacritics. User-visible strings only in `src/messages/vi.ts` and `src/messages/en.ts` (same keys in both; `BoChu` type enforces it).
- Components are tested with `renderToStaticMarkup(createElement(X, props, child))`. Never pass `children` inside the props object (lint rule `react/no-children-prop`). Client components that call `useChu()` need `vi.mock("@/messages/dung-chu", …)` (pattern in each test below).
- `SO_LAN_HOAN_TAC_TOI_DA = 3` (undos per piece, counted across everyone; admin undos not counted).
- Display time = Vietnam time, format `HH:mm dd/MM`, e.g. `"14:32 03/12"`, formatted on the server.
- SKU from the browser: string, trimmed at both ends only, 1–200 characters. Internal newlines are kept (`"900101,\n900102"` is ONE SKU).
- History in the drawer: newest first, at most 20 rows.
- Refresh: on `visibilitychange`/`focus` when visible, and every `60_000` ms while visible.
- Sold column sits immediately after the Mã column.
- No user id or e-mail is ever sent to the browser (only display name + formatted time).
- API responses carry `Cache-Control: private, no-store`.
- Shell: Git Bash on Windows; the working directory resets between calls, so prefix commands with `cd /c/Users/pit010/catalogue-quote-system &&`.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/db/schema.ts` (modify) | enum `hanh_dong_ban`, tables `san_sang_da_ban`, `san_sang_nhat_ky_ban` |
| `src/db/migrations/0010_san_sang_da_ban.sql` (+ meta) | migration 0010 |
| `src/lib/date.ts` (modify) | `dinhDangLucNgan` → `"14:32 03/12"` |
| `src/modules/san-sang-ban/ban.model.ts` | pure rules: who may untick, remaining undos, display shape, SKU checks |
| `src/modules/san-sang-ban/ban.service.ts` | server-only DB reads/writes (tick, untick, read all, read one, history) |
| `src/app/admin/catalogue-sheet/ban-actions.ts` | server actions `tichDaBanAction`, `boTichDaBanAction` |
| `src/app/api/catalogue-sheet/san-sang/da-ban/route.ts` | GET all Sold states for the viewer (refresh) |
| `src/app/api/catalogue-sheet/san-sang/[dong]/route.ts` (modify) | add `ban` + `loiBan` to the drawer payload |
| `src/messages/vi.ts`, `src/messages/en.ts` (modify) | Sold strings |
| `src/app/admin/catalogue-sheet/dau-ban.tsx` | client context: SKU → state, refresh, run actions; `ThongBaoDocSold` |
| `src/app/admin/catalogue-sheet/nut-ban.tsx` | client Sold cell `NutBan` + pure text helpers |
| `src/app/admin/catalogue-sheet/lich-su-ban.tsx` | drawer section `MucSold` |
| `bang-san-sang.tsx`, `san-sang.tsx`, `page.tsx`, `ngan-truot.tsx`, `chi-tiet-san-sang.tsx`, `ngan-chi-tiet-san-sang.tsx` (modify) | wiring |

---

### Task 1: Tables and migration 0010

**Files:**
- Modify: `src/db/schema.ts` (append after the `gopY` table, currently the last lines of the file)
- Create: `src/db/migrations/0010_san_sang_da_ban.sql`, `src/db/migrations/meta/0010_snapshot.json`; Modify: `src/db/migrations/meta/_journal.json` (both meta files are written by drizzle-kit)
- Test: `tests/db/san-sang-ban-schema.test.ts`

**Interfaces:**
- Produces: `hanhDongBan` (pgEnum `hanh_dong_ban`: `"tich" | "bo_tich"`), `sanSangDaBan` (table `san_sang_da_ban`), `sanSangNhatKyBan` (table `san_sang_nhat_ky_ban`) exported from `@/db/schema`. Column property names exactly as in Step 3.

- [ ] **Step 1: Write the failing test** — create `tests/db/san-sang-ban-schema.test.ts`:

```ts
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
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/db/san-sang-ban-schema.test.ts`
Expected: FAIL — `hanhDongBan` / `sanSangDaBan` are not exported from `@/db/schema`.

- [ ] **Step 3: Add the tables** — append to the end of `src/db/schema.ts` (all needed imports — `sql`, `pgTable`, `uuid`, `text`, `integer`, `boolean`, `timestamp`, `pgEnum`, `index` — are already imported at the top of the file):

```ts

/**
 * NUT SOLD cua READY TO SHIP (04/12/2026): sale chot don mon nao thi tich mon do.
 *
 * Chi luu tren web — Vercel khong ghi duoc Google Sheet, va anh chot 03/12/2026 "sheet
 * khong doi". Khoa theo SKU vi SKU la tung MON (mot Ma co the co nhieu mon cung mau).
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-sold-design.md
 */
export const hanhDongBan = pgEnum("hanh_dong_ban", ["tich", "bo_tich"]);

/**
 * Trang thai HIEN TAI, moi SKU mot dong. Bo tich KHONG xoa dong: dong giu so_lan_hoan_tac
 * — xoa di la tra lai 3 luot cho mon do.
 */
export const sanSangDaBan = pgTable("san_sang_da_ban", {
  /** SKU dung nhu o tren tab (mapper da cat khoang trang hai dau). */
  sku: text("sku").primaryKey(),
  /** Ma luc tich gan nhat — de doc lich su khi mon da roi tab. */
  ma: text("ma"),
  daBan: boolean("da_ban").notNull().default(false),
  /**
   * Nguoi dang giu dau da ban. NULL khi chua ban, hoac khi tai khoan do bi xoa sau nay
   * — luc do khong ai khop id nua nen chi admin bo tich duoc.
   */
  nguoiBanId: uuid("nguoi_ban_id").references(() => users.id, { onDelete: "set null" }),
  /** Chep luc tich, de con doc duoc khi tai khoan da bi xoa. */
  nguoiBanTen: text("nguoi_ban_ten").notNull().default(""),
  nguoiBanEmail: text("nguoi_ban_email").notNull().default(""),
  banLuc: timestamp("ban_luc", { withTimezone: true }),
  /** So lan bo tich KHONG phai admin, 0..3 — dem chung moi nguoi. */
  soLanHoanTac: integer("so_lan_hoan_tac").notNull().default(0),
  capNhatLuc: timestamp("cap_nhat_luc", { withTimezone: true }).notNull().defaultNow(),
}).enableRLS();

/** Moi lan tich / bo tich mot dong — khong sua, khong xoa. */
export const sanSangNhatKyBan = pgTable("san_sang_nhat_ky_ban", {
  id: uuid("id").primaryKey().defaultRandom(),
  sku: text("sku").notNull().references(() => sanSangDaBan.sku),
  /** Chep luc ghi. */
  ma: text("ma"),
  hanhDong: hanhDongBan("hanh_dong").notNull(),
  nguoiId: uuid("nguoi_id").references(() => users.id, { onDelete: "set null" }),
  nguoiTen: text("nguoi_ten").notNull().default(""),
  nguoiEmail: text("nguoi_email").notNull().default(""),
  /** Bo tich bang quyen admin — khong tinh vao 3 luot. */
  laAdmin: boolean("la_admin").notNull().default(false),
  /** Lan bo tich thu may (1..3); NULL voi lan tich va lan admin. */
  lanHoanTac: integer("lan_hoan_tac"),
  /**
   * clock_timestamp() chu khong phai now(): now() dung yen ca giao dich, nen hai dong ghi
   * trong mot giao dich (test, hay sau nay mot thao tac gop) se cung moc va lich su mat
   * thu tu. Ngoai test moi thao tac la mot giao dich rieng — hai ham cho cung ket qua.
   */
  luc: timestamp("luc", { withTimezone: true }).notNull().default(sql`clock_timestamp()`),
}, (t) => [index("san_sang_nhat_ky_ban_sku_luc_idx").on(t.sku, t.luc)]).enableRLS();
```

- [ ] **Step 4: Generate the migration**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx drizzle-kit generate --name san_sang_da_ban`
Expected: writes `src/db/migrations/0010_san_sang_da_ban.sql`, `meta/0010_snapshot.json`, and a new entry (idx 10) in `meta/_journal.json`. It does not connect to the DB. The SQL must contain only the new enum, the two tables, their foreign keys, the index and the RLS statements — if it contains anything about other tables, STOP and report it (do not hand-delete it).

- [ ] **Step 5: Hand-edit the migration SQL**

Open `src/db/migrations/0010_san_sang_da_ban.sql`:
1. Put these lines at the very top (before the first generated statement):

```sql
-- Nut Sold cua READY TO SHIP (04/12/2026): trang thai da ban theo SKU + nhat ky tich/bo tich.
-- Ca hai bang bat RLS va KHONG co policy: Data API (anon/authenticated) bi tu choi het, ung
-- dung noi bang vai tro `postgres` (chu bang, vuot RLS) van doc ghi binh thuong.
-- lock_timeout: dung chay neu phai doi khoa qua 5 giay, thay vi xep hang lam treo web.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
```

2. Make sure both `ALTER TABLE "san_sang_da_ban" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint` and `ALTER TABLE "san_sang_nhat_ky_ban" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint` are present (drizzle-kit normally emits them for `.enableRLS()`; add them right after the matching `CREATE TABLE` if missing).
3. Make sure the last generated statement ends with `--> statement-breakpoint`, then append at the very end:

```sql
-- Lop thu hai: 0009 da chan quyen mac dinh cho bang moi; ghi ro them o day cho chac.
REVOKE ALL ON TABLE "san_sang_da_ban", "san_sang_nhat_ky_ban" FROM anon, authenticated;
```

- [ ] **Step 6: Run the test to verify it passes**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/db/san-sang-ban-schema.test.ts && npx tsc --noEmit`
Expected: 4 tests PASS; tsc exits 0. (Do NOT run `tests/db/rls.test.ts` or the full suite now: the real tables only exist after the controller runs the migration.)

- [ ] **Step 7: Commit**

```bash
cd /c/Users/pit010/catalogue-quote-system
git add src/db/schema.ts src/db/migrations/0010_san_sang_da_ban.sql src/db/migrations/meta/0010_snapshot.json src/db/migrations/meta/_journal.json tests/db/san-sang-ban-schema.test.ts
git commit -F <message-file>
```
Message: `feat(ready to ship): bảng lưu dấu đã bán và nhật ký (migration 0010)` + blank line + trailer.

---

### Task 2: Display time + pure Sold rules

**Files:**
- Modify: `src/lib/date.ts` (append), `tests/lib/date.test.ts` (import line + new describe)
- Create: `src/modules/san-sang-ban/ban.model.ts`
- Test: `tests/modules/san-sang-ban/ban.model.test.ts`

**Interfaces:**
- Consumes: `MucQuyen` from `@/modules/nguoi-dung/nguoi-dung.model`.
- Produces (exact names, used by Tasks 3–6):
  - `dinhDangLucNgan(d: Date): string` in `@/lib/date`
  - from `@/modules/san-sang-ban/ban.model`: `SO_LAN_HOAN_TAC_TOI_DA`, types `TrangThaiBan`, `NguoiThaoTac`, `QuyenBoTich`, `DauBanXem`, `MucLichSuBan`, `LyDoBan`, `KetQuaBan`; functions `quyenBoTich`, `conLaiHoanTac`, `tenHienThi`, `xemDauBan`, `dauBanTrong`, `chuanHoaSku`, `timMonTheoSku`.

- [ ] **Step 1: Write the failing date test** — in `tests/lib/date.test.ts` change the import to `import { dinhDangLuc, dinhDangLucNgan, dinhDangNgay } from "@/lib/date";` and append:

```ts
describe("dinhDangLucNgan", () => {
  it("gio Viet Nam, khong nam: 07:32 UTC la 14:32 03/12", () => {
    expect(dinhDangLucNgan(new Date("2026-12-03T07:32:00Z"))).toBe("14:32 03/12");
  });

  it("qua nua dem gio Viet Nam thi sang ngay sau, gio ghi 00 chu khong phai 24", () => {
    expect(dinhDangLucNgan(new Date("2026-12-03T17:05:00Z"))).toBe("00:05 04/12");
  });
});
```

- [ ] **Step 2: Write the failing model test** — create `tests/modules/san-sang-ban/ban.model.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  SO_LAN_HOAN_TAC_TOI_DA,
  chuanHoaSku,
  conLaiHoanTac,
  dauBanTrong,
  quyenBoTich,
  tenHienThi,
  timMonTheoSku,
  xemDauBan,
  type NguoiThaoTac,
  type TrangThaiBan,
} from "@/modules/san-sang-ban/ban.model";

/** Ba nguoi gia: hai sale, mot admin. */
const LAN: NguoiThaoTac = { id: "00000000-0000-4000-8000-00000000a001", mucQuyen: "sale" };
const MAI: NguoiThaoTac = { id: "00000000-0000-4000-8000-00000000a002", mucQuyen: "sale" };
const SEP: NguoiThaoTac = { id: "00000000-0000-4000-8000-00000000a003", mucQuyen: "admin" };

/** Mac dinh: Lan da tich mon 900001 luc 14:32 03/12 (gio Viet Nam), chua bo lan nao. */
function tt(p: Partial<TrangThaiBan> = {}): TrangThaiBan {
  return {
    sku: "900001",
    daBan: true,
    nguoiBanId: LAN.id,
    nguoiBanTen: "Lan",
    banLuc: new Date("2026-12-03T07:32:00Z"),
    soLanHoanTac: 0,
    ...p,
  };
}

const DA_BO = { daBan: false, nguoiBanId: null, nguoiBanTen: "", banLuc: null } as const;

describe("quyenBoTich", () => {
  it("chua co dong hoac dang chua ban: chua_ban — ke ca admin", () => {
    expect(quyenBoTich(null, LAN)).toBe("chua_ban");
    expect(quyenBoTich(tt(DA_BO), SEP)).toBe("chua_ban");
  });

  it("admin luon bo duoc, ke ca khi da het luot", () => {
    expect(quyenBoTich(tt(), SEP)).toBe("duoc_admin");
    expect(quyenBoTich(tt({ soLanHoanTac: 3 }), SEP)).toBe("duoc_admin");
  });

  it("sale khong phai nguoi tich: khong duoc", () => {
    expect(quyenBoTich(tt(), MAI)).toBe("khong_phai_nguoi_tich");
  });

  it("nguoi tich con luot: duoc; da bo du 3 lan: het_luot", () => {
    expect(quyenBoTich(tt({ soLanHoanTac: 2 }), LAN)).toBe("duoc");
    expect(quyenBoTich(tt({ soLanHoanTac: 3 }), LAN)).toBe("het_luot");
  });

  it("tai khoan nguoi tich da bi xoa (id NULL): chi admin bo duoc", () => {
    const mo = tt({ nguoiBanId: null });
    expect(quyenBoTich(mo, LAN)).toBe("khong_phai_nguoi_tich");
    expect(quyenBoTich(mo, SEP)).toBe("duoc_admin");
  });
});

describe("conLaiHoanTac", () => {
  it("chua co dong = 3; dem lui theo so lan; khong bao gio am", () => {
    expect(SO_LAN_HOAN_TAC_TOI_DA).toBe(3);
    expect(conLaiHoanTac(null)).toBe(3);
    expect(conLaiHoanTac(tt({ soLanHoanTac: 1 }))).toBe(2);
    expect(conLaiHoanTac(tt({ soLanHoanTac: 3 }))).toBe(0);
    expect(conLaiHoanTac(tt({ soLanHoanTac: 7 }))).toBe(0);
  });
});

describe("tenHienThi", () => {
  it("ho ten da cat khoang trang; rong thi lay phan truoc @ cua email", () => {
    expect(tenHienThi("  Lan Nguyen ", "lan@vi-du.test")).toBe("Lan Nguyen");
    expect(tenHienThi("   ", "mai.tran@vi-du.test")).toBe("mai.tran");
  });
});

describe("xemDauBan", () => {
  it("da ban: ten, gio Viet Nam, so lan con lai, quyen cua NGUOI XEM", () => {
    expect(xemDauBan(tt({ soLanHoanTac: 1 }), LAN)).toEqual({
      sku: "900001",
      daBan: true,
      ten: "Lan",
      lucHienThi: "14:32 03/12",
      conLai: 2,
      boTich: "duoc",
    });
    expect(xemDauBan(tt(), MAI).boTich).toBe("khong");
    expect(xemDauBan(tt(), SEP).boTich).toBe("duoc_admin");
    expect(xemDauBan(tt({ soLanHoanTac: 3 }), LAN).boTich).toBe("khong");
  });

  it("da bo tich: khong ten, khong gio, van giu so lan con lai", () => {
    expect(xemDauBan(tt({ ...DA_BO, soLanHoanTac: 2 }), LAN)).toEqual({
      sku: "900001",
      daBan: false,
      ten: "",
      lucHienThi: null,
      conLai: 1,
      boTich: "khong",
    });
  });

  it("khong lo id hay email xuong trinh duyet", () => {
    const json = JSON.stringify(xemDauBan(tt(), SEP));
    expect(json).not.toContain(LAN.id);
    expect(json).not.toContain("@");
  });
});

describe("dauBanTrong", () => {
  it("mon chua ai tich bao gio: chua ban, con du 3 lan", () => {
    expect(dauBanTrong("900002")).toEqual({
      sku: "900002",
      daBan: false,
      ten: "",
      lucHienThi: null,
      conLai: 3,
      boTich: "khong",
    });
  });
});

describe("chuanHoaSku", () => {
  it("cat khoang trang hai dau, giu xuong dong o giua (SKU cap nhan gop mot dong)", () => {
    expect(chuanHoaSku(" 900001 ")).toBe("900001");
    expect(chuanHoaSku("900101,\n900102")).toBe("900101,\n900102");
  });

  it.each([
    ["khong phai chuoi", 900001],
    ["undefined", undefined],
    ["chi khoang trang", "   "],
    ["dai hon 200 ky tu", "9".repeat(201)],
  ])("%s: null", (_ten, tho) => {
    expect(chuanHoaSku(tho)).toBeNull();
  });

  it("dung 200 ky tu: nhan", () => {
    expect(chuanHoaSku("9".repeat(200))).toBe("9".repeat(200));
  });
});

describe("timMonTheoSku", () => {
  const ds = [
    { dong: 4, sku: "900001" },
    { dong: 5, sku: "900002" },
    { dong: 6, sku: "900002" },
    { dong: 7, sku: null },
    { dong: 8, sku: "900101,\n900102" },
  ];

  it("dung mot dong: tra mon do", () => {
    expect(timMonTheoSku(ds, "900001")).toEqual({ mon: ds[0] });
  });

  it("khong co: khong_con_tren_tab; tu hai dong: sku_trung", () => {
    expect(timMonTheoSku(ds, "999999")).toEqual({ loi: "khong_con_tren_tab" });
    expect(timMonTheoSku(ds, "900002")).toEqual({ loi: "sku_trung" });
  });

  it("so sanh y het — khong gop khoang trang hay xuong dong", () => {
    expect(timMonTheoSku(ds, "900101,\n900102")).toEqual({ mon: ds[4] });
    expect(timMonTheoSku(ds, "900101, 900102")).toEqual({ loi: "khong_con_tren_tab" });
  });
});
```

- [ ] **Step 3: Run both tests to verify they fail**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/lib/date.test.ts tests/modules/san-sang-ban/ban.model.test.ts`
Expected: FAIL — `dinhDangLucNgan` not exported; module `@/modules/san-sang-ban/ban.model` not found.

- [ ] **Step 4: Implement `dinhDangLucNgan`** — append to `src/lib/date.ts`:

```ts

/**
 * "14:32 03/12" — moc ngan cho nhan Da ban (04/12/2026): gio Viet Nam, khong nam.
 *
 * hourCycle "h23" chu khong phai hour12: false: vai ban Intl in nua dem thanh "24:05" khi
 * chi dat hour12: false. Chuoi dinh dang san o may chu nen trinh duyet in y het.
 */
export function dinhDangLucNgan(d: Date): string {
  const p = new Intl.DateTimeFormat("en-GB", {
    timeZone: MUI_GIO_VN,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const o = Object.fromEntries(p.map((x) => [x.type, x.value]));
  return `${o.hour}:${o.minute} ${o.day}/${o.month}`;
}
```

- [ ] **Step 5: Implement the model** — create `src/modules/san-sang-ban/ban.model.ts`:

```ts
import { dinhDangLucNgan } from "@/lib/date";
import type { MucQuyen } from "@/modules/nguoi-dung/nguoi-dung.model";

/**
 * Luat cua nut Sold o READY TO SHIP (04/12/2026). Ham THUAN — khong cham DB, khong cham
 * Supabase — nen moi luat kiem duoc bang test.
 *
 * Anh chot 03/12/2026: chi NGUOI DA TICH bo tich duoc, toi da 3 lan moi mon (dem chung moi
 * nguoi); admin luon bo duoc va khong tinh luot. Het 3 lan thi lan tich ke tiep la chot.
 * Thiet ke: docs/superpowers/specs/2026-12-03-ready-to-ship-sold-design.md
 */

export const SO_LAN_HOAN_TAC_TOI_DA = 3;

/** Mot dong bang san_sang_da_ban, chi cac cot luat can. */
export type TrangThaiBan = {
  sku: string;
  daBan: boolean;
  nguoiBanId: string | null;
  nguoiBanTen: string;
  banLuc: Date | null;
  soLanHoanTac: number;
};

/** Nguoi dang bam hay dang xem — tap con cua NguoiDung (auth/guard). */
export type NguoiThaoTac = { id: string; mucQuyen: MucQuyen };

export type QuyenBoTich =
  | "chua_ban"
  | "duoc_admin"
  | "khong_phai_nguoi_tich"
  | "het_luot"
  | "duoc";

/** Thu tu kiem la mot phan cua luat: admin dung TRUOC "khong phai nguoi tich" va "het luot". */
export function quyenBoTich(tt: TrangThaiBan | null, nguoi: NguoiThaoTac): QuyenBoTich {
  if (tt === null || !tt.daBan) return "chua_ban";
  if (nguoi.mucQuyen === "admin") return "duoc_admin";
  // Tai khoan nguoi tich bi xoa -> nguoiBanId NULL -> khong ai khop: chi admin bo duoc.
  if (tt.nguoiBanId !== nguoi.id) return "khong_phai_nguoi_tich";
  if (tt.soLanHoanTac >= SO_LAN_HOAN_TAC_TOI_DA) return "het_luot";
  return "duoc";
}

/** So lan bo tich con lai cua MON (khong phai cua mot nguoi). Chua co dong = 3. */
export function conLaiHoanTac(tt: TrangThaiBan | null): number {
  return Math.max(0, SO_LAN_HOAN_TAC_TOI_DA - (tt?.soLanHoanTac ?? 0));
}

/** Ten hien thi: ho ten da cat khoang trang; rong thi lay phan truoc @ cua email. */
export function tenHienThi(fullName: string, email: string): string {
  return fullName.trim() || email.split("@")[0];
}

/**
 * Dau da ban cua MOT mon nhu MOT nguoi xem thay — thu duy nhat xuong trinh duyet. Khong co
 * id hay email cua ai: trinh duyet chi can ten, gio, va nguoi DANG XEM co bo tich duoc khong.
 */
export type DauBanXem = {
  sku: string;
  daBan: boolean;
  /** Ten nguoi dang giu dau da ban; "" khi chua ban. */
  ten: string;
  /** "14:32 03/12" gio Viet Nam, dinh dang san o may chu; null khi chua ban. */
  lucHienThi: string | null;
  /** So lan bo tich con lai cua mon. */
  conLai: number;
  boTich: "duoc" | "duoc_admin" | "khong";
};

export function xemDauBan(tt: TrangThaiBan, nguoiXem: NguoiThaoTac): DauBanXem {
  const q = quyenBoTich(tt, nguoiXem);
  return {
    sku: tt.sku,
    daBan: tt.daBan,
    ten: tt.daBan ? tt.nguoiBanTen : "",
    lucHienThi: tt.daBan && tt.banLuc ? dinhDangLucNgan(tt.banLuc) : null,
    conLai: conLaiHoanTac(tt),
    boTich: q === "duoc" || q === "duoc_admin" ? q : "khong",
  };
}

/** Mon chua ai tich bao gio (chua co dong trong bang). */
export function dauBanTrong(sku: string): DauBanXem {
  return {
    sku,
    daBan: false,
    ten: "",
    lucHienThi: null,
    conLai: SO_LAN_HOAN_TAC_TOI_DA,
    boTich: "khong",
  };
}

/** Mot dong lich su trong ngan chi tiet — da bo id va email. */
export type MucLichSuBan = {
  hanhDong: "tich" | "bo_tich";
  ten: string;
  laAdmin: boolean;
  /** Lan bo tich thu may (1..3); null voi lan tich va lan admin. */
  lanHoanTac: number | null;
  lucHienThi: string;
};

export type LyDoBan =
  | "da_ban"
  | "chua_ban"
  | "khong_phai_nguoi_tich"
  | "het_luot"
  | "khong_con_tren_tab"
  | "sku_trung"
  | "sku_sai"
  | "loi_he_thong";

/** Ket qua server action tra ve trinh duyet. dau = trang thai moi nhat cua mon neu doc duoc. */
export type KetQuaBan =
  | { ok: true; dau: DauBanXem }
  | { ok: false; lyDo: LyDoBan; dau: DauBanXem | null };

/** SKU dai nhat nhan tu trinh duyet. */
const SKU_TOI_DA = 200;

/**
 * SKU tu trinh duyet: phai la chuoi, cat khoang trang hai dau (nhu mapper), 1..200 ky tu.
 * KHONG gop khoang trang hay xuong dong o giua: "900101,\n900102" la MOT SKU (cap nhan).
 */
export function chuanHoaSku(tho: unknown): string | null {
  if (typeof tho !== "string") return null;
  const s = tho.trim();
  return s.length >= 1 && s.length <= SKU_TOI_DA ? s : null;
}

/** Tim DUNG MOT mon mang SKU nay tren tab (so sanh y het). */
export function timMonTheoSku<T extends { sku: string | null }>(
  ds: readonly T[],
  sku: string,
): { mon: T } | { loi: "khong_con_tren_tab" | "sku_trung" } {
  const khop = ds.filter((d) => d.sku === sku);
  if (khop.length === 0) return { loi: "khong_con_tren_tab" };
  if (khop.length > 1) return { loi: "sku_trung" };
  return { mon: khop[0] };
}
```

- [ ] **Step 6: Run the tests to verify they pass**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/lib/date.test.ts tests/modules/san-sang-ban/ban.model.test.ts && npx tsc --noEmit`
Expected: all PASS; tsc exits 0.

- [ ] **Step 7: Commit**

```bash
cd /c/Users/pit010/catalogue-quote-system
git add src/lib/date.ts tests/lib/date.test.ts src/modules/san-sang-ban/ban.model.ts tests/modules/san-sang-ban/ban.model.test.ts
git commit -F <message-file>
```
Message: `feat(ready to ship): luật nút Sold — ai bỏ tích được, còn mấy lần` + blank line + trailer.

---

### Task 3: Sold service (DB reads and writes)

**Precondition:** migration 0010 has been applied to the database by the controller (the tests below write — and roll back — real rows in `san_sang_da_ban` and `san_sang_nhat_ky_ban`).

**Files:**
- Create: `src/modules/san-sang-ban/ban.service.ts`
- Test: `tests/modules/san-sang-ban/ban.service.test.ts`

**Interfaces:**
- Consumes: `sanSangDaBan`, `sanSangNhatKyBan`, `users` from `@/db/schema`; `db`, `Tx` from `@/db/client`; `dinhDangLucNgan` from `@/lib/date`; `quyenBoTich`, `TrangThaiBan`, `NguoiThaoTac`, `MucLichSuBan` from `./ban.model`; `withRollback` from `tests/helpers/db.ts`.
- Produces (from `@/modules/san-sang-ban/ban.service`):
  - `type NguoiGhi = NguoiThaoTac & { ten: string; email: string }`
  - `type KetQuaGhi = { ok: true; trangThai: TrangThaiBan } | { ok: false; lyDo: "da_ban" | "chua_ban" | "khong_phai_nguoi_tich" | "het_luot"; trangThai: TrangThaiBan | null }`
  - `SO_DONG_LICH_SU = 20`
  - `layTrangThaiBan(tx?: Tx): Promise<TrangThaiBan[]>`
  - `layMotTrangThaiBan(sku: string, tx?: Tx): Promise<TrangThaiBan | null>`
  - `tichDaBan(p: { sku: string; ma: string | null; nguoi: NguoiGhi }, tx?: Tx): Promise<KetQuaGhi>`
  - `boTichDaBan(p: { sku: string; nguoi: NguoiGhi }, tx?: Tx): Promise<KetQuaGhi>`
  - `layLichSuBan(sku: string, tx?: Tx): Promise<MucLichSuBan[]>`

- [ ] **Step 1: Write the failing test** — create `tests/modules/san-sang-ban/ban.service.test.ts`:

```ts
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
```

- [ ] **Step 2: Run it to verify it fails**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/modules/san-sang-ban/ban.service.test.ts`
Expected: FAIL — module `@/modules/san-sang-ban/ban.service` not found.

- [ ] **Step 3: Implement the service** — create `src/modules/san-sang-ban/ban.service.ts`:

```ts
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
      lyDo: "da_ban" | "chua_ban" | "khong_phai_nguoi_tich" | "het_luot";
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
 * Bo tich. Khoa dong (FOR UPDATE) roi moi ap luat: hai lan bo tich cung luc khong the cung
 * doc so_lan_hoan_tac = 2 roi cung duoc. Admin bo khong tinh luot.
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
      lanHoanTac: sanSangNhatKyBan.lanHoanTac,
      luc: sanSangNhatKyBan.luc,
    })
    .from(sanSangNhatKyBan)
    .where(eq(sanSangNhatKyBan.sku, sku))
    .orderBy(desc(sanSangNhatKyBan.luc), desc(sanSangNhatKyBan.id))
    .limit(SO_DONG_LICH_SU);
  return ds.map(({ luc, ...m }) => ({ ...m, lucHienThi: dinhDangLucNgan(luc) }));
}
```

- [ ] **Step 4: Run the tests to verify they pass**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/modules/san-sang-ban/ && npx tsc --noEmit`
Expected: all PASS (model + service); tsc exits 0.

- [ ] **Step 5: Commit**

```bash
cd /c/Users/pit010/catalogue-quote-system
git add src/modules/san-sang-ban/ban.service.ts tests/modules/san-sang-ban/ban.service.test.ts
git commit -F <message-file>
```
Message: `feat(ready to ship): ghi và đọc dấu đã bán — người bấm trước thắng` + blank line + trailer.

---

### Task 4: Server actions, refresh route, Sold data in the drawer route

**Files:**
- Create: `src/app/admin/catalogue-sheet/ban-actions.ts`, `src/app/api/catalogue-sheet/san-sang/da-ban/route.ts`
- Modify: `src/app/api/catalogue-sheet/san-sang/[dong]/route.ts`
- Test: `tests/app/ban-actions.test.ts`, `tests/app/da-ban-route.test.ts` (new); `tests/app/chi-tiet-san-sang-route.test.ts` (modify)

**Interfaces:**
- Consumes: from `ban.model` — `chuanHoaSku`, `dauBanTrong`, `tenHienThi`, `timMonTheoSku`, `xemDauBan`, types `KetQuaBan`, `DauBanXem`, `MucLichSuBan`; from `ban.service` — `tichDaBan`, `boTichDaBan`, `layTrangThaiBan`, `layMotTrangThaiBan`, `layLichSuBan`, types `KetQuaGhi`, `NguoiGhi`; `requireUser`, `getSessionUser`, type `NguoiDung` from `@/auth/guard`; `layDanhSachSanSang` from `@/modules/sheet/catalogue.service` (returns `{ ds: DongSanSang[]; luc; coTep }`).
- Produces:
  - `tichDaBanAction(skuTho: unknown): Promise<KetQuaBan>` and `boTichDaBanAction(skuTho: unknown): Promise<KetQuaBan>` in `@/app/admin/catalogue-sheet/ban-actions`
  - `GET()` + `type DuLieuDauBan = { dau: DauBanXem[] }` in `@/app/api/catalogue-sheet/san-sang/da-ban/route` (URL `/api/catalogue-sheet/san-sang/da-ban`)
  - `DuLieuChiTietSanSang` gains `ban: { dau: DauBanXem; lichSu: MucLichSuBan[] } | null` and `loiBan: boolean`

- [ ] **Step 1: Write the failing action test** — create `tests/app/ban-actions.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import type { TrangThaiBan } from "@/modules/san-sang-ban/ban.model";
import { bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";

/**
 * Server action cua nut Sold (04/12/2026). Trinh duyet chi gui SKU; Ma lay tu tab tren may
 * chu. DB va tab deu thay bang ham gia.
 */

const requireUser = vi.fn();
const layDanhSachSanSang = vi.fn();
const tichDaBan = vi.fn();
const boTichDaBan = vi.fn();
vi.mock("@/auth/guard", () => ({ requireUser }));
vi.mock("@/modules/sheet/catalogue.service", () => ({ layDanhSachSanSang }));
vi.mock("@/modules/san-sang-ban/ban.service", () => ({ tichDaBan, boTichDaBan }));

const { tichDaBanAction, boTichDaBanAction } = await import(
  "@/app/admin/catalogue-sheet/ban-actions"
);

const ds = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
const LAN = {
  id: "00000000-0000-4000-8000-00000000a001",
  email: "lan@vi-du.test",
  fullName: "Lan",
  role: "sale",
  mucQuyen: "sale",
  isActive: true,
};
const NGUOI_GHI = { id: LAN.id, mucQuyen: "sale", ten: "Lan", email: "lan@vi-du.test" };
const MAI_ID = "00000000-0000-4000-8000-00000000a002";

/** Mac dinh: Lan da tich 900001 luc 14:32 03/12 gio Viet Nam. */
function tt(p: Partial<TrangThaiBan> = {}): TrangThaiBan {
  return {
    sku: "900001",
    daBan: true,
    nguoiBanId: LAN.id,
    nguoiBanTen: "Lan",
    banLuc: new Date("2026-12-03T07:32:00Z"),
    soLanHoanTac: 0,
    ...p,
  };
}

const SKU_SAI: [string, unknown][] = [
  ["undefined", undefined],
  ["so", 42],
  ["chi khoang trang", "   "],
  ["201 ky tu", "9".repeat(201)],
];

beforeEach(() => {
  requireUser.mockReset().mockResolvedValue(LAN);
  layDanhSachSanSang.mockReset().mockResolvedValue({ ds, luc: null, coTep: true });
  tichDaBan.mockReset();
  boTichDaBan.mockReset();
});

describe("tichDaBanAction", () => {
  it.each(SKU_SAI)("SKU sai (%s): sku_sai, khong doc tab, khong ghi", async (_ten, sku) => {
    expect(await tichDaBanAction(sku)).toEqual({ ok: false, lyDo: "sku_sai", dau: null });
    expect(layDanhSachSanSang).not.toHaveBeenCalled();
    expect(tichDaBan).not.toHaveBeenCalled();
  });

  it("SKU khong con tren tab: khong_con_tren_tab, khong ghi", async () => {
    expect(await tichDaBanAction("999999")).toEqual({
      ok: false,
      lyDo: "khong_con_tren_tab",
      dau: null,
    });
    expect(tichDaBan).not.toHaveBeenCalled();
  });

  it("SKU o hai dong tren tab: sku_trung, khong ghi", async () => {
    layDanhSachSanSang.mockResolvedValue({
      ds: [...ds, { ...ds[0], dongSheet: 99 }],
      luc: null,
      coTep: true,
    });
    expect(await tichDaBanAction("900001")).toEqual({ ok: false, lyDo: "sku_trung", dau: null });
    expect(tichDaBan).not.toHaveBeenCalled();
  });

  it("tich duoc: Ma lay tu tab, ten tu ho ten; tra dau cho nguoi bam", async () => {
    tichDaBan.mockResolvedValue({ ok: true, trangThai: tt() });
    const kq = await tichDaBanAction(" 900001 ");
    expect(tichDaBan).toHaveBeenCalledWith({ sku: "900001", ma: "D90001", nguoi: NGUOI_GHI });
    expect(kq).toEqual({
      ok: true,
      dau: {
        sku: "900001",
        daBan: true,
        ten: "Lan",
        lucHienThi: "14:32 03/12",
        conLai: 3,
        boTich: "duoc",
      },
    });
  });

  it("nguoi khac tich truoc: da_ban kem dau cua nguoi do", async () => {
    tichDaBan.mockResolvedValue({
      ok: false,
      lyDo: "da_ban",
      trangThai: tt({ nguoiBanId: MAI_ID, nguoiBanTen: "Mai" }),
    });
    expect(await tichDaBanAction("900001")).toEqual({
      ok: false,
      lyDo: "da_ban",
      dau: {
        sku: "900001",
        daBan: true,
        ten: "Mai",
        lucHienThi: "14:32 03/12",
        conLai: 3,
        boTich: "khong",
      },
    });
  });

  it("loi DB: loi_he_thong, co ghi log", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    tichDaBan.mockRejectedValue(new Error("mat ket noi"));
    expect(await tichDaBanAction("900001")).toEqual({
      ok: false,
      lyDo: "loi_he_thong",
      dau: null,
    });
    expect(im).toHaveBeenCalled();
    im.mockRestore();
  });
});

describe("boTichDaBanAction", () => {
  it.each(SKU_SAI)("SKU sai (%s): sku_sai, khong ghi", async (_ten, sku) => {
    expect(await boTichDaBanAction(sku)).toEqual({ ok: false, lyDo: "sku_sai", dau: null });
    expect(boTichDaBan).not.toHaveBeenCalled();
  });

  it("khong can mon con tren tab; tra dau moi", async () => {
    boTichDaBan.mockResolvedValue({
      ok: true,
      trangThai: tt({
        sku: "123456",
        daBan: false,
        nguoiBanId: null,
        nguoiBanTen: "",
        banLuc: null,
        soLanHoanTac: 1,
      }),
    });
    const kq = await boTichDaBanAction("123456");
    expect(layDanhSachSanSang).not.toHaveBeenCalled();
    expect(boTichDaBan).toHaveBeenCalledWith({ sku: "123456", nguoi: NGUOI_GHI });
    expect(kq).toEqual({
      ok: true,
      dau: { sku: "123456", daBan: false, ten: "", lucHienThi: null, conLai: 2, boTich: "khong" },
    });
  });

  it("chua ai tich (chua co dong): chua_ban kem dau trong", async () => {
    boTichDaBan.mockResolvedValue({ ok: false, lyDo: "chua_ban", trangThai: null });
    expect(await boTichDaBanAction("900002")).toEqual({
      ok: false,
      lyDo: "chua_ban",
      dau: { sku: "900002", daBan: false, ten: "", lucHienThi: null, conLai: 3, boTich: "khong" },
    });
  });

  it("het luot: het_luot, dau van da ban, het lan con lai", async () => {
    boTichDaBan.mockResolvedValue({
      ok: false,
      lyDo: "het_luot",
      trangThai: tt({ soLanHoanTac: 3 }),
    });
    expect(await boTichDaBanAction("900001")).toMatchObject({
      ok: false,
      lyDo: "het_luot",
      dau: { daBan: true, conLai: 0, boTich: "khong" },
    });
  });

  it("loi DB: loi_he_thong", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    boTichDaBan.mockRejectedValue(new Error("mat ket noi"));
    expect(await boTichDaBanAction("900001")).toEqual({
      ok: false,
      lyDo: "loi_he_thong",
      dau: null,
    });
    im.mockRestore();
  });
});
```

- [ ] **Step 2: Write the failing refresh-route test** — create `tests/app/da-ban-route.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DuLieuDauBan } from "@/app/api/catalogue-sheet/san-sang/da-ban/route";

/** Dau da ban cua moi mon cho nguoi dang xem — trang goi lai moi 60 giay (04/12/2026). */

const getSessionUser = vi.fn();
const layTrangThaiBan = vi.fn();
vi.mock("@/auth/guard", () => ({ getSessionUser }));
vi.mock("@/modules/san-sang-ban/ban.service", () => ({ layTrangThaiBan }));

const { GET } = await import("@/app/api/catalogue-sheet/san-sang/da-ban/route");

const LAN_ID = "00000000-0000-4000-8000-00000000a001";

beforeEach(() => {
  getSessionUser.mockReset().mockResolvedValue({ id: LAN_ID, isActive: true, mucQuyen: "sale" });
  layTrangThaiBan.mockReset().mockResolvedValue([
    {
      sku: "900001",
      daBan: true,
      nguoiBanId: LAN_ID,
      nguoiBanTen: "Lan",
      banLuc: new Date("2026-12-03T07:32:00Z"),
      soLanHoanTac: 1,
    },
    { sku: "900002", daBan: false, nguoiBanId: null, nguoiBanTen: "", banLuc: null, soLanHoanTac: 3 },
  ]);
});

describe("GET /api/catalogue-sheet/san-sang/da-ban", () => {
  it.each([
    ["chua dang nhap", null],
    ["tai khoan da bi khoa", { id: LAN_ID, isActive: false, mucQuyen: "sale" }],
  ])("%s: 401, khong doc DB", async (_ten, nguoi) => {
    getSessionUser.mockResolvedValue(nguoi);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(layTrangThaiBan).not.toHaveBeenCalled();
  });

  it("200: dau moi mon theo nguoi dang xem, khong kem id", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const body = (await res.json()) as DuLieuDauBan;
    expect(body).toEqual({
      dau: [
        { sku: "900001", daBan: true, ten: "Lan", lucHienThi: "14:32 03/12", conLai: 2, boTich: "duoc" },
        { sku: "900002", daBan: false, ten: "", lucHienThi: null, conLai: 0, boTich: "khong" },
      ],
    });
    expect(JSON.stringify(body)).not.toContain(LAN_ID);
  });

  it("doc DB hong: 502", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    layTrangThaiBan.mockRejectedValue(new Error("mat ket noi"));
    const res = await GET();
    expect(res.status).toBe(502);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    im.mockRestore();
  });
});
```

- [ ] **Step 3: Extend the drawer-route test** — edit `tests/app/chi-tiet-san-sang-route.test.ts`:

1. After the line `const layAnhCuaMau = vi.fn();` add:

```ts
const layMotTrangThaiBan = vi.fn();
const layLichSuBan = vi.fn();
```

2. After the line `vi.mock("@/modules/sheet/catalogue.service", () => ({ layDanhSachSanSang, layAnhCuaMau }));` add:

```ts
vi.mock("@/modules/san-sang-ban/ban.service", () => ({ layMotTrangThaiBan, layLichSuBan }));
```

3. After the `ANH` constant add:

```ts
const LAN_ID = "00000000-0000-4000-8000-00000000a001";
```

4. Replace the whole body of `beforeEach` with these five lines:

```ts
  getSessionUser.mockReset().mockResolvedValue({ id: LAN_ID, isActive: true, mucQuyen: "sale" });
  layDanhSachSanSang.mockReset().mockResolvedValue({ ds, luc: null, coTep: true });
  layAnhCuaMau.mockReset().mockResolvedValue(ANH);
  layMotTrangThaiBan.mockReset().mockResolvedValue(null);
  layLichSuBan.mockReset().mockResolvedValue([]);
```

5. Append inside the `describe` block (before its closing `});`):

```ts
  it("muc Sold, mon chua ai tich: dau trong, lich su rong", async () => {
    const body = (await (await goi("4", "D90001", "900001")).json()) as DuLieuChiTietSanSang;
    expect(body.ban).toEqual({
      dau: { sku: "900001", daBan: false, ten: "", lucHienThi: null, conLai: 3, boTich: "khong" },
      lichSu: [],
    });
    expect(body.loiBan).toBe(false);
    expect(layMotTrangThaiBan).toHaveBeenCalledWith("900001");
    expect(layLichSuBan).toHaveBeenCalledWith("900001");
  });

  it("muc Sold, mon da ban: dau theo nguoi xem kem lich su", async () => {
    layMotTrangThaiBan.mockResolvedValue({
      sku: "900001",
      daBan: true,
      nguoiBanId: LAN_ID,
      nguoiBanTen: "Lan",
      banLuc: new Date("2026-12-03T07:32:00Z"),
      soLanHoanTac: 0,
    });
    const LICH_SU = [
      { hanhDong: "tich", ten: "Lan", laAdmin: false, lanHoanTac: null, lucHienThi: "14:32 03/12" },
    ];
    layLichSuBan.mockResolvedValue(LICH_SU);
    const body = (await (await goi("4", "D90001", "900001")).json()) as DuLieuChiTietSanSang;
    expect(body.ban).toEqual({
      dau: {
        sku: "900001",
        daBan: true,
        ten: "Lan",
        lucHienThi: "14:32 03/12",
        conLai: 3,
        boTich: "duoc",
      },
      lichSu: LICH_SU,
    });
  });

  it("doc muc Sold hong: ban null, loiBan; thong so va anh van du", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    layLichSuBan.mockRejectedValue(new Error("mat ket noi"));
    const res = await goi("4", "D90001", "900001");
    expect(res.status).toBe(200);
    const body = (await res.json()) as DuLieuChiTietSanSang;
    expect(body.ban).toBeNull();
    expect(body.loiBan).toBe(true);
    expect(body.mon.ma).toBe("D90001");
    expect(body.anh).toEqual(ANH);
    im.mockRestore();
  });

  it("mon khong co SKU: ban null, khong loi, khong doc DB", async () => {
    const khongSku = { ...ds[0], dongSheet: 20, sku: null };
    layDanhSachSanSang.mockResolvedValue({ ds: [...ds, khongSku], luc: null, coTep: true });
    const res = await GET(new Request(`http://x${duongDanChiTietSanSang(20, "D90001", null)}`), {
      params: Promise.resolve({ dong: "20" }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as DuLieuChiTietSanSang;
    expect(body.mon.dongSheet).toBe(20);
    expect(body.ban).toBeNull();
    expect(body.loiBan).toBe(false);
    expect(layMotTrangThaiBan).not.toHaveBeenCalled();
    expect(layLichSuBan).not.toHaveBeenCalled();
  });
```

- [ ] **Step 4: Run the three tests to verify they fail**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/app/ban-actions.test.ts tests/app/da-ban-route.test.ts tests/app/chi-tiet-san-sang-route.test.ts`
Expected: FAIL — the two new modules are missing; the 4 new drawer-route cases fail (`body.ban` is undefined).

- [ ] **Step 5: Implement the server actions** — create `src/app/admin/catalogue-sheet/ban-actions.ts`:

```ts
"use server";

import { requireUser, type NguoiDung } from "@/auth/guard";
import {
  chuanHoaSku,
  dauBanTrong,
  tenHienThi,
  timMonTheoSku,
  xemDauBan,
  type KetQuaBan,
} from "@/modules/san-sang-ban/ban.model";
import {
  boTichDaBan,
  tichDaBan,
  type KetQuaGhi,
  type NguoiGhi,
} from "@/modules/san-sang-ban/ban.service";
import { layDanhSachSanSang } from "@/modules/sheet/catalogue.service";

/**
 * Nut Sold cua READY TO SHIP (04/12/2026). Trinh duyet chi gui SKU; Ma lay tu danh sach tren
 * may chu, khong tin trinh duyet. Khong revalidatePath: o Sold tu cap nhat theo dau tra ve,
 * phan con lai cua bang khong doi.
 */

function nguoiGhi(toi: NguoiDung): NguoiGhi {
  return {
    id: toi.id,
    mucQuyen: toi.mucQuyen,
    ten: tenHienThi(toi.fullName, toi.email),
    email: toi.email,
  };
}

function traVe(kq: KetQuaGhi, sku: string, toi: NguoiDung): KetQuaBan {
  const dau = kq.trangThai === null ? dauBanTrong(sku) : xemDauBan(kq.trangThai, toi);
  return kq.ok ? { ok: true, dau } : { ok: false, lyDo: kq.lyDo, dau };
}

export async function tichDaBanAction(skuTho: unknown): Promise<KetQuaBan> {
  const toi = await requireUser();
  const sku = chuanHoaSku(skuTho);
  if (sku === null) return { ok: false, lyDo: "sku_sai", dau: null };
  try {
    // Mon phai con tren tab va chi o DUNG MOT dong: mon van phong da go Sold tren sheet
    // hay SKU bi go trung thi khong tich.
    const tim = timMonTheoSku((await layDanhSachSanSang()).ds, sku);
    if ("loi" in tim) return { ok: false, lyDo: tim.loi, dau: null };
    return traVe(await tichDaBan({ sku, ma: tim.mon.ma, nguoi: nguoiGhi(toi) }), sku, toi);
  } catch (loi) {
    console.error("[ready to ship] loi ghi da ban:", loi);
    return { ok: false, lyDo: "loi_he_thong", dau: null };
  }
}

export async function boTichDaBanAction(skuTho: unknown): Promise<KetQuaBan> {
  const toi = await requireUser();
  const sku = chuanHoaSku(skuTho);
  if (sku === null) return { ok: false, lyDo: "sku_sai", dau: null };
  try {
    // Khong can mon con tren tab: van phong go Sold tren sheet roi thi nguoi tich van phai
    // bo duoc dau cua minh.
    return traVe(await boTichDaBan({ sku, nguoi: nguoiGhi(toi) }), sku, toi);
  } catch (loi) {
    console.error("[ready to ship] loi bo tich da ban:", loi);
    return { ok: false, lyDo: "loi_he_thong", dau: null };
  }
}
```

- [ ] **Step 6: Implement the refresh route** — create `src/app/api/catalogue-sheet/san-sang/da-ban/route.ts`:

```ts
import { getSessionUser } from "@/auth/guard";
import { xemDauBan, type DauBanXem } from "@/modules/san-sang-ban/ban.model";
import { layTrangThaiBan } from "@/modules/san-sang-ban/ban.service";

/**
 * Dau da ban cua moi mon cho NGUOI DANG XEM (04/12/2026). Trang READY TO SHIP goi lai khi tab
 * hien lai va moi 60 giay, de sale thay mon nguoi khac vua tich ma khong phai tai trang.
 */

export type DuLieuDauBan = { dau: DauBanXem[] };

const KHONG_DEM = { "Cache-Control": "private, no-store" };

export async function GET(): Promise<Response> {
  const user = await getSessionUser();
  if (user === null || !user.isActive) {
    return new Response(null, { status: 401, headers: KHONG_DEM });
  }
  try {
    const body: DuLieuDauBan = {
      dau: (await layTrangThaiBan()).map((tt) => xemDauBan(tt, user)),
    };
    return Response.json(body, { headers: KHONG_DEM });
  } catch (loi) {
    console.error("[ready to ship] loi doc dau da ban:", loi);
    return new Response(null, { status: 502, headers: KHONG_DEM });
  }
}
```

- [ ] **Step 7: Add Sold data to the drawer route** — edit `src/app/api/catalogue-sheet/san-sang/[dong]/route.ts`:

1. Add imports after the existing `import { timMonSanSang } …` line:

```ts
import {
  dauBanTrong,
  xemDauBan,
  type DauBanXem,
  type MucLichSuBan,
} from "@/modules/san-sang-ban/ban.model";
import { layLichSuBan, layMotTrangThaiBan } from "@/modules/san-sang-ban/ban.service";
```

2. In `type DuLieuChiTietSanSang`, after `loiAnh: boolean;` add:

```ts
  /**
   * Muc Sold trong ngan (04/12/2026): dau hien tai + lich su moi nhat truoc. null khi mon
   * khong co SKU, hoac khi doc hong (loiBan).
   */
  ban: { dau: DauBanXem; lichSu: MucLichSuBan[] } | null;
  /** True khi doc dau da ban / lich su that bai — khac voi mon khong co SKU. */
  loiBan: boolean;
```

3. Replace `const body: DuLieuChiTietSanSang = { mon, anh, loiAnh };` with:

```ts
  // Muc Sold hong cung khong duoc lam hong thong so va anh. Doc tuan tu (pool max: 1).
  let ban: DuLieuChiTietSanSang["ban"] = null;
  let loiBan = false;
  if (mon.sku !== null) {
    try {
      const tt = await layMotTrangThaiBan(mon.sku);
      const lichSu = await layLichSuBan(mon.sku);
      ban = { dau: tt === null ? dauBanTrong(mon.sku) : xemDauBan(tt, user), lichSu };
    } catch (loi) {
      loiBan = true;
      console.error("[catalogue-sheet] loi doc da ban o api chi tiet:", loi);
    }
  }

  const body: DuLieuChiTietSanSang = { mon, anh, loiAnh, ban, loiBan };
```

- [ ] **Step 8: Run the tests to verify they pass**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/app/ban-actions.test.ts tests/app/da-ban-route.test.ts tests/app/chi-tiet-san-sang-route.test.ts && npx tsc --noEmit && npx eslint src/app/admin/catalogue-sheet/ban-actions.ts src/app/api/catalogue-sheet/san-sang`
Expected: all PASS; tsc exits 0; eslint reports 0 errors.

- [ ] **Step 9: Commit**

```bash
cd /c/Users/pit010/catalogue-quote-system
git add src/app/admin/catalogue-sheet/ban-actions.ts src/app/api/catalogue-sheet/san-sang/da-ban/route.ts "src/app/api/catalogue-sheet/san-sang/[dong]/route.ts" tests/app/ban-actions.test.ts tests/app/da-ban-route.test.ts tests/app/chi-tiet-san-sang-route.test.ts
git commit -F <message-file>
```
Message: `feat(ready to ship): đường tích/bỏ tích Sold, tải lại dấu đã bán, lịch sử trong ngăn` + blank line + trailer.

---

### Task 5: Sold strings, client state and the Sold cell

**Files:**
- Modify: `src/messages/vi.ts`, `src/messages/en.ts` (end of the `san_sang` block)
- Create: `src/app/admin/catalogue-sheet/dau-ban.tsx`, `src/app/admin/catalogue-sheet/nut-ban.tsx`
- Test: `tests/app/nut-ban.test.ts`

**Interfaces:**
- Consumes: `tichDaBanAction`, `boTichDaBanAction` (`./ban-actions`); `DuLieuDauBan` (`@/app/api/catalogue-sheet/san-sang/da-ban/route`); from `ban.model`: `dauBanTrong`, `SO_LAN_HOAN_TAC_TOI_DA`, types `DauBanXem`, `KetQuaBan`, `LyDoBan`; `useChu` (`@/messages/dung-chu`); `BoChu` (`@/messages`).
- Produces:
  - `dau-ban.tsx`: `DUONG_DAN_DAU_BAN`, `CHU_KY_TAI_LAI_MS`, `type HanhDongBan`, `DauBanProvider({ dauDau, laAdmin, hanhDong?, children? })`, `useDauBan()`, `ThongBaoDocSold()`
  - `nut-ban.tsx`: `NutBan({ sku, ma })`, `tenMon`, `cauXacNhan`, `chuLyDo`
  - message keys under `t.san_sang` listed in Step 1 (Task 6 uses `cot_sold`, `muc_sold`, `chua_ban`, `da_ban_boi`, `lich_su_tich`, `lich_su_bo_tich`, `lich_su_bo_tich_admin`, `loi_doc_lich_su`)

- [ ] **Step 1: Add the strings** — in `src/messages/vi.ts`, inside `san_sang`, right after the line `thu_muc_rong: "Thư mục “Hình đã xử lý” của món này chưa có ảnh.",` add:

```ts
    // Nut Sold (04/12/2026) — chu NOI BO. {mon} = "D90001 (SKU 900001)", {n} = so lan,
    // {ten} = ten nguoi, {luc} = "14:32 03/12", {toi_da} = 3.
    cot_sold: "Sold",
    nut_sold: "Sold",
    da_ban: "Đã bán",
    dang_luu: "Đang lưu…",
    bo_tich: "Bỏ tích",
    bo_tich_con: "Bỏ tích (còn {n})",
    thieu_sku: "Thiếu SKU",
    thieu_sku_giai_thich: "Điền cột SKU trên tab Ready to ship để đánh dấu đã bán.",
    chi_nguoi_tich: "Chỉ người tích hoặc admin bỏ tích được.",
    xac_nhan_tich: "Đánh dấu ĐÃ BÁN {mon}?\nBạn còn bỏ tích được {n} lần.",
    xac_nhan_tich_cuoi:
      "Đánh dấu ĐÃ BÁN {mon}?\nĐây là lần tích cuối: sau khi tích chỉ admin bỏ được.",
    xac_nhan_tich_admin: "Đánh dấu ĐÃ BÁN {mon}?",
    xac_nhan_bo_tich: "Bỏ tích đã bán {mon}?\nSau lần này bạn còn bỏ tích được {n} lần.",
    xac_nhan_bo_tich_admin: "Bỏ tích đã bán {mon} bằng quyền admin (không tính lượt)?",
    loi_da_ban: "Đã bán bởi {ten} lúc {luc}.",
    loi_khong_con: "Món này không còn trên tab Ready to ship — tải lại trang.",
    loi_sku_trung: "SKU này có ở 2 dòng trở lên trên tab — sửa sheet trước.",
    loi_het_luot: "Đã hết {n} lần bỏ tích — nhờ admin.",
    loi_khong_phai_nguoi_tich: "Chỉ {ten} hoặc admin bỏ tích được.",
    loi_luu: "Chưa lưu được — thử lại.",
    loi_doc_sold: "Không đọc được trạng thái Sold. Tải lại trang.",
    muc_sold: "Sold",
    chua_ban: "Chưa bán",
    da_ban_boi: "Đã bán · {ten} · {luc}",
    lich_su_tich: "{ten} tích đã bán",
    lich_su_bo_tich: "{ten} bỏ tích (lần {n}/{toi_da})",
    lich_su_bo_tich_admin: "{ten} bỏ tích (admin)",
    loi_doc_lich_su: "Không đọc được lịch sử Sold.",
```

In `src/messages/en.ts`, inside `san_sang`, right after the line `thu_muc_rong: "The “Hình đã xử lý” folder for this piece has no photos yet.",` add:

```ts
    cot_sold: "Sold",
    nut_sold: "Sold",
    da_ban: "Sold",
    dang_luu: "Saving…",
    bo_tich: "Undo",
    bo_tich_con: "Undo ({n} left)",
    thieu_sku: "No SKU",
    thieu_sku_giai_thich: "Fill in the SKU column on the Ready to ship tab to mark this piece as sold.",
    chi_nguoi_tich: "Only the person who marked it, or an admin, can undo.",
    xac_nhan_tich: "Mark {mon} as SOLD?\nUndos left: {n}.",
    xac_nhan_tich_cuoi: "Mark {mon} as SOLD?\nThis is the last time: after this only an admin can undo it.",
    xac_nhan_tich_admin: "Mark {mon} as SOLD?",
    xac_nhan_bo_tich: "Undo SOLD for {mon}?\nUndos left after this: {n}.",
    xac_nhan_bo_tich_admin: "Undo SOLD for {mon} as an admin (not counted)?",
    loi_da_ban: "Already sold by {ten} at {luc}.",
    loi_khong_con: "This piece is no longer on the Ready to ship tab — reload the page.",
    loi_sku_trung: "This SKU is on 2 or more rows of the tab — fix the sheet first.",
    loi_het_luot: "All {n} undos used — ask an admin.",
    loi_khong_phai_nguoi_tich: "Only {ten} or an admin can undo.",
    loi_luu: "Not saved — try again.",
    loi_doc_sold: "Could not read the Sold status. Reload the page.",
    muc_sold: "Sold",
    chua_ban: "Not sold",
    da_ban_boi: "Sold · {ten} · {luc}",
    lich_su_tich: "{ten} marked it sold",
    lich_su_bo_tich: "{ten} undid it ({n}/{toi_da})",
    lich_su_bo_tich_admin: "{ten} undid it (admin)",
    loi_doc_lich_su: "Could not read the Sold history.",
```

- [ ] **Step 2: Write the failing component test** — create `tests/app/nut-ban.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { DauBanXem } from "@/modules/san-sang-ban/ban.model";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});
// Server action that khong chay trong test component: thay bang ham rong.
vi.mock("@/app/admin/catalogue-sheet/ban-actions", () => ({
  tichDaBanAction: vi.fn(),
  boTichDaBanAction: vi.fn(),
}));

const { DauBanProvider, ThongBaoDocSold } = await import("@/app/admin/catalogue-sheet/dau-ban");
const { NutBan, cauXacNhan, chuLyDo, tenMon } = await import(
  "@/app/admin/catalogue-sheet/nut-ban"
);

/**
 * O Sold (04/12/2026). Khong co DOM: o day ghim HTML tung trang thai va chu cua hop xac nhan
 * / dong bao loi. Bam that (xac nhan, khong mo ngan) kiem bang trinh duyet.
 */

const t = boChu("vi");
const c = t.san_sang;

const CHUA_BAN: DauBanXem = {
  sku: "900001",
  daBan: false,
  ten: "",
  lucHienThi: null,
  conLai: 3,
  boTich: "khong",
};
const LAN_BAN: DauBanXem = {
  sku: "900001",
  daBan: true,
  ten: "Lan",
  lucHienThi: "14:32 03/12",
  conLai: 2,
  boTich: "duoc",
};

function ve(o: { dau?: DauBanXem[] | null; laAdmin?: boolean; sku?: string | null } = {}) {
  return renderToStaticMarkup(
    createElement(
      DauBanProvider,
      { dauDau: o.dau === undefined ? [] : o.dau, laAdmin: o.laAdmin ?? false },
      createElement(NutBan, { sku: o.sku === undefined ? "900001" : o.sku, ma: "D90001" }),
    ),
  );
}

describe("NutBan", () => {
  it("dong thieu SKU: chu Thieu SKU kem cach sua, khong co nut", () => {
    const html = ve({ sku: null });
    expect(html).toContain(`>${c.thieu_sku}</span>`);
    expect(html).toContain(`title="${c.thieu_sku_giai_thich}"`);
    expect(html).not.toContain("<button");
  });

  it("chua ai tich (khong co trong bang): nut Sold bam duoc", () => {
    const html = ve();
    expect(html).toContain(`>${c.nut_sold}</button>`);
    expect(html).not.toContain("data-da-ban");
    // Thuoc tinh, khong phai chu "disabled": lop Tailwind `disabled:` luon co trong markup.
    expect(html).not.toContain('disabled=""');
  });

  it("da ban, nguoi xem la nguoi tich con luot: nhan, ten · gio, nut Bo tich (con 2)", () => {
    const html = ve({ dau: [LAN_BAN] });
    expect(html).toContain('data-da-ban="true"');
    expect(html).toContain(`>${c.da_ban}</span>`);
    expect(html).toContain(">Lan · 14:32 03/12</span>");
    expect(html).toContain(`>${c.bo_tich_con.replace("{n}", "2")}</button>`);
  });

  it("admin: nut Bo tich khong kem so luot", () => {
    const html = ve({ dau: [{ ...LAN_BAN, boTich: "duoc_admin" }], laAdmin: true });
    expect(html).toContain(`>${c.bo_tich}</button>`);
  });

  it("nguoi khac xem: chi nhan, title giai thich; het luot thi noi nho admin", () => {
    const khac = ve({ dau: [{ ...LAN_BAN, boTich: "khong" }] });
    expect(khac).not.toContain("<button");
    expect(khac).toContain(`title="${c.chi_nguoi_tich}"`);
    const het = ve({ dau: [{ ...LAN_BAN, conLai: 0, boTich: "khong" }] });
    expect(het).toContain(`title="${c.loi_het_luot.replace("{n}", "3")}"`);
  });

  it("chua doc duoc dau da ban (dauDau null): nut khoa", () => {
    expect(ve({ dau: null })).toContain('disabled=""');
  });
});

describe("cauXacNhan", () => {
  const mon = tenMon("D90001", "900001", t);

  it("ten mon kem SKU; mon khong ma ghi Thieu ma", () => {
    expect(mon).toBe("D90001 (SKU 900001)");
    expect(tenMon(null, "900006", t)).toBe(`${c.thieu_ma_ngan} (SKU 900006)`);
  });

  it("tich: noi so lan bo tich con lai; het luot bao lan cuoi; admin khong noi luot", () => {
    expect(cauXacNhan("tich", CHUA_BAN, false, mon, t)).toBe(
      "Đánh dấu ĐÃ BÁN D90001 (SKU 900001)?\nBạn còn bỏ tích được 3 lần.",
    );
    expect(cauXacNhan("tich", { ...CHUA_BAN, conLai: 0 }, false, mon, t)).toBe(
      c.xac_nhan_tich_cuoi.replace("{mon}", mon),
    );
    expect(cauXacNhan("tich", { ...CHUA_BAN, conLai: 0 }, true, mon, t)).toBe(
      c.xac_nhan_tich_admin.replace("{mon}", mon),
    );
  });

  it("bo tich: sale thay so lan con lai SAU lan nay; admin thay khong tinh luot", () => {
    expect(cauXacNhan("boTich", LAN_BAN, false, mon, t)).toBe(
      "Bỏ tích đã bán D90001 (SKU 900001)?\nSau lần này bạn còn bỏ tích được 1 lần.",
    );
    expect(cauXacNhan("boTich", { ...LAN_BAN, boTich: "duoc_admin" }, true, mon, t)).toBe(
      c.xac_nhan_bo_tich_admin.replace("{mon}", mon),
    );
  });
});

describe("chuLyDo", () => {
  it("da ban: ten va gio cua nguoi bam truoc", () => {
    expect(chuLyDo("da_ban", { ...LAN_BAN, ten: "Mai" }, t)).toBe(
      "Đã bán bởi Mai lúc 14:32 03/12.",
    );
  });

  it("nguoi khac da bo tich truoc: khong bao loi (o tu ve chua ban)", () => {
    expect(chuLyDo("chua_ban", CHUA_BAN, t)).toBeNull();
  });

  it("cac ly do con lai: dung cau", () => {
    expect(chuLyDo("het_luot", LAN_BAN, t)).toBe(c.loi_het_luot.replace("{n}", "3"));
    expect(chuLyDo("khong_phai_nguoi_tich", LAN_BAN, t)).toBe(
      c.loi_khong_phai_nguoi_tich.replace("{ten}", "Lan"),
    );
    expect(chuLyDo("khong_con_tren_tab", null, t)).toBe(c.loi_khong_con);
    expect(chuLyDo("sku_trung", null, t)).toBe(c.loi_sku_trung);
    expect(chuLyDo("sku_sai", null, t)).toBe(c.loi_luu);
    expect(chuLyDo("loi_he_thong", null, t)).toBe(c.loi_luu);
  });
});

describe("ThongBaoDocSold", () => {
  const veTB = (dau: DauBanXem[] | null) =>
    renderToStaticMarkup(
      createElement(DauBanProvider, { dauDau: dau, laAdmin: false }, createElement(ThongBaoDocSold)),
    );

  it("doc duoc: khong hien gi; doc hong: dong bao loi", () => {
    expect(veTB([])).toBe("");
    expect(veTB(null)).toContain(c.loi_doc_sold);
  });
});
```

- [ ] **Step 3: Run it to verify it fails**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/app/nut-ban.test.ts`
Expected: FAIL — `dau-ban` / `nut-ban` modules not found.

- [ ] **Step 4: Implement the client state** — create `src/app/admin/catalogue-sheet/dau-ban.tsx`:

```tsx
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
  /** False khi chua doc duoc lan nao — nut Sold khoa. */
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
```

- [ ] **Step 5: Implement the Sold cell** — create `src/app/admin/catalogue-sheet/nut-ban.tsx`:

```tsx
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
 */

const NHAN_NHO = "text-[10px] uppercase tracking-[0.14em] text-hp-muted";
const NUT_SOLD =
  "border border-hp-ink px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-hp-ink " +
  "transition-colors duration-150 hover:bg-hp-ink hover:text-hp-foundation " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent " +
  "disabled:hover:text-hp-ink";
const NUT_BO_TICH =
  "whitespace-nowrap text-[11px] uppercase tracking-[0.14em] text-hp-muted " +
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
    <div className="flex min-w-[7.5rem] flex-col items-start gap-1.5">
      {dau.daBan ? (
        <>
          <span
            data-da-ban
            className="bg-hp-ink px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-hp-foundation"
          >
            {t.san_sang.da_ban}
          </span>
          <span
            className="whitespace-nowrap text-xs text-hp-body"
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
```


- [ ] **Step 6: Run the tests to verify they pass**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/app/nut-ban.test.ts && npx tsc --noEmit && npx eslint src/app/admin/catalogue-sheet/dau-ban.tsx src/app/admin/catalogue-sheet/nut-ban.tsx src/messages`
Expected: all PASS; tsc exits 0; eslint 0 errors.

- [ ] **Step 7: Commit**

```bash
cd /c/Users/pit010/catalogue-quote-system
git add src/messages/vi.ts src/messages/en.ts src/app/admin/catalogue-sheet/dau-ban.tsx src/app/admin/catalogue-sheet/nut-ban.tsx tests/app/nut-ban.test.ts
git commit -F <message-file>
```
Message: `feat(ready to ship): ô Sold — tích, bỏ tích, hỏi xác nhận, tự cập nhật` + blank line + trailer.

---

### Task 6: Wire the Sold column, the drawer section and the page

**Files:**
- Create: `src/app/admin/catalogue-sheet/lich-su-ban.tsx`
- Modify: `src/app/admin/catalogue-sheet/bang-san-sang.tsx`, `san-sang.tsx`, `page.tsx`, `ngan-truot.tsx`, `chi-tiet-san-sang.tsx`, `ngan-chi-tiet-san-sang.tsx`
- Test: `tests/app/lich-su-ban.test.ts` (new); `tests/app/bang-san-sang.test.ts`, `tests/app/chi-tiet-san-sang.test.ts` (modify)

**Interfaces:**
- Consumes: `NutBan` (`./nut-ban`), `DauBanProvider`, `ThongBaoDocSold` (`./dau-ban`); `xemDauBan`, `SO_LAN_HOAN_TAC_TOI_DA`, types `DauBanXem`, `MucLichSuBan` (`ban.model`); `layTrangThaiBan` (`ban.service`); `getSessionUser` (`@/auth/guard`); `DuLieuChiTietSanSang.ban` / `.loiBan` (Task 4); message keys from Task 5.
- Produces: `MucSold({ ban, loiBan, t })`, `chuLichSu(m, t)` in `lich-su-ban.tsx`; `ManSanSang` gains props `dauBan: DauBanXem[] | null` and `laAdmin: boolean`; `ChiTietSanSang` gains optional props `ban?` and `loiBan?`.

- [ ] **Step 1: Write the failing drawer-section test** — create `tests/app/lich-su-ban.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { DauBanXem, MucLichSuBan } from "@/modules/san-sang-ban/ban.model";
import { MucSold, chuLichSu } from "@/app/admin/catalogue-sheet/lich-su-ban";

/** Muc Sold trong ngan chi tiet (04/12/2026): trang thai + lich su moi nhat truoc. */

const t = boChu("vi");
const c = t.san_sang;

const DA_BAN: DauBanXem = {
  sku: "900001",
  daBan: true,
  ten: "Lan",
  lucHienThi: "14:32 03/12",
  conLai: 2,
  boTich: "duoc",
};
const LICH_SU: MucLichSuBan[] = [
  { hanhDong: "bo_tich", ten: "Hoa", laAdmin: true, lanHoanTac: null, lucHienThi: "15:00 03/12" },
  { hanhDong: "bo_tich", ten: "Lan", laAdmin: false, lanHoanTac: 1, lucHienThi: "14:40 03/12" },
  { hanhDong: "tich", ten: "Lan", laAdmin: false, lanHoanTac: null, lucHienThi: "14:32 03/12" },
];

const ve = (ban: { dau: DauBanXem; lichSu: MucLichSuBan[] } | null, loiBan = false) =>
  renderToStaticMarkup(createElement(MucSold, { ban, loiBan, t }));

describe("chuLichSu", () => {
  it("tich, bo tich (lan n/3), bo tich bang quyen admin", () => {
    expect(chuLichSu(LICH_SU[2], t)).toBe("Lan tích đã bán");
    expect(chuLichSu(LICH_SU[1], t)).toBe("Lan bỏ tích (lần 1/3)");
    expect(chuLichSu(LICH_SU[0], t)).toBe("Hoa bỏ tích (admin)");
  });
});

describe("MucSold", () => {
  it("mon khong SKU (ban null, khong loi): khong hien muc", () => {
    expect(ve(null)).toBe("");
  });

  it("doc hong: tieu de + bao loi", () => {
    const html = ve(null, true);
    expect(html).toContain(`>${c.muc_sold}</h3>`);
    expect(html).toContain(c.loi_doc_lich_su);
  });

  it("chua ban, chua co lich su: ghi Chua ban, khong co danh sach", () => {
    const html = ve({ dau: { ...DA_BAN, daBan: false, ten: "", lucHienThi: null }, lichSu: [] });
    expect(html).toContain(`>${c.chua_ban}</p>`);
    expect(html).not.toContain("<ol");
  });

  it("da ban: ai, luc nao; lich su moi nhat truoc", () => {
    const html = ve({ dau: DA_BAN, lichSu: LICH_SU });
    expect(html).toContain(">Đã bán · Lan · 14:32 03/12</p>");
    const dong = [...html.matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((m) => m[1]);
    expect(dong).toEqual([
      "15:00 03/12 · Hoa bỏ tích (admin)",
      "14:40 03/12 · Lan bỏ tích (lần 1/3)",
      "14:32 03/12 · Lan tích đã bán",
    ]);
  });
});
```

- [ ] **Step 2: Extend the drawer-detail test** — in `tests/app/chi-tiet-san-sang.test.ts`, append inside `describe("ChiTietSanSang", …)` (before its closing `});`):

```ts
  it("muc Sold nam sau thong so, truoc thu vien anh; khong truyen thi khong hien", () => {
    const co = renderToStaticMarkup(
      createElement(ChiTietSanSang, {
        d: D4,
        t,
        anh: [],
        loiAnh: false,
        ban: {
          dau: {
            sku: "900001",
            daBan: true,
            ten: "Lan",
            lucHienThi: "14:32 03/12",
            conLai: 3,
            boTich: "khong",
          },
          lichSu: [],
        },
        loiBan: false,
      }),
    );
    const iSold = co.indexOf(`>${t.san_sang.muc_sold}</h3>`);
    expect(iSold).toBeGreaterThan(co.indexOf("</dl>"));
    expect(iSold).toBeLessThan(co.indexOf(t.san_sang.thu_muc_rong));
    expect(ve(D4)).not.toContain(`>${t.san_sang.muc_sold}</h3>`);
  });
```

- [ ] **Step 3: Update the table test** — edit `tests/app/bang-san-sang.test.ts`:

1. Replace everything from line 1 down to and including the `dem` helper (lines 1–18) with:

```ts
import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { DauBanXem } from "@/modules/san-sang-ban/ban.model";
import { anhXaBangSanSang } from "@/modules/sheet/san-sang.mapper";
import { TM_THO_A, bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});
// O Sold (client) goi server action: thay bang ham rong trong test.
vi.mock("@/app/admin/catalogue-sheet/ban-actions", () => ({
  tichDaBanAction: vi.fn(),
  boTichDaBanAction: vi.fn(),
}));

const { BangSanSang } = await import("@/app/admin/catalogue-sheet/bang-san-sang");
const { DauBanProvider } = await import("@/app/admin/catalogue-sheet/dau-ban");

const t = boChu("vi");
const conHang = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
const ve = (ds = conHang, dau: DauBanXem[] = []) =>
  renderToStaticMarkup(
    createElement(
      DauBanProvider,
      { dauDau: dau, laAdmin: false },
      createElement(BangSanSang, { ds, t }),
    ),
  );
const dem = (html: string, chuoi: string) => html.split(chuoi).length - 1;
```

2. In the test `"moi dong bam duoc: …"` replace the `LOP` constant with:

```ts
    const LOP =
      'class="cursor-pointer bg-hp-card transition-colors duration-150 hover:bg-hp-inset ' +
      'has-[[data-da-ban]]:bg-hp-inset/60"';
```

3. Append inside `describe("BangSanSang", …)` (before its closing `});`):

```ts
  it("cot Sold ngay sau cot Ma", () => {
    const th = [...ve().matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((m) => m[1]);
    const i = th.indexOf(t.san_sang.cot_ma);
    expect(th[i + 1]).toBe(t.san_sang.cot_sold);
    expect(th[i + 2]).toBe(t.san_sang.cot_loai);
  });

  it("moi dong mot o Sold; dong da ban mang data-da-ban de to nen", () => {
    const html = ve(conHang, [
      {
        sku: "900001",
        daBan: true,
        ten: "Lan",
        lucHienThi: "14:32 03/12",
        conLai: 3,
        boTich: "khong",
      },
    ]);
    expect(dem(html, `>${t.san_sang.nut_sold}</button>`)).toBe(conHang.length - 1);
    expect(dem(html, 'data-da-ban="true"')).toBe(1);
    expect(html).toContain(">Lan · 14:32 03/12</span>");
  });

  it("dong thieu SKU: o Sold ghi Thieu SKU", () => {
    expect(ve([{ ...conHang[0], sku: null }])).toContain(`>${t.san_sang.thieu_sku}</span>`);
  });
```

- [ ] **Step 4: Run the three tests to verify they fail**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/app/lich-su-ban.test.ts tests/app/chi-tiet-san-sang.test.ts tests/app/bang-san-sang.test.ts`
Expected: FAIL — `lich-su-ban` module missing; no Sold section in the drawer detail; no Sold column, old row class.

- [ ] **Step 5: Create the drawer section** — create `src/app/admin/catalogue-sheet/lich-su-ban.tsx`:

```tsx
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
```

- [ ] **Step 6: Show it in the drawer** — edit `src/app/admin/catalogue-sheet/chi-tiet-san-sang.tsx`:

1. Add imports after `import type { DongSanSang } …`:

```ts
import type { DauBanXem, MucLichSuBan } from "@/modules/san-sang-ban/ban.model";
```

and after `import { ThongSo } from "./chi-tiet-mau";`:

```ts
import { MucSold } from "./lich-su-ban";
```

2. In the props destructuring add `ban,` and `loiBan,` after `khiBamAnh,`, and in the props type after the `khiBamAnh?` line add:

```ts
  /** Muc Sold (04/12/2026). Khong truyen = khong hien muc. */
  ban?: { dau: DauBanXem; lichSu: readonly MucLichSuBan[] } | null;
  loiBan?: boolean;
```

3. Right before `<ThuVienAnh` insert:

```tsx
      <MucSold ban={ban ?? null} loiBan={loiBan ?? false} t={t} />

```

Then in `src/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang.tsx`, in the `<ChiTietSanSang …>` element add the two props after `khiBamAnh={khiBamAnh}`:

```tsx
          ban={dl.ban}
          loiBan={dl.loiBan}
```

- [ ] **Step 7: Add the Sold column** — edit `src/app/admin/catalogue-sheet/bang-san-sang.tsx`:

1. Add the import after `import { OTich } from "./chon-mau";`:

```ts
import { NutBan } from "./nut-ban";
```

2. Append to the file's top doc comment (before its closing `*/`):

```
 *
 * Cot Sold ngay sau cot Ma (04/12/2026): o client NutBan, can DauBanProvider boc ngoai
 * (san-sang.tsx). Dong da ban to nen nhat bang has-[[data-da-ban]] — bang van la server
 * component.
```

3. After `<th className={O_TIEU_DE}>{t.san_sang.cot_ma}</th>` add:

```tsx
            <th className={O_TIEU_DE}>{t.san_sang.cot_sold}</th>
```

4. Replace the row `className` string with:

```tsx
                className="cursor-pointer bg-hp-card transition-colors duration-150 hover:bg-hp-inset has-[[data-da-ban]]:bg-hp-inset/60"
```

5. After `<td className={`${O_GON} text-hp-ink`}>{chu(d.ma)}</td>` add:

```tsx
                <td className={O_DU_LIEU}>
                  <NutBan sku={d.sku} ma={d.ma} />
                </td>
```

- [ ] **Step 8: Wrap the screen in the provider** — edit `src/app/admin/catalogue-sheet/san-sang.tsx`:

1. Add imports:

```ts
import type { DauBanXem } from "@/modules/san-sang-ban/ban.model";
```

(after `import type { DanhSachSanSang } …`) and

```ts
import { DauBanProvider, ThongBaoDocSold } from "./dau-ban";
```

(after `import { ChonMau } from "./chon-mau";`).

2. Change the props to:

```tsx
export function ManSanSang({
  kq,
  sp,
  t,
  dauBan,
  laAdmin,
}: {
  kq: DanhSachSanSang;
  sp: Record<string, string | undefined>;
  t: BoChu;
  /** Dau da ban cho nguoi dang xem; null = may chu doc hong (nut Sold khoa). */
  dauBan: DauBanXem[] | null;
  laAdmin: boolean;
}) {
```

3. Replace

```tsx
        <ChonMau>
          <NganChiTietSanSang>
            <BangSanSang ds={ds} t={t} />
          </NganChiTietSanSang>
        </ChonMau>
```

with

```tsx
        <DauBanProvider dauDau={dauBan} laAdmin={laAdmin}>
          <ThongBaoDocSold />
          <ChonMau>
            <NganChiTietSanSang>
              <BangSanSang ds={ds} t={t} />
            </NganChiTietSanSang>
          </ChonMau>
        </DauBanProvider>
```

4. Append to the component's doc comment (before `*/`):

```
 *
 * Nut Sold (04/12/2026): DauBanProvider boc ngoai ChonMau, giu dau da ban cua moi SKU.
```

- [ ] **Step 9: Read the Sold states in the page** — edit `src/app/admin/catalogue-sheet/page.tsx`:

1. Add imports (next to the other `@/modules/...` imports near the top):

```ts
import { getSessionUser } from "@/auth/guard";
import { xemDauBan, type DauBanXem } from "@/modules/san-sang-ban/ban.model";
import { layTrangThaiBan } from "@/modules/san-sang-ban/ban.service";
```

2. In the `if (kieuXem === "san-sang") {` branch, right after the `try { kq = await layDanhSachSanSang(); } catch … { … }` block, add:

```ts
    // Dau da ban (nut Sold, 04/12/2026): doc SAU tab, tuan tu (pool max: 1). Hong thi
    // dauBan = null — bang van hien, nut Sold khoa kem dong bao loi.
    const toi = await getSessionUser();
    let dauBan: DauBanXem[] | null = null;
    if (kq !== null && toi !== null) {
      try {
        dauBan = (await layTrangThaiBan()).map((tt) => xemDauBan(tt, toi));
      } catch (loi) {
        console.error("[catalogue-sheet] loi doc dau da ban:", loi);
      }
    }
```

3. Replace `: <ManSanSang kq={kq} sp={sp} t={t} />}` with:

```tsx
          : (
            <ManSanSang
              kq={kq}
              sp={sp}
              t={t}
              dauBan={dauBan}
              laAdmin={toi?.mucQuyen === "admin"}
            />
          )}
```

- [ ] **Step 10: Buttons in a row do not open the drawer** — edit `src/app/admin/catalogue-sheet/ngan-truot.tsx`, in `batClick`, right after the line `if (dich.closest("[data-chon]")) return;` add:

```ts
    // Nut trong dong (Sold, Bo tich — 04/12/2026) la mot hanh dong rieng, khong phai
    // "mo chi tiet".
    if (dich.closest("button")) return;
```

(No unit test: there is no DOM in the test environment; the controller checks this in the browser.)

- [ ] **Step 11: Run the tests, types and lint**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run tests/app && npx tsc --noEmit && npx eslint src/app/admin/catalogue-sheet`
Expected: all `tests/app` PASS (including `ngan-truot.test.ts`, unchanged); tsc exits 0; eslint 0 errors.

- [ ] **Step 12: Run the whole suite**

Run: `cd /c/Users/pit010/catalogue-quote-system && npx vitest run 2>&1 | tail -n 40`
Expected: 0 failed test files (the earlier baseline was 67 files passed | 1 skipped). Report the exact summary lines.

- [ ] **Step 13: Commit**

```bash
cd /c/Users/pit010/catalogue-quote-system
git add src/app/admin/catalogue-sheet/lich-su-ban.tsx src/app/admin/catalogue-sheet/bang-san-sang.tsx src/app/admin/catalogue-sheet/san-sang.tsx src/app/admin/catalogue-sheet/page.tsx src/app/admin/catalogue-sheet/ngan-truot.tsx src/app/admin/catalogue-sheet/chi-tiet-san-sang.tsx src/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang.tsx tests/app/lich-su-ban.test.ts tests/app/bang-san-sang.test.ts tests/app/chi-tiet-san-sang.test.ts
git commit -F <message-file>
```
Message: `feat(ready to ship): cột Sold sau cột Mã, lịch sử Sold trong ngăn chi tiết` + blank line + trailer.

---

## Controller steps (not for task implementers)

1. After Task 1 review: run migration 0010 on production (pre-approved 03/12): scratchpad `truoc-migration.mjs` check → `npm run db:migrate` → `npx vitest run tests/db/rls.test.ts tests/db/san-sang-ban-schema.test.ts` + scratchpad `kiem-quyen-bang.mjs`.
2. After Task 6: browser check with FAKE data on a temporary page (`src/app/tmp-sold/`, never committed, deleted afterwards) using a fake `hanhDong`, Playwright, desktop + 390 px: tick/untick does not open the drawer, confirm text, row tint, error line, Sold column visible on the phone, drawer Sold section.
3. Full `vitest` + `tsc` + `eslint` + `next build` (background).
4. Final whole-branch review, then ask the owner before pushing.
