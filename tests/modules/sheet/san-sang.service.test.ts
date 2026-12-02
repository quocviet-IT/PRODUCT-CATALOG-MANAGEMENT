import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TM_XU_LY_A, bangSanSang } from "./fixtures/bang-san-sang";

const getEnv = vi.fn();
const taiVe = vi.fn();
vi.mock("@/lib/env", () => ({ getEnv }));
vi.mock("@/modules/media/storage", () => ({ taiVe }));

const { layDanhSachSanSang, xoaBoDem } = await import("@/modules/sheet/catalogue.service");

async function tepTam(ten: string, noiDung: unknown): Promise<string> {
  const thuMuc = await mkdtemp(join(tmpdir(), "san-sang-test-"));
  const duong = join(thuMuc, ten);
  await writeFile(duong, JSON.stringify(noiDung), "utf8");
  return duong;
}

const buf = (v: unknown) => Buffer.from(JSON.stringify(v), "utf8");
const CON_HANG = ["900001", "900002", "900003", "900004", "900006"];

beforeEach(() => {
  getEnv.mockReset();
  taiVe.mockReset();
  xoaBoDem();
});
afterEach(() => vi.useRealTimers());

describe("layDanhSachSanSang — tep tren may", () => {
  it("doc tep, BO mon da ban, GIU mon khong ma", async () => {
    getEnv.mockReturnValue({
      CATALOGUE_SHEET_TAB: "x",
      CATALOGUE_TEP_SAN_SANG: await tepTam("rts.json", bangSanSang),
    });
    const kq = await layDanhSachSanSang();
    expect(kq.coTep).toBe(true);
    expect(kq.luc).toBeNull();
    expect(kq.ds.map((d) => d.sku)).toEqual(CON_HANG);
  });

  it("gan anh dai dien tu ban do anh", async () => {
    getEnv.mockReturnValue({
      CATALOGUE_SHEET_TAB: "x",
      CATALOGUE_TEP_SAN_SANG: await tepTam("rts.json", bangSanSang),
      CATALOGUE_TEP_ANH_MAU: await tepTam("anh.json", { [TM_XU_LY_A]: [{ fileId: "a1", ten: "a.jpg" }] }),
    });
    const kq = await layDanhSachSanSang();
    expect(kq.ds[0]).toMatchObject({ anhDaiDien: "a1", soAnh: 1 });
    expect(kq.ds[1]).toMatchObject({ anhDaiDien: null, soAnh: 0 });
  });

  it("khong co nguon nao (doc thang Google) thi chua co tep, khong bao loi", async () => {
    getEnv.mockReturnValue({ CATALOGUE_SHEET_TAB: "x" });
    expect(await layDanhSachSanSang()).toEqual({ ds: [], luc: null, coTep: false });
  });
});

describe("layDanhSachSanSang — nguon dong bo", () => {
  const DONG_BO = { CATALOGUE_SHEET_TAB: "x", CATALOGUE_TEP_MAU: "storage:dong-bo/bang.json" };

  it("doc tep Apps Script day len, kem moc thoi gian", async () => {
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockImplementation(async (khoa: string) => {
      if (khoa === "dong-bo/bang-san-sang.json") return buf(bangSanSang);
      if (khoa === "dong-bo/trang-thai-san-sang.json") {
        return buf({ luc: "2026-12-02T03:00:00.000Z", soDong: 6, bam: "x" });
      }
      throw new Error(`khoa la: ${khoa}`);
    });
    const kq = await layDanhSachSanSang();
    expect(kq).toMatchObject({ coTep: true, luc: "2026-12-02T03:00:00.000Z" });
    expect(kq.ds.map((d) => d.sku)).toEqual(CON_HANG);
  });

  it("chua dan script moi (chua co tep) thi tra rong, khong nem loi", async () => {
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockRejectedValue(new Error("Object not found"));
    expect(await layDanhSachSanSang()).toEqual({ ds: [], luc: null, coTep: false });
  });

  it("moc thoi gian hong thi luc = null, danh sach van hien", async () => {
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockImplementation(async (khoa: string) =>
      khoa === "dong-bo/bang-san-sang.json" ? buf(bangSanSang) : buf({ luc: "khong phai ngay" }));
    const kq = await layDanhSachSanSang();
    expect(kq.luc).toBeNull();
    expect(kq.ds).toHaveLength(5);
  });

  it("CATALOGUE_TEP_SAN_SANG thang nguon dong bo — de xem thu tren may", async () => {
    getEnv.mockReturnValue({ ...DONG_BO, CATALOGUE_TEP_SAN_SANG: await tepTam("rts.json", bangSanSang) });
    const kq = await layDanhSachSanSang();
    expect(kq.ds).toHaveLength(5);
    expect(taiVe).not.toHaveBeenCalledWith("dong-bo/bang-san-sang.json");
  });

  it("dem 20 giay: mo trang lien tiep chi doc Storage mot lan", async () => {
    vi.useFakeTimers();
    getEnv.mockReturnValue(DONG_BO);
    taiVe.mockImplementation(async (khoa: string) =>
      khoa === "dong-bo/bang-san-sang.json" ? buf(bangSanSang) : buf({ luc: "2026-12-02T03:00:00.000Z" }));
    const soLanDoc = () => taiVe.mock.calls.filter((c) => c[0] === "dong-bo/bang-san-sang.json").length;

    await layDanhSachSanSang();
    await layDanhSachSanSang();
    expect(soLanDoc()).toBe(1);
    vi.advanceTimersByTime(20_001);
    await layDanhSachSanSang();
    expect(soLanDoc()).toBe(2);
  });
});
