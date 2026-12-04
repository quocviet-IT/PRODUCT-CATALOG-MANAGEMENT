# Sold: bỏ giới hạn 3 lần hoàn tác, hướng dẫn và video — kế hoạch

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Người tích Sold bỏ tích không giới hạn (sale khác vẫn không bỏ được, admin vẫn bỏ được); thêm phần "Ready to ship và Sold" vào trang Hướng dẫn; dựng video hướng dẫn MP4.

**Architecture:** Luật nằm trọn trong hàm thuần `quyenBoTich` (`ban.model.ts`); service, route và nút chỉ đọc kết quả của nó. Cột đếm trong DB giữ, vẫn ghi, không còn chặn. Hướng dẫn thêm hai bước theo khuôn sẵn có (chữ trong `huong-dan.*.ts`, ảnh + mũi tên do `scripts/chup-huong-dan.mts` chụp). Video quay ở worktree tạm có người dùng giả và service trong bộ nhớ — không ghi gì thật.

**Tech Stack:** Next.js 16, React 19, TypeScript, Drizzle, Vitest, Playwright, VieNeu TTS, ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-04-sold-bo-gioi-han-design.md` (bảng chữ vi/en ở mục "Giao diện và chữ" là giá trị phải dùng nguyên văn).

## Global Constraints

- Repo CÔNG KHAI: stage từng tệp, không `git add -A`; không SKU, tên người, link khách thật trong repo/test/ảnh.
- Chữ giao diện chỉ ở `src/messages/*.ts`; chú thích mã tiếng Việt không dấu.
- Không migration. Không ghi DB/Storage production ngoài việc đã được QV duyệt (script chụp hướng dẫn).
- Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Push/merge main chỉ khi QV duyệt.

---

### Task 1: Luật — bỏ `het_luot` khỏi model

**Files:** Modify `src/modules/san-sang-ban/ban.model.ts`; Test `tests/modules/san-sang-ban/ban.model.test.ts`

- [ ] Sửa test trước: bỏ import `SO_LAN_HOAN_TAC_TOI_DA`, `conLaiHoanTac` và khối `describe("conLaiHoanTac")`; ca "nguoi tich" thành: `soLanHoanTac` 2, 3, 7 đều `"duoc"`; `xemDauBan`/`dauBanTrong` không còn `conLai`; người tích có `soLanHoanTac: 3` vẫn `boTich: "duoc"`.
- [ ] Chạy `npx vitest run tests/modules/san-sang-ban/ban.model.test.ts` → FAIL (import không tồn tại / `het_luot`, `conLai` thừa).
- [ ] Sửa model: xoá hằng số + `conLaiHoanTac`; `QuyenBoTich`, `LyDoBan` bỏ `"het_luot"`; `DauBanXem` bỏ `conLai`; `MucLichSuBan` bỏ `lanHoanTac`; `quyenBoTich` bỏ dòng so sánh lượt.
- [ ] Chạy lại → PASS.

### Task 2: Service, schema, route — theo model mới

**Files:** `src/modules/san-sang-ban/ban.service.ts`, `src/db/schema.ts` (chỉ chú thích); Test `tests/modules/san-sang-ban/ban.service.test.ts`, `tests/app/ban-actions.test.ts`, `tests/app/da-ban-route.test.ts`, `tests/app/chi-tiet-san-sang-route.test.ts`, `tests/app/chi-tiet-san-sang.test.ts`, `tests/app/bang-san-sang.test.ts`, `tests/app/dong-bo-route.test.ts`

- [ ] Test service: thay ca "bỏ 3 lần, lần 4 het_luot" bằng "người tích tích/bỏ 4 lần liên tiếp đều được; nhật ký `lan_hoan_tac` (đọc thẳng bảng) 1..4"; ca lịch sử bỏ cột `lanHoanTac`.
- [ ] Sửa các test app còn nhắc `conLai`/`het_luot`/`lanHoanTac` cho khớp kiểu mới.
- [ ] Chạy → FAIL ở chỗ service còn chọn `lanHoanTac` / kiểu thừa.
- [ ] Service: `layLichSuBan` bỏ `lanHoanTac`; sửa chú thích `boTichDaBan` (khoá dòng để hai lần bỏ cùng lúc không cùng ghi). Schema: chú thích hai cột thành "chỉ để tra cứu, không còn giới hạn (04/12/2026)".
- [ ] Chạy các tệp trên → PASS.

### Task 3: Nút, lịch sử, chữ vi/en

**Files:** `src/app/admin/catalogue-sheet/nut-ban.tsx`, `src/app/admin/catalogue-sheet/lich-su-ban.tsx`, `src/messages/vi.ts`, `src/messages/en.ts`; Test `tests/app/nut-ban.test.ts`, `tests/app/lich-su-ban.test.ts`

- [ ] Test: nút của người tích là "Bỏ tích" (không "còn n"); `cauXacNhan` trả đúng chữ mới ở bảng spec (sale tích, admin tích, sale bỏ, admin bỏ); `chuLyDo("khong_phai_nguoi_tich")` có tên; lịch sử sale = "{ten} bỏ tích".
- [ ] Chạy → FAIL.
- [ ] Sửa `cauXacNhan`, `chuLyDo` (bỏ nhánh `het_luot`), `viSaoKhongBo` = `chi_nguoi_tich`, nhãn nút = `bo_tich`; `chuLichSu` bỏ `{n}`/`{toi_da}`; chữ vi/en theo bảng spec, xoá `bo_tich_con`, `xac_nhan_tich_cuoi`, `loi_het_luot`.
- [ ] `npx vitest run` toàn bộ + `npx tsc --noEmit` + `npx eslint .` → sạch. Commit Task 1–3 (một commit `feat(sold)`).

### Task 4: Trang Hướng dẫn — chữ và trang

**Files:** `src/messages/huong-dan.vi.ts`, `src/messages/huong-dan.en.ts`, `src/app/admin/huong-dan/page.tsx`; Test `tests/app/huong-dan*.test.ts` (nếu có ca đếm phần/bước)

- [ ] `phan.san_sang`; hai bước `san_sang` (4 `chu`), `lich_su_ban` (3 `chu`), mỗi bước có `mo_ta` và `meo`; 3 câu hỏi mới; câu `mo_ta` đầu trang nhắc Ready to ship. Bản EN cùng số phần tử.
- [ ] `cacPhan`: phần mới sau `chon_mau`: `{ anh: "22-san-sang", nd: h.san_sang }`, `{ anh: "23-lich-su-ban", nd: h.lich_su_ban }`.
- [ ] Test hướng dẫn (nếu có) cập nhật số phần/bước; `npx vitest run tests/app` + `tsc` → sạch. Commit `docs(huong-dan)`.

### Task 5: Script chụp — hai bước mới

**Files:** `scripts/chup-huong-dan.mts`

- [ ] Sau bước 21: mở `/admin/catalogue-sheet?xem=san-sang`; `page.route` GET `**/api/catalogue-sheet/san-sang/da-ban` trả 2 món đã bán (SKU lấy từ `tr[data-sku]` có ảnh ở đầu bảng: một "Minh Thư" `boTich: "khong"`, một `TEN_HIEN` `boTich: "duoc"`); phát `visibilitychange`; chờ hai nhãn; che Ổ chủ + Chi tiết; chụp `22-san-sang` với 4 mốc (link READY TO SHIP, nút Sold món chưa bán, nhãn món Minh Thư, nút Bỏ tích).
- [ ] `page.route` GET `**/api/catalogue-sheet/san-sang/*` (không phải `da-ban`): `route.fetch()` → thay `ban` = trạng thái của `TEN_HIEN` + 3 dòng lịch sử giả, thay `mon.sku`/`oChu`/`chiTiet` minh hoạ; bấm dòng món của `TEN_HIEN`; chờ ảnh; chụp `23-lich-su-ban` với 3 mốc (nhãn/nút Sold trong ngăn, danh sách lịch sử, nút Bỏ tích).
- [ ] `npx tsc --noEmit` sạch. Commit `chore(huong-dan)`.
- [ ] **Hỏi QV** trước khi chạy `npm run huong-dan:anh` (ghi production: admin tạm + catalogue tạm, xoá trong `finally`). Chạy được: `npm run build`, `next start` cổng 3110 (PowerShell detached), chạy script tiền cảnh có hẹn giờ; giữ 22/23 + ảnh có khoá `diem.json` đổi, trả về ảnh chỉ đổi byte; soát bằng mắt trên trang Hướng dẫn cả vi/en. Commit ảnh.

### Task 6: Video (không vào repo)

- [ ] Worktree tạm từ HEAD ở scratchpad, robocopy `node_modules`, chép `.env.local`; thay `requireUser`/`getSessionUser` bằng người dùng giả theo cookie `quay_ai`; thay `ban.service.ts` bằng bản bộ nhớ (`globalThis`); tuyến ảnh chỉ đọc bộ đệm; che SKU/Ổ chủ/Chi tiết ở hàm đọc danh sách. `next dev -p 3101`.
- [ ] Lời đọc 6 cảnh (câu ngắn, số viết bằng chữ) + phụ đề EN; VieNeu Hải Đăng, atempo 0.92, loudnorm từng đoạn.
- [ ] Playwright quay từng cảnh (bấm giờ trước `newContext`), lớp phủ hộp xác nhận; ghép hình + tiếng + phụ đề in cứng (Segoe UI); xuất `.srt`.
- [ ] Tự kiểm: tờ khung hình, `max_volume` âm, độ dài khớp. Gửi QV MP4 + SRT. Xoá worktree tạm.

### Task 7: Kiểm cuối và hỏi đưa lên

- [ ] `npx vitest run`, `npx tsc --noEmit`, `npx eslint .`, `npm run build` — đọc đủ output.
- [ ] Soát (subagent sonnet) toàn nhánh so với spec.
- [ ] Chụp màn hình giao diện mới; báo QV; **hỏi trước khi push** main.
