import { chuanHoaTimKiem } from "@/lib/vietnamese";
import { tachTuKhoa } from "./catalogue.view";
import { khoaSanSang, type DongSanSang } from "./san-sang.mapper";

/**
 * Loc va dem cho man READY TO SHIP (02/12/2026). Ham THUAN — test duoc.
 *
 * Bo loc gon, nam tren URL: q (tim), loai, cl (chat lieu). Khong dung chung bo loc tab
 * Catalogue-OL: bo do gan chat voi cot MO, SO, loai xoan, canh bao ma tab nay khong co.
 *
 * Ngan chi tiet (client component) import tep nay de dung duongDanChiTietSanSang: o day
 * chi import module thuan, khong bao gio import module chi chay o may chu.
 */

export type BoLocSanSang = { q: string | null; loai: string | null; cl: string | null };

function chuoi(v: string | undefined): string | null {
  const s = v?.trim();
  return s ? s : null;
}

export function docBoLocSanSang(sp: Record<string, string | undefined>): BoLocSanSang {
  return { q: chuoi(sp.q), loai: chuoi(sp.loai), cl: chuoi(sp.cl) };
}

/**
 * Tim tren SKU, ma va chuoi chi tiet — khong dau, khong hoa thuong, moi tu phai co
 * (giong o tim cua tab chinh). Loai va Chat lieu so khop dung gia tri.
 */
export function locSanSang(ds: readonly DongSanSang[], loc: BoLocSanSang): DongSanSang[] {
  const tuKhoa = tachTuKhoa(loc.q);
  return ds.filter((d) => {
    if (loc.loai !== null && d.loai !== loc.loai) return false;
    if (loc.cl !== null && d.chatLieu !== loc.cl) return false;
    if (tuKhoa.length === 0) return true;
    const kho = chuanHoaTimKiem(
      [d.sku, d.ma, d.chiTiet].filter((x): x is string => x !== null).join(" "),
    );
    return tuKhoa.every((tu) => kho.includes(tu));
  });
}

/** Gia tri khac nhau cua mot cot, xep theo chu cai tieng Viet — cho o chon. */
export function cacGiaTri(
  ds: readonly DongSanSang[],
  lay: (d: DongSanSang) => string | null,
): string[] {
  const tap = new Set<string>();
  for (const d of ds) {
    const v = lay(d);
    if (v !== null) tap.add(v);
  }
  return [...tap].sort((a, b) => a.localeCompare(b, "vi", { sensitivity: "base" }));
}

/** So mon chua gui khach duoc vi thieu ma (quyet dinh 3b). */
export function demThieuMa(ds: readonly DongSanSang[]): number {
  return ds.filter((d) => khoaSanSang(d) === null).length;
}

/**
 * So dong cua nhung mon LAP LAI mot ma da gap truoc do trong danh sach dang hien.
 *
 * Cung ly do voi dongLapMa cua tab chinh: hai o tich cung mot khoa thi tich cai nay
 * cai kia cung tich. Nen chi dong DAU cua moi ma co o tich, cac dong sau ghi "Cung ma".
 * Mon khong ma khong co khoa nen khong bao gio la dong lap.
 */
export function dongLapSanSang(ds: readonly DongSanSang[]): Set<number> {
  const daGap = new Set<string>();
  const lap = new Set<number>();
  for (const d of ds) {
    const k = khoaSanSang(d);
    if (k === null) continue;
    if (daGap.has(k)) lap.add(d.dongSheet);
    else daGap.add(k);
  }
  return lap;
}

/** URL cua man READY TO SHIP: giu tham so dang co, doi `doi` (null = bo), luon xem=san-sang. */
export function urlSanSang(
  sp: Record<string, string | undefined>,
  doi: Record<string, string | null>,
): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (v && k !== "xem" && !(k in doi)) q.set(k, v);
  for (const [k, v] of Object.entries(doi)) if (v) q.set(k, v);
  q.set("xem", "san-sang");
  return `/admin/catalogue-sheet?${q.toString()}`;
}

/** Ma / SKU so khop: null nhu chuoi rong; moi khoang trang (ke ca xuong dong) gop lam mot. */
function cungChuoi(a: string | null, b: string | null): boolean {
  const gon = (s: string | null) => (s ?? "").replace(/\s+/g, " ").trim();
  return gon(a) === gon(b);
}

/**
 * Mon ma ngan chi tiet can mo (03/12/2026). So dong KHONG phai khoa ben: tab bi sua lien
 * tuc trong ngay (02/12/2026 hai dong gop mot, moi dong ben duoi lui len mot so). Nen dong
 * bam gui kem Ma va SKU cua no:
 *  - mon o dong `dong` co cung (Ma, SKU) -> mon do;
 *  - khong thi tim moi mon co cung (Ma, SKU): DUNG MOT -> mon do;
 *  - 0 hay nhieu hon mot -> null: khong doan, ngan bao "bang vua thay doi".
 *
 * Gop khoang trang khi so: SKU cap nhan co xuong dong, ma thuoc tinh HTML doi \r\n thanh \n.
 */
export function timMonSanSang(
  ds: readonly DongSanSang[],
  dong: number,
  ma: string | null,
  sku: string | null,
): DongSanSang | null {
  const khop = (d: DongSanSang) => cungChuoi(d.ma, ma) && cungChuoi(d.sku, sku);
  const taiDong = ds.find((d) => d.dongSheet === dong);
  if (taiDong && khop(taiDong)) return taiDong;
  const cung = ds.filter(khop);
  return cung.length === 1 ? cung[0] : null;
}

/**
 * URL doc chi tiet mot mon cho ngan truot. Ma va SKU di tren query, da ma hoa: SKU cap
 * nhan gop mot dong co dau phay va xuong dong. Tuyen doc lai bang searchParams.get().
 */
export function duongDanChiTietSanSang(
  dong: number,
  ma: string | null,
  sku: string | null,
): string {
  const q = new URLSearchParams({ ma: ma ?? "", sku: sku ?? "" });
  return `/api/catalogue-sheet/san-sang/${dong}?${q.toString()}`;
}
