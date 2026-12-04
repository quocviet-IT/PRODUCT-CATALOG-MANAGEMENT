import { afterEach, describe, expect, it, vi } from "vitest";
import { chepAnh, coTheChepAnh } from "@/app/admin/catalogue/chep-anh";

/**
 * Chep anh gui kem vao clipboard (04/12/2026). Moi truong test la node: navigator,
 * ClipboardItem, createImageBitmap la do gia (vi.stubGlobal). Ve PNG that (taoPng) va ghi
 * clipboard that kiem bang trinh duyet.
 */

afterEach(() => {
  vi.unstubAllGlobals();
});

class ClipboardItemGia {
  constructor(public readonly items: Record<string, unknown>) {}
}

function dungMoiTruong({
  coWrite = true,
  coItem = true,
  coBitmap = true,
  supports,
}: {
  coWrite?: boolean;
  coItem?: boolean;
  coBitmap?: boolean;
  supports?: (type: string) => boolean;
} = {}) {
  vi.stubGlobal("navigator", { clipboard: coWrite ? { write: vi.fn() } : {} });
  const Item = class extends ClipboardItemGia {};
  if (supports) Object.assign(Item, { supports });
  vi.stubGlobal("ClipboardItem", coItem ? Item : undefined);
  vi.stubGlobal("createImageBitmap", coBitmap ? vi.fn() : undefined);
}

describe("coTheChepAnh", () => {
  it("du clipboard.write, ClipboardItem, createImageBitmap va PNG duoc ho tro: chep duoc", () => {
    dungMoiTruong({ supports: (type) => type === "image/png" });
    expect(coTheChepAnh()).toBe(true);
  });

  it("trinh duyet chua co ClipboardItem.supports: coi la chep duoc", () => {
    dungMoiTruong();
    expect(coTheChepAnh()).toBe(true);
  });

  it("ClipboardItem.supports bao khong ho tro PNG: khong chep", () => {
    dungMoiTruong({ supports: () => false });
    expect(coTheChepAnh()).toBe(false);
  });

  it.each([
    ["khong co clipboard.write", { coWrite: false }],
    ["khong co ClipboardItem", { coItem: false }],
    ["khong co createImageBitmap", { coBitmap: false }],
  ])("%s: khong chep", (_ten, moiTruong) => {
    dungMoiTruong(moiTruong);
    expect(coTheChepAnh()).toBe(false);
  });
});

describe("chepAnh", () => {
  it("goi clipboard.write NGAY, voi dung mot muc image/png la chinh Promise cua anh", () => {
    dungMoiTruong();
    const write = vi.fn<(muc: ClipboardItemGia[]) => Promise<void>>(() => Promise.resolve());
    // Anh chua xong: write van phai duoc goi ngay trong luot bam (Safari doi hoi).
    const pngSe = new Promise<Blob>(() => {});
    void chepAnh(pngSe, { write } as unknown as Clipboard);
    expect(write).toHaveBeenCalledTimes(1);
    const muc = write.mock.calls[0][0];
    expect(muc).toHaveLength(1);
    expect(Object.keys(muc[0].items)).toEqual(["image/png"]);
    expect(muc[0].items["image/png"]).toBe(pngSe);
  });

  it("clipboard tu choi: chepAnh bao loi theo", async () => {
    dungMoiTruong();
    const write = vi.fn(() => Promise.reject(new Error("tu choi")));
    await expect(
      chepAnh(Promise.resolve(new Blob()), { write } as unknown as Clipboard),
    ).rejects.toThrow("tu choi");
  });

  it("clipboard tu choi som, anh loi sau: khong de lai loi Promise khong ai bat", async () => {
    dungMoiTruong();
    const write = vi.fn(() => Promise.reject(new Error("tu choi")));
    let loiAnh!: (e: Error) => void;
    const pngSe = new Promise<Blob>((_xong, loi) => {
      loiAnh = loi;
    });
    await expect(chepAnh(pngSe, { write } as unknown as Clipboard)).rejects.toThrow("tu choi");
    // Khong ai doi pngSe nua: neu chepAnh khong bat, vitest bao "Unhandled Rejection".
    loiAnh(new Error("tai anh loi"));
    await new Promise((xong) => setTimeout(xong, 0));
  });
});
