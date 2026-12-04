import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boChu } from "@/messages";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { NutAnhGuiKem } = await import("@/app/admin/catalogue/nut-chep");

/**
 * Nut "Anh gui kem" (04/12/2026). Khong co DOM: o day ghim HTML. Bam that (chep tin,
 * tai ve tren may tinh, mo tab moi tren dien thoai) kiem bang trinh duyet.
 */

const t = boChu("vi").danh_sach_catalogue;
const SLUG = "day-chuyen-mau-ab12cd34";

describe("NutAnhGuiKem", () => {
  it("tro toi anh JPEG cua dung catalogue va dat ten tep khi tai ve", () => {
    const html = renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG, coAnh: true }));
    expect(html).toContain(`href="/catalogue/${SLUG}/anh-gui-kem.jpg"`);
    expect(html).toContain(`download="hung-phat-${SLUG}.jpg"`);
    expect(html).toContain(t.anh_gui_kem);
  });

  it("co goi y cach dung o title", () => {
    const html = renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG, coAnh: true }));
    expect(html).toContain(`title="${t.anh_gui_kem_goi_y}"`);
  });

  it("link con mo: hien nut", () => {
    const html = renderToStaticMarkup(
      createElement(NutAnhGuiKem, { slug: SLUG, coAnh: true, trangThai: "mo" }),
    );
    expect(html).toContain(t.anh_gui_kem);
  });

  it("link da khoa hoac het han: khong hien nut (tuyen anh tra 404)", () => {
    for (const trangThai of ["khoa", "het-han"] as const) {
      expect(
        renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG, coAnh: true, trangThai })),
      ).toBe("");
    }
  });

  it("catalogue khong co anh nao: khong hien nut, du link con mo (tuyen anh tra 404)", () => {
    expect(
      renderToStaticMarkup(createElement(NutAnhGuiKem, { slug: SLUG, coAnh: false, trangThai: "mo" })),
    ).toBe("");
  });
});
