import type { OTho } from "@/modules/sheet/catalogue.mapper";

const o = (v: string): OTho => ({ formattedValue: v });
const rong: OTho = {};
const lien = (v: string, url: string): OTho => ({ formattedValue: v, hyperlink: url });
/** Chip Drive: lien ket nam o chipRuns, KHONG o hyperlink. */
const chip = (ten: string, url: string): OTho => ({
  formattedValue: ten,
  chipRuns: [{ chip: { richLinkProperties: { uri: url, mimeType: "application/vnd.google-apps.folder" } } }],
});
const thuMuc = (id: string) => `https://drive.google.com/drive/folders/${id}`;

/** Thu muc "Hinh da xu ly" — ID gia. */
export const TM_XU_LY_A = "1RtsXuLyA0000000000000000000";
export const TM_XU_LY_B = "1RtsXuLyB0000000000000000000";
export const TM_XU_LY_DA_BAN = "1RtsDaBan0000000000000000000";
/** Thu muc anh THO (cot Link folder) — ID gia. */
export const TM_THO_A = "1RtsTho0A0000000000000000000";

/**
 * Hinh dang tab "Catalogue - OL Ready to ship" ngay 02/12/2026: dong 1 la tieu de lon,
 * dong 2 co o "GG Photo:", dong 3 moi la tieu de cot. Gia tri la GIA (repo cong khai),
 * hinh dang la that: ma trung nhieu mon, chip lan hyperlink, chu GR hoa, go thieu chu g.
 *
 * Cot (0-based): 0 STT, 1 SKU, 2 Ma, 3 Hinh anh, 4 Chi tiet san pham, 5 Loai,
 * 6 Chat Lieu, 7 Size, 8 O chu, 9 Link folder, 10 Hinh da xu ly, 11 Ngay up IG,
 * 12 Tinh trang, 13 Sold.
 */
export const bangSanSang: OTho[][] = [
  [rong, o("READY TO SHIP")],
  [rong, rong, rong, o("GG Photo:")],
  [o("STT"), o("SKU"), o("Mã"), o("Hình ảnh"), o("Chi tiết sản phẩm"), o("Loại"), o("Chất Liệu"),
   o("Size"), o("Ổ chủ"), o("Link folder/drive lưu trữ hình ảnh/clip"), o("Hình đã xử lý"),
   o("Ngày up IG"), o("Tình trạng"), o("Sold")],
  // dong 4 — D90001 mon 1/2; anh tho bang CHIP, anh xu ly bang HYPERLINK
  [o("1"), o("900001"), o("D90001"), rong, o("DIARI:WHT 1RD/0.009ct 3.67gr D90001 Size 4.75"),
   o("Ring"), o("18KW"), o("4.75"), rong, chip("tho", thuMuc(TM_THO_A)),
   lien("xu ly", thuMuc(TM_XU_LY_A)), rong, rong, rong],
  // dong 5 — D90001 mon 2/2; "g" thay vi "gr"; chua co thu muc nao
  [o("2"), o("900002"), o("D90001"), rong, o("DIARI:WHT 1RD/0.010ct 3.72g D90001 Size 5"),
   o("Ring"), o("18KW"), o("5"), rong, rong, rong, rong, rong, rong],
  // dong 6 — C90003 mon 1/2, vang vang; chu GR hoa; anh xu ly bang CHIP
  [o("3"), o("900003"), o("C90003"), rong, o("18KY CHAIN 54.05GR C90003"),
   o("Chain"), o("18KY"), o("18inch"), rong, rong, chip("xu ly", thuMuc(TM_XU_LY_B)),
   rong, rong, rong],
  // dong 7 — C90003 mon 2/2, vang trang; go thieu chu g ("6.47R") -> khong co trong luong
  [o("4"), o("900004"), o("C90003"), rong, o("18KW CHAIN 6.47R C90003"),
   o("Chain"), o("18KW"), o("20inch"), rong, rong, rong, rong, rong, rong],
  // dong 8 — DA BAN (o Sold co chu)
  [o("5"), o("900005"), o("P90005"), rong, o("PENDANT 2.10gr P90005"),
   o("Pendant"), o("14KY"), rong, rong, rong, lien("xu ly", thuMuc(TM_XU_LY_DA_BAN)),
   rong, rong, o("Sold 01/12")],
  // dong 9 — KHONG CO MA
  [o("6"), o("900006"), rong, rong, o("EARRING 1.5gr"),
   o("Earring"), o("14KW"), rong, o("RD 3mm"), rong, rong, rong, rong, rong],
  // dong 10 — dong trong con so STT va dinh dang
  [o("7"), rong, rong, rong, rong, rong, rong, rong, rong, rong, rong, rong, rong, rong],
];
