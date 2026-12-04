import { randomBytes } from "node:crypto";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { catalogues, users } from "@/db/schema";
import {
  layAnhCuaMau, layDanhSachCatalogue, layDanhSachSanSang,
} from "@/modules/sheet/catalogue.service";
import { laKhoaSanSang } from "@/modules/sheet/san-sang.mapper";
import { dungNguonSanSang, nhomSanSang } from "./san-sang.model";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import {
  DAI_MA_TOI_THIEU,
  chuanHoaSlug,
  docNoiDung,
  dungNoiDung,
  dungSlug,
  khoaMau,
  slugDoiTen,
  tenHienThi,
  type LuaChon,
  type NguonMau,
  type NoiDungCatalogue,
} from "./chia-se.model";
import { docGiaoDien, type GiaoDienCatalogue } from "./giao-dien.model";
import { hetHanTu, trangThaiLink, type TrangThaiLink } from "./hieu-luc.model";
import { anhGuiKem } from "./anh-gui-kem.model";

/**
 * Bang chu cai cua slug. Bo 0/O/1/I/l: slug nay duoc doc qua dien thoai va go
 * lai bang tay, mot cap ky tu nhin giong nhau la mot cu goi lai cho sale.
 */
const CHU_CAI = "23456789abcdefghjkmnpqrstuvwxyz";
const DAI_DUOI = 8;

/**
 * Duoi ngau nhien gan sau phan ten trong duong dan.
 *
 * 8 ky tu tren 31 chu cai ~ 40 bit. Ke muon do phai thu hang ty lan de trung
 * MOT catalogue — trong khi phan ten dung truoc lai giup nguoi nhan doc hieu
 * link. Do la ly do co ca hai phan.
 */
export function sinhDuoi(): string {
  const b = randomBytes(DAI_DUOI);
  let s = "";
  for (let i = 0; i < DAI_DUOI; i++) s += CHU_CAI[b[i] % CHU_CAI.length];
  return s;
}

export const DAI_TEN_TOI_DA = 120;

export class LoiCatalogueRong extends Error {
  constructor() {
    super("Catalogue phải có ít nhất một mẫu.");
    this.name = "LoiCatalogueRong";
  }
}

/**
 * Lay dong bang tinh + thu vien anh cho mot loat khoa.
 *
 * Hai loai khoa (02/12/2026): khoa tab Catalogue-OL di duong cu; khoa "rts:" lay tu
 * tab Ready to ship, gom mon cung ma thanh MOT the. Gio chi co mot loai thi khong doc
 * tab kia — tab nay hong khong lam hong gio chi co mon cua tab con lai.
 *
 * Doc thu vien anh SONG SONG: 20 mau ma goi tuan tu thi man hinh tao catalogue
 * doi hang chuc giay. layAnhCuaMau co bo dem 10 phut nen goi lai khong ton kem.
 */
export async function layNguonTheoMa(ma: string[]): Promise<NguonMau[]> {
  const canChinh = new Set(ma.filter((k) => !laKhoaSanSang(k)));
  const canSanSang = new Set(ma.filter(laKhoaSanSang));
  const chinh = canChinh.size > 0 ? await layNguonChinh(canChinh) : [];
  const sanSang = canSanSang.size > 0 ? await layNguonSanSang(canSanSang) : [];
  return [...chinh, ...sanSang];
}

async function layNguonChinh(canLay: ReadonlySet<string>): Promise<NguonMau[]> {
  const ds = (await layDanhSachCatalogue()).filter((d) => canLay.has(khoaMau(d)));

  return Promise.all(
    ds.map(async (d) => {
      if (!d.idThuMuc) return { d, anh: [] as AnhTrongThuMuc[] };
      try {
        return { d, anh: await layAnhCuaMau(d.idThuMuc) };
      } catch (loi) {
        // Mot thu muc hong khong duoc lam hong ca man hinh tao catalogue —
        // sale van chon duoc cac mau khac.
        console.error(`[chia-se] loi doc thu muc anh ${d.idThuMuc}:`, loi);
        return { d, anh: [] as AnhTrongThuMuc[] };
      }
    }),
  );
}

/**
 * The Ready to ship cho nhung khoa duoc hoi. layDanhSachSanSang da bo mon da ban; ma
 * het mon (ban het, bi xoa) thi khoa bien mat — nhu mau tab Catalogue-OL bi xoa.
 */
async function layNguonSanSang(canLay: ReadonlySet<string>): Promise<NguonMau[]> {
  const nhom = nhomSanSang((await layDanhSachSanSang()).ds, canLay);

  const thuMuc = new Set<string>();
  for (const mon of nhom.values()) for (const d of mon) if (d.idThuMuc) thuMuc.add(d.idThuMuc);

  const anhTheoThuMuc: Record<string, AnhTrongThuMuc[]> = {};
  await Promise.all(
    [...thuMuc].map(async (id) => {
      try {
        anhTheoThuMuc[id] = await layAnhCuaMau(id);
      } catch (loi) {
        // Mot thu muc hong chi lam thieu anh cua chinh no.
        console.error(`[chia-se] loi doc thu muc anh ${id}:`, loi);
        anhTheoThuMuc[id] = [];
      }
    }),
  );

  return [...nhom].map(([khoa, mon]) => dungNguonSanSang(khoa, mon, anhTheoThuMuc));
}

export type CatalogueDaLuu = {
  slug: string;
  /** Da qua tenHienThi() — noi nao hien ten thi dung thang cai nay. */
  ten: string;
  so: number;
  taoLuc: Date;
  noiDung: NoiDungCatalogue;
  giaoDien: GiaoDienCatalogue;
  hetHanLuc: Date;
  khoaLuc: Date | null;
};

/**
 * Tao mot catalogue moi va tra ve slug.
 *
 * Anh chup duoc dung LAI O DAY tu du lieu that, khong nhan tu trinh duyet:
 * trinh duyet chi noi CHON MAU NAO va GIU ANH NAO. Nho vay khong ai gui len
 * duoc mot catalogue ghi sai trong luong vang hay bia ra mot ma mau.
 *
 * `tenLink` tach khoi `ten` co chu y: ten catalogue hay mang ten khach ("Chi Lan
 * — nhan cuoi 18K"), con link thi hien ra trong khung xem truoc cua Zalo. Bo
 * trong (hoac khong con chu nao) thi link lay theo ten catalogue nhu truoc.
 */
export async function taoCatalogue(
  ten: string,
  chon: LuaChon[],
  giaoDien: GiaoDienCatalogue,
  ownerId: string | null,
  tenLink = "",
): Promise<{ slug: string; ten: string; coAnh: boolean }> {
  const nguon = await layNguonTheoMa(chon.map((c) => c.ma));
  const noiDung = dungNoiDung(nguon, chon);
  if (noiDung.muc.length === 0) throw new LoiCatalogueRong();
  // Theo noi dung DA LUU chu khong theo cai trinh duyet gui len: may chu bo nhung anh
  // khong co trong thu vien that. Man hinh vua tao dung no de an nut "Anh gui kem".
  const coAnh = anhGuiKem(noiDung) !== null;

  // Ten RONG duoc phep luu nguyen: khong bia ten thay sale o day. Cho hien thi
  // se goi no theo so thu tu — xem tenHienThi().
  //
  // Ghi TRUOC roi moi dat duong dan, vi duong dan cua catalogue khong ten can
  // biet `so` — ma `so` chi co sau khi Postgres cap. Duoi ngau nhien duoc dung
  // lam duong dan tam: no da duy nhat va da khong doan duoc, nen neu buoc dat
  // ten ben duoi that bai thi link van chay, chi la kem dep.
  const duoi = sinhDuoi();
  const [moi] = await db
    .insert(catalogues)
    .values({
      slug: duoi,
      ten: ten.trim().slice(0, DAI_TEN_TOI_DA),
      noiDung,
      giaoDien,
      ownerId,
      // Dat tu ung dung chu khong de mac dinh cua co so du lieu lo: chinh sach
      // "song bao lau" chi nen khai o MOT cho — SO_NGAY_SONG trong
      // hieu-luc.model.ts. Mac dinh ben co so du lieu chi la luoi do cho nhung
      // dong tao ngoai ung dung.
      hetHanLuc: hetHanTu(new Date()),
    })
    .returning({ id: catalogues.id, so: catalogues.so, ten: catalogues.ten });

  const slug = dungSlug(chuanHoaSlug(tenLink) ? tenLink : moi.ten, moi.so, duoi);
  try {
    await db.update(catalogues).set({ slug }).where(eq(catalogues.id, moi.id));
  } catch (loi) {
    console.error(`[chia-se] khong dat duoc duong dan cho catalogue #${moi.so}:`, loi);
    return { slug: duoi, ten: tenHienThi(moi.ten, moi.so), coAnh };
  }
  return { slug, ten: tenHienThi(moi.ten, moi.so), coAnh };
}

function docDong(d: typeof catalogues.$inferSelect): CatalogueDaLuu | null {
  const noiDung = docNoiDung(d.noiDung);
  if (!noiDung) {
    console.error(`[chia-se] noi dung catalogue ${d.slug} khong doc duoc`);
    return null;
  }
  return {
    slug: d.slug,
    ten: tenHienThi(d.ten, d.so),
    so: d.so,
    taoLuc: d.createdAt,
    noiDung,
    giaoDien: docGiaoDien(d.giaoDien),
    hetHanLuc: d.hetHanLuc,
    khoaLuc: d.khoaLuc,
  };
}

export async function layTheoSlug(slug: string): Promise<CatalogueDaLuu | null> {
  const [d] = await db.select().from(catalogues).where(eq(catalogues.slug, slug)).limit(1);
  return d ? docDong(d) : null;
}

/**
 * Tim catalogue theo MA (phan cuoi duong dan) — cho link cu sau khi sale doi ten.
 *
 * So khop NGUYEN ma, khong so khop mot phan: van phai co du chuoi ngau nhien moi
 * tim ra, nen doi ten khong mo them loi nao cho ke doan link. Hai dong tro len
 * cung ma (khong xay ra voi ma ngau nhien 40 bit) thi coi nhu khong thay — khong
 * doan giup nguoi go.
 */
export async function layTheoMa(ma: string): Promise<CatalogueDaLuu | null> {
  if (ma.length < DAI_MA_TOI_THIEU || !/^[a-z0-9]+$/.test(ma)) return null;
  const ds = await db
    .select()
    .from(catalogues)
    .where(or(
      eq(catalogues.slug, ma),
      sql`right(${catalogues.slug}, ${ma.length + 1}::int) = ${`-${ma}`}`,
    ))
    .limit(2);
  return ds.length === 1 ? docDong(ds[0]) : null;
}

export class LoiKhongPhaiCuaMinh extends Error {
  constructor() {
    super("Catalogue này không phải của bạn.");
    this.name = "LoiKhongPhaiCuaMinh";
  }
}

/**
 * Khoa / mo khoa mot link.
 *
 * Sale chi dong duoc link CUA MINH, admin dong duoc moi link. Kiem quyen ngay
 * trong cau lenh UPDATE chu khong doc len roi so sanh: doc-roi-ghi de lot khi
 * hai yeu cau chay sat nhau, va o day thu bi lot la quyen.
 *
 * Tra ve false khi khong co dong nao doi — hoac slug khong ton tai, hoac no cua
 * nguoi khac. KHONG phan biet hai truong hop: noi "co link do nhung khong phai
 * cua ban" la da xac nhan link do ton tai.
 */
export async function datKhoa(
  slug: string,
  khoa: boolean,
  idNguoi: string,
  xemHet: boolean,
): Promise<boolean> {
  const dieuKien = xemHet
    ? eq(catalogues.slug, slug)
    : and(eq(catalogues.slug, slug), eq(catalogues.ownerId, idNguoi));

  const doi = await db
    .update(catalogues)
    .set({ khoaLuc: khoa ? new Date() : null })
    .where(dieuKien)
    .returning({ id: catalogues.id });

  return doi.length > 0;
}

export class LoiTenLinkRong extends Error {
  constructor() {
    super("Tên link cần có ít nhất một chữ hoặc số.");
    this.name = "LoiTenLinkRong";
  }
}

/**
 * Doi ten link — chi doi PHAN TEN, giu nguyen ma.
 *
 * Link cu da gui khach khong chet: trang khach khong khop nguyen duong dan thi
 * tim theo ma (layTheoMa) roi chuyen sang duong dan moi.
 *
 * Quyen giong datKhoa: sale doi link cua minh, admin doi moi link, va dieu kien
 * nam trong chinh cau lenh UPDATE. Tra ve duong dan moi, hoac null khi khong co
 * dong nao doi — khong phan biet "khong co" voi "khong phai cua ban".
 */
export async function doiTenLink(
  slugCu: string,
  tenLink: string,
  idNguoi: string,
  xemHet: boolean,
): Promise<string | null> {
  const slugMoi = slugDoiTen(slugCu, tenLink);
  if (slugMoi === null) throw new LoiTenLinkRong();

  const dieuKien = xemHet
    ? eq(catalogues.slug, slugCu)
    : and(eq(catalogues.slug, slugCu), eq(catalogues.ownerId, idNguoi));

  const doi = await db
    .update(catalogues)
    .set({ slug: slugMoi })
    .where(dieuKien)
    .returning({ slug: catalogues.slug });

  return doi[0]?.slug ?? null;
}

/** Mot dong tren man hinh "catalogue da tao". */
export type DongDanhSach = {
  slug: string;
  ten: string;
  so: number;
  taoLuc: Date;
  soMuc: number;
  soAnh: number;
  /** Email nguoi tao. null khi catalogue tao thoi chua bat dang nhap. */
  nguoiTao: string | null;
  hetHanLuc: Date;
  khoaLuc: Date | null;
  trangThai: TrangThaiLink;
};

/**
 * Tran an toan cho mot lan doc, KHONG phai co trang.
 *
 * Man hinh tu phan trang lay (20 dong mot trang), va viec loc thi lam trong bo
 * nho tren toan bo danh sach — nen phai lay ve du. Con so nay chi de mot bang
 * phinh ra bat thuong khong keo sap trang; cham toi no thi den luc phan trang
 * bang SQL.
 */
export const TOI_DA_MOT_LAN = 2000;

/**
 * Danh sach catalogue da tao.
 *
 * `xemHet` la quyen, khong phai tuy chon giao dien: admin thay moi catalogue,
 * sale chi thay cua minh. Loc ngay trong cau truy van chu khong loc sau khi
 * lay ve — lay het roi mai an di la mot cach ro ri du lieu.
 *
 * Dem so muc va so anh doc tu ban chup nen luon dung voi cai khach dang thay,
 * ke ca khi bang tinh da doi tu do den nay.
 */
export async function danhSachCatalogue(
  idNguoi: string,
  xemHet: boolean,
): Promise<DongDanhSach[]> {
  const truyVan = db
    .select({
      slug: catalogues.slug,
      ten: catalogues.ten,
      so: catalogues.so,
      taoLuc: catalogues.createdAt,
      noiDung: catalogues.noiDung,
      nguoiTao: users.email,
      hetHanLuc: catalogues.hetHanLuc,
      khoaLuc: catalogues.khoaLuc,
    })
    .from(catalogues)
    .leftJoin(users, eq(users.id, catalogues.ownerId))
    .orderBy(desc(catalogues.createdAt))
    .limit(TOI_DA_MOT_LAN);

  const ds = xemHet
    ? await truyVan
    : await truyVan.where(eq(catalogues.ownerId, idNguoi));

  // Mot moc thoi gian dung chung cho ca danh sach: tinh lai trong tung vong lap
  // thi hai dong canh nhau co the roi vao hai phia cua cung mot han.
  const bayGio = new Date();

  return ds.map((d) => {
    const nd = docNoiDung(d.noiDung);
    const muc = nd?.muc ?? [];
    return {
      slug: d.slug,
      ten: tenHienThi(d.ten, d.so),
      so: d.so,
      taoLuc: d.taoLuc,
      soMuc: muc.length,
      soAnh: muc.reduce((t, m) => t + m.anh.length, 0),
      nguoiTao: d.nguoiTao,
      hetHanLuc: d.hetHanLuc,
      khoaLuc: d.khoaLuc,
      trangThai: trangThaiLink(d.hetHanLuc, d.khoaLuc, bayGio),
    };
  });
}
