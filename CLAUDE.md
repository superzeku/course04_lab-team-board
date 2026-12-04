# CLAUDE.md

## Project
TeamBoard: A lightweight Kanban task board (`To do`, `Doing`, `Done`) for small 4–5 person project teams.
Spec: `docs/PRD.md` (user stories `US-01`..`US-07`).

## Stack
- `client/`: React + Vite + TypeScript
- `server/`: Node.js + Express + TypeScript (run via `tsx`)
- DB: Prisma ORM + SQLite (`server/prisma/dev.db` locally; PostgreSQL in Session 9)
- Validation: `zod` (server-side in `server/src/schemas/`)
- Monorepo: npm workspaces (`client`, `server`), `concurrently` for `npm run dev`

## Commands (run from repo root)
- Install:        `npm install`
- Dev (both):     `npm run dev`          # client http://localhost:5173, API http://localhost:3000
- Dev server:     `npm run dev -w server`
- Dev client:     `npm run dev -w client`
- Build:          `npm run build`
- Lint:           `npm run lint`
- DB migrate:     `cd server && npx prisma migrate dev --name <change>`
- DB generate:    `cd server && npx prisma generate`
- DB studio:      `cd server && npx prisma studio`
- Test:           `npm test`             # Vitest (server API + client unit tests)
- Test E2E:       `npm run test:e2e`     # Playwright E2E tests in e2e/

## Folder structure
- `client/src/pages/`          one file per page
- `client/src/api/`            fetch helpers calling `/api/*`
- `client/src/types.ts`        shared frontend TypeScript types
- `server/src/routes/`         one Express router per entity
- `server/src/schemas/`        zod validation schemas
- `server/src/lib/prisma.ts`   singleton PrismaClient instance
- `server/prisma/schema.prisma` database schema
- `e2e/`                       Playwright end-to-end tests
- `docs/`                      PRD and problem statement

## Conventions
- REST endpoints under `/api/<entities>` (plural, lowercase, e.g. `/api/tasks`).
- Validation errors: HTTP 400 with `{ "error": "<message>" }`.
- Missing resource: HTTP 404 with `{ "error": "<Entity> not found" }`.
- TypeScript strict mode. No `any` unless commented why.
- Vite proxies `/api` to `http://localhost:3000`; never hard-code `http://localhost:3000` in `client/src/`.
- Use native `fetch` in `client/src/api/` (no `axios`).

## Workflow rules
- Always show a plan and the list of files before writing code. Wait for approval.
- Never commit to `main`. Work on a feature branch and open a Pull Request.
- Never read, create, or edit `.env`. Use `.env.example` for documenting environment variables.
- Do not add npm dependencies without asking first and explaining why.
- Only implement what is asked. List suggestions separately.
- Implement one plan step at a time, verify, and review `git diff` before committing (use `git add -A` so new files are included).
- Empty query parameters mean "no filter", not "match nothing".
- Keep progress notes for each story in `docs/notes/us-XX.md`.

## UI rules
- Use only the tokens in `client/src/styles/tokens.css` for colours and spacing. No hex codes in components.
- Every input has a visible `<label>`. Buttons have text or `aria-label`.
- Every list page handles loading, error and empty states.
