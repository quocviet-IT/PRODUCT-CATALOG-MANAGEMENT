import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { ThuVienAnh } = await import("@/app/admin/catalogue-sheet/thu-vien-anh");

const t = boChu("vi");
const RONG = "Câu rỗng do nơi gọi chọn";
const ANH = [
  { fileId: "anh-gia-1", ten: "N90001 (1).jpg" },
  { fileId: "anh-gia-2", ten: "N90001 (2).jpg" },
];

function ve(p: { anh?: typeof ANH; loiAnh?: boolean; bam?: boolean } = {}) {
  return renderToStaticMarkup(
    createElement(ThuVienAnh, {
      t,
      anh: p.anh ?? [],
      loiAnh: p.loiAnh ?? false,
      chuKhiTrong: RONG,
      khiBamAnh: p.bam ? () => {} : undefined,
    }),
  );
}

describe("ThuVienAnh", () => {
  it("khong co anh: dung cau noi goi truyen vao, khong dem", () => {
    const html = ve();
    expect(html).toContain(RONG);
    expect(html).not.toContain(t.catalogue_sheet.dem_anh.replace("{n}", "0"));
  });

  it("doc thu muc hong: cau loi chung, khong phai cau rong", () => {
    const html = ve({ loiAnh: true });
    expect(html).toContain(t.catalogue_sheet.loi_doc_anh);
    expect(html).not.toContain(RONG);
  });

  it("co anh: tieu de, dem, anh tai qua /api/anh-drive, khong nut khi khong co khiBamAnh", () => {
    const html = ve({ anh: ANH });
    expect(html).toContain(t.catalogue_sheet.thu_vien_anh);
    expect(html).toContain(t.catalogue_sheet.dem_anh.replace("{n}", "2"));
    expect(html).toContain('src="/api/anh-drive/anh-gia-1"');
    expect(html).not.toContain("<button");
  });

  it("co khiBamAnh: moi anh mot nut phong to", () => {
    const html = ve({ anh: ANH, bam: true });
    expect(html.split("<button").length - 1).toBe(2);
    expect(html).toContain(
      `aria-label="${t.catalogue_sheet.phong_to.replace("{ten}", "N90001 (2).jpg")}"`,
    );
  });
});
