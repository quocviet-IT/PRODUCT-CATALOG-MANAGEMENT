"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { AnhTrongThuMuc } from "@/modules/sheet/drive.client";
import { useChu } from "@/messages/dung-chu";
import { KhungXemAnh } from "@/ui/khung-xem-anh";
import { VungXuong, Xuong } from "@/ui/xuong";

/**
 * Ngan truot ben phai cua man catalogue-sheet: boc danh sach; bam mot dong (phan tu mang
 * data-dong) thi tai chi tiet va mo ngan; bam anh trong ngan thi xem anh to.
 *
 * Dung chung cho tab Catalogue-OL (NganChiTiet) va bang Ready to ship
 * (NganChiTietSanSang) — tach ngay 03/12/2026 de hai ngan khong bao gio lech nhau ve
 * Esc, nen toi, nut Dong, focus, khung xuong. Phan rieng cua moi ngan (URL, cach trinh
 * bay, cau loi) di qua doi so.
 *
 * Dung uy quyen su kien tren mot boc ngoai thay vi gan onClick vao tung dong: bang va
 * luoi deu la server component, khong the nhan ham callback. Moi dong chi can mang
 * data-dong.
 */
export function NganTruot<T>({
  children,
  duongDan,
  ve,
  anhCua,
  nhan,
  nhanDangTai,
  chuLoi,
}: {
  children: ReactNode;
  /** URL doc chi tiet, dung tu dong vua bam (phan tu mang data-dong). */
  duongDan: (o: HTMLElement) => string;
  /** Trinh bay du lieu da tai. Goi khiBamAnh(a) de mo anh a o khung xem anh to. */
  ve: (dl: T, khiBamAnh: (a: AnhTrongThuMuc) => void) => ReactNode;
  /** Bo anh khung xem anh to di qua lai — cung bo voi thu vien trong ngan. */
  anhCua: (dl: T) => readonly AnhTrongThuMuc[];
  /** Ten ngan cho trinh doc man hinh (aria-label). */
  nhan: string;
  /** Cau doc len trong luc tai. */
  nhanDangTai: string;
  /** Cau bao loi theo ma HTTP cua lan tai hong; 0 = khong toi duoc may chu. */
  chuLoi: (ma: number) => string;
}) {
  const t = useChu();
  const [url, setUrl] = useState<string | null>(null);
  const [dl, setDl] = useState<T | null>(null);
  const [dangTai, setDangTai] = useState(false);
  /** Ma HTTP cua lan tai hong (0 = loi mang); null = khong loi. */
  const [loi, setLoi] = useState<number | null>(null);
  /** Chi so trong anhCua(dl), khong phai tam anh: khung xem can biet no nam thu may. */
  const [viTriAnh, setViTriAnh] = useState<number | null>(null);
  const nutDong = useRef<HTMLButtonElement>(null);

  const dongNgan = useCallback(() => {
    setUrl(null);
    setDl(null);
    setLoi(null);
    setViTriAnh(null);
  }, []);

  // Escape dong lop tren cung truoc: dang phong to anh thi tra ve ngan, chua
  // phong to thi moi dong han ngan.
  //
  // Lop anh to tu bat Escape cua no (xem KhungXemAnh), nen o day chi can DUNG
  // LAI khi no dang mo. Truoc day ca hai cung xu ly mot phim trong mot ham, va
  // thu tu dung duoc la nho may — doi mot dong o cho khac la ngan dong theo anh.
  useEffect(() => {
    if (url === null) return;
    function batPhim(e: KeyboardEvent) {
      if (e.key !== "Escape" || viTriAnh !== null) return;
      dongNgan();
    }
    window.addEventListener("keydown", batPhim);
    return () => window.removeEventListener("keydown", batPhim);
  }, [url, dongNgan, viTriAnh]);

  useEffect(() => {
    if (url !== null) nutDong.current?.focus();
  }, [url, dl]);

  // Trang thai "dang tai" duoc dat ngay o cho bam, khong dat trong effect:
  // goi setState dong bo trong than effect gay render day chuyen.
  useEffect(() => {
    if (url === null) return;
    let con = true;
    fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(r.status)))
      .then((d) => con && setDl(d))
      .catch((ma: unknown) => con && setLoi(typeof ma === "number" ? ma : 0))
      .finally(() => con && setDangTai(false));
    return () => {
      con = false;
    };
  }, [url]);

  function batClick(e: React.MouseEvent) {
    const dich = e.target as HTMLElement;
    // Lien ket that (mo thu muc Drive) van phai hoat dong binh thuong.
    if (dich.closest("a")) return;
    // O tich chon mau nam ngay trong dong: bam vao no la y dinh "chon mau nay",
    // khong phai "mo chi tiet". Thieu dong nay thi moi lan tich la ngan bat ra.
    if (dich.closest("[data-chon]")) return;
    // O tich Sold (05/12/2026, ke ca chu Da ban canh o) va nut trong dong la hanh dong
    // rieng, khong phai "mo chi tiet".
    if (dich.closest("[data-o-sold]")) return;
    if (dich.closest("button")) return;
    const o = dich.closest<HTMLElement>("[data-dong]");
    if (!o) return;
    e.preventDefault();
    setDl(null);
    setLoi(null);
    setDangTai(true);
    setUrl(duongDan(o));
  }

  return (
    <>
      <div onClick={batClick}>{children}</div>

      {url !== null && (
        <>
          {/* Nen mo: lop phu phang theo huong dan cho anh/nen ban, khong dung
              hieu ung truot vi he thiet ke chi cho phep chuyen dong mau. */}
          <div
            onClick={dongNgan}
            className="fixed inset-0 z-40 bg-hp-ink/50 transition-opacity duration-150"
            aria-hidden="true"
          />

          <aside
            role="dialog"
            aria-modal="true"
            aria-label={nhan}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl overflow-y-auto
                       border-l border-hp-rule bg-hp-foundation p-8
                       transition-opacity duration-150"
          >
            <button
              ref={nutDong}
              type="button"
              onClick={dongNgan}
              className="mb-6 flex items-center gap-1.5 text-[11px] uppercase
                         tracking-[0.14em] text-hp-muted transition-colors duration-150
                         hover:text-hp-ink"
            >
              <X aria-hidden strokeWidth={1.5} className="h-4 w-4" />
              {t.catalogue_sheet.dong_ngan}
            </button>

            {/* So sanh voi null cho ro: dl la kieu T tong quat, `dl &&` de TS tinh ca
                T vao gia tri bieu thuc va bao khong phai ReactNode. */}
            {dangTai && dl === null ? (
              /* Dung lai dung bo cuc cua trang chi tiet chu khong phai mot dong
                 chu: ngan truot cao gan het man hinh, mot dong chu don doc o
                 dinh de mot khoang trong lon ben duoi va trong nhu ngan bi hong. */
              <VungXuong nhan={nhanDangTai}>
                <Xuong lop="h-7 w-40" />
                <Xuong lop="mt-3 h-3 w-full max-w-sm" />
                <div className="mt-5 h-px bg-hp-rule" />
                <div className="mt-6 space-y-4">
                  {Array.from({ length: 7 }, (_, i) => (
                    <div key={i} className="border-b border-hp-rule pb-3">
                      <Xuong lop="h-2.5 w-20" />
                      <Xuong lop="mt-2 h-3 w-36" />
                    </div>
                  ))}
                </div>
                <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Array.from({ length: 6 }, (_, i) => (
                    <Xuong key={i} lop="aspect-square w-full" />
                  ))}
                </div>
              </VungXuong>
            ) : loi !== null ? (
              <p className="text-sm text-hp-pink-strong">{chuLoi(loi)}</p>
            ) : dl !== null ? (
              ve(dl, (a) => setViTriAnh(anhCua(dl).findIndex((x) => x.fileId === a.fileId)))
            ) : null}
          </aside>
        </>
      )}

      {viTriAnh !== null && dl !== null && (
        <KhungXemAnh
          anh={anhCua(dl)}
          viTri={viTriAnh}
          datViTri={setViTriAnh}
          dong={() => setViTriAnh(null)}
        />
      )}
    </>
  );
}
