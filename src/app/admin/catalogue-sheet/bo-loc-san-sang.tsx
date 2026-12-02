import Form from "next/form";
import Link from "next/link";
import type { BoChu } from "@/messages";
import type { BoLocSanSang } from "@/modules/sheet/san-sang.view";

/**
 * Bo loc gon cua man READY TO SHIP: o tim + Loai + Chat lieu, tat ca nam tren URL.
 *
 * <Form> cua Next voi action la chuoi: gui bang GET, dieu huong phia trinh duyet, van
 * chay khi chua nap JS. Gui form thi URL chi con cac o cua form — trang ve 1, dung y:
 * loc lai thi "trang 3" cu khong con nghia.
 */
const NHAN = "text-[11px] uppercase tracking-[0.14em] text-hp-muted";
const O =
  "border-0 border-b border-hp-rule bg-transparent px-0.5 py-1.5 text-sm text-hp-body " +
  "transition-colors duration-150 focus:border-b-2 focus:border-hp-pink focus:pb-[5px] " +
  "focus:outline-none";

export function ThanhLocSanSang({
  loc,
  loai,
  chatLieu,
  t,
}: {
  loc: BoLocSanSang;
  loai: string[];
  chatLieu: string[];
  t: BoChu;
}) {
  const dangLoc = loc.q !== null || loc.loai !== null || loc.cl !== null;
  return (
    <Form action="/admin/catalogue-sheet" className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-4">
      <input type="hidden" name="xem" value="san-sang" />
      <label className="flex min-w-[14rem] flex-1 flex-col gap-1">
        <span className={NHAN}>{t.san_sang.tim_nhan}</span>
        <input type="search" name="q" defaultValue={loc.q ?? ""} className={O} />
      </label>
      <label className="flex flex-col gap-1">
        <span className={NHAN}>{t.san_sang.cot_loai}</span>
        <select name="loai" defaultValue={loc.loai ?? ""} className={O}>
          <option value="">{t.san_sang.loai_tat_ca}</option>
          {loai.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1">
        <span className={NHAN}>{t.catalogue_sheet.cot_chat_lieu}</span>
        <select name="cl" defaultValue={loc.cl ?? ""} className={O}>
          <option value="">{t.san_sang.chat_lieu_tat_ca}</option>
          {chatLieu.map((v) => (
            <option key={v} value={v}>{v}</option>
          ))}
        </select>
      </label>
      <button
        type="submit"
        className="border border-hp-ink px-5 py-2 text-[11px] uppercase tracking-[0.14em] text-hp-ink
                   transition-colors duration-150 hover:bg-hp-ink hover:text-hp-foundation"
      >
        {t.san_sang.loc}
      </button>
      {dangLoc && (
        <Link
          href="/admin/catalogue-sheet?xem=san-sang"
          className="pb-2 text-[11px] uppercase tracking-[0.14em] text-hp-muted
                     transition-colors duration-150 hover:text-hp-ink hover:underline"
        >
          {t.san_sang.xoa_loc}
        </Link>
      )}
    </Form>
  );
}
