# TeamBoard

A lightweight Kanban task board (`To do`, `Doing`, `Done`) for small project teams.

## Prerequisites
- **Node.js:** v20 or newer (tested on v26.13.1)
- **npm:** v10 or newer (comes with Node.js)

## Setup & Run

1. **Install dependencies** (from the repo root):
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` into `server/.env`:
   - **PowerShell (Windows):**
     ```powershell
     Copy-Item .env.example server/.env
     ```
   - **macOS / Linux / Git Bash:**
     ```bash
     cp .env.example server/.env
     ```

3. **Run database migration:**
   ```bash
   cd server
   npx prisma migrate dev --name init
   cd ..
   ```

4. **Start the development servers (client + API):**
   ```bash
   npm run dev
   ```

5. **Open in browser:**
   - **Frontend (React + Vite):** http://localhost:5173
   - **Backend API:** http://localhost:3000/api/tasks
   - **Health check:** http://localhost:3000/api/health

## Useful Commands
- `npm run lint` – Type-check both `server` and `client`
- `npm run build` – Build both `server` and `client`
- `npm test` – Run Vitest unit & API tests (`server` + `client`)
- `npm run test:e2e` – Run Playwright end-to-end tests (`e2e/`)
- `cd server && npx prisma studio` – Open Prisma Studio to inspect SQLite data

## Team & roles (from Session 6)

| Member | Role (S1–S5) | Role (S6–S10) |
|---|---|---|
| Nguyễn Minh Anh | Product/Spec owner | QA/Test lead |
| Trần Quốc Bảo | Tech lead | Security & DevOps lead |
| Lê Thu Hà | QA/Test lead | Tech lead |
| Phạm Đức Huy | Security & DevOps lead | Reviewer |
| Võ An | Reviewer | Product/Spec owner |

> Handover notes for each role transition are documented in [docs/handover.md](docs/handover.md).

## Troubleshooting

### Port already in use (`EADDRINUSE` on port 3000 or 5173)
If another process is using port `3000` or `5173`:
- **Option 1 (Windows PowerShell):** Find and stop the process using port `3000`:
  ```powershell
  Get-NetTCPConnection -LocalPort 3000 | Select-Object -ExpandProperty OwningProcess | ForEach-Object { Stop-Process -Id $_ -Force }
  ```
- **Option 2 (macOS / Linux):**
  ```bash
  lsof -ti :3000 | xargs kill -9
  ```
- **Option 3:** Change `PORT=3000` in `server/.env` to another port (e.g. `3001`) and update the proxy target in `client/vite.config.ts` to match.
