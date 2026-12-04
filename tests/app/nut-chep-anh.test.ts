import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { NutChepAnh } = await import("@/app/admin/catalogue/nut-chep");

/**
 * Nut "Chep anh" (04/12/2026, thay nut "Anh gui kem" tai anh ve). Khong co DOM: o day ghim
 * HTML. Bam that (chep PNG vao clipboard; trinh duyet khong chep duoc anh thi tai ve hoac mo
 * tab nhu cu) kiem bang trinh duyet.
 */

const t = boChu("vi").danh_sach_catalogue;
const SLUG = "day-chuyen-mau-ab12cd34";

describe("NutChepAnh", () => {
  it("nhan Chep anh; van tro toi anh JPEG va dat ten tep (luu bang chuot phai, duong lui)", () => {
    const html = renderToStaticMarkup(createElement(NutChepAnh, { slug: SLUG, coAnh: true }));
    expect(html).toContain(t.chep_anh);
    expect(html).toContain(`href="/catalogue/${SLUG}/anh-gui-kem.jpg"`);
    expect(html).toContain(`download="hung-phat-${SLUG}.jpg"`);
  });

  it("co goi y cach dung o title", () => {
    const html = renderToStaticMarkup(createElement(NutChepAnh, { slug: SLUG, coAnh: true }));
    expect(html).toContain(`title="${t.chep_anh_goi_y}"`);
  });

  it("link da khoa hoac het han: khong hien nut (tuyen anh tra 404)", () => {
    for (const trangThai of ["khoa", "het-han"] as const) {
      expect(
        renderToStaticMarkup(createElement(NutChepAnh, { slug: SLUG, coAnh: true, trangThai })),
      ).toBe("");
    }
  });

  it("catalogue khong co anh nao: khong hien nut, du link con mo (tuyen anh tra 404)", () => {
    expect(
      renderToStaticMarkup(createElement(NutChepAnh, { slug: SLUG, coAnh: false, trangThai: "mo" })),
    ).toBe("");
  });

  it("goi y cua nut Chep tin nhan goi dung ten nut Chep anh (vi, en)", () => {
    for (const ngonNgu of ["vi", "en"] as const) {
      const chu = boChu(ngonNgu).danh_sach_catalogue;
      expect(chu.chep_tin_nhan_goi_y).toContain(`(${chu.chep_anh})`);
    }
  });
});
