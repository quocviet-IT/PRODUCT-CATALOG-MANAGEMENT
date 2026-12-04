-- Supabase canh bao "Extension in Public" (04/12/2026): pg_trgm nam o schema public nen
-- 31 ham cua no la RPC cua Data API — ai cam khoa publishable goi duoc. Doi sang schema
-- extensions (Supabase tao san, da nam trong search_path cua postgres).
-- Chi muc products_search_trgm_idx tro toi opclass bang OID nen van dung duoc; ung dung
-- khong goi ham pg_trgm nao. Da chay thu co huy tren production 04/12: lenh chay duoc du
-- extension do supabase_admin so huu.
-- lock_timeout: dung neu phai doi khoa qua 5 giay, thay vi xep hang lam treo web.
SET LOCAL lock_timeout = '5s';--> statement-breakpoint
CREATE SCHEMA IF NOT EXISTS extensions;--> statement-breakpoint
ALTER EXTENSION pg_trgm SET SCHEMA extensions;
