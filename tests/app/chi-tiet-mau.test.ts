import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { DongCatalogue } from "@/modules/sheet/catalogue.mapper";
import type { NguonDuLieu } from "@/modules/sheet/catalogue.service";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { ChiTietMau } = await import("@/app/admin/catalogue-sheet/chi-tiet-mau");

/**
 * Ghim thu vien anh cua ChiTietMau TRUOC khi tach ThuVienAnh (03/12/2026): tach xong
 * phai y nhu cu — ba cau rong khac nhau, dem anh, nut phong to.
 */

const t = boChu("vi");
const ANH = [
  { fileId: "anh-gia-1", ten: "N90001 (1).jpg" },
  { fileId: "anh-gia-2", ten: "N90001 (2).jpg" },
];

function dong(v: Partial<DongCatalogue>): DongCatalogue {
  return {
    dongSheet: 3, sku: "900100", maMau: "N90001", mo: null, so: null, dongSp: null, loaiSp: null,
    mau: null, oChu: null, chiTiet: null, chatLieu: null, loaiXoan: null, tlVang: null,
    size: null, fileIdAnh: null, urlThuMuc: null, idThuMuc: "thu-muc-gia",
    urlAnhConcept: null, urlClipTho: null, urlClipDaXuLy: null, tenClipDaXuLy: null,
    moTa1: null, moTa2: null, co: [], ...v,
  };
}

function ve(
  d: DongCatalogue,
  p: { anh?: typeof ANH; loiAnh?: boolean; nguon?: NguonDuLieu; bam?: boolean } = {},
) {
  return renderToStaticMarkup(
    createElement(ChiTietMau, {
      d,
      t,
      anh: p.anh ?? [],
      loiAnh: p.loiAnh ?? false,
      nguon: p.nguon ?? "dong-bo",
      khiBamAnh: p.bam ? () => {} : undefined,
    }),
  );
}

describe("ChiTietMau — thu vien anh", () => {
  it("ba nguyen nhan rong, ba cau khac nhau", () => {
    expect(ve(dong({ idThuMuc: null }))).toContain(t.catalogue_sheet.chua_co_thu_muc);
    expect(ve(dong({}), { nguon: "mau" })).toContain(t.catalogue_sheet.thu_vien_ngoai_mau);
    expect(ve(dong({}))).toContain(t.catalogue_sheet.thu_muc_rong);
  });

  it("doc thu muc hong: bao loi, khong luoi anh", () => {
    const html = ve(dong({}), { loiAnh: true, anh: ANH });
    expect(html).toContain(t.catalogue_sheet.loi_doc_anh);
    expect(html).not.toContain("<ul");
  });

  it("co anh va khiBamAnh: dem anh, moi anh mot nut phong to", () => {
    const html = ve(dong({}), { anh: ANH, bam: true });
    expect(html).toContain(t.catalogue_sheet.dem_anh.replace("{n}", "2"));
    expect(html.split("<button").length - 1).toBe(2);
    expect(html).toContain(
      `aria-label="${t.catalogue_sheet.phong_to.replace("{ten}", "N90001 (1).jpg")}"`,
    );
  });

  it("khong co khiBamAnh: anh chi de xem, khong nut", () => {
    expect(ve(dong({}), { anh: ANH })).not.toContain("<button");
  });
});
