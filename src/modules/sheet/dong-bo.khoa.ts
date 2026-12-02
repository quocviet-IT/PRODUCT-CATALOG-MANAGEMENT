/**
 * Ten cac doi tuong ma duong dong bo ghi vao Supabase Storage.
 *
 * Tach rieng khoi dong-bo.ts vi tep nay phai KHONG co phu thuoc nao: nguon
 * dang dung (catalogue.service.ts) can so sanh voi KHOA_BANG de biet du lieu
 * den tu Apps Script hay tu tep mau, ma no khong duoc phep keo theo client
 * Supabase — mot tep mau tren dia phai doc duoc ma khong can cau hinh Storage.
 */

/** Bang tho cua bang tinh, dung hinh dang ma anhXaBang() doi. */
export const KHOA_BANG = "dong-bo/bang.json";
/** idThuMuc -> danh sach anh trong thu muc do. */
export const KHOA_ANH_THU_MUC = "dong-bo/anh-thu-muc.json";
/** Moc thoi gian lan day gan nhat. */
export const KHOA_TRANG_THAI = "dong-bo/trang-thai.json";
/**
 * idThuMuc -> luc liet ke gan nhat (ISO). De thu muc qua 30 phut duoc liet ke
 * lai. Tach khoi ban do anh de ban do giu nguyen hinh dang.
 */
export const KHOA_LUC_THU_MUC = "dong-bo/thu-muc-luc.json";

/** Gia tri phai dat cho CATALOGUE_TEP_MAU de doc ban do Apps Script day len. */
export const NGUON_BANG_DONG_BO = `storage:${KHOA_BANG}`;
/** Gia tri phai dat cho CATALOGUE_TEP_ANH_MAU. */
export const NGUON_ANH_DONG_BO = `storage:${KHOA_ANH_THU_MUC}`;

/**
 * idThuMuc -> so luot LIEN TIEP khong liet ke duoc (nhan mang rong trong khi
 * dang co anh, hay script bao loi han hoi). Tach khoi tep moc vi no tra loi
 * mot cau khac: "moc" la bao gio thu lan cuoi, tep nay la lan cuoi do co an
 * thua hay khong. Man quan tri can ca hai de noi duoc "chua doc duoc tu 07/10".
 */
export const KHOA_THU_MUC_HONG = "dong-bo/thu-muc-hong.json";

/**
 * idThuMuc -> luc PHAT HIEN DAU TIEN thu muc da bi bo vao Thung rac (ISO).
 *
 * Tach khoi tep dem hong vi day la mot trang thai khac han: "hong" la khong doc
 * duoc, con day la doc duoc va biet chac thu muc khong con. Man quan tri can noi
 * ro "thu muc anh da bi xoa" chu khong phai "thieu anh" chung chung — hai cau do
 * dan toi hai hanh dong khac nhau cua sale.
 */
export const KHOA_THU_MUC_DA_XOA = "dong-bo/thu-muc-da-xoa.json";

/**
 * Bang tho cua tab "Catalogue - OL Ready to ship" (02/12/2026), dung hinh dang ma
 * anhXaBangSanSang() doi. Tep RIENG, khong gop vao bang.json: hai tab co hai bo cot
 * va hai nhip doi khac nhau, va tab phu hong thi tab chinh khong duoc hong theo.
 */
export const KHOA_BANG_SAN_SANG = "dong-bo/bang-san-sang.json";
/** Moc lan day tab Ready to ship gan nhat, kem van tay de chi ghi khi bang doi. */
export const KHOA_TRANG_THAI_SAN_SANG = "dong-bo/trang-thai-san-sang.json";
/** Nguon cua layDanhSachSanSang() khi du lieu chinh den tu duong dong bo. */
export const NGUON_BANG_SAN_SANG_DONG_BO = `storage:${KHOA_BANG_SAN_SANG}`;
