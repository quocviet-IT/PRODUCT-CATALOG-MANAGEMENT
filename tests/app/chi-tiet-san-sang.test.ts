import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import { anhXaBangSanSang, type DongSanSang } from "@/modules/sheet/san-sang.mapper";
import { TM_THO_A, TM_XU_LY_A, bangSanSang } from "../modules/sheet/fixtures/bang-san-sang";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { ChiTietSanSang, chuTrongLuong } = await import(
  "@/app/admin/catalogue-sheet/chi-tiet-san-sang"
);

const t = boChu("vi");
const ds = anhXaBangSanSang(bangSanSang).filter((d) => !d.daBan);
/** Dong 4: D90001 / 900001, co thu muc tho + Hinh da xu ly, 3,67 g, O chu trong. */
const D4 = ds[0];
/** Dong 5: D90001 / 900002, khong thu muc nao. */
const D5 = ds[1];
/** Dong 9: khong ma. */
const KHONG_MA = ds[4];
const ANH = [
  { fileId: "anh-gia-1", ten: "D90001 (1).jpg" },
  { fileId: "anh-gia-2", ten: "D90001 (2).jpg" },
];

function ve(d: DongSanSang, p: { anh?: typeof ANH; loiAnh?: boolean; bam?: boolean } = {}) {
  return renderToStaticMarkup(
    createElement(ChiTietSanSang, {
      d,
      t,
      anh: p.anh ?? [],
      loiAnh: p.loiAnh ?? false,
      khiBamAnh: p.bam ? () => {} : undefined,
    }),
  );
}

describe("chuTrongLuong", () => {
  it("ghi du moi so theo thu tu, dau phay thap phan, kem g", () => {
    expect(chuTrongLuong([3.67, 5.25])).toBe("3,67 g, 5,25 g");
    expect(chuTrongLuong([54.05])).toBe("54,05 g");
  });

  it("khong doc duoc so nao: null (o hien —)", () => {
    expect(chuTrongLuong([])).toBeNull();
  });
});

describe("ChiTietSanSang", () => {
  it("tieu de la Ma; mon khong ma ghi Thieu ma", () => {
    expect(ve(D4)).toContain(">D90001</h2>");
    expect(KHONG_MA.ma).toBeNull();
    expect(ve(KHONG_MA)).toContain(`>${t.san_sang.thieu_ma_ngan}</h2>`);
  });

  it("ngan CO SKU (bang thi khong — anh chot 03/12/2026)", () => {
    const html = ve(D4);
    expect(html).toContain(`>${t.catalogue_sheet.cot_sku}</dt>`);
    expect(html).toContain(">900001</dd>");
  });

  it("thong so Loai, Chat lieu, Size, O chu, Trong luong; o trong ghi —", () => {
    const html = ve(D4);
    for (const nhan of [
      t.san_sang.cot_loai,
      t.catalogue_sheet.cot_chat_lieu,
      t.catalogue_sheet.cot_size,
      t.catalogue_sheet.cot_o_chu,
      t.san_sang.trong_luong,
    ]) {
      expect(html).toContain(`>${nhan}</dt>`);
    }
    expect(html).toContain(">Ring</dd>");
    expect(html).toContain(">18KW</dd>");
    expect(html).toContain(">4.75</dd>");
    expect(html).toContain(">3,67 g</dd>");
    // O chu cua dong 4 de trong.
    expect(html).toContain(`>${t.catalogue_sheet.o_trong}</span></dd>`);
  });

  it("cap nhan gop mot dong: trong luong ghi du hai so", () => {
    expect(ve({ ...D4, trongLuong: [3.67, 5.25] })).toContain(">3,67 g, 5,25 g</dd>");
  });

  it("link Drive: co link nao hien link do", () => {
    const html = ve(D4);
    expect(html).toContain(`href="https://drive.google.com/drive/folders/${TM_THO_A}"`);
    expect(html).toContain(`href="https://drive.google.com/drive/folders/${TM_XU_LY_A}"`);
    expect(html).toContain(t.san_sang.mo_anh_tho);
    expect(html).toContain(t.san_sang.mo_anh_da_xu_ly);
    const khongLink = ve(D5);
    expect(khongLink).not.toContain(t.san_sang.mo_anh_tho);
    expect(khongLink).not.toContain(t.san_sang.mo_anh_da_xu_ly);
  });

  it("thu vien: chua dien cot Hinh da xu ly", () => {
    expect(ve(D5)).toContain(t.san_sang.chua_co_thu_muc);
  });

  it("thu vien: co thu muc nhung chua co anh", () => {
    expect(ve(D4)).toContain(t.san_sang.thu_muc_rong);
  });

  it("thu vien: doc thu muc hong — bao loi, thong so van du", () => {
    const html = ve(D4, { loiAnh: true });
    expect(html).toContain(t.catalogue_sheet.loi_doc_anh);
    expect(html).toContain(">900001</dd>");
  });

  it("co anh: dem anh; nut phong to chi khi co khiBamAnh", () => {
    const xem = ve(D4, { anh: ANH });
    expect(xem).toContain(t.catalogue_sheet.dem_anh.replace("{n}", "2"));
    expect(xem).not.toContain("<button");
    const bam = ve(D4, { anh: ANH, bam: true });
    expect(bam).toContain(
      `aria-label="${t.catalogue_sheet.phong_to.replace("{ten}", "D90001 (1).jpg")}"`,
    );
  });

  it("muc Sold nam sau thong so, truoc thu vien anh; khong truyen thi khong hien", () => {
    const co = renderToStaticMarkup(
      createElement(ChiTietSanSang, {
        d: D4,
        t,
        anh: [],
        loiAnh: false,
        ban: {
          dau: {
            sku: "900001",
            daBan: true,
            ten: "Lan",
            lucHienThi: "14:32 03/12",
            conLai: 3,
            boTich: "khong",
          },
          lichSu: [],
        },
        loiBan: false,
      }),
    );
    const iSold = co.indexOf(`>${t.san_sang.muc_sold}</h3>`);
    expect(iSold).toBeGreaterThan(co.indexOf("</dl>"));
    expect(iSold).toBeLessThan(co.indexOf(t.san_sang.thu_muc_rong));
    expect(ve(D4)).not.toContain(`>${t.san_sang.muc_sold}</h3>`);
  });
});
