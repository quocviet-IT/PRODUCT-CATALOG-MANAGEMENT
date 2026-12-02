import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

/**
 * google-apps-script/DongBo.gs chay tren Apps Script, ngoai ung dung. Mot loi o
 * day lam dung ca duong dong bo — va chi lo ra SAU khi da dan len
 * script.google.com. Nap tep vao vm voi cac dich vu Google gia de kiem truoc.
 *
 * Trong tam: duong NOI BUOC (11/09/2026) — bang doi thi liet ke thu muc MOI va day
 * anh ngay trong luot dongBoBang, co "cho" chong chay chong voi hai lich du phong.
 */

const MA = readFileSync(join(process.cwd(), "google-apps-script", "DongBo.gs"), "utf8");
const WEB = "https://web.test";

type TuyChon = {
  doiBang: boolean;
  thieuThuMuc?: Record<string, unknown>;
  loiThieuThuMuc?: boolean;
  /** Thu muc ma DriveApp tu choi mo — quyen bi thu, bi xoa, hay het han muc. */
  thuMucHong?: string;
  /** Thu muc rong THAT — mo duoc, khong co tep anh nao. */
  thuMucRong?: string;
  /** Thu muc da bi bo vao Thung rac. DriveApp van mo duoc no. */
  thuMucThungRac?: string;
  /** Thu muc ma tep anh ben trong da bi bo vao Thung rac. */
  anhThungRac?: string;
  khiDayAnh?: (thuocTinh: Map<string, string>) => void;
  /** Web bao tab Ready to ship da doi. */
  doiBangSanSang?: boolean;
  /** Web tu choi tab Ready to ship (vd 422 doi ten cot). */
  loiSanSang?: boolean;
  /** Tab Ready to ship bi doi ten hay xoa: Sheets API tra 400 cho pham vi do. */
  tabSanSangMat?: boolean;
};

function dungScript(tuy: TuyChon) {
  const thuocTinh = new Map<string, string>([
    ["URL_WEB", WEB],
    ["KHOA", "khoa-gia"],
    ["SHEET_ID", "bang-gia"],
    ["TAB", "Catalogue-OL"],
  ]);
  const goi: { duong: string; than: unknown }[] = [];
  const tabDaDoc: string[] = [];
  let soLanMoBang = 0;
  const phanHoi = (ma: number, noiDung: unknown) => ({
    getResponseCode: () => ma,
    getContentText: () => JSON.stringify(noiDung),
    getBlob: () => ({ getBytes: () => [1, 2, 3] }),
  });

  const ngoaiCanh = vm.createContext({
    Logger: { log: () => {} },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => thuocTinh.get(k) ?? null,
        setProperty: (k: string, v: string) => {
          thuocTinh.set(k, v);
        },
        deleteProperty: (k: string) => {
          thuocTinh.delete(k);
        },
      }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    SpreadsheetApp: {
      openById: () => {
        soLanMoBang++;
        return { getName: () => "ONLINE CATALOGUE" };
      },
    },
    ScriptApp: {
      getOAuthToken: () => "token-gia",
      getProjectTriggers: () => [],
      deleteTrigger: () => {},
      newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => ({}) }) }) }),
    },
    Utilities: { base64Encode: () => "QUJD" },
    DriveApp: {
      getFolderById: (id: string) => {
        if (id === tuy.thuMucHong) throw new Error("Khong mo duoc thu muc");
        let con = id === tuy.thuMucRong ? 0 : 1;
        return {
          isTrashed: () => id === tuy.thuMucThungRac,
          getFiles: () => ({
            hasNext: () => con-- > 0,
            next: () => ({
              getMimeType: () => "image/jpeg",
              getId: () => `anh-cua-${id}`,
              getName: () => "a.jpg",
              isTrashed: () => id === tuy.anhThungRac,
            }),
          }),
        };
      },
    },
    UrlFetchApp: {
      fetch: (url: string, opts?: { payload?: string }) => {
        if (url.startsWith("https://sheets.googleapis.com/")) {
          const phamVi = decodeURIComponent(/[?&]ranges=([^&]+)/.exec(url)![1]);
          tabDaDoc.push(phamVi);
          if (tuy.tabSanSangMat && phamVi.includes("Ready to ship")) {
            return phanHoi(400, { error: { message: "Unable to parse range" } });
          }
          return phanHoi(200, { sheets: [{ data: [{ rowData: [] }] }] });
        }
        if (url.startsWith("https://www.googleapis.com/drive/")) {
          return phanHoi(200, { thumbnailLink: "https://lh3.test/anh=s220" });
        }
        if (url.startsWith("https://lh3.test/")) return phanHoi(200, {});
        if (!url.startsWith(WEB)) throw new Error(`goi ra ngoai la: ${url}`);

        const duong = url.slice(WEB.length);
        goi.push({ duong, than: opts?.payload ? JSON.parse(opts.payload) : null });
        switch (duong) {
          case "/api/dong-bo/du-lieu":
            return phanHoi(200, { doiBang: tuy.doiBang, soDong: 12 });
          case "/api/dong-bo/thieu-thu-muc":
            return tuy.loiThieuThuMuc
              ? phanHoi(500, { loi: "hong" })
              : phanHoi(
                  200,
                  tuy.thieuThuMuc ?? {
                    thieu: ["thu-muc-moi", "thu-muc-qua-han"],
                    tongThieu: 2,
                    tong: 12,
                    soMoi: 1,
                    soCu: 1,
                  },
                );
          case "/api/dong-bo/anh-thu-muc":
            return phanHoi(200, { tong: 13, themMoi: 1, soAnh: 65, giuLai: [] });
          case "/api/dong-bo/thieu-anh":
            return phanHoi(200, { thieu: ["anh-cua-thu-muc-moi"], tongThieu: 1, tongAnh: 65 });
          case "/api/dong-bo/anh":
            tuy.khiDayAnh?.(thuocTinh);
            return phanHoi(200, { xong: 1, hong: [] });
          case "/api/dong-bo/san-sang":
            return tuy.loiSanSang
              ? phanHoi(422, { loi: "bang_khong_doc_duoc" })
              : phanHoi(200, { soDong: 3, doiBang: tuy.doiBangSanSang ?? false });
          default:
            throw new Error(`duong la: ${duong}`);
        }
      },
    },
  });
  vm.runInContext(MA, ngoaiCanh, { filename: "DongBo.gs" });

  const ham = ngoaiCanh as unknown as Record<string, () => unknown>;
  return {
    /** Gia tri tra ve di qua JSON: doi tuong tao trong vm thuoc mot "realm" khac. */
    chay: (ten: string) => {
      const kq = ham[ten]();
      return kq === undefined ? undefined : (JSON.parse(JSON.stringify(kq)) as Record<string, unknown>);
    },
    duong: () => goi.map((g) => g.duong),
    than: (duong: string) => goi.find((g) => g.duong === duong)?.than as Record<string, unknown> | undefined,
    thuocTinh,
    /** Pham vi A1 cua tung lan doc Sheets API, theo thu tu. */
    tabDaDoc: () => [...tabDaDoc],
    /** So lan script mo bang tinh bang SpreadsheetApp (ton gio chay). */
    soLanMoBang: () => soLanMoBang,
  };
}

const tuongLai = () => String(Date.now() + 60_000);
const quaKhu = () => String(Date.now() - 1_000);

describe("DongBo.gs — noi buoc", () => {
  it("bang KHONG doi: khong them mot loi goi nao ngoai buoc bang tinh", () => {
    const s = dungScript({ doiBang: false });
    s.chay("dongBoBang");
    expect(s.duong()).toEqual(["/api/dong-bo/du-lieu", "/api/dong-bo/san-sang"]);
  });

  it("bang doi: liet ke CHI thu muc moi roi day anh ngay trong luot, xong thi go dau va tra cho", () => {
    const s = dungScript({ doiBang: true });
    s.chay("dongBoBang");
    expect(s.duong()).toEqual([
      "/api/dong-bo/du-lieu",
      "/api/dong-bo/san-sang",
      "/api/dong-bo/thieu-thu-muc",
      "/api/dong-bo/anh-thu-muc",
      "/api/dong-bo/thieu-anh",
      "/api/dong-bo/anh",
    ]);
    // Thu muc QUA HAN khong lam o day — do la viec cua lich 10 phut.
    expect(Object.keys(s.than("/api/dong-bo/anh-thu-muc")!.anhThuMuc as object)).toEqual(["thu-muc-moi"]);
    expect(s.thuocTinh.has("CAN_NOI")).toBe(false);
    expect(s.thuocTinh.has("CHO_THU_MUC")).toBe(false);
    expect(s.thuocTinh.has("CHO_ANH")).toBe(false);
  });

  it("lich day anh dang giu cho: liet ke xong thi dung, GIU dau de phut sau lam tiep", () => {
    const s = dungScript({ doiBang: true });
    s.thuocTinh.set("CHO_ANH", tuongLai());
    s.chay("dongBoBang");
    expect(s.duong()).toEqual([
      "/api/dong-bo/du-lieu",
      "/api/dong-bo/san-sang",
      "/api/dong-bo/thieu-thu-muc",
      "/api/dong-bo/anh-thu-muc",
    ]);
    expect(s.thuocTinh.has("CAN_NOI")).toBe(true);
    // Khong duoc tra cho cua mot luot khac.
    expect(Number(s.thuocTinh.get("CHO_ANH"))).toBeGreaterThan(Date.now());
  });

  it("phut sau, khi cho da trong, noi buoc lam not phan day anh roi go dau", () => {
    const s = dungScript({ doiBang: false });
    s.thuocTinh.set("CAN_NOI", "123");
    s.chay("dongBoBang");
    expect(s.duong()).toContain("/api/dong-bo/anh");
    expect(s.thuocTinh.has("CAN_NOI")).toBe(false);
  });

  it("cho het han (luot truoc bi Apps Script giet giua chung) thi lay lai duoc", () => {
    const s = dungScript({ doiBang: true });
    s.thuocTinh.set("CHO_ANH", quaKhu());
    s.thuocTinh.set("CHO_THU_MUC", quaKhu());
    s.chay("dongBoBang");
    expect(s.duong()).toContain("/api/dong-bo/anh-thu-muc");
    expect(s.duong()).toContain("/api/dong-bo/anh");
  });

  it("loi o duong noi KHONG lam hong luot bang tinh, tra cho, va giu dau de thu lai", () => {
    const s = dungScript({ doiBang: true, loiThieuThuMuc: true });
    expect(s.chay("dongBoBang")).toEqual({ doiBang: true, soDong: 12 });
    expect(s.thuocTinh.has("CAN_NOI")).toBe(true);
    expect(s.thuocTinh.has("CHO_THU_MUC")).toBe(false);
  });

  it("bang lai doi trong luc dang noi: dau MOI khong bi xoa", () => {
    const s = dungScript({ doiBang: true, khiDayAnh: (p) => p.set("CAN_NOI", "dau-moi-hon") });
    s.chay("dongBoBang");
    expect(s.thuocTinh.get("CAN_NOI")).toBe("dau-moi-hon");
  });

  it("may chu chua tra soMoi: duong noi khong liet ke thu muc nao", () => {
    const s = dungScript({ doiBang: true, thieuThuMuc: { thieu: ["a", "b"], tongThieu: 2, tong: 2 } });
    s.chay("dongBoBang");
    expect(s.duong()).not.toContain("/api/dong-bo/anh-thu-muc");
  });
});

describe("DongBo.gs — lich du phong", () => {
  it("dongBoThuMuc van lam CA thu muc qua han, va tra cho", () => {
    const s = dungScript({ doiBang: false });
    s.chay("dongBoThuMuc");
    expect(Object.keys(s.than("/api/dong-bo/anh-thu-muc")!.anhThuMuc as object)).toEqual([
      "thu-muc-moi",
      "thu-muc-qua-han",
    ]);
    expect(s.thuocTinh.has("CHO_THU_MUC")).toBe(false);
  });

  it("dongBoAnh bo qua khi duong noi dang giu cho, khong goi mang", () => {
    const s = dungScript({ doiBang: false });
    s.thuocTinh.set("CHO_ANH", tuongLai());
    expect(s.chay("dongBoAnh")).toMatchObject({ boQua: true });
    expect(s.duong()).toEqual([]);
  });

  it("datLichChay xoa cho va dau con sot tu mot luot bi giet", () => {
    const s = dungScript({ doiBang: false });
    s.thuocTinh.set("CHO_THU_MUC", tuongLai());
    s.thuocTinh.set("CHO_ANH", tuongLai());
    s.thuocTinh.set("CAN_NOI", "123");
    s.chay("datLichChay");
    expect(s.thuocTinh.has("CHO_THU_MUC")).toBe(false);
    expect(s.thuocTinh.has("CHO_ANH")).toBe(false);
    expect(s.thuocTinh.has("CAN_NOI")).toBe(false);
  });
});

describe("DongBo.gs — thu muc khong mo duoc", () => {
  it("bao vao danh sach loi, KHONG gui mang rong — mang rong bi ghi thanh 'thu muc nay rong'", () => {
    // Truoc day script gui lo[id] = [] cho ca truong hop khong mo duoc. May chu
    // khong phan biet duoc voi thu muc rong that, nen mot thu muc chua tung doc
    // duoc bi dong bang o trang thai rong vinh vien — dung 15 ma G103xx.
    const s = dungScript({ doiBang: false, thuMucHong: "thu-muc-qua-han" });
    s.chay("dongBoThuMuc");

    const than = s.than("/api/dong-bo/anh-thu-muc") as {
      anhThuMuc: Record<string, unknown[]>;
      loi?: string[];
    };
    expect(than.loi).toEqual(["thu-muc-qua-han"]);
    expect(Object.keys(than.anhThuMuc)).toEqual(["thu-muc-moi"]);
  });

  it("thu muc rong THAT van gui mang rong — co mat trong ban do la thu ngan hoi lai mai", () => {
    const s = dungScript({ doiBang: false, thuMucRong: "thu-muc-qua-han" });
    s.chay("dongBoThuMuc");

    const than = s.than("/api/dong-bo/anh-thu-muc") as {
      anhThuMuc: Record<string, unknown[]>;
      loi?: string[];
    };
    expect(than.anhThuMuc["thu-muc-qua-han"]).toEqual([]);
    expect(than.loi ?? []).toEqual([]);
  });
});

describe("DongBo.gs — Thung rac", () => {
  const than = (s: ReturnType<typeof dungScript>) =>
    s.than("/api/dong-bo/anh-thu-muc") as {
      anhThuMuc: Record<string, unknown[]>;
      loi?: string[];
      daXoa?: string[];
    };

  it("thu muc da bi bo vao Thung rac: bao vao daXoa, KHONG gui danh sach anh cua no", () => {
    // DriveApp mo duoc ca thu muc da nam trong Thung rac va van liet ke du tep
    // ben trong, nen he thong khong phan biet duoc voi thu muc song — web cu the
    // hien anh cua mot thu muc khong con ton tai (G10323, 29/10/2026).
    const s = dungScript({ doiBang: false, thuMucThungRac: "thu-muc-qua-han" });
    s.chay("dongBoThuMuc");

    expect(than(s).daXoa).toEqual(["thu-muc-qua-han"]);
    expect(Object.keys(than(s).anhThuMuc)).toEqual(["thu-muc-moi"]);
  });

  it("tep anh da bi bo vao Thung rac thi khong tinh la anh cua mau", () => {
    const s = dungScript({ doiBang: false, anhThungRac: "thu-muc-qua-han" });
    s.chay("dongBoThuMuc");

    expect(than(s).anhThuMuc["thu-muc-qua-han"]).toEqual([]);
    expect(than(s).daXoa ?? []).toEqual([]);
  });

  it("thu muc binh thuong khong bi xep nham vao daXoa", () => {
    const s = dungScript({ doiBang: false });
    s.chay("dongBoThuMuc");

    expect(than(s).daXoa ?? []).toEqual([]);
    expect(Object.keys(than(s).anhThuMuc).sort()).toEqual(["thu-muc-moi", "thu-muc-qua-han"]);
  });
});

describe("DongBo.gs — tab Ready to ship", () => {
  it("dongBoBang day them tab Ready to ship SAU tab chinh, dung ten tab mac dinh", () => {
    const s = dungScript({ doiBang: false });
    s.chay("dongBoBang");
    expect(s.tabDaDoc()).toEqual(["'Catalogue-OL'", "'Catalogue - OL Ready to ship'"]);
    expect(s.duong()).toEqual(["/api/dong-bo/du-lieu", "/api/dong-bo/san-sang"]);
    expect(Array.isArray(s.than("/api/dong-bo/san-sang")!.hang)).toBe(true);
  });

  it("Script Property TAB_SAN_SANG de ten tab khi tab doi ten", () => {
    const s = dungScript({ doiBang: false });
    s.thuocTinh.set("TAB_SAN_SANG", "Hang co san");
    s.chay("dongBoBang");
    expect(s.tabDaDoc()[1]).toBe("'Hang co san'");
  });

  it("Ready to ship doi thi noi buoc ngay ca khi tab chinh khong doi", () => {
    const s = dungScript({ doiBang: false, doiBangSanSang: true });
    s.chay("dongBoBang");
    expect(s.duong()).toEqual([
      "/api/dong-bo/du-lieu",
      "/api/dong-bo/san-sang",
      "/api/dong-bo/thieu-thu-muc",
      "/api/dong-bo/anh-thu-muc",
      "/api/dong-bo/thieu-anh",
      "/api/dong-bo/anh",
    ]);
    expect(s.thuocTinh.has("CAN_NOI")).toBe(false);
  });

  it("web tu choi tab Ready to ship: tab chinh van tra ket qua, noi buoc van chay", () => {
    const s = dungScript({ doiBang: true, loiSanSang: true });
    expect(s.chay("dongBoBang")).toEqual({ doiBang: true, soDong: 12 });
    expect(s.duong()).toContain("/api/dong-bo/anh");
  });

  it("tab Ready to ship bi doi ten hay xoa: khong goi web cho tab do, tab chinh van chay", () => {
    const s = dungScript({ doiBang: false, tabSanSangMat: true });
    expect(s.chay("dongBoBang")).toEqual({ doiBang: false, soDong: 12 });
    expect(s.duong()).toEqual(["/api/dong-bo/du-lieu"]);
  });

  it("moi luot dongBoBang chi mo bang tinh MOT lan, du doc hai tab", () => {
    const s = dungScript({ doiBang: false });
    s.chay("dongBoBang");
    expect(s.tabDaDoc()).toHaveLength(2);
    expect(s.soLanMoBang()).toBe(1);
  });
});
