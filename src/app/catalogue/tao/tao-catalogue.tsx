"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DAI_GIA_TRI_THONG_SO,
  DAI_GIOI_THIEU,
  DAI_NHAN_THONG_SO,
  SO_THONG_SO_THEM,
  type MucDeChon,
  type ThongSoThem,
} from "@/modules/catalogue-share/chia-se.model";
import { SO_NGAY_SONG } from "@/modules/catalogue-share/hieu-luc.model";
import { DoiTenLink } from "@/app/admin/catalogue/doi-ten-link";
import { NutAnhGuiKem, NutChepTinNhan } from "@/app/admin/catalogue/nut-chep";
import { duongDanCatalogue } from "@/modules/catalogue-share/duong-dan.model";
import { useGocLink } from "@/ui/goc-link";
import { XemTruocLink } from "./xem-truoc-link";
import { ThuTuTrinhBay } from "./thu-tu-trinh-bay";
import { LuoiAnhMau } from "./luoi-anh-mau";
import {
  chupGio, datGio,
} from "@/modules/catalogue-share/gio-chon";
import {
  ArrowLeft, Check, Copy, Eye, ExternalLink, FolderOpen, Link2, Plus, Printer, X,
} from "lucide-react";
import { useChu } from "@/messages/dung-chu";
import {
  GIAO_DIEN_MAC_DINH, type GiaoDienCatalogue,
} from "@/modules/catalogue-share/giao-dien.model";
import { ChonGiaoDien } from "./chon-giao-dien";
import { XemTruoc } from "./xem-truoc";

type TrangThai = "dang-tai" | "san-sang" | "loi-tai";

const NUT_PHU =
  "inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] " +
  "text-hp-muted transition-colors duration-150 hover:text-hp-ink";
const ICON = { "aria-hidden": true, strokeWidth: 1.5, className: "h-4 w-4 shrink-0" } as const;

/** O nhap thong so tu dien — cung kieu gach chan voi cac o khac tren man hinh nay. */
const O_THONG_SO =
  "block border-0 border-b border-hp-rule bg-transparent px-0.5 py-1.5 text-sm text-hp-body " +
  "transition-colors duration-150 placeholder:text-hp-rule focus:border-b-2 " +
  "focus:border-hp-pink focus:pb-[5px] focus:outline-none";

function ThongSo({ m }: { m: MucDeChon }) {
  const t = useChu();
  // The Ready to ship ghi ro "Co san" va so mon: sale phai nhan ra ngay day la hang co
  // san, va the nhieu mon thi khong co mot size chung de hien.
  const sanSang = m.sanSang
    ? m.sanSang.length > 1
      ? `${t.san_sang.co_san} · ${t.san_sang.so_mon.replace("{n}", String(m.sanSang.length))}`
      : t.san_sang.co_san
    : null;
  const phan = [m.loaiSp, m.chatLieu, m.mau, m.size && `${t.catalogue_sheet.size_nhan} ${m.size}`, sanSang]
    .filter((x): x is string => Boolean(x));
  return (
    <p className="mt-1 text-xs text-hp-muted">
      {phan.join(" · ")}
      {m.tlVang !== null && (
        <span className="tabular-nums">
          {phan.length > 0 && " · "}
          {m.tlVang.toFixed(2).replace(".", ",")} g
        </span>
      )}
    </p>
  );
}

export function TaoCatalogue() {
  const t = useChu();
  const [trangThai, setTrangThai] = useState<TrangThai>("dang-tai");
  const [muc, setMuc] = useState<MucDeChon[]>([]);
  /** ma -> tap fileId dang giu. Mac dinh giu HET, sale bo bot. */
  const [anhGiu, setAnhGiu] = useState<Record<string, string[]>>({});
  /** Danh sach ma luc tai trang — "Thu tu luc tich chon" o khung sap xep tro ve day. */
  const [thuTuGoc, setThuTuGoc] = useState<string[]>([]);
  /** ma -> loi gioi thieu sale dang go. Khong bat buoc. */
  const [gioiThieu, setGioiThieu] = useState<Record<string, string>>({});
  /**
   * ma -> thong so sale tu go them (gop y kd01 18/09/2026). Giu ca dong con trong de sale
   * go dan; may chu va ban Xem truoc deu bo dong thieu ve qua locThongSoThem.
   */
  const [thongSoThem, setThongSoThem] = useState<Record<string, ThongSoThem[]>>({});
  const [ten, setTen] = useState("");
  // Ten link di theo ten catalogue cho toi khi sale tu sua o ten link. Hai state
  // rieng + mot co, KHONG chep ten sang bang effect: effect goi setState la mot
  // lan render day chuyen moi lan go phim.
  const [tenLinkRieng, setTenLinkRieng] = useState("");
  const [daSuaTenLink, setDaSuaTenLink] = useState(false);
  const tenLink = daSuaTenLink ? tenLinkRieng : ten;
  const [giaoDien, setGiaoDien] = useState<GiaoDienCatalogue>(GIAO_DIEN_MAC_DINH);
  const [moXemTruoc, setMoXemTruoc] = useState(false);
  const [dangTao, setDangTao] = useState(false);
  const [loiTao, setLoiTao] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  // Catalogue vua luu co anh nao khong — may chu tra ve, xem taoCatalogue().
  const [coAnh, setCoAnh] = useState(false);

  // Doc gio va nap du lieu trong MOT nhanh bat dong bo. Nhanh "gio rong" cung
  // di qua day chu khong goi setState thang trong than effect: goi dong bo o do
  // gay mot lan render day chuyen ngay sau lan dau.
  useEffect(() => {
    let con = true;
    (async () => {
      const ma = chupGio();
      if (ma.length === 0) {
        if (con) setTrangThai("san-sang");
        return;
      }
      try {
        const res = await fetch("/api/catalogue-chon", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ma }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const d = (await res.json()) as { muc: MucDeChon[] };
        if (!con) return;
        setMuc(d.muc);
        setThuTuGoc(d.muc.map((m) => m.ma));
        setAnhGiu(Object.fromEntries(d.muc.map((m) => [m.ma, m.anh.map((a) => a.fileId)])));
        setTrangThai("san-sang");
      } catch {
        if (con) setTrangThai("loi-tai");
      }
    })();
    return () => {
      con = false;
    };
  }, []);

  function daoAnh(ma: string, fileId: string) {
    setAnhGiu((truoc) => {
      const dang = truoc[ma] ?? [];
      return {
        ...truoc,
        [ma]: dang.includes(fileId) ? dang.filter((x) => x !== fileId) : [...dang, fileId],
      };
    });
  }

  /** Doi thu tu anh cua mot mau (gop y 12/09/2026) — sua thang `m.anh`. */
  function doiAnh(ma: string, anh: MucDeChon["anh"]) {
    setMuc((truoc) => truoc.map((x) => (x.ma === ma ? { ...x, anh } : x)));
  }

  function themThongSo(ma: string) {
    setThongSoThem((truoc) => {
      const ds = truoc[ma] ?? [];
      if (ds.length >= SO_THONG_SO_THEM) return truoc;
      return { ...truoc, [ma]: [...ds, { nhan: "", giaTri: "" }] };
    });
  }

  function suaThongSo(ma: string, i: number, phan: Partial<ThongSoThem>) {
    setThongSoThem((truoc) => ({
      ...truoc,
      [ma]: (truoc[ma] ?? []).map((d, j) => (j === i ? { ...d, ...phan } : d)),
    }));
  }

  function boThongSo(ma: string, i: number) {
    setThongSoThem((truoc) => ({ ...truoc, [ma]: (truoc[ma] ?? []).filter((_, j) => j !== i) }));
  }

  function goMau(ma: string) {
    setMuc((truoc) => truoc.filter((m) => m.ma !== ma));
    // Go khoi man hinh nay thi cung go khoi gio, khong thi quay lai danh sach
    // van thay no dang duoc tich.
    datGio(chupGio().filter((x) => x !== ma));
  }

  async function tao() {
    setDangTao(true);
    setLoiTao(null);
    try {
      const res = await fetch("/api/catalogue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ten,
          tenLink,
          // Thu tu cua `muc` CHINH LA thu tu khach thay — khung Thu tu trinh bay sua
          // thang mang nay. Anh cung vay: lay theo thu tu `m.anh` (sale keo o luoi anh),
          // KHONG theo mang anhGiu — o do anh vua tich lai bi day xuong cuoi.
          chon: muc.map((m) => {
            const giu = new Set(anhGiu[m.ma] ?? []);
            return {
              ma: m.ma,
              anh: m.anh.filter((a) => giu.has(a.fileId)).map((a) => a.fileId),
              gioiThieu: gioiThieu[m.ma] ?? "",
              thongSoThem: thongSoThem[m.ma] ?? [],
            };
          }),
          giaoDien,
        }),
      });
      if (res.status === 422) {
        setLoiTao(t.chia_se.loi_tao_rong);
        return;
      }
      if (!res.ok) {
        setLoiTao(t.chia_se.loi_tao);
        return;
      }
      // Lay ten do MAY CHU tra ve, khong tu dung lai o day: khi sale khong dat
      // ten thi ten la "Catalogue #<so>", ma so do chi co so du lieu biet.
      const d = (await res.json()) as { slug: string; ten: string; coAnh: boolean };
      // Gio da dung xong — khong xoa thi lan tao sau sale lai thay nguyen cai cu.
      datGio([]);
      setCoAnh(d.coAnh === true);
      setSlug(d.slug);
    } catch {
      setLoiTao(t.chia_se.loi_tao);
    } finally {
      setDangTao(false);
    }
  }

  if (trangThai === "dang-tai") {
    return (
      <p className="bg-hp-inset px-4 py-3 text-[11px] uppercase tracking-[0.14em] text-hp-muted">
        {t.chia_se.dang_tai}
      </p>
    );
  }
  if (trangThai === "loi-tai") {
    return <p className="text-sm text-hp-pink-strong">{t.chia_se.loi_tai_chon}</p>;
  }
  if (slug !== null) return <DaXong slug={slug} coAnh={coAnh} khiDoiSlug={setSlug} />;
  if (muc.length === 0) {
    return (
      <>
        <p className="text-sm text-hp-muted">{t.chia_se.chua_chon_gi}</p>
        <Link href="/admin/catalogue-sheet" className={`mt-4 inline-block ${NUT_PHU}`}>
          <ArrowLeft {...ICON} />
          {t.chia_se.ve_danh_sach}
        </Link>
        <Link href="/admin/catalogue" className={`ml-6 ${NUT_PHU}`}>
          <FolderOpen {...ICON} />
          {t.danh_sach_catalogue.nut_menu}
        </Link>
      </>
    );
  }

  const tongAnh = muc.reduce((n, m) => n + (anhGiu[m.ma]?.length ?? 0), 0);

  return (
    <>
      <div className="mb-8 max-w-md">
        <label className="block text-[11px] uppercase tracking-[0.14em] text-hp-muted" htmlFor="ten">
          {t.chia_se.ten_nhan}
        </label>
        <p className="mt-1 text-xs text-hp-muted">{t.chia_se.ten_tuy_chon}</p>
        <input
          id="ten"
          value={ten}
          onChange={(e) => setTen(e.target.value)}
          placeholder={t.chia_se.ten_goi_y}
          maxLength={120}
          className="mt-2 w-full border-0 border-b border-hp-rule bg-transparent px-0.5 py-1.5
                     font-body text-base text-hp-body transition-colors duration-150
                     placeholder:text-hp-rule focus:border-b-2 focus:border-hp-pink
                     focus:pb-[5px] focus:outline-none"
        />

        {/* Ten link rieng: ten catalogue hay mang ten khach ("Chi Lan — nhan
            cuoi"), ma link thi hien nguyen trong khung xem truoc cua Zalo. */}
        <label
          className="mt-6 block text-[11px] uppercase tracking-[0.14em] text-hp-muted"
          htmlFor="ten-link"
        >
          {t.chia_se.ten_link_nhan}
        </label>
        <p className="mt-1 text-xs text-hp-muted">{t.chia_se.ten_link_mo_ta}</p>
        <input
          id="ten-link"
          value={tenLink}
          onChange={(e) => {
            setTenLinkRieng(e.target.value);
            setDaSuaTenLink(true);
          }}
          placeholder={t.chia_se.ten_link_goi_y}
          maxLength={120}
          className="mt-2 w-full border-0 border-b border-hp-rule bg-transparent px-0.5 py-1.5
                     font-body text-base text-hp-body transition-colors duration-150
                     placeholder:text-hp-rule focus:border-b-2 focus:border-hp-pink
                     focus:pb-[5px] focus:outline-none"
        />
        <XemTruocLink tenLink={tenLink} ten={ten} />
      </div>

      <div className="mb-10">
        <ChonGiaoDien gia={giaoDien} khiDoi={setGiaoDien} />
      </div>

      {/* Thu tu trinh bay (gop y 11/09/2026): sua thang mang `muc`, nen cac the mau
          ben duoi, Xem truoc va catalogue tao ra deu theo dung thu tu nay. */}
      <ThuTuTrinhBay muc={muc} anhGiu={anhGiu} thuTuGoc={thuTuGoc} khiDoi={setMuc} />

      <ul className="space-y-8">
        {muc.map((m) => {
          const giu = anhGiu[m.ma] ?? [];
          const gt = gioiThieu[m.ma] ?? "";
          const ts = thongSoThem[m.ma] ?? [];
          return (
            <li key={m.ma} className="border border-hp-rule bg-hp-card p-6">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="font-title text-xl leading-none text-hp-ink">
                  {m.maMau ?? m.ma}
                </h2>
                <span className="text-xs tabular-nums text-hp-muted">
                  {t.chia_se.dem_anh_chon
                    .replace("{n}", String(giu.length))
                    .replace("{t}", String(m.anh.length))}
                </span>
                <button type="button" onClick={() => goMau(m.ma)} className={`ml-auto ${NUT_PHU}`}>
                  <X {...ICON} />
                  {t.chia_se.go_mau}
                </button>
              </div>
              <ThongSo m={m} />

              {/* Loi gioi thieu tung mau (gop y 11/09/2026) — khong bat buoc; hien ngay
                  duoi dong thong so tren trang khach. */}
              <label className="mt-4 block">
                <span className="text-[11px] uppercase tracking-[0.14em] text-hp-muted">
                  {t.chia_se.gioi_thieu_nhan}
                </span>
                <span className="ml-2 text-xs text-hp-muted">{t.chia_se.gioi_thieu_tuy_chon}</span>
                <textarea
                  value={gt}
                  onChange={(e) => setGioiThieu((truoc) => ({ ...truoc, [m.ma]: e.target.value }))}
                  maxLength={DAI_GIOI_THIEU}
                  rows={2}
                  placeholder={t.chia_se.gioi_thieu_goi_y}
                  className="mt-2 block w-full resize-y border-0 border-b border-hp-rule bg-transparent
                             px-0.5 py-1.5 text-sm text-hp-body transition-colors duration-150
                             placeholder:text-hp-rule focus:border-b-2 focus:border-hp-pink
                             focus:pb-[5px] focus:outline-none"
                />
                {gt.length > 0 && (
                  <span className="mt-1 block text-right text-[11px] tabular-nums text-hp-muted">
                    {gt.length}/{DAI_GIOI_THIEU}
                  </span>
                )}
              </label>

              {/* Thong so sale tu go them (gop y kd01 18/09/2026). Hai o mot dong: nhan va
                  noi dung — dong thieu mot ve se bi bo khi tao, nen cho o nhan hep lai de
                  nhin ra ngay day la mot CAP chu khong phai hai o roi nhau. */}
              <div className="mt-4">
                <span className="text-[11px] uppercase tracking-[0.14em] text-hp-muted">
                  {t.chia_se.thong_so_them_nhan}
                </span>
                <span className="ml-2 text-xs text-hp-muted">
                  {t.chia_se.thong_so_them_tuy_chon.replace("{n}", String(SO_THONG_SO_THEM))}
                </span>

                {ts.length > 0 && (
                  <ul className="mt-2 space-y-2">
                    {ts.map((d, i) => (
                      // flex-wrap + o noi dung co be rong toi thieu: tren dien thoai o
                      // noi dung xuong dong rieng thay vi bop lai con vai chu.
                      <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <input
                          value={d.nhan}
                          onChange={(e) => suaThongSo(m.ma, i, { nhan: e.target.value })}
                          maxLength={DAI_NHAN_THONG_SO}
                          placeholder={t.chia_se.thong_so_them_ten_goi_y}
                          className={`${O_THONG_SO} w-40 shrink-0`}
                        />
                        <input
                          value={d.giaTri}
                          onChange={(e) => suaThongSo(m.ma, i, { giaTri: e.target.value })}
                          maxLength={DAI_GIA_TRI_THONG_SO}
                          placeholder={t.chia_se.thong_so_them_gia_tri_goi_y}
                          className={`${O_THONG_SO} min-w-[12rem] flex-1`}
                        />
                        <button
                          type="button"
                          onClick={() => boThongSo(m.ma, i)}
                          aria-label={t.chia_se.thong_so_them_bo.replace("{n}", String(i + 1))}
                          className="shrink-0 text-hp-muted transition-colors duration-150 hover:text-hp-ink"
                        >
                          <X {...ICON} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                {ts.length < SO_THONG_SO_THEM && (
                  <button
                    type="button"
                    onClick={() => themThongSo(m.ma)}
                    className={`mt-2 ${NUT_PHU}`}
                  >
                    <Plus {...ICON} />
                    {t.chia_se.thong_so_them_nut}
                  </button>
                )}
              </div>

              {/* Luoi anh: tich de giu/bo, keo hoac bam mui ten de doi thu tu (gop y
                  12/09/2026). Anh duoc tich dau tien la anh chinh. */}
              <LuoiAnhMau
                m={m}
                giu={giu}
                khiDao={(fileId) => daoAnh(m.ma, fileId)}
                khiDoi={(anh) => doiAnh(m.ma, anh)}
              />
            </li>
          );
        })}
      </ul>

      {loiTao && <p className="mt-6 text-sm text-hp-pink-strong">{loiTao}</p>}

      <div className="sticky bottom-0 mt-8 flex flex-wrap items-center gap-x-6 gap-y-3
                      border-t border-hp-rule bg-hp-foundation/95 py-4 backdrop-blur">
        <span className="text-[11px] uppercase tracking-[0.14em] text-hp-muted">
          {t.chia_se.da_chon.replace("{n}", String(muc.length))}
          <span className="ml-3 tabular-nums">{tongAnh} ảnh</span>
        </span>
        <Link href="/admin/catalogue-sheet" className={NUT_PHU}>
          <ArrowLeft {...ICON} />
          {t.chia_se.ve_danh_sach}
        </Link>
        {/* Xem truoc dung TRUOC nut tao: thu tu tren man hinh cung la thu tu
            nen lam — ngo mot cai roi hay bam. */}
        <button
          type="button"
          onClick={() => setMoXemTruoc(true)}
          className="ml-auto inline-flex items-center gap-2 border border-hp-ink px-6 py-2.5
                     text-[11px] uppercase tracking-[0.14em] text-hp-ink transition-colors
                     duration-150 hover:bg-hp-ink hover:text-hp-foundation"
        >
          <Eye {...ICON} />
          {t.chia_se.xem_truoc}
        </button>
        <button
          type="button"
          onClick={tao}
          disabled={dangTao}
          aria-busy={dangTao}
          className="flex items-center gap-2 border border-hp-ink bg-hp-ink
                     px-6 py-2.5 text-[11px] uppercase tracking-[0.14em] text-hp-foundation
                     transition-colors duration-150 hover:border-hp-pink hover:bg-hp-pink
                     disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Link2 {...ICON} />
          {dangTao ? t.chia_se.dang_tao : t.chia_se.nut_tao}
        </button>
      </div>

      {moXemTruoc && (
        <XemTruoc
          muc={muc}
          anhGiu={anhGiu}
          gioiThieu={gioiThieu}
          thongSoThem={thongSoThem}
          gia={giaoDien}
          ten={ten}
          khiDong={() => setMoXemTruoc(false)}
        />
      )}
    </>
  );
}

function DaXong({
  slug,
  coAnh,
  khiDoiSlug,
}: {
  slug: string;
  coAnh: boolean;
  /** Doi ten link xong thi o link, nut chep, mo thu va tai PDF deu theo duong dan moi. */
  khiDoiSlug: (slugMoi: string) => void;
}) {
  const t = useChu();
  const [daChep, setDaChep] = useState(false);

  // Goc link: ten mien thuong hieu neu da khai, khong thi ten mien dang mo —
  // xem useGocLink. Duong dan day du, khong dung /c/ (xem duongDanCatalogue).
  const link = duongDanCatalogue(useGocLink(), slug);

  async function chep() {
    try {
      await navigator.clipboard.writeText(link);
      setDaChep(true);
      setTimeout(() => setDaChep(false), 2000);
    } catch {
      // Trinh duyet tu choi quyen clipboard — o van la text, sale boi tay duoc.
    }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="font-title text-[28px] leading-none text-hp-ink">
        {t.chia_se.xong_tieu_de}
      </h2>
      {/* Truoc day cau nay noi "Link khong het han" — sai tu khi link song 90
          ngay (08/09/2026). So ngay doc tu SO_NGAY_SONG, khong go tay. */}
      <p className="mt-3 text-sm text-hp-body">
        {t.chia_se.xong_mo_ta.replace("{n}", String(SO_NGAY_SONG))}
      </p>
      <p className="mt-1 text-xs text-hp-muted">{t.chia_se.tai_pdf_giai_thich}</p>

      <p className="mt-6 border border-hp-rule bg-hp-card px-4 py-3 text-sm break-all text-hp-body">
        {link}
      </p>
      {/* Doi ten ngay tai day: day la luc sale nhin thay link lan dau, va la luc
          ho nhan ra "catalogue-65-…" khong noi gi voi khach. */}
      <DoiTenLink slug={slug} khiDoi={khiDoiSlug} />

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={chep}
          className="flex items-center gap-2 border border-hp-ink bg-hp-ink px-5 py-2
                     text-[11px] uppercase tracking-[0.14em] text-hp-foundation
                     transition-colors duration-150 hover:border-hp-pink hover:bg-hp-pink"
        >
          {daChep ? <Check {...ICON} /> : <Copy {...ICON} />}
          {daChep ? t.chia_se.da_chep : t.chia_se.chep_link}
        </button>
        <NutChepTinNhan slug={slug} />
        <NutAnhGuiKem slug={slug} coAnh={coAnh} />
        <a href={`/catalogue/${slug}`} target="_blank" rel="noreferrer" className={NUT_PHU}>
          <ExternalLink {...ICON} />
          {t.chia_se.mo_thu}
        </a>
        {/* PDF la viec CUA SALE, khong phai cua khach. Duong dan kem ?in=1 mo
            san hop thoai in; link gui khach la link tran nen ho khong gap no. */}
        <a
          href={`/catalogue/${slug}?in=1`}
          target="_blank"
          rel="noreferrer"
          className={NUT_PHU}
        >
          <Printer {...ICON} />
          {t.chia_se.tai_pdf_sale}
        </a>
        <Link href="/admin/catalogue-sheet" className={NUT_PHU}>
          <Plus {...ICON} />
          {t.chia_se.tao_tiep}
        </Link>
        <Link href="/admin/catalogue" className={NUT_PHU}>
          <FolderOpen {...ICON} />
          {t.danh_sach_catalogue.nut_menu}
        </Link>
      </div>
    </div>
  );
}

