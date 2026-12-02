/**
 * Lop o dung CHUNG cho moi bang cua man catalogue-sheet: bang tab Catalogue-OL
 * (bang.tsx) va bang Ready to ship (bang-san-sang.tsx). Hai bang dung canh nhau qua
 * thanh chon kieu xem, lech nhau mot nhip dem la thay ngay.
 *
 * Dem ngang 12px thay vi 16px va doc 10px thay vi 12px: 16 cot nhan voi 8px tiet kiem
 * la gan mot cot. Cham vao con so nay thi nho do lai be ngang bang.
 */
export const O_TIEU_DE =
  "whitespace-nowrap border-b border-hp-rule px-2.5 py-2.5 text-left " +
  "text-[11px] uppercase tracking-[0.14em] text-hp-muted";
export const O_DU_LIEU = "border-b border-hp-rule px-2.5 py-2.5 align-top text-hp-body";
export const O_GON = `${O_DU_LIEU} whitespace-nowrap`;
export const O_SO = `${O_GON} tabular-nums`;

/** Chuan tieng Viet dung dau phay thap phan, du bang tinh ghi dau cham. */
export function dinhDangGam(v: number | null): string | null {
  return v === null ? null : v.toFixed(2).replace(".", ",");
}
