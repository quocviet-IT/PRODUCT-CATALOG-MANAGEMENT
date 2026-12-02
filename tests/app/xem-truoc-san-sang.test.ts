import { describe, expect, it, vi } from "vitest";
import type { MucDeChon } from "@/modules/catalogue-share/chia-se.model";

// Module that keo theo server action; ham duoc kiem khong goi hook nao.
vi.mock("@/messages/dung-chu", async () => {
  const { boChu } = await import("@/messages");
  return {
    useChu: () => boChu("vi"),
    NguonNgonNgu: ({ children }: { children: unknown }) => children,
  };
});

const { dungMuc } = await import("@/app/catalogue/tao/xem-truoc");

const CO_SAN: MucDeChon = {
  ma: "rts:D90001", maMau: "D90001", loaiSp: "Ring", chatLieu: "18KW", mau: null, size: null,
  tlVang: null, anh: [], sanSang: [{ chatLieu: "18KW", size: "4.75", trongLuong: [3.67] }],
};
const THUONG: MucDeChon = {
  ma: "D1", maMau: "D1", loaiSp: null, chatLieu: null, mau: null, size: null, tlVang: null, anh: [],
};

describe("Xem truoc — the Ready to ship", () => {
  it("mang danh sach mon sang, de xem truoc khop voi trang khach", () => {
    expect(dungMuc([CO_SAN], {}, {}, {})[0].sanSang).toEqual(CO_SAN.sanSang);
  });

  it("mau thuong khong co truong sanSang", () => {
    expect("sanSang" in dungMuc([THUONG], {}, {}, {})[0]).toBe(false);
  });
});
