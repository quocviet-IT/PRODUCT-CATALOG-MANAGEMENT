-- Khoa Data API (PostgREST/GraphQL) cua Supabase: phat hien 03/12/2026 ca 8 bang public
-- khong bat RLS va vai tro anon/authenticated co toan quyen doc/sua/xoa — ai cam khoa
-- publishable deu doc/ghi duoc. Ung dung noi bang vai tro `postgres` (chu bang, vuot RLS)
-- nen KHONG bi anh huong. Khong them policy nao: Data API phai bi tu choi het.
-- lock_timeout: dung chay neu phai doi khoa qua 5 giay, thay vi xep hang lam treo web.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
ALTER TABLE "brand_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "catalogues" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "gop_y" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "product_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "vai_tro" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Lop thu hai: thu luon quyen, de lo co ai them policy sai thi van chua mo.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;--> statement-breakpoint
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;--> statement-breakpoint
-- Bang/sequence/ham tao SAU nay (bang migration, chu la postgres) khong tu cap quyen nua.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;--> statement-breakpoint
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
