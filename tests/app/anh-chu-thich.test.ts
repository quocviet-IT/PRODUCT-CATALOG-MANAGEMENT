import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnhChuThich, type Diem } from "@/app/admin/huong-dan/anh-chu-thich";

function ve(diem: Diem[]): string {
  return renderToStaticMarkup(createElement(AnhChuThich, { src: "/x.png", alt: "x", diem }));
}

/**
 * Do dai mui ten (05/12/2026): anh 18 (bang Catalogue da tao) chat den muc mui ten 24px dua o
 * so de len chu ben canh. Mac dinh phai giu y nhu cu — 25 anh khac khong dat `dai`.
 */
describe("AnhChuThich: do dai mui ten", () => {
  it("mac dinh 24px, nam ngang 24 x 12", () => {
    const html = ve([{ x: 10, y: 20, chu: "a" }]);
    expect(html).toContain('viewBox="0 0 24 12"');
    expect(html).toContain('d="M0 6 L8 1 L8 4 L24 4 L24 8 L8 8 L8 11 Z"');
    expect(html).toContain("width:24px;height:12px");
  });

  it("mui ten doc dai 60: than keo toi 60, khung boc 12 x 60", () => {
    const html = ve([{ x: 10, y: 20, chu: "a", huong: "duoi", dai: 60 }]);
    expect(html).toContain('viewBox="0 0 60 12"');
    expect(html).toContain('d="M0 6 L8 1 L8 4 L60 4 L60 8 L8 8 L8 11 Z"');
    expect(html).toContain("width:12px;height:60px");
  });

  it("mui ten ngang ngan 12: khung boc 12 x 12", () => {
    const html = ve([{ x: 10, y: 20, chu: "a", huong: "trai", dai: 12 }]);
    expect(html).toContain('viewBox="0 0 12 12"');
    expect(html).toContain("width:12px;height:12px");
  });

  it("ngan hon 12 thi lay 12: dau mui ten dai 8px, phai con than", () => {
    const html = ve([{ x: 10, y: 20, chu: "a", dai: 4 }]);
    expect(html).toContain('viewBox="0 0 12 12"');
    expect(html).not.toContain('viewBox="0 0 4 12"');
  });
});
