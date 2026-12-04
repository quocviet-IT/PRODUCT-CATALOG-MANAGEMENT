"use client";

import { useState, type ComponentType, type MouseEvent } from "react";
import { Check, Copy, ImageIcon, ImageOff, MessageSquareText } from "lucide-react";
import { useChu } from "@/messages/dung-chu";
import { useGocLink } from "@/ui/goc-link";
import { duongDanCatalogue, tinNhanGuiKhach } from "@/modules/catalogue-share/duong-dan.model";
import {
  CANH_DAI_ANH_CHEP,
  duongDanAnhGuiKem,
  tenTepAnhGuiKem,
} from "@/modules/catalogue-share/anh-gui-kem.model";
import type { TrangThaiLink } from "@/modules/catalogue-share/hieu-luc.model";
import { chepAnh, coTheChepAnh, taoPng } from "./chep-anh";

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
 * Chep mot anh san pham vao clipboard de dan thang vao tin nhan (04/12/2026).
 *
 * Tin chi co link hpcatalogue.app bi nha mang My tu choi, con tin KEM MOT ANH (MMS) thi
 * toi noi ca link lan anh — sale thu ngay 03/12. Nut chep dung mot anh cua catalogue (anh
 * JPEG cua tuyen /catalogue/<slug>/anh-gui-kem.jpg, ve lai thanh PNG — xem chep-anh.ts).
 * Tin nhan chep bang nut "Chep tin nhan" ben canh: noi dan chi lay MOT thu, ghi anh se de
 * len chu.
 *
 * Van la the <a download>: chuot phai "Luu lien ket" lay duoc tep JPEG, va trinh duyet
 * khong chep duoc anh thi lui ve cach cu — may dung chuot tai tep ve, man hinh cam ung mo
 * anh o tab moi de nhan giu luu hoac chia se.
 *
 * Link da khoa hay het han, hoac catalogue khong co anh nao (sale bo chon het anh): tuyen
 * anh tra 404, nen nut tu an. Quyet dinh nam TRONG nut de moi cho dat nut theo cung mot
 * luat; `coAnh` BAT BUOC de cho dat nut moi khong quen duoc.
 */
export function NutChepAnh({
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
  const [ketQua, setKetQua] = useState<"cho" | "dang-chep" | "xong" | "loi">("cho");
  if (trangThai !== "mo" || !coAnh) return null;

  const duongDan = duongDanAnhGuiKem(slug);

  function bam(e: MouseEvent<HTMLAnchorElement>) {
    if (!coTheChepAnh()) {
      // Trinh duyet khong chep duoc anh: lui ve cach cu. May dung chuot de the <a download>
      // tai tep ve; man hinh cam ung mo anh o tab moi (tai ve tren dien thoai thi tep nam
      // trong ung dung Tep, ung dung nhan tin kho tim).
      if (window.matchMedia("(pointer: coarse)").matches) {
        e.preventDefault();
        window.open(duongDan, "_blank", "noopener");
      }
      return;
    }
    e.preventDefault();
    if (ketQua === "dang-chep") return;
    setKetQua("dang-chep");
    // chepAnh goi clipboard.write ngay trong luot bam; tai va ve anh chay sau.
    chepAnh(taoPng(duongDan, CANH_DAI_ANH_CHEP)).then(
      () => {
        setKetQua("xong");
        setTimeout(() => setKetQua("cho"), 2000);
      },
      () => {
        setKetQua("loi");
        setTimeout(() => setKetQua("cho"), 3000);
      },
    );
  }

  const chu = t.danh_sach_catalogue;
  const Icon = ketQua === "xong" ? Check : ketQua === "loi" ? ImageOff : ImageIcon;
  const nhan = ketQua === "xong" ? chu.da_chep_anh : ketQua === "loi" ? chu.chep_anh_loi : chu.chep_anh;

  return (
    <a
      href={duongDan}
      download={tenTepAnhGuiKem(slug)}
      onClick={bam}
      title={chu.chep_anh_goi_y}
      aria-busy={ketQua === "dang-chep" || undefined}
      className={NUT}
    >
      {/* Doi han icon chu khong chi doi chu, giong cac nut chep ben canh. */}
      <Icon aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
      {nhan}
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
