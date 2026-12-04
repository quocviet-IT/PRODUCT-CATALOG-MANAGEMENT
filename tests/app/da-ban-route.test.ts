import { beforeEach, describe, expect, it, vi } from "vitest";
import type { DuLieuDauBan } from "@/app/api/catalogue-sheet/san-sang/da-ban/route";

/** Dau da ban cua moi mon cho nguoi dang xem — trang goi lai moi 60 giay (04/12/2026). */

const getSessionUser = vi.fn();
const layTrangThaiBan = vi.fn();
vi.mock("@/auth/guard", () => ({ getSessionUser }));
vi.mock("@/modules/san-sang-ban/ban.service", () => ({ layTrangThaiBan }));

const { GET } = await import("@/app/api/catalogue-sheet/san-sang/da-ban/route");

const LAN_ID = "00000000-0000-4000-8000-00000000a001";

beforeEach(() => {
  getSessionUser.mockReset().mockResolvedValue({ id: LAN_ID, isActive: true, mucQuyen: "sale" });
  layTrangThaiBan.mockReset().mockResolvedValue([
    {
      sku: "900001",
      daBan: true,
      nguoiBanId: LAN_ID,
      nguoiBanTen: "Lan",
      banLuc: new Date("2026-12-03T07:32:00Z"),
      soLanHoanTac: 1,
    },
    { sku: "900002", daBan: false, nguoiBanId: null, nguoiBanTen: "", banLuc: null, soLanHoanTac: 3 },
  ]);
});

describe("GET /api/catalogue-sheet/san-sang/da-ban", () => {
  it.each([
    ["chua dang nhap", null],
    ["tai khoan da bi khoa", { id: LAN_ID, isActive: false, mucQuyen: "sale" }],
  ])("%s: 401, khong doc DB", async (_ten, nguoi) => {
    getSessionUser.mockResolvedValue(nguoi);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(layTrangThaiBan).not.toHaveBeenCalled();
  });

  it("200: dau moi mon theo nguoi dang xem, khong kem id", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const body = (await res.json()) as DuLieuDauBan;
    expect(body).toEqual({
      dau: [
        { sku: "900001", daBan: true, ten: "Lan", lucHienThi: "14:32 03/12", conLai: 2, boTich: "duoc" },
        { sku: "900002", daBan: false, ten: "", lucHienThi: null, conLai: 0, boTich: "khong" },
      ],
    });
    expect(JSON.stringify(body)).not.toContain(LAN_ID);
  });

  it("doc DB hong: 502", async () => {
    const im = vi.spyOn(console, "error").mockImplementation(() => {});
    layTrangThaiBan.mockRejectedValue(new Error("mat ket noi"));
    const res = await GET();
    expect(res.status).toBe(502);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    im.mockRestore();
  });
});
