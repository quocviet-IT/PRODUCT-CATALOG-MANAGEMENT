import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { boChu } from "@/messages";
import { NGON_NGU } from "@/messages/ngon-ngu";

/**
 * Anh Huong dan va chu thich cua no den tu hai noi: chu tu src/messages/huong-dan.*.ts, vi
 * tri mui ten tu diem.json do scripts/chup-huong-dan.mts ghi luc chup. Trang lay phan giao
 * nen lech nhau thi KHONG bao loi gi — chu thich moi gan vao mui ten cu va tro sai cho
 * (05/12/2026: them chu thich Anh gui kem o buoc 18 truoc khi chup lai). Test nay bat lech:
 * them chu thich thi phai chup lai anh do.
 */
const GOC = process.cwd();

/** Cap (ten anh, khoa huong_dan) theo thu tu trong page.tsx. */
function cacBuoc(): { anh: string; khoa: string }[] {
  const nguon = readFileSync(join(GOC, "src/app/admin/huong-dan/page.tsx"), "utf8");
  return [...nguon.matchAll(/anh:\s*"([^"]+)",\s*nd:\s*h\.(\w+)/g)].map((m) => ({ anh: m[1], khoa: m[2] }));
}

describe("anh Huong dan khop chu thich", () => {
  const buoc = cacBuoc();

  it("doc duoc danh sach buoc tu page.tsx", () => {
    // Mau tim hong (page.tsx doi cach viet) thi cac test duoi qua ma khong soat gi.
    expect(buoc.length).toBeGreaterThanOrEqual(24);
  });

  for (const nn of NGON_NGU) {
    const thuMuc = join(GOC, "public", nn === "vi" ? "huong-dan" : join("huong-dan", nn));

    it(`${nn}: moi buoc co anh, va so mui ten bang so chu thich`, () => {
      const diem = JSON.parse(readFileSync(join(thuMuc, "diem.json"), "utf8")) as Record<string, unknown[]>;
      const h = boChu(nn).huong_dan as unknown as Record<string, { chu?: readonly string[] }>;
      const lech: string[] = [];
      for (const b of buoc) {
        if (!existsSync(join(thuMuc, `${b.anh}.png`))) lech.push(`${b.anh}: thiếu ảnh`);
        const chu = h[b.khoa]?.chu;
        if (!chu) {
          lech.push(`${b.anh}: không có huong_dan.${b.khoa}.chu`);
          continue;
        }
        const d = diem[b.anh];
        if (!d) lech.push(`${b.anh}: diem.json chưa có`);
        else if (d.length !== chu.length) lech.push(`${b.anh}: ${d.length} mũi tên / ${chu.length} chú thích`);
      }
      expect(lech).toEqual([]);
    });
  }
});
