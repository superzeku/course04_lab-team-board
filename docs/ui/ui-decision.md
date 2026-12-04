# Part A – UI Exploration & Decision (`BoardPage`)

## 1. Key Screen
**TeamBoard Main Board (`BoardPage`)** — màn hình duy nhất và được sử dụng thường xuyên nhất, nơi thành viên nhóm xem toàn bộ công việc theo trạng thái, tạo task mới, gán người phụ trách & độ ưu tiên, lọc/tìm kiếm, và di chuyển task giữa 3 cột `To do` / `Doing` / `Done`.

## 2. Design Prompt (dựa theo `docs/PRD.md`)

### Prompt gốc
```text
Design the "TeamBoard" screen for TeamBoard, a lightweight Kanban task board web app for small 4–5 person university project teams.
Users need to: view tasks across To do / Doing / Done columns with task counts, create a new task with title/assignee/priority, filter by title/assignee/priority, move tasks between columns (← / →), edit/delete tasks, and clear completed tasks.
Data shown: title (1–80 chars), status (todo/doing/done), priority badge (High/Medium/Low), assignee name (or "Unassigned").
Sample data (Vietnamese):
- "Hoàn thiện kiểm thử API lọc nhiệm vụ theo độ ưu tiên và người phụ trách" - To do - High - Nguyễn Minh Anh
- "Thiết kế mini design system với bảng màu teal và thang khoảng cách chuẩn" - Doing - High - Trần Quốc Bảo
- "Kiểm tra tương phản màu sắc Lighthouse Accessibility trên màn hình 375px" - Doing - Medium - Lê Thu Hà
- "Chuẩn bị kịch bản demo MVP 3 phút và dữ liệu mẫu tiếng Việt có dấu" - To do - Low - Unassigned
- "Thiết lập GitHub Actions CI chạy lint, unit test và Playwright E2E" - Done - Medium - Phạm Đức Huy
Style: clean, friendly, mobile-first, generous white space, one primary colour (teal #0f766e) and one accent colour (amber #f59e0b).
Use React + TypeScript + Tailwind. Components only, no backend, mock data in a separate file.
```

### Biến thể bố cục
- **Option A – Compact List + Status Tabs:**
  `Layout: a compact list, one task per row, status filter tabs on top, filters inline, "Add Task" as a primary button.`
  - Desktop: [option-a.png](option-a.png) | Mobile (375px): [option-a-mobile.png](option-a-mobile.png)
- **Option B – 3-Column Kanban Cards + Integrated Toolbar:**
  `Layout: a responsive 3-column Kanban board (To do, Doing, Done) with column counters and Clear Done in the Done header, inline create form and filter bar on top, each card with priority accent border, priority badge, assignee initials avatar, and ← / → / Edit / Delete actions.`
  - Desktop: [option-b.png](option-b.png) | Mobile (375px): [option-b-mobile.png](option-b-mobile.png)

## 3. Voting Matrix (Chấm điểm theo tiêu chí PRD, thang 1–3)

| Tiêu chí (lấy từ `docs/PRD.md`) | Option A (Compact List) | Option B (3-Column Kanban Cards) | Ghi chú |
|---|---:|---:|---|
| Người dùng chính hoàn thành luồng chính (tạo → chuyển cột → xóa) với ít thao tác nhất (`US-01`, `US-02`) | 2 | **3** | Option B nhìn thấy ngay cả 3 cột và bấm `→` chuyển cột trực tiếp không cần đổi tab |
| Thông tin quan trọng nhất (trạng thái, số lượng mỗi cột, độ ưu tiên, assignee) nhìn thấy ngay (`US-05`, `US-07`, `US-09`) | 2 | **3** | Option B hiển thị rõ số lượng `(N)` từng cột để phát hiện bottleneck ở `Doing` ngay lập tức |
| Dùng tốt trên điện thoại 375 px | **3** | **3** | Cả hai đều xếp dọc 1 cột trên 375 px, không cuộn ngang |
| Dễ ghép vào code hiện có (ít component lạ, giữ nguyên locator E2E & unit test) | 2 | **3** | Option B khớp trực tiếp cấu trúc Kanban trong PRD và E2E (`section.column`, `article.card`, `.priority-badge`) |
| **Tổng điểm** | **9 / 12** | **12 / 12** | |

## 4. Quyết định chọn (1 câu cho mô tả PR)
> **Chọn Option B (3-column Kanban cards) kết hợp thanh lọc gọn của Option A**, vì người dùng nhìn thấy ngay trạng thái & số lượng công việc ở cả 3 cột (`US-07`) và di chuyển task bằng 1 lần bấm (`US-02`) mà vẫn hiển thị gọn trên màn hình 375 px.
