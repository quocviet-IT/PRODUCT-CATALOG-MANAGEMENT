import { beforeEach, describe, expect, it, vi } from "vitest";

const layTheoSlug = vi.fn();
const layTheoMa = vi.fn();
vi.mock("@/modules/catalogue-share/chia-se.service", () => ({ layTheoSlug, layTheoMa }));

const { timCatalogue } = await import("@/modules/catalogue-share/tim-catalogue.service");

beforeEach(() => {
  layTheoSlug.mockReset();
  layTheoMa.mockReset();
});

describe("timCatalogue", () => {
  it("khop nguyen duong dan: tra ngay, khong tim theo ma", async () => {
    layTheoSlug.mockResolvedValue({ slug: "day-chuyen-mau-ab12cd34" });
    expect(await timCatalogue("day-chuyen-mau-ab12cd34")).toEqual({ slug: "day-chuyen-mau-ab12cd34" });
    expect(layTheoMa).not.toHaveBeenCalled();
  });

  it("khong khop duong dan: tim theo ma cuoi (link cu sau khi sale doi ten)", async () => {
    layTheoSlug.mockResolvedValue(null);
    layTheoMa.mockResolvedValue({ slug: "ten-moi-ab12cd34" });
    expect(await timCatalogue("ten-cu-ab12cd34")).toEqual({ slug: "ten-moi-ab12cd34" });
    expect(layTheoMa).toHaveBeenCalledWith("ab12cd34");
  });

  it("khong thay o ca hai cach: null", async () => {
    layTheoSlug.mockResolvedValue(null);
    layTheoMa.mockResolvedValue(null);
    expect(await timCatalogue("khong-co-ab12cd34")).toBeNull();
  });
});
