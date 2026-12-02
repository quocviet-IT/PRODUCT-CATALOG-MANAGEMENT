import { MessageCircle, Phone } from "lucide-react";
import type { BoChu } from "@/messages";
import {
  MAU_NHAN,
  cauKeuGoi,
  coKhoiLienHe,
  lienKetNhan,
  soGoiDuoc,
  type Bia,
  type BoCuc,
  type LienHe,
  type LoiKeuGoi,
  type Nhan,
  type Tone,
} from "@/modules/catalogue-share/giao-dien.model";
import { Logo } from "@/app/thuong-hieu";
import {
  Anh,
  DuongTrangTri,
  GioiThieu,
  MaMau,
  SO_ANH_DAI,
  chuThongSo,
  ThongSoBang,
  ThongSoDong,
  mocAnh,
  thongSo,
  type DoiSo,
} from "./bo-cuc-chung";
import { ChuLon, KhungArtDeco, TheTieuBan } from "./bo-cuc-xu-huong";

/**
 * Ba cach bay mot catalogue ra truoc mat khach.
 *
 * Ca ba nhan CUNG mot du lieu va CUNG mot thu tu anh — thu tu do phai trung
 * voi mang truyen cho PhongToAnh, neu khong khach bam mot anh se thay ra mot
 * anh khac. Do la ly do moi bo cuc deu duyet muc theo dung thu tu goc va duyet
 * anh trong tung muc theo dung thu tu goc.
 *
 * NGUYEN TAC CHUNG cho ca ba (nang cap 08/09/2026):
 *   - Anh la thu ban hang, khong phai minh hoa cho chu. Anh to, it vien, nhieu
 *     khoang tho quanh no.
 *   - Nen anh la mot mau gan trang (--color-hp-plate) chu khong phai mau be
 *     xam cua the: anh chup studio co nen sang, dat len nen xam thi lo ra mot
 *     hinh chu nhat giua o.
 *   - TY LE O phai bam sat ty le anh goc (4:3 — anh san pham cua tiem chup
 *     ngang). Ep anh ngang vao mot o doc 4:5 thi tren duoi hien ra hai dai nen
 *     va moi tam anh trong nhu bi dong khung. Da thu 4:5 va phai bo.
 *   - Ma mau la MOT DAY KY TU voi khach ("D12741" khong noi len dieu gi), nen
 *     no di xuong lam nhan nho chu khong lam tieu de to.
 */

export const LOP_TONE: Record<Tone, string> = {
  beige: "",
  trang: "tone-trang",
  toi: "tone-toi",
  reu: "tone-reu",
  "hoa-van": "tone-hoa-van",
  champagne: "tone-champagne",
  "bach-kim": "tone-bach-kim",
  "hong-phan": "tone-hong-phan",
  "do-ruou": "tone-do-ruou",
  "than-chi": "tone-than-chi",
  "xanh-dem": "tone-xanh-dem",
  "oai-huong": "tone-oai-huong",
  "suong-bien": "tone-suong-bien",
};

/**
 * Mau nhan cua catalogue: gan BA sac cua mau nhan thanh bien --nhan-*.
 *
 * Lop `mau-nhan` trong globals.css chon sac cho --color-hp-pink / --color-hp-pink-strong:
 * nhat tren nen sang, sang tren nen toi, dam cho nut chu trang; ban in luon ve nhat.
 * Khong gan thang --color-hp-pink o day nua — bien gan bang style thang moi lop CSS,
 * nen truoc 12/09/2026 tong toi khong doi duoc sac. Phan tu nhan style nay PHAI co
 * lop `mau-nhan`.
 */
export function bienMauNhan(nhan: Nhan): React.CSSProperties {
  const m = MAU_NHAN[nhan] ?? MAU_NHAN.hong;
  return {
    "--nhan-nhat": m.nhat,
    "--nhan-dam": m.dam,
    "--nhan-sang": m.sang,
  } as React.CSSProperties;
}

/**
 * Bo cuc 1 — danh sach doc.
 *
 * De SO SANH nhieu mau: moi mau mot khoi, thong so tren mot dong de doc luot,
 * anh xep luoi ba o.
 */
function DanhSach({ muc, g, t }: DoiSo) {
  const moc = mocAnh(muc);
  return (
    <ul data-bo-cuc="danh-sach" className="space-y-16">
      {muc.map((m, i) => {
        const dau = moc[i];
        return (
          <li
            key={`${m.maMau ?? "x"}-${i}`}
            className="break-inside-avoid border-t border-hp-rule pt-8"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <MaMau m={m} t={t} />
              <span className="text-[11px] tabular-nums text-hp-muted">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>

            <ThongSoDong ds={thongSo(m, g, t)} lop="mt-2" />
            <GioiThieu m={m} lop="mt-3" />

            {m.anh.length > 0 && (
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {m.anh.map((a, j) => (
                  <li key={a.fileId}>
                    <Anh
                      m={m}
                      fileId={a.fileId}
                      ten={a.ten}
                      rong={1400}
                      tyLe="aspect-[4/3]"
                      uuTien={dau + j === 0}
                    />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Bo cuc 2 — luoi anh.
 *
 * De LUOT: moi anh la mot o, khong phai moi mau mot o. Sale da chon tung tam
 * anh mot; gom lai chi hien anh dau la vut di lua chon cua ho.
 *
 * Chu duoi moi o cot toi thieu — mot luoi ma o nao cung ba dong chu thi khong
 * con la luoi anh nua.
 */
function Luoi({ muc, g, t }: DoiSo) {
  // `dauMuc`: o dau tien cua mot mau. Chi o do moi hien dong thong so — mot mau
  // nam anh se lap y het mot dong chu nam lan lien nhau, va luc do luoi doc nhu
  // mot bang du lieu chu khong phai mot luoi anh.
  //
  // Mau KHONG co anh nao van giu MOT o (anh chot 02/12/2026): khung nen tron cung ty le,
  // kem ma va thong so. Truoc do mau nhu vay bien mat khoi luoi ma khong ai hay — mon
  // Ready to ship chua co "Hinh da xu ly" se vang mat ca catalogue.
  const o = muc.flatMap((m) => {
    const chiTiet = thongSo(m, g, t);
    return m.anh.length === 0
      ? [{ m, a: null as (typeof m.anh)[number] | null, dauMuc: true, chiTiet }]
      : m.anh.map((a, j) => ({ m, a, dauMuc: j === 0, chiTiet }));
  });
  return (
    <ul data-bo-cuc="luoi" className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3">
      {o.map((x, i) => (
        <li key={x.a ? `${x.a.fileId}-${i}` : `khong-anh-${i}`} className="break-inside-avoid">
          {x.a ? (
            <Anh
              m={x.m}
              fileId={x.a.fileId}
              ten={x.a.ten}
              rong={1000}
              tyLe="aspect-[4/3]"
              uuTien={i < 3}
            />
          ) : (
            <div aria-hidden className="aspect-[4/3] bg-hp-plate" />
          )}
          <MaMau m={x.m} t={t} lop="mt-3" />
          {x.dauMuc && x.chiTiet.length > 0 && (
            <p className="mt-1 text-xs leading-relaxed text-hp-muted">
              {x.chiTiet.map(chuThongSo).join(" · ")}
            </p>
          )}
          {/* Luoi anh: gioi thieu chi o o dau cua mau, chu nho — cung ly do voi dong
              thong so o tren. */}
          {x.dauMuc && x.m.gioiThieu && (
            <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-hp-body">
              {x.m.gioiThieu}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Bo cuc 3 — lookbook.
 *
 * De GAY AN TUONG: mot anh lon het be ngang cho moi mau, cac anh con lai xep
 * thanh mot hang nho ben duoi.
 *
 * Truoc day bo cuc nay xep MOI anh o kho lon — mot mau nam anh thanh nam tam
 * anh khong lo noi duoi nhau, khach cuon mai khong het mot mau va cai cam giac
 * "lookbook" bien mat.
 */
function Lookbook({ muc, g, t }: DoiSo) {
  const moc = mocAnh(muc);
  return (
    <ul data-bo-cuc="lookbook" className="space-y-24 print:space-y-0">
      {muc.map((m, i) => {
        const dau = moc[i];
        const ct = thongSo(m, g, t);
        const [chinh, ...phu] = m.anh;
        return (
          <li
            key={`${m.maMau ?? "x"}-${i}`}
            // Moi mau mot to giay khi in — day la bo cuc de ngam, khong phai de
            // nhoi cho nhieu mau vao mot trang.
            className="break-inside-avoid print:break-after-page"
          >
            {chinh && (
              <Anh
                m={m}
                fileId={chinh.fileId}
                ten={chinh.ten}
                rong={2000}
                tyLe="aspect-[4/3]"
                uuTien={dau === 0}
                chinh
              />
            )}

            <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <MaMau m={m} t={t} />
              <span className="text-[11px] tabular-nums text-hp-muted">
                {String(i + 1).padStart(2, "0")} / {String(muc.length).padStart(2, "0")}
              </span>
            </div>

            <ThongSoBang ds={ct} lop="mt-6 border-t border-hp-rule pt-6" />
            <GioiThieu m={m} lop="mt-5" />

            {phu.length > 0 && (
              <ul className="mt-6 grid grid-cols-4 gap-3">
                {phu.map((a) => (
                  <li key={a.fileId}>
                    <Anh
                      m={m}
                      fileId={a.fileId}
                      ten={a.ten}
                      rong={800}
                      tyLe="aspect-[4/3]"
                      uuTien={false}
                    />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Bo cuc 4 — trien lam.
 *
 * Anh tran het be ngang, ke ca ra ngoai le trang; so thu tu co lon de len mep
 * anh. Sang nhat trong sau, danh cho catalogue it mau — moi mau chiem gan mot
 * man hinh dien thoai.
 */
function TrienLam({ muc, g, t }: DoiSo) {
  const moc = mocAnh(muc);
  return (
    <ul data-bo-cuc="trien-lam" className="space-y-20 print:space-y-0">
      {muc.map((m, i) => {
        const dau = moc[i];
        const [chinh, ...phu] = m.anh;
        return (
          <li key={`${m.maMau ?? "x"}-${i}`} className="break-inside-avoid print:break-after-page">
            {chinh && (
              <div className="relative">
                {/* -mx-6 huy le trang: anh cham hai mep man hinh dien thoai. */}
                <div className="-mx-6">
                  <Anh
                    m={m}
                    fileId={chinh.fileId}
                    ten={chinh.ten}
                    rong={2000}
                    tyLe="aspect-[4/3]"
                    uuTien={dau === 0}
                    chinh
                  />
                </div>
                {/* Nen cua trang sau con so: so de len mep anh (nen gan trang), tren tong toi sac sang cua mau nhan khong doc duoc neu khong co nen nay. */}
                <span
                  aria-hidden
                  className="pointer-events-none absolute -bottom-6 left-0 bg-hp-foundation pr-3 font-title
                             text-[64px] leading-none text-hp-pink sm:text-[76px]"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
            )}

            <div className="mt-11 flex flex-col gap-2">
              <MaMau m={m} t={t} />
              <ThongSoDong ds={thongSo(m, g, t)} />
              <GioiThieu m={m} lop="mt-2" />
            </div>

            {phu.length > 0 && (
              <ul className="mt-6 grid grid-cols-3 gap-3 sm:grid-cols-4">
                {phu.map((a) => (
                  <li key={a.fileId}>
                    <Anh m={m} fileId={a.fileId} ten={a.ten} rong={800}
                         tyLe="aspect-[4/3]" uuTien={false} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Bo cuc 5 — khung co dien.
 *
 * Moi mau nam trong mot khung ke doi, thong so xep can giua nhu mot tam chung
 * nhan. De doc thong so nhat trong sau; doi lai anh phai nho hon vi duong ke va
 * le chiem cho.
 */
function KhungCoDien({ muc, g, t }: DoiSo) {
  const moc = mocAnh(muc);
  return (
    <ul data-bo-cuc="khung-co-dien" className="space-y-8">
      {muc.map((m, i) => {
        const dau = moc[i];
        const ct = thongSo(m, g, t);
        return (
          <li key={`${m.maMau ?? "x"}-${i}`} className="break-inside-avoid border border-hp-rule p-2">
            <div className="flex flex-col items-center gap-5 border border-hp-rule px-5 py-6">
              {m.anh.length > 0 && (
                <ul className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                  {m.anh.slice(0, 2).map((a, j) => (
                    <li key={a.fileId}>
                      <Anh m={m} fileId={a.fileId} ten={a.ten} rong={1200}
                           tyLe="aspect-[4/3]" uuTien={dau + j === 0} />
                    </li>
                  ))}
                </ul>
              )}

              <span className="font-title text-[26px] leading-none tracking-[0.06em] text-hp-ink">
                {m.maMau ?? t.catalogue_sheet.chua_co_ma_mau}
              </span>

              {/* Duong phan cach co mot vien kim cuong o giua. */}
              <DuongTrangTri lop="w-full gap-3" />

              {ct.length > 0 && (
                <dl className="flex flex-wrap justify-center gap-x-8 gap-y-4">
                  {ct.map(([nhan, v]) => (
                    <div key={nhan} className="flex flex-col items-center gap-1">
                      <dt className="text-[10px] uppercase tracking-[0.18em] text-hp-muted">{nhan}</dt>
                      <dd className="text-sm text-hp-body">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <GioiThieu m={m} lop="text-center" />

              {m.anh.length > 2 && (
                <ul className="grid w-full grid-cols-3 gap-3 sm:grid-cols-4">
                  {m.anh.slice(2).map((a) => (
                    <li key={a.fileId}>
                      <Anh m={m} fileId={a.fileId} ten={a.ten} rong={700}
                           tyLe="aspect-[4/3]" uuTien={false} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Bo cuc 6 — tap chi.
 *
 * Anh mot ben, chu ben kia, doi ben so le tung mau. Luot nhanh nhat trong sau,
 * hop khi gui nhieu mau mot luc; doi lai anh nho nhat.
 */
function TapChi({ muc, g, t }: DoiSo) {
  const moc = mocAnh(muc);
  return (
    <ul data-bo-cuc="tap-chi" className="space-y-10">
      {muc.map((m, i) => {
        const dau = moc[i];
        const ct = thongSo(m, g, t);
        const [chinh] = m.anh;
        // So le tung mau: mau chan anh ben trai, mau le anh ben phai.
        const nghich = i % 2 === 1;
        return (
          <li key={`${m.maMau ?? "x"}-${i}`} className="break-inside-avoid">
            <div className={`flex items-stretch gap-4 ${nghich ? "flex-row-reverse" : "flex-row"}`}>
              {chinh && (
                <div className="w-3/5 shrink-0">
                  <Anh m={m} fileId={chinh.fileId} ten={chinh.ten} rong={1200}
                       tyLe="aspect-square" uuTien={dau === 0} chinh />
                </div>
              )}
              <div className="flex flex-grow flex-col justify-center gap-2.5">
                <span className="font-title text-3xl leading-none text-hp-pink">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span aria-hidden className="h-px w-7 bg-hp-rule" />
                <MaMau m={m} t={t} />
                {ct.length > 0 && (
                  <div className="flex flex-col gap-0.5">
                    {ct.map((d) => (
                      <span key={d[0]} className="text-sm leading-relaxed text-hp-body">
                        {chuThongSo(d)}
                      </span>
                    ))}
                  </div>
                )}
                <GioiThieu m={m} lop="mt-1" />
              </div>
            </div>

            {m.anh.length > 1 && (
              <ul className="mt-3 grid grid-cols-4 gap-2">
                {m.anh.slice(1).map((a) => (
                  <li key={a.fileId}>
                    <Anh m={m} fileId={a.fileId} ten={a.ten} rong={600}
                         tyLe="aspect-square" uuTien={false} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Bo cuc 7 — bang mau (line sheet, 12/09/2026).
 *
 * Cho KHACH SI va danh sach dai: moi mau mot hang gon, anh chinh nho canh thong so, in
 * duoc nhieu mau mot trang.
 *
 * Tu 17/09/2026 co them DAI ANH PHU toi da SO_ANH_DAI tam duoi thong so (anh: "chi hien co
 * 2 anh, khach xem se khong co hung thu mua hang"). Truoc do chi hien anh chinh. Dai anh
 * `print:hidden` — ban in giu dung dang gon nhu truoc, nhieu mau mot trang van la ly do
 * bo cuc nay ton tai. Dai can TRAI chu khong can giua: day la hang du lieu, doc tu trai sang.
 */
function BangMau({ muc, g, t }: DoiSo) {
  const moc = mocAnh(muc);
  return (
    <ul data-bo-cuc="bang-mau" className="border-t border-hp-rule">
      {muc.map((m, i) => {
        const [chinh, ...phu] = m.anh;
        const dai = phu.slice(0, SO_ANH_DAI);
        const ct = thongSo(m, g, t);
        return (
          <li
            key={`${m.maMau ?? "x"}-${i}`}
            className="grid break-inside-avoid grid-cols-[120px_1fr] gap-4 border-b border-hp-rule py-4
                       sm:grid-cols-[180px_1fr_auto] sm:grid-rows-[auto_1fr] sm:gap-x-6 sm:gap-y-3"
          >
            {/* sm:row-span-2: anh chinh trai ca hai hang de dai anh (hang 2, cot 2) nam SAT duoi
                thong so. Khong co dong nay thi hang 2 bat dau duoi day anh chinh — dai anh roi
                xa thong so mot khoang trong va moi hang cao gap ruoi, mat cai gon cua bang mau. */}
            <div className="sm:row-span-2">
              {chinh ? (
                <Anh m={m} fileId={chinh.fileId} ten={chinh.ten} rong={600}
                     tyLe="aspect-[4/3]" uuTien={moc[i] === 0} chinh />
              ) : (
                <div aria-hidden className="aspect-[4/3] bg-hp-plate" />
              )}
              {/* Chi dem khi CON anh chua bay ra. Man hinh co dai nen chi mau nhieu hon dai
                  moi can; ban in khong co dai nen tu hai anh da can — y nhu truoc khi co dai. */}
              {m.anh.length > 1 && (
                <span
                  data-dem-anh
                  className={`mt-1.5 text-[11px] tabular-nums text-hp-muted ${
                    m.anh.length > 1 + SO_ANH_DAI ? "block" : "hidden print:block"
                  }`}
                >
                  {t.chia_se.bang_mau_so_anh.replace("{n}", String(m.anh.length))}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <MaMau m={m} t={t} />
              <ThongSoBang ds={ct} gon lop="mt-2" />
              <GioiThieu m={m} lop="mt-2" />
            </div>

            <span className="hidden text-[11px] tabular-nums text-hp-muted sm:block">
              {String(i + 1).padStart(2, "0")}
            </span>

            {/* Dien thoai: cot thong so chi con ~190px, nam tam nho xiu — nen dai trai ca hang
                (col-span-2). May tinh: nam duoi cot thong so, rong toi da max-w-md de o nho
                van ro rang nho hon anh chinh 180px. */}
            {dai.length > 0 && (
              <ul
                data-dai-anh
                className="col-span-2 grid grid-cols-5 gap-1.5 sm:col-span-1 sm:col-start-2 sm:max-w-md
                           print:hidden"
              >
                {dai.map((a) => (
                  <li key={a.fileId}>
                    <Anh m={m} fileId={a.fileId} ten={a.ten} rong={400}
                         tyLe="aspect-[4/3]" uuTien={false} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Bo cuc 8 — thu moi (12/09/2026).
 *
 * Cho KHACH VIP va DO CUOI: moi mau mot trang rieng, can giua nhu mot tam thiep — dong
 * "Danh rieng cho <ten khach>" lay tu trang bia, anh chinh trong khung ke mong, ma mau
 * chu tieu de. Khac Khung co dien (xep lien nhau, ke doi, hai anh canh nhau) va Lookbook
 * (anh tran be ngang, bang thong so): o day moi mau chiem mot man hinh, mot to giay.
 */
function ThuMoi({ muc, g, t }: DoiSo) {
  const moc = mocAnh(muc);
  const tenKhach = g.bia?.tenKhach ?? "";
  return (
    <ul data-bo-cuc="thu-moi">
      {muc.map((m, i) => {
        const [chinh, ...phu] = m.anh;
        return (
          <li
            key={`${m.maMau ?? "x"}-${i}`}
            className="flex min-h-[85vh] break-inside-avoid flex-col items-center justify-center gap-5
                       border-t border-hp-rule py-14 text-center first:border-t-0
                       print:min-h-0 print:break-after-page"
          >
            {tenKhach && (
              <span className="text-[11px] uppercase tracking-[0.18em] text-hp-muted">
                {t.chia_se.thu_moi_danh_cho.replace("{ten}", tenKhach)}
              </span>
            )}
            <span className="text-[11px] tabular-nums text-hp-muted">
              {String(i + 1).padStart(2, "0")} / {String(muc.length).padStart(2, "0")}
            </span>

            {chinh && (
              <div className="w-full max-w-xl border border-hp-rule p-3">
                <Anh m={m} fileId={chinh.fileId} ten={chinh.ten} rong={1600}
                     tyLe="aspect-[4/3]" uuTien={moc[i] === 0} chinh />
              </div>
            )}

            {/* Khong dung MaMau: o day ma mau la tieu de lon cua tam thiep, MaMau la nhan nho. */}
            <span className="font-title text-[30px] leading-none tracking-[0.06em] text-hp-ink">
              {m.maMau ?? t.catalogue_sheet.chua_co_ma_mau}
            </span>

            <DuongTrangTri lop="w-24 gap-2" />

            <ThongSoDong ds={thongSo(m, g, t)} />
            <GioiThieu m={m} lop="mx-auto" />

            {phu.length > 0 && (
              <ul className="mt-2 grid w-full max-w-xl grid-cols-4 gap-2">
                {phu.map((a) => (
                  <li key={a.fileId}>
                    <Anh m={m} fileId={a.fileId} ten={a.ten} rong={500}
                         tyLe="aspect-[4/3]" uuTien={false} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const BANG: Record<BoCuc, (p: DoiSo) => React.ReactElement> = {
  "danh-sach": DanhSach,
  luoi: Luoi,
  lookbook: Lookbook,
  "trien-lam": TrienLam,
  "khung-co-dien": KhungCoDien,
  "tap-chi": TapChi,
  "bang-mau": BangMau,
  "thu-moi": ThuMoi,
  "art-deco": KhungArtDeco,
  "tieu-ban": TheTieuBan,
  "chu-lon": ChuLon,
};

export function ThanCatalogue(p: DoiSo) {
  const Ve = BANG[p.g.boCuc] ?? DanhSach;
  return <Ve {...p} />;
}

/**
 * Trang bia.
 *
 * Mot khung ke mong bao quanh — day la trang dau tien khach nhin thay, no phai
 * co cam giac cua mot cuon catalogue chu khong phai mot trang web.
 */
export function TrangBia({
  bia,
  lienHe,
  tieuDe,
  thuongHieu,
  t,
}: {
  bia: Bia;
  lienHe: LienHe | null;
  tieuDe: string;
  thuongHieu: string;
  t: BoChu;
}) {
  return (
    <section className="bia-catalogue mb-20 border border-hp-rule px-6 py-16 text-center sm:px-12 sm:py-24">
      <Logo co="lon" alt={thuongHieu} theoMau lop="mx-auto text-hp-pink" />

      {bia.tenKhach && (
        <p className="mt-12 text-[11px] uppercase tracking-[0.22em] text-hp-muted">
          {bia.tenKhach}
        </p>
      )}

      <h1 className="mx-auto mt-5 max-w-2xl font-title text-[40px] leading-[1.15] tracking-[0.02em] text-hp-ink sm:text-[54px]">
        {tieuDe}
      </h1>

      {bia.loiChao && (
        <>
          <span aria-hidden className="mx-auto mt-8 block h-px w-16 bg-hp-rule" />
          <p className="mx-auto mt-8 max-w-xl text-base leading-relaxed text-hp-body">
            {bia.loiChao}
          </p>
        </>
      )}

      {lienHe?.ten && (
        <p className="mt-12 text-[11px] uppercase tracking-[0.14em] text-hp-muted">
          {t.chia_se.cta_nguoi_tu_van} · {lienHe.ten}
        </p>
      )}
    </section>
  );
}

/**
 * Khoi keu goi dat hang o cuoi trang.
 *
 * Day la thu bien mot catalogue dep thanh mot don hang. Khach dang thich mot
 * mau ma khong biet nhan ai thi ho dong tab — va sale khong bao gio biet minh
 * vua mat don do.
 *
 * Nut goi dung hong DAM (--color-hp-pink-strong): hong thuong hieu chi dat
 * 3.81:1 tren nen kem, khong du cho chu trang tren nut.
 */
/** Nhan cua nut nhan tin theo cach sale chon luc tao. */
function nhanNutNhan(cach: LienHe["cachNhan"], t: BoChu): string {
  return cach === "tin-nhan" ? t.chia_se.cta_tin_nhan
    : cach === "whatsapp" ? t.chia_se.cta_whatsapp
    : t.chia_se.cta_zalo;
}

/**
 * Zalo va WhatsApp la trang web ngoai: mo tab moi de khach khong roi catalogue.
 * Tin nhan (sms:) mo thang app Tin nhan cua may, khong co tab nao de mo.
 */
function thuocTinhNutNhan(cach: LienHe["cachNhan"]) {
  return cach === "tin-nhan" ? {} : { target: "_blank", rel: "noreferrer" };
}

export function KhoiLienHe({
  lienHe,
  loiKeuGoi,
  t,
}: {
  /**
   * null = sale chua dien nguoi tu van hay so nhung da chon loi keu goi: khoi chi
   * con loi keu goi va dong mo ta, khong co nut.
   */
  lienHe: LienHe | null;
  /** Cau sale chon luc tao. Catalogue cu doc ra "mac-dinh" — y nhu luc gui. */
  loiKeuGoi: LoiKeuGoi;
  t: BoChu;
}) {
  // Quyet dinh hien hay an nam O DAY chu khong o cho goi: trang khach va ban xem
  // truoc cung goi thanh phan nay, dat dieu kien hai noi la hai noi lech nhau.
  if (!coKhoiLienHe({ lienHe, loiKeuGoi })) return null;
  const so = lienHe ? soGoiDuoc(lienHe.dienThoai) : "";
  const nhan = lienHe ? lienKetNhan(lienHe) : null;

  return (
    <section className="mt-20 border-t border-hp-rule pt-10">
      <h2 className="font-title text-2xl leading-tight text-hp-ink">
        {cauKeuGoi(loiKeuGoi, lienHe?.ten ?? "", t.chia_se)}
      </h2>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-hp-body">
        {t.chia_se.cta_mo_ta}
      </p>

      {lienHe?.ten && (
        <p className="mt-6 text-[11px] uppercase tracking-[0.14em] text-hp-muted">
          {t.chia_se.cta_nguoi_tu_van} · <span className="text-hp-ink">{lienHe.ten}</span>
        </p>
      )}

      {lienHe && so !== "" && (
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <a
            href={`tel:${so}`}
            className="flex items-center gap-2 bg-hp-pink-strong px-6 py-3 text-[11px]
                       uppercase tracking-[0.14em] text-white transition-colors
                       duration-150 hover:bg-hp-ink hover:text-hp-foundation"
          >
            <Phone aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
            {t.chia_se.cta_goi} {lienHe.dienThoai}
          </a>
          {nhan && (
            <a
              href={nhan}
              {...thuocTinhNutNhan(lienHe.cachNhan)}
              className="flex items-center gap-2 border border-hp-ink px-6 py-3 text-[11px]
                         uppercase tracking-[0.14em] text-hp-ink transition-colors
                         duration-150 hover:bg-hp-ink hover:text-hp-foundation"
            >
              <MessageCircle aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
              {nhanNutNhan(lienHe.cachNhan, t)}
            </a>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Thanh lien he dinh o day man hinh dien thoai.
 *
 * Chi hien tren man hinh nho: tren may tinh khoi cuoi trang la du, con tren
 * dien thoai khach cuon rat lau va khoi do o mai tan duoi cung.
 *
 * Sale chon "chi goi dien" thi nut goi chiem ca thanh.
 *
 * print:hidden — mot thanh dinh khong co nghia gi tren giay.
 */
export function ThanhLienHe({ lienHe, t }: { lienHe: LienHe; t: BoChu }) {
  const so = soGoiDuoc(lienHe.dienThoai);
  if (so === "") return null;
  const nhan = lienKetNhan(lienHe);

  return (
    <div
      className="sticky bottom-0 z-20 flex gap-px border-t border-hp-rule bg-hp-rule
                 sm:hidden print:hidden"
    >
      <a
        href={`tel:${so}`}
        className="flex flex-1 items-center justify-center gap-2 bg-hp-pink-strong px-4 py-3.5
                   text-[11px] uppercase tracking-[0.14em] text-white"
      >
        <Phone aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
        {t.chia_se.cta_goi}
      </a>
      {nhan && (
        <a
          href={nhan}
          {...thuocTinhNutNhan(lienHe.cachNhan)}
          className="flex flex-1 items-center justify-center gap-2 bg-hp-card px-4 py-3.5
                     text-[11px] uppercase tracking-[0.14em] text-hp-ink"
        >
          <MessageCircle aria-hidden strokeWidth={1.5} className="h-4 w-4 shrink-0" />
          {nhanNutNhan(lienHe.cachNhan, t)}
        </a>
      )}
    </div>
  );
}
