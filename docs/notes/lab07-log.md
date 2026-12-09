# Lab 07 – Secure AI Code Log & Exit Ticket

- **Branch:** `sec/scan-and-fix`
- **Coordinator:** Trần Quốc Bảo (Security & DevOps Lead, S6–S10)
- **Deliverables:**
  - Raw AI review notes: `docs/notes/ai-security-review.md`
  - Official Security Report (Triage + 5 Must-Checks + 5 Root-Cause Fixes + Prompt Injection + CI): `docs/security-report.md`
  - Automated security test suite: `server/src/__tests__/security.test.ts` (10 security tests; total test suite 35/35 Vitest + 2/2 Playwright E2E)
  - CI security automation: `.github/workflows/ci.yml` (`security` Semgrep job + `npm audit --audit-level=high`)
  - Agent security guardrails: `CLAUDE.md` (`## Security rules`)

---

## 1. Commit Breakdown on `sec/scan-and-fix`

1. `582ca70` – `docs: record Part A security review and Part B triage baseline`
2. `d4f83b1` – `sec: check task ownership before update and delete (F1)`
3. `f0a2a5b` – `sec: enforce strict zod schemas, query limits, and input sanitization (F2)`
4. `1aa805f` – `sec: add HTTP security headers, 16kb body limit, and safe error handling (F3)`
5. `e095099` – `sec: pin supply-chain versions and patch vulnerable dependencies (F4, F5)`
6. Final commit – `ci: add Semgrep security job, npm audit check, CLAUDE.md rules, and final report`

---

## 2. Exit Ticket – 1-Minute Presentation Script (Most Dangerous Finding)

- **0:00–0:15 (Lỗi là gì, ở đâu):**
  *"Phát hiện nguy hiểm nhất của nhóm là lỗ hổng **Broken Access Control (Mức High)** tại `server/src/routes/tasks.ts`: các endpoint `PUT /api/tasks/:id`, `DELETE /api/tasks/:id` và `DELETE /api/tasks/done` chỉ tìm task theo số `id` tự tăng mà không kiểm tra chủ sở hữu."*
- **0:15–0:35 (Kẻ tấn công làm được gì):**
  *"Bất kỳ người dùng hoặc script nào có kết nối tới API đều có thể chạy một vòng lặp `curl` đổi `id` từ `1..N` để sửa tiêu đề, đổi mức ưu tiên hoặc xóa sạch task của thành viên khác — thậm chí gọi một lệnh `DELETE /api/tasks/done` duy nhất để xóa toàn bộ công việc đã hoàn thành của cả nhóm."*
- **0:35–0:55 (Đã sửa thế nào):**
  *"Nhóm đã bổ sung trường `ownerId` vào model `Task` (Prisma migration), gắn `ownerId` ở phía server từ định danh người gọi (chặn gán giả mạo qua `req.body` bằng Zod `.strict()`), kiểm tra quyền sở hữu trên server trước mọi lệnh `PUT`/`DELETE` để trả về `403 Forbidden`, và viết bộ test tự động chứng minh User B bị chặn `403` trong khi dữ liệu của User A giữ nguyên."*
- **0:55–1:00 (Bài học rút ra):**
  *"AI sinh CRUD rất nhanh nhưng mặc định bỏ qua phân quyền theo chủ sở hữu; nhóm đã đưa quy tắc kiểm tra `ownerId` bắt buộc vào `CLAUDE.md` và bật Semgrep + `npm audit` chặn tự động trên GitHub Actions CI."*

---

## 3. Pull Request Description Template (`sec/scan-and-fix`)

```markdown
## What
Complete Lab 07 (Secure AI Code): full repository security scan (Semgrep SAST, `npm audit`, AI security review, 5 manual must-checks), unified triage report (`docs/security-report.md`), 5 root-cause security fixes (`F1`–`F5`) with TDD automated tests, CI security gates (`semgrep` + `npm audit`), and `## Security rules` in `CLAUDE.md`.

## How
- **F1 (`d4f83b1`):** Added `ownerId` to `Task` (`server/prisma/schema.prisma` + migration) and enforced server-side `403 Forbidden` ownership checks on `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`, and `DELETE /api/tasks/done`.
- **F2 (`f0a2a5b`):** Enabled `.strict()` on Zod task schemas, added static `statusSchema` error text (preventing raw input reflection), added `listTasksQuerySchema` + `take: 200` + control/BiDi char filtering on `GET /api/tasks`, and sanitized `tools/mcp-holidays` inputs/outputs.
- **F3 (`1aa805f`):** Disabled `x-powered-by`, added HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cross-Origin-Opener-Policy`, `CSP`), capped `express.json({ limit: '16kb' })`, classified `400`/`413`/`500` errors cleanly without stack/body leaks, and bound server to `127.0.0.1` by default.
- **F4 & F5 (`e095099`):** Pinned GitHub Actions to 40-char commit SHAs with `permissions: contents: read`, pinned `@playwright/mcp@0.0.86`, upgraded `zod` to `^4.6.7`, and added root `overrides` for `deepmerge-ts@^8.0.2` and `effect@^3.22.6`.
- **Part E:** Added `security` job (`semgrep scan --config auto --error`) and `npm audit --audit-level=high` to `.github/workflows/ci.yml`, and added `## Security rules` to `CLAUDE.md`.

## Acceptance criteria check (manual)
| AC | How I checked | Result |
|----|---------------|--------|
| AC1 | `docs/security-report.md` has unified triage table, justified false positives, 5 must-checks, and 5 before->after root-cause fixes | PASS |
| AC2 | `semgrep scan --config auto --error` -> 0 findings (no `nosemgrep`); `npm audit --audit-level=high` -> 0 vulnerabilities | PASS |
| AC3 | `npm run lint`, `npm run build`, `npm test` (35/35), `npm run test:e2e` (2/2), `node tools/mcp-holidays/test-mcp.mjs` | PASS |

## AI usage
- Plan made in plan mode and saved in `docs/notes/lab07-log.md`
- Changes reviewed step-by-step with `git diff` (verified zero `nosemgrep` / `eslint-disable` / `.skip`)
- Rejected / modified from agent output: Verified and filtered out false-positive SQLi/XSS/CORS/500-stack-leak claims during triage; migrated `taskSchema.ts` cleanly to native Zod v4 `{ error }` syntax after upgrading `zod` to `^4.6.7`.

## Screenshots
Backend, CI, and documentation security hardening (UI layout unchanged).
```
