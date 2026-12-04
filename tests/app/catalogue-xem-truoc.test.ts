import { beforeEach, describe, expect, it, vi } from "vitest";
import { boChu } from "@/messages";
import { docGiaoDien } from "@/modules/catalogue-share/giao-dien.model";
import type { CatalogueDaLuu } from "@/modules/catalogue-share/chia-se.service";
import type { MucCatalogue } from "@/modules/catalogue-share/chia-se.model";

let h = new Headers();
vi.mock("next/headers", () => ({ headers: async () => h }));

const timCatalogue = vi.fn();
vi.mock("@/modules/catalogue-share/tim-catalogue.service", () => ({ timCatalogue }));

const { generateMetadata } = await import("@/app/catalogue/[slug]/page");

const NGAY = 86_400_000;
const SLUG = "day-chuyen-mau-ab12cd34";
const MAC_DINH = boChu("vi").catalogue_sheet.tieu_de;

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

function catalogue(sua: Partial<CatalogueDaLuu> = {}): CatalogueDaLuu {
  const bayGio = Date.now();
  return {
    slug: SLUG,
    ten: "Day chuyen mau",
    so: 1,
    taoLuc: new Date(bayGio - NGAY),
    noiDung: { phienBan: 1, muc: [muc("anhChinh0001")] },
    giaoDien: docGiaoDien({}),
    hetHanLuc: new Date(bayGio + 30 * NGAY),
    khoaLuc: null,
    ...sua,
  };
}

const goi = (slug: string) => generateMetadata({ params: Promise.resolve({ slug }) });

beforeEach(() => {
  timCatalogue.mockReset();
  h = new Headers({
    host: "noi-bo.local",
    "x-forwarded-host": "hpcatalogue.app",
    "x-forwarded-proto": "https",
  });
});

describe("hinh xem truoc cua link catalogue (og:image)", () => {
  it("link mo va co anh: og:image la anh gui kem, tren dung ten mien khach dang mo", async () => {
    timCatalogue.mockResolvedValue(catalogue());
    const moTa = boChu("vi").chia_se.khach_gom.replace("{n}", "1");
    expect(await goi(SLUG)).toEqual({
      title: "Day chuyen mau",
      description: moTa,
      openGraph: {
        title: "Day chuyen mau",
        description: moTa,
        images: [
          { url: `https://hpcatalogue.app/catalogue/${SLUG}/anh-gui-kem.jpg`, type: "image/jpeg" },
        ],
      },
    });
  });

  it("mo ta la cau so mau cua trang khach, theo ngon ngu sale chon — khong phai cau mo ta he thong noi bo", async () => {
    timCatalogue.mockResolvedValue(
      catalogue({
        giaoDien: docGiaoDien({ ngonNgu: "en" }),
        noiDung: { phienBan: 1, muc: [muc("anhChinh0001"), muc("anhMauHai002")] },
      }),
    );
    const meta = await goi(SLUG);
    const moTa = boChu("en").chia_se.khach_gom.replace("{n}", "2");
    expect(meta.description).toBe(moTa);
    expect(meta.openGraph?.description).toBe(moTa);
    for (const nn of ["vi", "en"] as const) {
      expect(meta.description).not.toBe(boChu(nn).trang.mo_ta);
    }
  });

  it("mo bang ten link cu: anh tro toi slug hien tai", async () => {
    timCatalogue.mockResolvedValue(catalogue({ slug: "ten-moi-ab12cd34" }));
    expect(await goi("ten-cu-ab12cd34")).toMatchObject({
      openGraph: {
        images: [
          {
            url: "https://hpcatalogue.app/catalogue/ten-moi-ab12cd34/anh-gui-kem.jpg",
            type: "image/jpeg",
          },
        ],
      },
    });
  });

  it("link da khoa hoac het han: chi tieu de mac dinh, khong lo ten va anh", async () => {
    const bayGio = Date.now();
    for (const c of [
      catalogue({ khoaLuc: new Date(bayGio - 1000) }),
      catalogue({ hetHanLuc: new Date(bayGio - 1000) }),
    ]) {
      timCatalogue.mockResolvedValueOnce(c);
      expect(await goi(SLUG)).toEqual({ title: MAC_DINH });
    }
  });

  it("catalogue khong co anh nao: giu tieu de va mo ta, khong khai og:image", async () => {
    timCatalogue.mockResolvedValue(catalogue({ noiDung: { phienBan: 1, muc: [muc()] } }));
    expect(await goi(SLUG)).toEqual({
      title: "Day chuyen mau",
      description: boChu("vi").chia_se.khach_gom.replace("{n}", "1"),
    });
  });

  it("slug sai dang: tieu de mac dinh, khong cham DB", async () => {
    expect(await goi("../bi-mat")).toEqual({ title: MAC_DINH });
    expect(timCatalogue).not.toHaveBeenCalled();
  });
});
