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
const { NutBan, cauXacNhan, chuLyDo, oHienThi, tenMon } = await import(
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
  boTich: "khong",
};
const LAN_BAN: DauBanXem = {
  sku: "900001",
  daBan: true,
  ten: "Lan",
  lucHienThi: "14:32 03/12",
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

/** The <input type="checkbox"> cua o Sold (thu tu thuoc tinh khong co dinh nen tach ra xet rieng). */
function oTich(html: string): string {
  const m = html.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
  expect(m).toHaveLength(1);
  return m[0] ?? "";
}

/**
 * Phan trong the <label data-o-sold> ngoai o tich. 05/12/2026 chieu anh bo chu canh o ("chi
 * de o tich"): phan nay phai rong khi khong dang luu.
 */
function chuCanhO(html: string): string {
  const mo = html.indexOf("<label");
  expect(mo).toBeGreaterThanOrEqual(0);
  expect(html.slice(mo, html.indexOf(">", mo))).toContain("data-o-sold");
  const trong = html.slice(html.indexOf(">", mo) + 1, html.indexOf("</label>", mo));
  return trong.replace(oTich(html), "");
}

describe("NutBan — o tich Sold (05/12/2026: nut Sold doi thanh o tich, khong chu canh o)", () => {
  it("dong thieu SKU: chu Thieu SKU kem cach sua, khong co o tich", () => {
    const html = ve({ sku: null });
    expect(html).toContain(`>${c.thieu_sku}</span>`);
    expect(html).toContain(`title="${c.thieu_sku_giai_thich}"`);
    expect(html).not.toContain('type="checkbox"');
    expect(html).not.toContain("data-o-sold");
  });

  it("chua ai tich: chi mot o trong bam duoc, khong chu canh o, khong nut nao", () => {
    const html = ve();
    const o = oTich(html);
    expect(o).not.toContain('checked=""');
    expect(o).not.toContain('disabled=""');
    // Khong con chu canh o: ten cho trinh doc man hinh nam het o aria-label.
    expect(o).toContain(`aria-label="${c.o_sold_nhan.replace("{mon}", "D90001 (SKU 900001)")}"`);
    expect(html).toContain('data-o-sold="true"');
    expect(chuCanhO(html)).toBe("");
    expect(html).not.toContain("data-da-ban");
    expect(html).not.toContain("<button");
  });

  it("da ban, nguoi xem la nguoi tich: o da tich VAN bam duoc (bam lai = bo tich), ten · gio", () => {
    const html = ve({ dau: [LAN_BAN] });
    const o = oTich(html);
    expect(o).toContain('checked=""');
    expect(o).not.toContain('disabled=""');
    expect(html).toContain('data-da-ban="true"');
    expect(chuCanhO(html)).toBe("");
    expect(html).toContain(">Lan · 14:32 03/12</span>");
    expect(html).not.toContain("<button");
    expect(html).not.toContain(`title="${c.chi_nguoi_tich}"`);
  });

  it("admin xem mon nguoi khac tich: o da tich bam duoc", () => {
    const o = oTich(ve({ dau: [{ ...LAN_BAN, boTich: "duoc_admin" }], laAdmin: true }));
    expect(o).toContain('checked=""');
    expect(o).not.toContain('disabled=""');
  });

  it("nguoi khac xem: o da tich nhung mo, title noi chi nguoi tich hoac admin bo duoc", () => {
    const khac = ve({ dau: [{ ...LAN_BAN, boTich: "khong" }] });
    const o = oTich(khac);
    expect(o).toContain('checked=""');
    expect(o).toContain('disabled=""');
    expect(chuCanhO(khac)).toBe("");
    expect(khac).toContain('title="Chỉ người tích hoặc admin bỏ tích được."');
    expect(khac).toContain(">Lan · 14:32 03/12</span>");
  });

  it("nguoi khac xem: trinh doc man hinh doc duoc ly do o khoa (aria-describedby)", () => {
    const khac = ve({ dau: [{ ...LAN_BAN, boTich: "khong" }] });
    const id = oTich(khac).match(/aria-describedby="([^"]+)"/)?.[1] ?? "";
    expect(id).not.toBe("");
    // Tim the mang id do (khong dung RegExp: id cua useId co ky tu dac biet).
    const sau = khac.slice(khac.indexOf(`id="${id}"`));
    expect(sau.startsWith(`id="${id}"`)).toBe(true);
    expect(sau.slice(sau.indexOf(">") + 1, sau.indexOf("</span>"))).toBe(c.chi_nguoi_tich);
  });

  it("chua ban, hay chinh nguoi tich: khong co ly do khoa", () => {
    expect(oTich(ve())).not.toContain("aria-describedby");
    expect(oTich(ve({ dau: [LAN_BAN] }))).not.toContain("aria-describedby");
  });

  it("chua doc duoc dau da ban (dauDau null): o khoa", () => {
    expect(oTich(ve({ dau: null }))).toContain('disabled=""');
  });
});

describe("oHienThi — trong luc luu, o theo y nguoi vua bam (khong nhay ve trang thai cu)", () => {
  it("dang luu tich: o da tich, chua co ten · gio", () => {
    expect(oHienThi(CHUA_BAN, "tich")).toEqual({ tich: true, hienTen: false });
  });

  it("dang luu bo tich: o trong, an ten · gio cu", () => {
    expect(oHienThi(LAN_BAN, "boTich")).toEqual({ tich: false, hienTen: false });
  });

  it("khong dang luu: theo dau da ban", () => {
    expect(oHienThi(CHUA_BAN, null)).toEqual({ tich: false, hienTen: false });
    expect(oHienThi(LAN_BAN, null)).toEqual({ tich: true, hienTen: true });
  });
});

describe("cauXacNhan", () => {
  const mon = tenMon("D90001", "900001", t);

  it("ten mon kem SKU; mon khong ma ghi Thieu ma", () => {
    expect(mon).toBe("D90001 (SKU 900001)");
    expect(tenMon(null, "900006", t)).toBe(`${c.thieu_ma_ngan} (SKU 900006)`);
  });

  it("tich: sale duoc nhac chi minh hoac admin bo duoc; admin chi hoi", () => {
    expect(cauXacNhan("tich", CHUA_BAN, false, mon, t)).toBe(
      "Đánh dấu ĐÃ BÁN D90001 (SKU 900001)?\nSau khi tích, chỉ bạn hoặc admin bỏ tích được.",
    );
    expect(cauXacNhan("tich", CHUA_BAN, true, mon, t)).toBe(
      "Đánh dấu ĐÃ BÁN D90001 (SKU 900001)?",
    );
  });

  it("bo tich: khong con noi so lan; admin noi quyen admin", () => {
    expect(cauXacNhan("boTich", LAN_BAN, false, mon, t)).toBe(
      "Bỏ tích đã bán D90001 (SKU 900001)?",
    );
    expect(cauXacNhan("boTich", { ...LAN_BAN, boTich: "duoc_admin" }, true, mon, t)).toBe(
      "Bỏ tích đã bán D90001 (SKU 900001) bằng quyền admin?",
    );
  });

  it("ban tieng Anh cung khong con so lan", () => {
    const en = boChu("en");
    const monEn = tenMon("D90001", "900001", en);
    expect(cauXacNhan("tich", CHUA_BAN, false, monEn, en)).toBe(
      "Mark D90001 (SKU 900001) as SOLD?\nAfter this, only you or an admin can undo it.",
    );
    expect(cauXacNhan("boTich", LAN_BAN, false, monEn, en)).toBe("Undo SOLD for D90001 (SKU 900001)?");
    expect(cauXacNhan("boTich", { ...LAN_BAN, boTich: "duoc_admin" }, true, monEn, en)).toBe(
      "Undo SOLD for D90001 (SKU 900001) as an admin?",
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
