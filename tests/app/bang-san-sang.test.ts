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

describe("BangSanSang", () => {
  it("moi ma DUNG MOT o tich, mang khoa rts:", () => {
    const html = ve();
    expect(dem(html, 'data-chon="rts:D90001"')).toBe(1);
    expect(dem(html, 'data-chon="rts:C90003"')).toBe(1);
    expect(dem(html, "data-chon=")).toBe(2);
  });

  it("dong sau cua cung ma ghi Cung ma", () => {
    expect(dem(ve(), `>${t.san_sang.cung_ma}<`)).toBe(2);
  });

  it("mon khong ma: khong o tich, ghi Thieu ma kem cach sua", () => {
    const html = ve(conHang.filter((d) => d.ma === null));
    expect(html).not.toContain("data-chon=");
    expect(html).toContain(t.san_sang.thieu_ma);
  });

  it("o tich doc ten bang MA, khong phai khoa noi bo rts:", () => {
    expect(ve()).toContain(`aria-label="${t.chia_se.chon_o_nhan.replace("{ma}", "D90001")}"`);
  });

  it("trong luong dau phay; chua co anh thi noi ro", () => {
    const html = ve();
    expect(html).toContain("3,67");
    expect(html).toContain(t.catalogue_sheet.chua_co_anh);
  });

  it("cap nhan gop mot dong: cot trong luong ghi du, ngan bang /", () => {
    const cap = { ...conHang[0], trongLuong: [3.67, 5.25] };
    expect(ve([cap])).toContain("3,67 / 5,25");
  });

  it("khong co cot SKU: sale gui khach theo ma (anh bao an 03/12/2026)", () => {
    const html = ve();
    expect(html).not.toContain(`>${t.catalogue_sheet.cot_sku}<`);
    // SKU chi nam trong thuoc tinh data-sku cho ngan chi tiet, khong thanh o nao.
    for (const sku of ["900001", "900002", "900003", "900004"]) {
      expect(html).not.toContain(`>${sku}<`);
    }
  });

  it("moi dong bam duoc: mang data-dong, data-ma, data-sku cho ngan chi tiet", () => {
    const html = ve();
    const LOP =
      'class="cursor-pointer bg-hp-card transition-colors duration-150 hover:bg-hp-inset ' +
      'has-[[data-da-ban]]:bg-hp-inset/60"';
    expect(html).toContain(`<tr data-dong="4" data-ma="D90001" data-sku="900001" ${LOP}>`);
    // Mon khong ma: data-ma rong — may chu coi rong va null la mot.
    expect(html).toContain(`<tr data-dong="9" data-ma="" data-sku="900006" ${LOP}>`);
  });

  it("link Drive mo thu muc anh tho va anh da xu ly cho sale", () => {
    const html = ve();
    expect(html).toContain(`href="https://drive.google.com/drive/folders/${TM_THO_A}"`);
    expect(html).toContain(t.san_sang.anh_tho);
    expect(html).toContain(t.san_sang.anh_da_xu_ly);
  });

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
});
