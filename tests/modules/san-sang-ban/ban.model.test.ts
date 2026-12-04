import { describe, expect, it } from "vitest";
import {
  chuanHoaSku,
  dauBanTrong,
  quyenBoTich,
  tenHienThi,
  timMonTheoSku,
  xemDauBan,
  type NguoiThaoTac,
  type TrangThaiBan,
} from "@/modules/san-sang-ban/ban.model";

/** Ba nguoi gia: hai sale, mot admin. */
const LAN: NguoiThaoTac = { id: "00000000-0000-4000-8000-00000000a001", mucQuyen: "sale" };
const MAI: NguoiThaoTac = { id: "00000000-0000-4000-8000-00000000a002", mucQuyen: "sale" };
const SEP: NguoiThaoTac = { id: "00000000-0000-4000-8000-00000000a003", mucQuyen: "admin" };

/** Mac dinh: Lan da tich mon 900001 luc 14:32 03/12 (gio Viet Nam), chua bo lan nao. */
function tt(p: Partial<TrangThaiBan> = {}): TrangThaiBan {
  return {
    sku: "900001",
    daBan: true,
    nguoiBanId: LAN.id,
    nguoiBanTen: "Lan",
    banLuc: new Date("2026-12-03T07:32:00Z"),
    soLanHoanTac: 0,
    ...p,
  };
}

const DA_BO = { daBan: false, nguoiBanId: null, nguoiBanTen: "", banLuc: null } as const;

describe("quyenBoTich", () => {
  it("chua co dong hoac dang chua ban: chua_ban — ke ca admin", () => {
    expect(quyenBoTich(null, LAN)).toBe("chua_ban");
    expect(quyenBoTich(tt(DA_BO), SEP)).toBe("chua_ban");
  });

  it("admin luon bo duoc", () => {
    expect(quyenBoTich(tt(), SEP)).toBe("duoc_admin");
    expect(quyenBoTich(tt({ soLanHoanTac: 3 }), SEP)).toBe("duoc_admin");
  });

  it("sale khong phai nguoi tich: khong duoc", () => {
    expect(quyenBoTich(tt(), MAI)).toBe("khong_phai_nguoi_tich");
  });

  it("nguoi tich bo bao nhieu lan cung duoc — khong con gioi han 3 lan (04/12/2026)", () => {
    for (const n of [0, 2, 3, 7, 100]) {
      expect(quyenBoTich(tt({ soLanHoanTac: n }), LAN)).toBe("duoc");
    }
  });

  it("so lan da bo khong mo quyen cho sale khac", () => {
    expect(quyenBoTich(tt({ soLanHoanTac: 7 }), MAI)).toBe("khong_phai_nguoi_tich");
  });

  it("tai khoan nguoi tich da bi xoa (id NULL): chi admin bo duoc", () => {
    const mo = tt({ nguoiBanId: null });
    expect(quyenBoTich(mo, LAN)).toBe("khong_phai_nguoi_tich");
    expect(quyenBoTich(mo, SEP)).toBe("duoc_admin");
  });
});

describe("tenHienThi", () => {
  it("ho ten da cat khoang trang; rong thi lay phan truoc @ cua email", () => {
    expect(tenHienThi("  Lan Nguyen ", "lan@vi-du.test")).toBe("Lan Nguyen");
    expect(tenHienThi("   ", "mai.tran@vi-du.test")).toBe("mai.tran");
  });
});

describe("xemDauBan", () => {
  it("da ban: ten, gio Viet Nam, quyen cua NGUOI XEM — khong con so lan con lai", () => {
    expect(xemDauBan(tt({ soLanHoanTac: 1 }), LAN)).toEqual({
      sku: "900001",
      daBan: true,
      ten: "Lan",
      lucHienThi: "14:32 03/12",
      boTich: "duoc",
    });
    expect(xemDauBan(tt(), MAI).boTich).toBe("khong");
    expect(xemDauBan(tt(), SEP).boTich).toBe("duoc_admin");
    expect(xemDauBan(tt({ soLanHoanTac: 3 }), LAN).boTich).toBe("duoc");
  });

  it("da bo tich: khong ten, khong gio", () => {
    expect(xemDauBan(tt({ ...DA_BO, soLanHoanTac: 2 }), LAN)).toEqual({
      sku: "900001",
      daBan: false,
      ten: "",
      lucHienThi: null,
      boTich: "khong",
    });
  });

  it("khong lo id hay email xuong trinh duyet", () => {
    const json = JSON.stringify(xemDauBan(tt(), SEP));
    expect(json).not.toContain(LAN.id);
    expect(json).not.toContain("@");
  });
});

describe("dauBanTrong", () => {
  it("mon chua ai tich bao gio: chua ban", () => {
    expect(dauBanTrong("900002")).toEqual({
      sku: "900002",
      daBan: false,
      ten: "",
      lucHienThi: null,
      boTich: "khong",
    });
  });
});

describe("chuanHoaSku", () => {
  it("cat khoang trang hai dau, giu xuong dong o giua (SKU cap nhan gop mot dong)", () => {
    expect(chuanHoaSku(" 900001 ")).toBe("900001");
    expect(chuanHoaSku("900101,\n900102")).toBe("900101,\n900102");
  });

  it.each([
    ["khong phai chuoi", 900001],
    ["undefined", undefined],
    ["chi khoang trang", "   "],
    ["dai hon 200 ky tu", "9".repeat(201)],
  ])("%s: null", (_ten, tho) => {
    expect(chuanHoaSku(tho)).toBeNull();
  });

  it("dung 200 ky tu: nhan", () => {
    expect(chuanHoaSku("9".repeat(200))).toBe("9".repeat(200));
  });
});

describe("timMonTheoSku", () => {
  const ds = [
    { dong: 4, sku: "900001" },
    { dong: 5, sku: "900002" },
    { dong: 6, sku: "900002" },
    { dong: 7, sku: null },
    { dong: 8, sku: "900101,\n900102" },
  ];

  it("dung mot dong: tra mon do", () => {
    expect(timMonTheoSku(ds, "900001")).toEqual({ mon: ds[0] });
  });

  it("khong co: khong_con_tren_tab; tu hai dong: sku_trung", () => {
    expect(timMonTheoSku(ds, "999999")).toEqual({ loi: "khong_con_tren_tab" });
    expect(timMonTheoSku(ds, "900002")).toEqual({ loi: "sku_trung" });
  });

  it("so sanh y het — khong gop khoang trang hay xuong dong", () => {
    expect(timMonTheoSku(ds, "900101,\n900102")).toEqual({ mon: ds[4] });
    expect(timMonTheoSku(ds, "900101, 900102")).toEqual({ loi: "khong_con_tren_tab" });
  });
});
