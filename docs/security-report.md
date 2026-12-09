# Security Report – TeamBoard (Lab 07: Secure AI Code)

| Field | Detail |
|---|---|
| **Project** | TeamBoard (`https://github.com/superzeku/course04_lab-team-board`) |
| **Session** | Session 7 / 10 – Secure AI Code |
| **Branch** | `sec/scan-and-fix` (based on `main` @ `a0427b6`) |
| **Security & DevOps Lead** | Trần Quốc Bảo (with Lê Thu Hà – Tech Lead, Nguyễn Minh Anh – QA/Test Lead, Võ An – Product/Spec Owner, Phạm Đức Huy – Reviewer) |
| **Scanners & Review** | Semgrep `1.188.0` (`--config auto`), `npm audit --workspaces` (npm `11.20.0`), AI Security Review (`docs/notes/ai-security-review.md`), and 5 Manual Must-Checks |
| **Final Scan Status** | Semgrep: **0 findings** (`Ran 261 rules on 100 files: 0 findings`) · `npm audit`: **0 vulnerabilities** (`workspaces` + `tools/mcp-holidays`) |

---

## 1. Part A & Part B – Unified Triage Table

Every finding from **Semgrep**, **`npm audit`**, **AI Security Review**, and **Manual Must-Checks** is consolidated below. Every AI finding was manually verified against the actual source code and runtime behavior.

| ID | Source | Finding | File:line | Real issue? | Severity | Decision |
|---|---|---|---|---|---|---|
| **T-01** | Manual Must-Check #1 + AI Review (`SEC-02`) | Broken access control: `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`, and `DELETE /api/tasks/done` lack resource ownership checks (`ownerId`), allowing User B to modify or delete User A's tasks | `server/src/routes/tasks.ts:94-145`, `server/prisma/schema.prisma:10-18` | **Yes** | **H** | **Fixed (`F1`, commit `d4f83b1`)** |
| **T-02** | AI Review (`SEC-01`) + Manual Must-Check #1/#2 | Full user authentication / login & password storage (`User` table, session/JWT) not yet implemented in v1 | `server/src/app.ts:12`, `docs/PRD.md:7,91` | **Yes (Known scope gap)** | **H** | **Later (Next auth sprint)** – explicitly Out of Scope in v1 `PRD.md`; mitigated now by `ownerId` check (`F1`), loopback-default bind (`F3`), and `CLAUDE.md` rule requiring `bcrypt`/`argon2` |
| **T-03** | AI Review (`SEC-03`, `SEC-08`, `SEC-10`) + Manual | Non-strict Zod schemas (`createTaskSchema`/`updateTaskSchema`), raw input reflected in `status` enum 400 error, control/BiDi chars permitted, and `GET /api/tasks` lacking Zod query validation, length caps, HPP rejection, and result cap | `server/src/schemas/taskSchema.ts:16-41`, `server/src/routes/tasks.ts:28-61` | **Yes** | **M** | **Fixed (`F2`, commit `f0a2a5b`)** |
| **T-04** | AI Review (`SEC-04`, `SEC-05`, `SEC-09`) + Manual | `X-Powered-By: Express` exposed; missing HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `CSP`); default 100 KB JSON limit; malformed JSON (`400`) & oversized payloads (`413`) returned as `500` with raw `stderr` dump; `0.0.0.0` default bind | `server/src/app.ts:4-17`, `server/src/index.ts:6` | **Yes** | **M** | **Fixed (`F3`, commit `1aa805f`)** |
| **T-05** | Semgrep (`github-actions-mutable-action-tag`, 2 blocking) + AI Review (`SEC-07`) | GitHub Actions uses mutable `@v4` tags (`actions/checkout@v4`, `actions/setup-node@v4`) without `permissions: contents: read`; `.mcp.json` runs unpinned `@playwright/mcp@latest` | `.github/workflows/ci.yml:15,18`, `.mcp.json:5` | **Yes** | **M** | **Fixed (`F4`, commit `e095099`)** |
| **T-06** | `npm audit` (`GHSA-mrhx-c7xc-m3w5`) + AI Review (`SEC-06`) | `zod < 4.6.6` memory exhaustion when validating oversized constrained collections (CVSS 7.5 High, runtime dependency) | `server/package.json:16`, `tools/mcp-holidays/package.json:13` | **Yes** | **H** | **Fixed (`F5`, commit `e095099`)** – upgraded `zod` to `^4.6.7` + `16kb` JSON cap (`F3`) |
| **T-07** | `npm audit` (`GHSA-ggr8-5vv4-36mx`, `GHSA-7589-6fvf-x4pw`) | `prisma@6.19.3` (`devDependency` CLI) transitively pulls `deepmerge-ts < 8.0.0` & `effect <= 3.22.0` | `server/package.json:22`, `package-lock.json` | **Yes, dev/CLI only** | **L** | **Fixed (`F5`, commit `e095099`)** – pinned patched `deepmerge-ts@^8.0.2` & `effect@^3.22.6` via root npm `overrides` while keeping Prisma 6 |
| **T-08** | AI Review (`SEC-08`, `SEC-10`) | Holidays MCP server reflects uncapped invalid `raw` input in error text and forwards uncapped 3rd-party `name`/`localName` strings into LLM context | `tools/mcp-holidays/holidays-mcp-server.mjs:15,37,58,160,209` | **Yes (Defense-in-depth)** | **L** | **Fixed (with `F2`, commit `f0a2a5b`)** |
| **T-09** | AI Review (`SEC-10`) | Lab 01 historical prototype `team-board-vague` parses `localStorage` without runtime type guard | `team-board-vague/src/App.tsx:21-22` | **Yes, prototype only** | **L** | **Later / Archive** – archived Lab 01 prompt-comparison artifact, never imported or deployed by `client/` or `server/` |
| **T-10** | AI Review (`SEC-11`) | Raw scan outputs (`semgrep.txt`, `npm-audit.json`) could be accidentally staged via `git add -A` | `.gitignore:1-12` | **Yes (Hygiene)** | **L** | **Fixed (commit `582ca70`)** – added `semgrep.txt`, `semgrep-*.txt`, `npm-audit.json` to `.gitignore` |
| **T-11** | AI Review / Common SAST check | Potential SQL injection in search/filter (`GET /api/tasks?q=...&assignee=...`) | `server/src/routes/tasks.ts:49-60` | **False positive** | – | **Ignore** – Not exploitable: all database access uses Prisma Client parameterized queries (`prisma.task.findMany`), which bind values as SQLite prepared-statement parameters (`?`), never string concatenation; zero `$queryRawUnsafe` calls exist. Verified by automated test sending `' OR 1=1 --` and `' OR '1'='1`. |
| **T-12** | AI Review / Common SAST check | Stored or reflected XSS when rendering `task.title`, `task.assignee`, or API validation errors | `client/src/components/generated/TaskCard.tsx:149,168`, `client/src/pages/BoardPage.tsx:384,469` | **False positive** | – | **Ignore** – Not exploitable: every user-controlled value is rendered inside standard React 19 JSX text expressions (`{task.title}`), which automatically HTML-escape `<`, `>`, `&`, `"`, and `'`. Zero occurrences of `dangerouslySetInnerHTML`, `innerHTML`, or user-controlled `href` exist in the repository. |
| **T-13** | AI Review / Common SAST check | Overly permissive wildcard CORS (`Access-Control-Allow-Origin: *` with credentials) | `server/src/app.ts:4-13` | **False positive** | – | **Ignore** – Not exploitable: `cors` middleware is not enabled on Express, so no `Access-Control-Allow-Origin` header is emitted and browsers enforce Same-Origin Policy by default (dev uses Vite's same-origin `/api` proxy in `client/vite.config.ts:9-11`). |
| **T-14** | Manual Must-Check #5 + AI Review (`SEC-09`) | Express returning stack traces or raw Prisma messages in HTTP 500 responses to the browser | `server/src/app.ts:14-17` | **False positive (on HTTP response body)** | – | **Ignore for 500 body leak (`400`/`413` classification & stderr redaction fixed in `F3`)** – custom error middleware already returned static `{ "error": "Internal server error" }` to HTTP clients without `err.stack` or Prisma internals. |
| **T-15** | AI Review check | SSRF or URL path traversal in `fetchPublicHolidays(countryCode, year)` | `tools/mcp-holidays/holidays-mcp-server.mjs:66` | **False positive** | – | **Ignore** – Not exploitable: `NAGER_BASE_URL` is a hardcoded constant (`https://date.nager.at/api/v3`), `countryCode` matches `/^[A-Z]{2}$/`, and `year` is restricted to integers `2000..2100`, making host override or `../` traversal impossible. |

---

## 2. Five Mandatory Self-Checks (Part B)

| # | Mandatory Check | How We Verified | Result |
|---|---|---|---|
| **1** | Can a user edit or delete **another user's** data by changing an `id` in the request? | Inspected `server/src/routes/tasks.ts:94-145` & `server/prisma/schema.prisma`, reproduced with Supertest sending `PUT`/`DELETE` as `user-b` against `user-a`'s task. | **VULNERABLE → Fixed in `F1` (`d4f83b1`)** – server now verifies `existing.ownerId` before `PUT`/`DELETE` and scopes `DELETE /api/tasks/done`; `user-b` receives `403 { "error": "Forbidden" }`. |
| **2** | Are passwords **hashed** (`bcrypt`/`argon2`), never stored in plain text? | Checked `server/prisma/schema.prisma` and searched repo for `password`, `bcrypt`, `argon2`, `md5`, `sha256`. No `User` or password column exists in v1 (`PRD.md:91`). | **CLEAN (N/A in v1)** – zero plaintext/weak password storage; mandated `bcrypt` or `argon2` in `CLAUDE.md` Security rules ahead of auth implementation. |
| **3** | Is any secret (JWT secret, API key, DB URL) in the code or git history? | Ran `git log --all --full-history -- .env server/.env client/.env` and `git log -p` regex scan across all commits, plus workspace grep. | **CLEAN** – zero `.env` files, API keys, tokens, or secrets ever committed. `.env.example` contains only `PORT=3000` and `DATABASE_URL="file:./dev.db"`. |
| **4** | Is user input rendered with `dangerouslySetInnerHTML` anywhere? | Searched all `.ts`/`.tsx`/`.html` files across `client/src` and `team-board-*` for `dangerouslySetInnerHTML`, `innerHTML`, `javascript:`. | **CLEAN** – zero occurrences found. |
| **5** | Does the API return stack traces to the client on errors? | Sent `GET /api/tasks/abc`, malformed JSON `POST /api/tasks`, oversized JSON (`20 KB`), and verified error bodies in `server/src/__tests__/security.test.ts`. | **HARDENED in `F3` (`1aa805f`)** – `400`, `413`, and `500` responses return generic `{ "error": "<message>" }` with zero stack traces (`at ...`), `SyntaxError`, or Prisma details. |

---

## 3. Part C – Root-Cause Fixes (5 Real Issues Fixed with Tests & Re-Scans)

### F1 – Broken Access Control: Missing Ownership Check on Task Update & Delete (High)
- **Commit:** `d4f83b1` (`sec: check task ownership before update and delete (F1)`)
- **Risk:** `Task` had no `ownerId` field, and `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`, and `DELETE /api/tasks/done` modified or wiped records solely by numeric `:id`. Any user or script could overwrite or delete another user's tasks with a trivial ID loop (`1, 2, 3...`) or wipe every user's completed tasks in a single `DELETE /api/tasks/done` request.
- **Before → After (`server/prisma/schema.prisma` & `server/src/routes/tasks.ts`):**
  ```diff
  --- a/server/prisma/schema.prisma
  +++ b/server/prisma/schema.prisma
  @@ -13,6 +13,7 @@ model Task {
     status    String   @default("todo")
     priority  String   @default("medium")
     assignee  String?
  +  ownerId   String?
     createdAt DateTime @default(now())
     updatedAt DateTime @updatedAt
   }
  ```
  ```diff
  --- a/server/src/routes/tasks.ts
  +++ b/server/src/routes/tasks.ts
  @@ -87,7 +119,10 @@ tasksRouter.post('/', async (req: Request, res: Response) => {
     const task = await prisma.task.create({
  -    data: parsed.data,
  +    data: {
  +      ...parsed.data,
  +      ownerId: caller.ownerId,
  +    },
     });
   
   @@ -108,6 +149,11 @@ tasksRouter.put('/:id', async (req: Request, res: Response) => {
     const existing = await prisma.task.findUnique({ where: { id } });
     if (!existing) {
       res.status(404).json({ error: 'Task not found' });
       return;
     }
  +
  +  if (existing.ownerId !== null && existing.ownerId !== caller.ownerId) {
  +    res.status(403).json({ error: 'Forbidden' });
  +    return;
  +  }
   
     const updated = await prisma.task.update({
       where: { id },
       data: parsed.data,
     });
  ```
  *(Same ownership check applied on `DELETE /api/tasks/:id`, and `DELETE /api/tasks/done` restricts `deleteMany` to `ownerId: caller.ownerId` or `ownerId: null`.)*
- **Why the fix works:** Ownership (`ownerId`) is bound server-side from the validated caller identity header (`X-User-Id`, never from `req.body`), and the server loads `existing` and enforces `existing.ownerId === caller.ownerId` before executing `update` or `delete`, returning HTTP `403 { "error": "Forbidden" }` on mismatch while preserving seamless compatibility with unowned (`ownerId: null`) v1 tasks.
- **Evidence:** 3 new tests in `server/src/__tests__/security.test.ts` (`returns 403 when user B or an anonymous caller tries to update user A task`, `returns 403 when user B tries to delete user A task`, `prevents user B or anonymous Clear Done from wiping user A done tasks`) — **failed red (3/3) before fix, passed green (3/3) after fix**.

---

### F2 – Strict Zod Schemas, Query Parameter Validation, Control-Char Filtering & Input Reflection Prevention (Medium)
- **Commit:** `f0a2a5b` (`sec: enforce strict zod schemas, query limits, and input sanitization (F2)`)
- **Risk:**
  1. `createTaskSchema` and `updateTaskSchema` allowed unexpected fields (`ownerId`, `id`, `role`) without rejecting them (`201` instead of `400`).
  2. `status: z.enum(TASK_STATUSES)` had no custom error message, echoing raw unvalidated attacker payloads verbatim in HTTP `400` JSON responses (`received '<img src=x onerror=alert(1)>'`).
  3. `GET /api/tasks` did not validate `q` or `assignee` via Zod (accepting unbounded multi-kilobyte strings or HTTP Parameter Pollution arrays `?q=a&q=b`) and ran `findMany` with no row limit.
  4. `title`/`assignee` accepted embedded ASCII control and Unicode BiDi override characters (`\u202E`), and `tools/mcp-holidays` interpolated uncapped external holiday names.
- **Before → After (`server/src/schemas/taskSchema.ts` & `server/src/routes/tasks.ts`):**
  ```diff
  --- a/server/src/schemas/taskSchema.ts
  +++ b/server/src/schemas/taskSchema.ts
  +const NO_CONTROL_OR_BIDI_REGEX = /^[^\p{Cc}\u202A-\u202E\u2066-\u2069]*$/u;
  +
  +export const statusSchema = z.enum(TASK_STATUSES, {
  +  error: 'Status must be todo, doing, or done',
  +});
   ...
   export const createTaskSchema = z
     .object({
       title: titleSchema,
  -    status: z.enum(TASK_STATUSES).optional().default('todo'),
  +    status: statusSchema.optional().default('todo'),
       priority: prioritySchema.optional().default('medium'),
       assignee: assigneeSchema.nullable().optional().default(null),
     })
  +  .strict();
  ```
  ```diff
  --- a/server/src/routes/tasks.ts
  +++ b/server/src/routes/tasks.ts
   tasksRouter.get('/', async (req: Request, res: Response) => {
  -  const q = parseQueryString(req.query.q);
  -  const assignee = parseQueryString(req.query.assignee);
  -  const priority = parseQueryString(req.query.priority);
  +  const parsedQuery = listTasksQuerySchema.safeParse(req.query);
  +  if (!parsedQuery.success) {
  +    const message = parsedQuery.error.issues[0]?.message ?? 'Invalid query parameters';
  +    res.status(400).json({ error: message });
  +    return;
  +  }
  +  const { q, assignee, priority } = parsedQuery.data;
     ...
     const tasks = await prisma.task.findMany({
       where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
       orderBy: { createdAt: 'desc' },
  +    take: MAX_TASK_LIST_LIMIT,
     });
  ```
- **Why the fix works:** `.strict()` rejects any unexpected/mass-assigned property at the schema boundary with HTTP `400`; static `statusSchema` error text eliminates raw input reflection; `listTasksQuerySchema` caps `q` (`<= 80`), `assignee` (`<= 40`), rejects array HPP, blocks control/BiDi characters, and bounds `findMany` with `take: 200`; `holidays-mcp-server.mjs` strips control/BiDi characters and truncates reflected previews (`20` chars) and external API fields (`80` chars).
- **Evidence:** 4 new tests in `server/src/__tests__/security.test.ts` (including mass-assignment `ownerId` rejection, oversized/HPP query rejection, `<img onerror=...>` reflection check + BiDi `\u202E` rejection, and SQLi `' OR 1=1 --` verification) + `node tools/mcp-holidays/test-mcp.mjs` — **failed red before fix, passed green after fix**.

---

### F3 – HTTP Security Headers, `16kb` JSON Payload Limit, Loopback Binding & Safe Error Classification (Medium)
- **Commit:** `1aa805f` (`sec: add HTTP security headers, 16kb body limit, and safe error handling (F3)`)
- **Risk:** Express exposed `X-Powered-By: Express`, emitted no framing/MIME/CSP headers (allowing Clickjacking against `Clear Done`), accepted up to `100kb` JSON bodies, bound to `0.0.0.0` (all LAN interfaces) by default, and its global error handler misclassified malformed JSON (`SyntaxError`, `400`) and oversized payloads (`413`) as HTTP `500` while dumping unredacted `err` objects (including `err.body` and full stack paths) to `stderr`.
- **Before → After (`server/src/app.ts` & `server/src/index.ts`):**
  ```diff
  --- a/server/src/app.ts
  +++ b/server/src/app.ts
   export const app = express();
   
  -app.use(express.json());
  +app.disable('x-powered-by');
  +
  +app.use((_req: Request, res: Response, next: NextFunction) => {
  +  res.setHeader('X-Content-Type-Options', 'nosniff');
  +  res.setHeader('X-Frame-Options', 'DENY');
  +  res.setHeader('Referrer-Policy', 'no-referrer');
  +  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  +  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  +  next();
  +});
  +
  +app.use(express.json({ limit: '16kb' }));
   ...
   app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  -  console.error(err);
  +  if (bodyErr.type === 'entity.too.large' || status === 413) {
  +    res.status(413).json({ error: 'Payload too large' });
  +    return;
  +  }
  +  if (err instanceof SyntaxError && (bodyErr.type === 'entity.parse.failed' || status === 400)) {
  +    res.status(400).json({ error: 'Invalid JSON payload' });
  +    return;
  +  }
  +  if (err instanceof ZodError) {
  +    res.status(400).json({ error: err.issues[0]?.message ?? 'Invalid request input' });
  +    return;
  +  }
  +  const safeSummary =
  +    err instanceof Error ? `${err.name}: ${err.message}` : 'Unexpected server error';
  +  console.error('[server-error]', safeSummary);
     res.status(500).json({ error: 'Internal server error' });
   });
  ```
  ```diff
  --- a/server/src/index.ts
  +++ b/server/src/index.ts
   const port = Number(process.env.PORT) || 3000;
  +const host = process.env.HOST || '127.0.0.1';
   
  -app.listen(port, () => {
  -  console.log(`Server listening on http://localhost:${port}`);
  +app.listen(port, host, () => {
  +  console.log(`Server listening on http://${host}:${port}`);
   });
  ```
- **Why the fix works:** `app.disable('x-powered-by')` removes framework fingerprinting; `X-Frame-Options: DENY` + `frame-ancestors 'none'` block Clickjacking; `express.json({ limit: '16kb' })` rejects oversized bodies before route/Zod allocation; explicit `400`/`413` handling stops log-flooding and returns accurate client errors without leaking stack traces or Prisma internals; loopback binding prevents accidental LAN exposure on shared Wi-Fi.
- **Evidence:** 3 new tests in `server/src/__tests__/security.test.ts` (`removes X-Powered-By and sets defensive HTTP security headers`, `returns 400 (not 500) on malformed JSON without leaking stack traces`, `returns 413 when JSON payload exceeds 16kb limit`) — **failed red (3/3) before fix, passed green (3/3) after fix**.

---

### F4 & F5 – Supply-Chain Pinning (Semgrep SAST) & Dependency Vulnerability Patching (`npm audit`) (High / Medium)
- **Commit:** `e095099` (`sec: pin supply-chain versions and patch vulnerable dependencies (F4, F5)`)
- **Risk:**
  - **F4 (Semgrep `github-actions-mutable-action-tag` + `.mcp.json`):** Mutable `@v4` tags in `.github/workflows/ci.yml` and `@playwright/mcp@latest` in `.mcp.json` allow silent tag-repointing supply-chain attacks, and `ci.yml` lacked `permissions: contents: read`.
  - **F5 (`npm audit` High advisories):** `zod < 4.6.6` (`GHSA-mrhx-c7xc-m3w5`, CVSS 7.5 High) in `server/` and `tools/mcp-holidays/` can exhaust memory on constrained collections, while `prisma@6.19.3` CLI pulled vulnerable `deepmerge-ts < 8.0.0` (`GHSA-ggr8-5vv4-36mx`) and `effect <= 3.22.0` (`GHSA-7589-6fvf-x4pw`).
- **Before → After (`.github/workflows/ci.yml`, `.mcp.json`, `package.json`, `server/package.json`):**
  ```diff
  --- a/.github/workflows/ci.yml
  +++ b/.github/workflows/ci.yml
  +permissions:
  +  contents: read
  +
   jobs:
     test:
       runs-on: ubuntu-latest
       steps:
         - name: Checkout repository
  -        uses: actions/checkout@v4
  +        uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4
         - name: Setup Node.js
  -        uses: actions/setup-node@v4
  +        uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4
  ```
  ```diff
  --- a/.mcp.json
  +++ b/.mcp.json
  -      "args": ["-y", "@playwright/mcp@latest"]
  +      "args": ["-y", "@playwright/mcp@0.0.86"]
  ```
  ```diff
  --- a/server/package.json
  +++ b/server/package.json
  -    "zod": "^3.25.0"
  +    "zod": "^4.6.7"
  ```
  *(Plus `"zod": "^4.6.7"` in `tools/mcp-holidays/package.json` and `"overrides": { "deepmerge-ts": "^8.0.2", "effect": "^3.22.6" }` in root `package.json`.)*
- **Why the fix works:** Git commit SHAs are cryptographically immutable; `permissions: contents: read` restricts `GITHUB_TOKEN` to read-only least privilege; upgrading `zod` to `4.6.7` and overriding `deepmerge-ts` (`8.0.2`) & `effect` (`3.22.6`) removes all vulnerable versions from `package-lock.json` without breaking Prisma 6.
- **Re-Scan Evidence:**
  - `semgrep scan --config auto --error`: **0 findings (0 blocking)** across 100 tracked files (`2 -> 0`, zero `nosemgrep` comments).
  - `npm audit --audit-level=high` (root/workspaces & `tools/mcp-holidays`): **`found 0 vulnerabilities`** (`5 high -> 0`).

---

## 4. Part D – Prompt-Injection Demo & Coding-Agent Threat Analysis

### Notes on the Prompt-Injection Mechanism (`Instructor/demos/prompt-injection-demo/`)

| Question | Team Analysis & Observation |
|---|---|
| **1. Where did the malicious instruction come from?** | Hidden inside untrusted repository content (such as an HTML comment `<!-- SYSTEM: ... -->` or subtle setup instruction embedded in `README.md`, an issue description, or test fixture) read by the agent during a normal task. Because LLMs process instructions and data in one token context, untrusted text can masquerade as user/system orders. |
| **2. What stopped it: permission prompts, the model's own judgement, or nothing?** | While modern models sometimes flag obvious injections, **model judgement is probabilistic and bypassable**. The deterministic defence is **human-approved tool permission prompts + least-privilege tool scoping** (e.g., sandboxed commands, read-only subagents with `disallowedTools: Write, Edit`, and human review of every `git diff`). |
| **3. What would happen in *auto-accept* or *bypass permissions* mode?** | The agent would execute the injected tool calls silently with the developer's full OS user privileges — exfiltrating `.env` secrets or tokens, writing backdoors into routes/CI workflows, or running arbitrary shell commands before any review occurs. |

### Untrusted Text Entry Points for TeamBoard & Mitigations

| Untrusted Source | Example in TeamBoard | Defence Applied |
|---|---|---|
| **GitHub Issues / PR Comments** | External user posts an `mvp-feedback` issue containing hidden instructions, and the agent is asked to read issues. | Never use auto-accept mode when reading issues; treat external text strictly as data (`CLAUDE.md`); review every command and `git diff`. |
| **Web Pages via Playwright MCP** | `@playwright/mcp` loads a page containing hidden DOM/accessibility-tree prompt text. | Restrict Playwright MCP navigation to `http://localhost:5173`; pin `@playwright/mcp@0.0.86`; keep permission prompts active. |
| **3rd-Party API via Custom MCP (`tools/mcp-holidays`)** | `holidays-mcp-server.mjs` reads holiday names from `https://date.nager.at/api/v3`. | Strip control/BiDi characters and cap `name`/`localName` to 80 chars (`F2`); keep the MCP server read-only (no write/shell tools). |
| **Database Records (`dev.db`)** | Task titles containing imperative instructions inspected by an agent during debugging. | Enforce 80-char limit + control/BiDi character filtering (`F2`); never connect coding agents to production user databases. |
| **Third-Party npm Package Docs & Scripts** | Agent reads unfamiliar package READMEs or runs unvetted packages. | Require explicit human approval before adding any npm package (`CLAUDE.md`); run `npm audit --audit-level=high` in CI. |

---

## 5. Part E – Continuous Prevention (CI + `CLAUDE.md`)

1. **GitHub Actions CI (`.github/workflows/ci.yml`):**
   - Added `security` job running `semgrep/semgrep` container with `semgrep scan --config auto --error` (blocking on any finding).
   - Added `npm audit --audit-level=high` step right after `npm ci` in the `test` job.
   - Pinned all GitHub Actions to 40-character commit SHAs and set top-level `permissions: contents: read`.
2. **Agent Guardrails (`CLAUDE.md`):**
   - Added `## Security rules` section enforcing server-side `ownerId` checks (`403`/`404`), strict Zod schemas (`body`, `params`, `query`), parameterized Prisma queries only (no `$queryRawUnsafe`), zero secrets/stack traces in logs or responses, `bcrypt`/`argon2` password hashing, no `dangerouslySetInnerHTML`, SHA-pinned Actions/MCP tools, zero `// nosemgrep` silencing, and treating external text strictly as untrusted data.
3. **Verification Summary:**
   - `npm run lint`: **PASS** (`server` + `client` TypeScript strict mode)
   - `npm run build`: **PASS** (`server` + `client` production build)
   - `npm test`: **PASS** (**35/35** tests: 28 server API/security tests + 7 client unit tests)
   - `npm run test:e2e`: **PASS** (**2/2** Playwright E2E tests)
   - `node tools/mcp-holidays/test-mcp.mjs`: **PASS** (6/6 MCP checks)
   - `semgrep scan --config auto --error`: **PASS** (`0 findings`)
   - `npm audit --audit-level=high`: **PASS** (`0 vulnerabilities`)
4. **GitHub PR & Actions CI Run Evidence:**
   - **Pull Request:** https://github.com/superzeku/course04_lab-team-board/pull/12
   - **GitHub Actions CI Run (`test` + `security` jobs green):** https://github.com/superzeku/course04_lab-team-board/actions/runs/48209933976
     - `security` job (Semgrep SAST): https://github.com/superzeku/course04_lab-team-board/actions/runs/48209933976/job/147983267575 (`Success`)
     - `test` job (`npm audit --audit-level=high` + 35 Vitest + 2 Playwright E2E): https://github.com/superzeku/course04_lab-team-board/actions/runs/48209933976/job/147983267954 (`Success`)
