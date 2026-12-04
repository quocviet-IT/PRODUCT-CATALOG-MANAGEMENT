"use server";

import { redirect } from "next/navigation";
import { gocYeuCau } from "@/lib/goc-yeu-cau";
import { taoSupabaseServer } from "./supabase-server";

export async function dangNhapGoogle(): Promise<void> {
  const supabase = await taoSupabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${await gocYeuCau()}/auth/callback`,
      // prompt=select_account: nguoi dung co nhieu tai khoan Google (ca nhan va
      // cong ty) thi phai duoc CHON, khong bi Google tu dong dung cai dang mo.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) redirect("/login?loi=loi_google");
  redirect(data.url);
}

export async function dangNhap(_truoc: string | null, form: FormData): Promise<string | null> {
  const email = String(form.get("email") ?? "");
  const matKhau = String(form.get("mat_khau") ?? "");
  const supabase = await taoSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password: matKhau });
  if (error) return "sai_thong_tin";
  redirect("/admin");
}

export async function dangXuat(): Promise<void> {
  const supabase = await taoSupabaseServer();
  await supabase.auth.signOut();
  redirect("/login");
}
