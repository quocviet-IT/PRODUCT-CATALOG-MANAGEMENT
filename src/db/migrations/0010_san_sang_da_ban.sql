-- Nut Sold cua READY TO SHIP (04/12/2026): trang thai da ban theo SKU + nhat ky tich/bo tich.
-- Ca hai bang bat RLS va KHONG co policy: Data API (anon/authenticated) bi tu choi het, ung
-- dung noi bang vai tro `postgres` (chu bang, vuot RLS) van doc ghi binh thuong.
-- lock_timeout: dung chay neu phai doi khoa qua 5 giay, thay vi xep hang lam treo web.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
CREATE TYPE "public"."hanh_dong_ban" AS ENUM('tich', 'bo_tich');--> statement-breakpoint
CREATE TABLE "san_sang_da_ban" (
	"sku" text PRIMARY KEY NOT NULL,
	"ma" text,
	"da_ban" boolean DEFAULT false NOT NULL,
	"nguoi_ban_id" uuid,
	"nguoi_ban_ten" text DEFAULT '' NOT NULL,
	"nguoi_ban_email" text DEFAULT '' NOT NULL,
	"ban_luc" timestamp with time zone,
	"so_lan_hoan_tac" integer DEFAULT 0 NOT NULL,
	"cap_nhat_luc" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "san_sang_da_ban" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "san_sang_nhat_ky_ban" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sku" text NOT NULL,
	"ma" text,
	"hanh_dong" "hanh_dong_ban" NOT NULL,
	"nguoi_id" uuid,
	"nguoi_ten" text DEFAULT '' NOT NULL,
	"nguoi_email" text DEFAULT '' NOT NULL,
	"la_admin" boolean DEFAULT false NOT NULL,
	"lan_hoan_tac" integer,
	"luc" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "san_sang_nhat_ky_ban" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "san_sang_da_ban" ADD CONSTRAINT "san_sang_da_ban_nguoi_ban_id_users_id_fk" FOREIGN KEY ("nguoi_ban_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "san_sang_nhat_ky_ban" ADD CONSTRAINT "san_sang_nhat_ky_ban_sku_san_sang_da_ban_sku_fk" FOREIGN KEY ("sku") REFERENCES "public"."san_sang_da_ban"("sku") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "san_sang_nhat_ky_ban" ADD CONSTRAINT "san_sang_nhat_ky_ban_nguoi_id_users_id_fk" FOREIGN KEY ("nguoi_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "san_sang_nhat_ky_ban_sku_luc_idx" ON "san_sang_nhat_ky_ban" USING btree ("sku","luc");--> statement-breakpoint
-- Lop thu hai: 0009 da chan quyen mac dinh cho bang moi; ghi ro them o day cho chac.
REVOKE ALL ON TABLE "san_sang_da_ban", "san_sang_nhat_ky_ban" FROM anon, authenticated;
