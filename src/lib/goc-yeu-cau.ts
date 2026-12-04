import { headers } from "next/headers";

/**
 * Goc (giao thuc + ten mien) ma nguoi dung dang mo: hpcatalogue.app, ban xem thu cua
 * Vercel, hay localhost khi chay thu.
 *
 * Phai lay tu header chu khong ghi cung:
 * - Dang nhap Google tra nguoi dung ve dung dia chi nay; ghi cung mot cai thi dang nhap
 *   tu may nha se nhay sang ban that.
 * - Hinh xem truoc cua link catalogue phai nam o dung ten mien khach dang mo.
 */
export async function gocYeuCau(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const giaoThuc = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${giaoThuc}://${host}`;
}
