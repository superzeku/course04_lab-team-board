# Role Rotation Handover (Session 6 → Session 7–10)

Mỗi thành viên giữ vai trò cũ (Session 1–5) bàn giao 3–5 dòng cho người tiếp nhận vai trò mới (Session 6–10).

## 1. Product / Spec Owner (`Nguyễn Minh Anh` → `Võ An`)
- **Tài liệu chính:** `docs/PRD.md`, các progress notes tại `docs/notes/us-*.md`, và quyết định UI tại `docs/ui/ui-decision.md`.
- **Việc đang dở:** Sau buổi demo MVP Checkpoint, tạo GitHub label `mvp-feedback` và chuyển toàn bộ góp ý thành issue hành động được (gắn mức độ `must-fix` / `nice-to-have`).
- **Ưu tiên tuần tới (Session 7):** Lập spec cho các issue `must-fix` từ MVP và chuẩn bị yêu cầu bảo mật / phân quyền cho Sprint sau.

## 2. Tech Lead (`Trần Quốc Bảo` → `Lê Thu Hà`)
- **Kiến trúc hiện tại:** Monorepo npm workspaces (`client/` React 19 + Vite 6 + Tailwind v4, `server/` Express 5 + Prisma 6 + SQLite + Zod).
- **Lệnh hay dùng:** `$env:DATABASE_URL="file:./dev.db"; $env:PORT="3000"; npm run dev`, `npm run lint`, `npm run build`.
- **Quy ước quan trọng:** Mọi màu sắc/khoảng cách ở frontend chỉ dùng token trong `client/src/styles/tokens.css` (không hex code trong `.tsx`); backend giữ nguyên contract `/api/tasks`.

## 3. QA / Test Lead (`Lê Thu Hà` → `Nguyễn Minh Anh`)
- **Bộ test hiện có:** 18 server API tests + 7 client unit tests (`$env:DATABASE_URL="file:./test.db"; npm test`) và 2 Playwright E2E tests (`$env:DATABASE_URL="file:./dev.db"; $env:PORT="3000"; npm run test:e2e`).
- **Automation:** Có sẵn slash command `/test-and-fix` (`.claude/commands/test-and-fix.md`) chỉ sửa source code, không chạm file test.
- **Việc cần lưu ý:** Khi UI thay đổi, ưu tiên sửa label/accessible name trên UI thay vì đổi locator sang CSS selector; luôn chạy E2E trước khi merge PR.

## 4. Security & DevOps Lead (`Phạm Đức Huy` → `Trần Quốc Bảo`)
- **CI/CD:** `.github/workflows/ci.yml` tự động chạy `lint`, `build`, `test`, `test:e2e` trên mọi PR vào `main`.
- **MCP & công cụ:** `.mcp.json` cấu hình Playwright MCP và custom MCP server `tools/mcp-holidays/` (test bằng `node tools/mcp-holidays/test-mcp.mjs`).
- **Việc tuần tới (Session 7):** Rà soát bảo mật repo, kiểm tra dependency audit (`npm audit`), đảm bảo tuyệt đối không commit `.env` hay secret.

## 5. Reviewer (`Võ An` → `Phạm Đức Huy`)
- **Checklist review:** Đối chiếu `git diff main...HEAD` với `docs/PRD.md`, `CLAUDE.md` (bao gồm mục `## UI rules` mới), và `.github/pull_request_template.md`.
- **Subagent hỗ trợ:** `.claude/agents/code-reviewer.md` (read-only, xuất danh sách `[HIGH|MED|LOW]` và `Ready for PR: yes/no`).
- **Lưu ý:** Kiểm tra kỹ `git diff --stat main -- server/` đối với các PR thuần UI để tránh sửa ngoài phạm vi.
