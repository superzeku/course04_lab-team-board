# AI Security Review – Raw Output (Lab 07 Part A)

- **Branch:** `sec/scan-and-fix` (base `main` @ `a0427b6`)
- **Prompt used (from `Lab07_Secure_AI_Code.md`):**
  > Do a security review of this repository. Focus on: injection (SQL/NoSQL/command), broken access control (can user A change user B's data?), authentication and password storage, XSS, secrets in code or git history, CORS, missing input validation, verbose error messages. For each finding give: file:line, severity, how an attacker would exploit it, and a fix. Do not change any code yet.

---

## Raw Findings Summary

| ID | Severity | Focus Area | Location (`file:line`) | Title |
|----|----------|------------|------------------------|-------|
| **SEC-01** | **High** | Authentication & Password Storage | `server/src/app.ts:12`, `server/prisma/schema.prisma:10-18` | Complete absence of authentication across all API endpoints (no `User` / password model in v1) |
| **SEC-02** | **High** | Broken Access Control | `server/src/routes/tasks.ts:94-145`, `server/prisma/schema.prisma:10-18` | Any caller can modify or delete another user's tasks (`PUT`/`DELETE /api/tasks/:id`) or wipe all `done` tasks (`DELETE /api/tasks/done`) |
| **SEC-03** | **Medium** | Missing Input Validation / DoS | `server/src/app.ts:6`, `server/src/routes/tasks.ts:28-61` | Unvalidated/unbounded `q` and `assignee` query params, full-table load into Node memory, and default 100 KB JSON body limit |
| **SEC-04** | **Medium** | Network Binding & CORS | `server/src/index.ts:6`, `server/src/app.ts:4-13` | Server binds to all interfaces (`0.0.0.0`/`::`) by default instead of loopback `127.0.0.1` |
| **SEC-05** | **Medium** | HTTP Security Headers | `server/src/app.ts:4`, `client/index.html:3-7` | `X-Powered-By: Express` exposed and missing defensive HTTP headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy`) |
| **SEC-06** | **Medium** | Vulnerable Dependencies | `server/package.json:16,22`, `tools/mcp-holidays/package.json:13` | `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5`, High) in runtime dependencies; `prisma` CLI transitive devDependencies (`deepmerge-ts < 8.0.0`, `effect <= 3.22.0`) |
| **SEC-07** | **Medium** | Supply-Chain Execution | `.github/workflows/ci.yml:15,18`, `.mcp.json:5` | Mutable GitHub Action tags (`@v4`), missing `permissions: contents: read`, and unpinned `@playwright/mcp@latest` |
| **SEC-08** | **Low** | Verbose Validation Errors | `server/src/schemas/taskSchema.ts:22,35`, `tools/mcp-holidays/holidays-mcp-server.mjs:15,37,58` | Default Zod `status` enum error and MCP error messages reflect raw unvalidated user input |
| **SEC-09** | **Low** | Error Classification & Logging | `server/src/app.ts:14-17` | Malformed JSON (`400`) and oversized payloads (`413`) misclassified as HTTP `500` and logged unredacted via `console.error(err)` |
| **SEC-10** | **Low** | Input Hygiene | `server/src/schemas/taskSchema.ts:16-41`, `tools/mcp-holidays/holidays-mcp-server.mjs:159-167` | Non-strict Zod object schemas, control/BiDi characters allowed in strings, and uncapped external holiday strings |
| **SEC-11** | **Info** | Git & Scan Artifact Hygiene | `.gitignore:1-12` | Raw scan files (`semgrep.txt`, `npm-audit.json`) could be staged if not ignored in `.gitignore` |

---

## Verified Non-Issues / False-Positive Checks

1. **SQL Injection in `GET /api/tasks` (`server/src/routes/tasks.ts:49-60`):** **Not vulnerable** — All queries use parameterized Prisma Client methods (`findMany`, `findUnique`, `create`, `update`, `delete`, `deleteMany`); zero `$queryRawUnsafe` or raw SQL string concatenation exists.
2. **Stored / Reflected XSS in React UI (`client/src/components/generated/TaskCard.tsx:149,168`, `client/src/pages/BoardPage.tsx:384,469`):** **Not vulnerable** — All task titles, assignees, and error alerts render via React 19 JSX text expressions (`{...}`), with zero uses of `dangerouslySetInnerHTML`, `innerHTML`, or user-controlled `href`.
3. **Wildcard CORS (`server/src/app.ts:4`):** **Not vulnerable** — `cors({ origin: '*' })` is not enabled; browsers enforce Same-Origin Policy by default, and local development uses Vite's `/api` proxy (`client/vite.config.ts:9-11`).
4. **HTTP 500 Stack Trace Leak to Browser (`server/src/app.ts:16`):** **Not vulnerable on the HTTP response wire** — Custom error handler returns static `{ "error": "Internal server error" }`, never `err.stack` or Prisma internals.
5. **SSRF / Path Traversal in Holidays MCP (`tools/mcp-holidays/holidays-mcp-server.mjs:66`):** **Not vulnerable** — `NAGER_BASE_URL` is a constant (`https://date.nager.at/api/v3`), `countryCode` matches `/^[A-Z]{2}$/`, and `year` is an integer in `[2000, 2100]`.
6. **Secrets in Code or Git History (`git log -p`):** **Clean** — Zero `.env` files, API keys, passwords, or JWT secrets across all 35 commits.
