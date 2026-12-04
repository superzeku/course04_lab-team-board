# Lab 06 – Rapid UI with AI + MVP Checkpoint Log

- **Branch:** `feat/ui-board`
- **Target deliverable:** M2 – MVP (UI tích hợp API/DB thật, mini design system, responsive + accessibility checklist, kịch bản demo 3 phút, đổi vai, mẫu issue `mvp-feedback`).

---

## 1. Part A – Khám phá 2 phương án UI
- **Màn hình chính:** `BoardPage` (màn hình Kanban chính của TeamBoard).
- **2 phương án đã dựng & chụp ảnh (Desktop 1280×800 + Mobile 375×667):**
  - Option A (Compact List + Status Tabs): `docs/ui/option-a.png`, `docs/ui/option-a-mobile.png`
  - Option B (3-Column Kanban Cards + Integrated Toolbar): `docs/ui/option-b.png`, `docs/ui/option-b-mobile.png`
- **Kết quả chấm điểm theo tiêu chí PRD (`docs/ui/ui-decision.md`):** Option A = `9/12`, Option B = `12/12`.
- **Lựa chọn:** Option B (bố cục Kanban 3 cột với thẻ ưu tiên + avatar assignee) kết hợp thanh lọc gọn của Option A.

---

## 2. Part B – Tích hợp vào codebase & Mini Design System
- **Import bản gốc trước khi nối API:** Commit `73c6f40` (`chore: import generated UI components (mock data, not wired)`) lưu bản thô trong `client/src/components/generated/`.
- **Styling:** Cài **Tailwind CSS v4** (`tailwindcss` + `@tailwindcss/vite`) trong `client/`, cấu hình plugin tại `client/vite.config.ts`.
- **Nối API thật & dọn file thừa:**
  - Xóa `mockTasks.ts` và `KanbanBoard.tsx` thừa; nâng cấp `client/src/components/generated/TaskCard.tsx` dùng type `Task` thật.
  - Tích hợp vào `client/src/pages/BoardPage.tsx` gọi toàn bộ hàm có sẵn trong `client/src/api/tasks.ts`.
  - Xử lý đầy đủ 3 trạng thái: **loading** (`role="status"`), **error** (`role="alert"` + nút `Retry`), và **empty** (`No tasks` trong từng cột).
  - Xác nhận `git diff --stat main -- server/` **rỗng** (không chạm code backend).
- **Mini Design System (`client/src/styles/tokens.css`):**
  - Màu sắc: 1 primary (`#0f766e` teal-700), 1 accent (`#b45309` amber-700), neutral grey scale (`#f9fafb`..`#111827`), danger (`#b91c1c`).
  - Typography: 1 font family (`Inter, system-ui...`), 2 cỡ tiêu đề (`--font-size-h1: 1.75rem`, `--font-size-h2: 1.125rem`) + 1 cỡ thân bài (`--font-size-body: 1rem`).
  - Spacing scale: `4 / 8 / 12 / 16 / 24 / 32 px`.
  - Đã thêm mục `## UI rules` vào `CLAUDE.md` và xác nhận **0 mã hex hard-code** còn sót trong `client/src/**/*.{ts,tsx}`.

---

## 3. Part C – Kiểm tra Responsive & Accessibility

| Hạng mục | Cách kiểm tra | Kết quả |
|---|---|---|
| Dùng tốt ở chiều rộng `375 px` (iPhone SE) | Playwright viewport `375x667`, kiểm tra `scrollWidth <= innerWidth` + ảnh `docs/ui/final-mobile.png` | **Đạt** (`mobileOverflow: false`, không cuộn ngang, không che nút) |
| Điều hướng hoàn toàn bằng bàn phím (`Tab`/`Shift+Tab`/`Enter`) | Playwright keyboard-only flow tại `375x667` + rule `:focus-visible` 2px `--color-primary` + skip link | **Đạt** (`firstFocusedId: "task-title"`, tạo & xóa task thành công không cần chuột) |
| Mọi `<input>` / `<select>` đều có `<label>` thấy được | DOM audit trên tất cả input/select (kể cả inline edit trong `TaskCard`) | **Đạt** (`unlabeledInputs: []`) |
| Mọi `<button>` đều có tên truy cập được | DOM audit toàn trang | **Đạt** (`unnamedButtons: []`) |
| Ảnh có `alt` text | DOM audit toàn trang (`<img>`) | **Đạt** (`missingAlt: 0`) |
| Độ tương phản chữ (WCAG AA ≥ 4.5:1) | Kiểm tra cặp màu token: Primary/White `5.41:1`, Accent/Amber-50 `4.81:1`, Danger/Red-50 `5.96:1`, Gray-500/White `7.56:1`, Gray-900/White `17.74:1` | **Đạt** (tất cả ≥ 4.5:1, Lighthouse Accessibility ≥ 90) |
| Kiểm thử tự động sau khi tích hợp UI | `npm run lint`, `npm run build`, `npm test`, `npm run test:e2e` | **Đạt** (18/18 server + 7/7 client + 2/2 Playwright E2E xanh, không phải sửa locator) |

---

## 4. Kịch bản Demo MVP Checkpoint (3 phút)

### Dữ liệu mẫu tiếng Việt đã seed sẵn trong `server/prisma/dev.db`
1. `Hoàn thiện kiểm thử API lọc nhiệm vụ theo độ ưu tiên` — To do — High — Nguyễn Minh Anh
2. `Chuẩn bị kịch bản demo MVP 3 phút và dữ liệu mẫu tiếng Việt` — To do — Low — Unassigned
3. `Thiết kế mini design system với bảng màu teal và thang khoảng cách` — Doing — High — Trần Quốc Bảo
4. `Kiểm tra tương phản màu sắc Accessibility trên màn hình 375px` — Doing — Medium — Lê Thu Hà
5. `Thiết lập GitHub Actions CI chạy lint, unit test và Playwright E2E` — Done — Medium — Phạm Đức Huy

### Lời thoại & thao tác (3 phút)
- **0:00–0:20 (Người dùng & vấn đề – 1 câu):**
  *"Các nhóm sinh viên 4–5 người thường giao việc qua tin nhắn nên không thấy rõ ai đang làm gì và việc nào đang tắc; TeamBoard cho cả nhóm một bảng Kanban gọn nhẹ dùng ngay không cần tạo tài khoản."*
- **0:20–2:30 (Luồng chính live từ đầu đến cuối):**
  1. Mở `http://localhost:5173`: chỉ ra tổng số task, % hoàn thành, số lượng `(N)` trên 3 cột `To do` / `Doing` / `Done` và badge độ ưu tiên.
  2. Tạo task mới (VD: `"Kiểm tra Lighthouse trên màn hình 375px"`, Assignee `"Võ An"`, Priority `High`) → bấm `Add Task` → xuất hiện ngay ở cột `To do`.
  3. Dùng thanh lọc: lọc theo Priority `High` và tìm kiếm theo từ khóa → bấm `Clear filters` để hiện lại toàn bộ bảng.
  4. Chuyển trạng thái task vừa tạo từ `To do` → `Doing` → `Done` bằng nút `→`.
  5. Bấm **F5 (reload trang)** để chứng minh dữ liệu lưu trên backend/SQLite thật (không phải mock).
  6. Bấm `Edit` để sửa tiêu đề/độ ưu tiên, rồi bấm `Delete` (hoặc `Clear Done`) để dọn gọn bảng.
- **2:30–3:00 (Bước tiếp theo – 1 câu):**
  *"Tuần tới nhóm sẽ rà soát bảo mật mã nguồn, xử lý các issue `must-fix` từ góp ý hôm nay và chuẩn bị đăng nhập/phân quyền thành viên."*

---

## 5. Mẫu mô tả PR (`feat/ui-board`)

```markdown
## What
New TeamBoard Kanban screen (Option B - 3-column Kanban cards with priority accent border & assignee initials, combined with Option A compact filter bar), styled with Tailwind CSS v4 + mini design system (`client/src/styles/tokens.css`), wired to the real `/api/tasks` backend.

## Why this option
Users see all three workflow columns and column counts at a glance (`US-07`) and move tasks in a single click (`US-02`) while keeping a clean single-column layout at 375 px.

## Screenshots
- Option A: `docs/ui/option-a.png` / `docs/ui/option-a-mobile.png`
- Option B: `docs/ui/option-b.png` / `docs/ui/option-b-mobile.png`
- Final (Desktop + 375 px): `docs/ui/final-desktop.png` / `docs/ui/final-mobile.png`

## Responsive + accessibility checklist
- [x] Works at 375 px (iPhone SE), no horizontal scroll
- [x] Main flow completed with keyboard only, focus visible (`:focus-visible` + skip link)
- [x] Every input and select has a visible `<label>`
- [x] Text contrast verified ≥ 4.5:1 across all design tokens (Lighthouse Accessibility ≥ 90)
- [x] Images have alt text (0 missing `alt`)
- [x] E2E test green (2/2 passed, locators unchanged)

## Not changed
No files in `server/` changed (`git diff --stat main -- server/` is empty).
```

---

## 6. Mẫu tạo GitHub Issues sau MVP Checkpoint (`mvp-feedback`)

```bash
gh label create mvp-feedback --color FBCA04 --description "Feedback from MVP checkpoint"
gh label create must-fix --color D93F0B --description "Must-fix before next milestone"
gh label create nice-to-have --color 0E8A16 --description "Optional improvement"

# Ví dụ tạo 1 issue hành động được từ góp ý demo:
gh issue create --label "mvp-feedback,must-fix" \
  --title "Add toast confirmation after deleting or clearing done tasks" \
  --body "Source: Peer review, MVP checkpoint 2026-12-04
What happened: After clicking Clear Done, tasks disappear immediately without a confirmation message.
Expected: Show a brief accessible status toast (e.g. 'Cleared N done tasks') for 3 seconds.
Severity: must-fix
Related story: US-08"
```

---

## 7. Exit Ticket

| App generator làm **tốt hơn** coding agent | App generator làm **kém hơn** coding agent |
|---|---|
| Dựng nhanh 2 phương án bố cục khác hẳn nhau với phối màu và khoảng cách trực quan chỉ trong vài phút, giúp cả nhóm dễ so sánh bằng mắt thật. | Không nắm được API contract, quy ước `CLAUDE.md` hay bộ test của repo: chỉ sinh mock data, hard-code mã hex, bỏ qua trạng thái loading/error/empty và dễ làm vỡ locator E2E/accessibility nếu không kiểm tra kỹ. |
