import { describe, expect, it } from "vitest";
import type { MucCatalogue, NoiDungCatalogue } from "@/modules/catalogue-share/chia-se.model";
import {
  anhGuiKem,
  duongDanAnhGuiKem,
  tenTepAnhGuiKem,
} from "@/modules/catalogue-share/anh-gui-kem.model";

/** Mot mau chi mang anh — cac truong khac khong lien quan toi viec chon anh. */
function muc(...fileIds: string[]): MucCatalogue {
  return {
    maMau: null,
    loaiSp: null,
    chatLieu: null,
    mau: null,
    size: null,
    tlVang: null,
    anh: fileIds.map((fileId) => ({ fileId, ten: `${fileId}.jpg` })),
  };
}

function noiDung(...ds: MucCatalogue[]): NoiDungCatalogue {
  return { phienBan: 1, muc: ds };
}

describe("anhGuiKem", () => {
  it("lay anh chinh (anh dau) cua mau dau tien", () => {
    expect(anhGuiKem(noiDung(muc("anhA1", "anhA2"), muc("anhB1")))).toBe("anhA1");
  });

  it("mau dau khong co anh: lay anh chinh cua mau ke tiep co anh", () => {
    expect(anhGuiKem(noiDung(muc(), muc(), muc("anhC1", "anhC2")))).toBe("anhC1");
  });

  it("khong mau nao co anh: null", () => {
    expect(anhGuiKem(noiDung(muc(), muc()))).toBeNull();
    expect(anhGuiKem(noiDung())).toBeNull();
  });
});

describe("duong dan va ten tep anh gui kem", () => {
  it("duong dan tuong doi nam duoi trang khach cua catalogue", () => {
    expect(duongDanAnhGuiKem("day-chuyen-mau-ab12cd34")).toBe(
      "/catalogue/day-chuyen-mau-ab12cd34/anh-gui-kem.jpg",
    );
  });

  it("ten tep mang ten thuong hieu va slug", () => {
    expect(tenTepAnhGuiKem("day-chuyen-mau-ab12cd34")).toBe(
      "hung-phat-day-chuyen-mau-ab12cd34.jpg",
    );
  });
});
