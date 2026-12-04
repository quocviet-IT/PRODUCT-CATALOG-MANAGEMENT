import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";
import type { DauBanXem } from "@/modules/san-sang-ban/ban.model";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});
// Server action that khong chay trong test component: thay bang ham rong.
vi.mock("@/app/admin/catalogue-sheet/ban-actions", () => ({
  tichDaBanAction: vi.fn(),
  boTichDaBanAction: vi.fn(),
}));

const { DauBanProvider, ThongBaoDocSold } = await import("@/app/admin/catalogue-sheet/dau-ban");
const { NutBan, cauXacNhan, chuLyDo, tenMon } = await import(
  "@/app/admin/catalogue-sheet/nut-ban"
);

/**
 * O Sold (04/12/2026). Khong co DOM: o day ghim HTML tung trang thai va chu cua hop xac nhan
 * / dong bao loi. Bam that (xac nhan, khong mo ngan) kiem bang trinh duyet.
 */

const t = boChu("vi");
const c = t.san_sang;

const CHUA_BAN: DauBanXem = {
  sku: "900001",
  daBan: false,
  ten: "",
  lucHienThi: null,
  conLai: 3,
  boTich: "khong",
};
const LAN_BAN: DauBanXem = {
  sku: "900001",
  daBan: true,
  ten: "Lan",
  lucHienThi: "14:32 03/12",
  conLai: 2,
  boTich: "duoc",
};

function ve(o: { dau?: DauBanXem[] | null; laAdmin?: boolean; sku?: string | null } = {}) {
  return renderToStaticMarkup(
    createElement(
      DauBanProvider,
      { dauDau: o.dau === undefined ? [] : o.dau, laAdmin: o.laAdmin ?? false },
      createElement(NutBan, { sku: o.sku === undefined ? "900001" : o.sku, ma: "D90001" }),
    ),
  );
}

describe("NutBan", () => {
  it("dong thieu SKU: chu Thieu SKU kem cach sua, khong co nut", () => {
    const html = ve({ sku: null });
    expect(html).toContain(`>${c.thieu_sku}</span>`);
    expect(html).toContain(`title="${c.thieu_sku_giai_thich}"`);
    expect(html).not.toContain("<button");
  });

  it("chua ai tich (khong co trong bang): nut Sold bam duoc", () => {
    const html = ve();
    expect(html).toContain(`>${c.nut_sold}</button>`);
    expect(html).not.toContain("data-da-ban");
    expect(html).not.toContain('disabled=""');
  });

  it("da ban, nguoi xem la nguoi tich con luot: nhan, ten · gio, nut Bo tich (con 2)", () => {
    const html = ve({ dau: [LAN_BAN] });
    expect(html).toContain('data-da-ban="true"');
    expect(html).toContain(`>${c.da_ban}</span>`);
    expect(html).toContain(">Lan · 14:32 03/12</span>");
    expect(html).toContain(`>${c.bo_tich_con.replace("{n}", "2")}</button>`);
  });

  it("admin: nut Bo tich khong kem so luot", () => {
    const html = ve({ dau: [{ ...LAN_BAN, boTich: "duoc_admin" }], laAdmin: true });
    expect(html).toContain(`>${c.bo_tich}</button>`);
  });

  it("nguoi khac xem: chi nhan, title giai thich; het luot thi noi nho admin", () => {
    const khac = ve({ dau: [{ ...LAN_BAN, boTich: "khong" }] });
    expect(khac).not.toContain("<button");
    expect(khac).toContain(`title="${c.chi_nguoi_tich}"`);
    const het = ve({ dau: [{ ...LAN_BAN, conLai: 0, boTich: "khong" }] });
    expect(het).toContain(`title="${c.loi_het_luot.replace("{n}", "3")}"`);
  });

  it("chua doc duoc dau da ban (dauDau null): nut khoa", () => {
    expect(ve({ dau: null })).toContain('disabled=""');
  });
});

describe("cauXacNhan", () => {
  const mon = tenMon("D90001", "900001", t);

  it("ten mon kem SKU; mon khong ma ghi Thieu ma", () => {
    expect(mon).toBe("D90001 (SKU 900001)");
    expect(tenMon(null, "900006", t)).toBe(`${c.thieu_ma_ngan} (SKU 900006)`);
  });

  it("tich: noi so lan bo tich con lai; het luot bao lan cuoi; admin khong noi luot", () => {
    expect(cauXacNhan("tich", CHUA_BAN, false, mon, t)).toBe(
      "Đánh dấu ĐÃ BÁN D90001 (SKU 900001)?\nBạn còn bỏ tích được 3 lần.",
    );
    expect(cauXacNhan("tich", { ...CHUA_BAN, conLai: 0 }, false, mon, t)).toBe(
      c.xac_nhan_tich_cuoi.replace("{mon}", mon),
    );
    expect(cauXacNhan("tich", { ...CHUA_BAN, conLai: 0 }, true, mon, t)).toBe(
      c.xac_nhan_tich_admin.replace("{mon}", mon),
    );
  });

  it("bo tich: sale thay so lan con lai SAU lan nay; admin thay khong tinh luot", () => {
    expect(cauXacNhan("boTich", LAN_BAN, false, mon, t)).toBe(
      "Bỏ tích đã bán D90001 (SKU 900001)?\nSau lần này bạn còn bỏ tích được 1 lần.",
    );
    expect(cauXacNhan("boTich", { ...LAN_BAN, boTich: "duoc_admin" }, true, mon, t)).toBe(
      c.xac_nhan_bo_tich_admin.replace("{mon}", mon),
    );
  });
});

describe("chuLyDo", () => {
  it("da ban: ten va gio cua nguoi bam truoc", () => {
    expect(chuLyDo("da_ban", { ...LAN_BAN, ten: "Mai" }, t)).toBe(
      "Đã bán bởi Mai lúc 14:32 03/12.",
    );
  });

  it("nguoi khac da bo tich truoc: khong bao loi (o tu ve chua ban)", () => {
    expect(chuLyDo("chua_ban", CHUA_BAN, t)).toBeNull();
  });

  it("cac ly do con lai: dung cau", () => {
    expect(chuLyDo("het_luot", LAN_BAN, t)).toBe(c.loi_het_luot.replace("{n}", "3"));
    expect(chuLyDo("khong_phai_nguoi_tich", LAN_BAN, t)).toBe(
      c.loi_khong_phai_nguoi_tich.replace("{ten}", "Lan"),
    );
    expect(chuLyDo("khong_con_tren_tab", null, t)).toBe(c.loi_khong_con);
    expect(chuLyDo("sku_trung", null, t)).toBe(c.loi_sku_trung);
    expect(chuLyDo("sku_sai", null, t)).toBe(c.loi_luu);
    expect(chuLyDo("loi_he_thong", null, t)).toBe(c.loi_luu);
  });
});

describe("ThongBaoDocSold", () => {
  const veTB = (dau: DauBanXem[] | null) =>
    renderToStaticMarkup(
      createElement(DauBanProvider, { dauDau: dau, laAdmin: false }, createElement(ThongBaoDocSold)),
    );

  it("doc duoc: khong hien gi; doc hong: dong bao loi", () => {
    expect(veTB([])).toBe("");
    expect(veTB(null)).toContain(c.loi_doc_sold);
  });
});
