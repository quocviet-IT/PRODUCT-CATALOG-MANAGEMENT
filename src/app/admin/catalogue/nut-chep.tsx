"use client";

import { useState, type ComponentType, type MouseEvent } from "react";
import { Check, Copy, ImageDown, MessageSquareText } from "lucide-react";
import { useChu } from "@/messages/dung-chu";
import { useGocLink } from "@/ui/goc-link";
import { duongDanCatalogue, tinNhanGuiKhach } from "@/modules/catalogue-share/duong-dan.model";
import { duongDanAnhGuiKem, tenTepAnhGuiKem } from "@/modules/catalogue-share/anh-gui-kem.model";
import type { TrangThaiLink } from "@/modules/catalogue-share/hieu-luc.model";

const NUT =
  "flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-hp-muted " +
  "transition-colors duration-150 hover:text-hp-ink";

/**
 * Chep duong dan day du cua mot catalogue.
 *
 * Goc link lay tu useGocLink: ten mien thuong hieu neu da khai, khong thi ten
 * mien dang mo. Khong go cung mot dia chi: he thong chay o ca hpcatalogue.app,
 * ban xem thu tren Vercel va localhost — mot dia chi cung se cho sale chep nham
 * mot link tro sang moi truong khac.
 */
export function NutChep({ slug }: { slug: string }) {
  const t = useChu();
  const goc = useGocLink();
  return (
    <NutChepChu
      chu={() => duongDanCatalogue(goc, slug)}
      nhan={t.danh_sach_catalogue.chep}
      nhanXong={t.danh_sach_catalogue.da_chep}
      Icon={Copy}
    />
  );
}

/**
 * Chep tin nhan mau (ten thuong hieu + link + cach tu choi) de dan vao
 * RingCentral. Tin chi co mot cai link bi nha mang My chan — xem
 * duong-dan.model.ts.
 */
export function NutChepTinNhan({ slug }: { slug: string }) {
  const t = useChu();
  const goc = useGocLink();
  return (
    <NutChepChu
      chu={() => tinNhanGuiKhach(duongDanCatalogue(goc, slug))}
      nhan={t.danh_sach_catalogue.chep_tin_nhan}
      nhanXong={t.danh_sach_catalogue.da_chep}
      goiY={t.danh_sach_catalogue.chep_tin_nhan_goi_y}
      Icon={MessageSquareText}
    />
  );
}

/**
 * Anh san pham de dinh kem vao tin nhan, kem tin nhan chep san (04/12/2026).
 *
 * Tin chi co link hpcatalogue.app bi nha mang My tu choi, con tin KEM MOT ANH (MMS) thi
 * toi noi ca link lan anh — sale thu ngay 03/12. Nut nay dua dung mot anh JPEG cua
 * catalogue (tuyen /catalogue/<slug>/anh-gui-kem.jpg) va chep san tin nhu NutChepTinNhan.
 *
 * May dung chuot: the <a download> tai tep ve. Man hinh cam ung: mo anh o tab moi de nhan
 * giu luu vao Anh hoac chia se — tai ve tren dien thoai thi tep nam trong ung dung Tep,
 * ung dung nhan tin kho tim.
 *
 * Link da khoa hay het han, hoac catalogue khong co anh nao (sale bo chon het anh): tuyen
 * anh tra 404, nen nut tu an — de hien thi may tinh bao "tai that bai", con dien thoai mo
 * mot tab trang. Quyet dinh nam TRONG nut de moi cho dat nut theo cung mot luat; `coAnh`
 * BAT BUOC de cho dat nut moi khong quen duoc.
 */
export function NutAnhGuiKem({
  slug,
  coAnh,
  trangThai = "mo",
}: {
  slug: string;
  /** Catalogue co it nhat mot anh — cung dieu kien voi anhGuiKem() khac null. */
  coAnh: boolean;
  trangThai?: TrangThaiLink;
}) {
  const t = useChu();
  const goc = useGocLink();
  const [xong, setXong] = useState(false);
  if (trangThai !== "mo" || !coAnh) return null;

  const duongDan = duongDanAnhGuiKem(slug);

  async function chepTin() {
    try {
      await navigator.clipboard.writeText(tinNhanGuiKhach(duongDanCatalogue(goc, slug)));
      setXong(true);
      setTimeout(() => setXong(false), 2000);
    } catch {
      // Trinh duyet tu choi clipboard: anh van tai ve binh thuong, sale chep tin bang nut
      // "Chep tin nhan" ben canh — khong bao loi o day.
    }
  }

  function bam(e: MouseEvent<HTMLAnchorElement>) {
    // Chep TRUOC moi viec khac, ngay trong luot bam: Safari chi cho ghi clipboard khi
    // con nam trong thao tac cua nguoi dung.
    void chepTin();
    if (window.matchMedia("(pointer: coarse)").matches) {
      e.preventDefault();
      window.open(duongDan, "_blank", "noopener");
    }
  }

  return (
    <a
      href={duongDan}
      download={tenTepAnhGuiKem(slug)}
      onClick={bam}
      title={t.danh_sach_catalogue.anh_gui_kem_goi_y}
      className={NUT}
    >
      {/* Doi han icon chu khong chi doi chu, giong cac nut chep ben canh. */}
      {xong
        ? <Check aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
        : <ImageDown aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />}
      {xong ? t.danh_sach_catalogue.da_chep_tin_nhan : t.danh_sach_catalogue.anh_gui_kem}
    </a>
  );
}

function NutChepChu({
  chu,
  nhan,
  nhanXong,
  goiY,
  Icon,
}: {
  chu: () => string;
  nhan: string;
  nhanXong: string;
  goiY?: string;
  Icon: ComponentType<{ "aria-hidden"?: boolean; strokeWidth?: number; className?: string }>;
}) {
  const [xong, setXong] = useState(false);

  async function chep() {
    try {
      await navigator.clipboard.writeText(chu());
      setXong(true);
      setTimeout(() => setXong(false), 2000);
    } catch {
      // Trinh duyet tu choi quyen clipboard — sale van bam "Mo" roi chep tu
      // thanh dia chi duoc, nen khong bao loi o day.
    }
  }

  return (
    <button type="button" onClick={chep} title={goiY} className={NUT}>
      {/* Doi han icon chu khong chi doi chu: nguoi dung liec mot cai la biet
          da chep xong, khong phai doc lai nhan. */}
      {xong
        ? <Check aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
        : <Icon aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />}
      {xong ? nhanXong : nhan}
    </button>
  );
}
