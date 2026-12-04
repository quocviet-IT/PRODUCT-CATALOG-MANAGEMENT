import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { DauBanXem, MucLichSuBan } from "@/modules/san-sang-ban/ban.model";
import { MucSold, chuLichSu } from "@/app/admin/catalogue-sheet/lich-su-ban";

/** Muc Sold trong ngan chi tiet (04/12/2026): trang thai + lich su moi nhat truoc. */

const t = boChu("vi");
const c = t.san_sang;

const DA_BAN: DauBanXem = {
  sku: "900001",
  daBan: true,
  ten: "Lan",
  lucHienThi: "14:32 03/12",
  conLai: 2,
  boTich: "duoc",
};
const LICH_SU: MucLichSuBan[] = [
  { hanhDong: "bo_tich", ten: "Hoa", laAdmin: true, lanHoanTac: null, lucHienThi: "15:00 03/12" },
  { hanhDong: "bo_tich", ten: "Lan", laAdmin: false, lanHoanTac: 1, lucHienThi: "14:40 03/12" },
  { hanhDong: "tich", ten: "Lan", laAdmin: false, lanHoanTac: null, lucHienThi: "14:32 03/12" },
];

const ve = (ban: { dau: DauBanXem; lichSu: MucLichSuBan[] } | null, loiBan = false) =>
  renderToStaticMarkup(createElement(MucSold, { ban, loiBan, t }));

describe("chuLichSu", () => {
  it("tich, bo tich (lan n/3), bo tich bang quyen admin", () => {
    expect(chuLichSu(LICH_SU[2], t)).toBe("Lan tích đã bán");
    expect(chuLichSu(LICH_SU[1], t)).toBe("Lan bỏ tích (lần 1/3)");
    expect(chuLichSu(LICH_SU[0], t)).toBe("Hoa bỏ tích (admin)");
  });
});

describe("MucSold", () => {
  it("mon khong SKU (ban null, khong loi): khong hien muc", () => {
    expect(ve(null)).toBe("");
  });

  it("doc hong: tieu de + bao loi", () => {
    const html = ve(null, true);
    expect(html).toContain(`>${c.muc_sold}</h3>`);
    expect(html).toContain(c.loi_doc_lich_su);
  });

  it("chua ban, chua co lich su: ghi Chua ban, khong co danh sach", () => {
    const html = ve({ dau: { ...DA_BAN, daBan: false, ten: "", lucHienThi: null }, lichSu: [] });
    expect(html).toContain(`>${c.chua_ban}</p>`);
    expect(html).not.toContain("<ol");
  });

  it("da ban: ai, luc nao; lich su moi nhat truoc", () => {
    const html = ve({ dau: DA_BAN, lichSu: LICH_SU });
    expect(html).toContain(">Đã bán · Lan · 14:32 03/12</p>");
    const dong = [...html.matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((m) => m[1]);
    expect(dong).toEqual([
      "15:00 03/12 · Hoa bỏ tích (admin)",
      "14:40 03/12 · Lan bỏ tích (lần 1/3)",
      "14:32 03/12 · Lan tích đã bán",
    ]);
  });
});
