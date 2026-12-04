/**
 * Chep anh gui kem vao clipboard (04/12/2026) — chay o trinh duyet.
 *
 * Sale dan thang anh vao tin nhan (Dialpad) thay vi tai tep ve roi di tim. Clipboard cua
 * trinh duyet chi nhan PNG (Chromium tu choi image/jpeg khi ghi), nen anh JPEG cua tuyen
 * /catalogue/<slug>/anh-gui-kem.jpg duoc ve lai thanh PNG, thu nho con CANH_DAI_ANH_CHEP.
 */

/** Trinh duyet nay chep duoc anh PNG vao clipboard khong. */
export function coTheChepAnh(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.clipboard?.write !== "function") {
    return false;
  }
  if (typeof ClipboardItem === "undefined" || typeof createImageBitmap !== "function") {
    return false;
  }
  // Trinh duyet chua co ClipboardItem.supports thi coi la duoc: PNG la dang anh duy nhat
  // chuan Clipboard API bat moi trinh duyet phai nhan.
  const loai = ClipboardItem as unknown as { supports?: (type: string) => boolean };
  return typeof loai.supports !== "function" || loai.supports("image/png");
}

/**
 * Tai anh JPEG o `duongDan` roi ve lai thanh PNG canh dai toi da `canhDai` (khong phong to).
 *
 * Cung cach thu nho voi tinhKichThuocMoi (src/modules/media/image-processor.ts) — khong
 * import duoc tep do o trinh duyet vi no keo theo sharp.
 */
export async function taoPng(duongDan: string, canhDai: number): Promise<Blob> {
  const res = await fetch(duongDan);
  if (!res.ok) throw new Error(`Tai anh gui kem loi ${res.status}`);
  const anh = await createImageBitmap(await res.blob());
  try {
    const tiLe = Math.min(1, canhDai / Math.max(anh.width, anh.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(anh.width * tiLe);
    canvas.height = Math.round(anh.height * tiLe);
    const ve = canvas.getContext("2d");
    if (!ve) throw new Error("Trinh duyet khong cho ve canvas 2d");
    ve.imageSmoothingQuality = "high";
    ve.drawImage(anh, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((xong, loi) =>
      canvas.toBlob((png) => (png ? xong(png) : loi(new Error("Khong xuat duoc PNG"))), "image/png"),
    );
  } finally {
    anh.close();
  }
}

/**
 * Ghi anh vao clipboard. Goi `clipboard.write` NGAY, khong await gi truoc do: Safari chi cho
 * ghi clipboard khi con trong luot bam, nen trao Promise cua anh cho clipboard truoc, viec
 * tai va ve anh chay sau.
 */
export function chepAnh(
  pngSe: Promise<Blob>,
  clipboard: Clipboard = navigator.clipboard,
): Promise<void> {
  // Clipboard tu choi som (vd khong co quyen) thi co the khong ai con doi pngSe: anh loi sau
  // do thanh loi "Uncaught (in promise)". Bat o day; loi that van tra ve qua write.
  pngSe.catch(() => undefined);
  return clipboard.write([new ClipboardItem({ "image/png": pngSe })]);
}
