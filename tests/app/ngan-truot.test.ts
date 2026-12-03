import { describe, expect, it, vi } from "vitest";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/messages/dung-chu", async () => {
  const { boChu: bo } = await import("@/messages");
  return { useChu: () => bo("vi") };
});

const { NganChiTiet } = await import("@/app/admin/catalogue-sheet/ngan-chi-tiet");
const { NganChiTietSanSang } = await import("@/app/admin/catalogue-sheet/ngan-chi-tiet-san-sang");

const CAC_NGAN: [string, (p: { children: ReactNode }) => ReactNode][] = [
  ["NganChiTiet (tab Catalogue-OL)", NganChiTiet],
  ["NganChiTietSanSang (Ready to ship)", NganChiTietSanSang],
];

/**
 * Chua co moi truong DOM cho test (khong jsdom): o day ghim trang thai DONG — chi boc
 * danh sach, chua co nen toi, chua co hop thoai — va viec dung duoc HTML o may chu.
 * Bam dong -> tai -> mo ngan -> phong to anh duoc kiem bang trinh duyet (Task 7 ke hoach
 * 2026-12-03-ready-to-ship-chi-tiet).
 */
describe("ngan truot luc dong", () => {
  it.each(CAC_NGAN)("%s: chi boc danh sach", (_ten, Ngan) => {
    const html = renderToStaticMarkup(
      createElement(Ngan, null, createElement("table", { id: "ds" })),
    );
    expect(html).toBe('<div><table id="ds"></table></div>');
  });
});
