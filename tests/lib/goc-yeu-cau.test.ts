import { describe, expect, it, vi } from "vitest";

let h = new Headers();
vi.mock("next/headers", () => ({ headers: async () => h }));

const { gocYeuCau } = await import("@/lib/goc-yeu-cau");

describe("gocYeuCau", () => {
  it("sau proxy cua Vercel: lay x-forwarded-host va x-forwarded-proto", async () => {
    h = new Headers({
      host: "noi-bo.local",
      "x-forwarded-host": "hpcatalogue.app",
      "x-forwarded-proto": "https",
    });
    expect(await gocYeuCau()).toBe("https://hpcatalogue.app");
  });

  it("chay thu tren may: host localhost thi giao thuc http", async () => {
    h = new Headers({ host: "localhost:3000" });
    expect(await gocYeuCau()).toBe("http://localhost:3000");
  });

  it("ten mien that khong kem giao thuc: mac dinh https", async () => {
    h = new Headers({ host: "hpcatalogue.app" });
    expect(await gocYeuCau()).toBe("https://hpcatalogue.app");
  });
});
