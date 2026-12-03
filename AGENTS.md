# AGENTS.md - Pictora

Project rules for every AI agent. Global rules: `C:\Users\Admin\Documents\Neocortex\AGENTS.md`. Precedence: user prompt > subagent role file > this file > root AGENTS.md. Changelog: `C:\Users\Admin\Documents\Neocortex\00_Thalamus\Project_Logs\Pictora_Changelog.md`.

## What this is
QR-based studio registration and queue system (proposal: `.Doc/QR_Based_Studio_Project.docx`). One React 19 + TS + Tailwind v4 app (Vite), served by PocketBase 0.41 on one port (8090). All rules live in `pb_hooks/`. Read `docs/ARCHITECTURE.md` before changing structure.

## Agent rules
- **Verify before finishing:** `npm run typecheck` and `npm run lint` (and `npm run build` when touching build code). `npm run test:workflow` is the only test; hosted agents run it only when asked.
- **Fresh worktree:** `node_modules`, `pocketbase.exe` and `pb_data/` are not in git. Run `npm ci` first. Never commit `pb_data/`, `pb_public/` or `.env*`.
- **Server decides:** price, status, queue numbers and payment rules are computed in `pb_hooks/`, never trusted from the browser. Registrations and payments are written only by hooks (collection rules: create is public for registrations only).
- **Hooks run in Goja, not Node.** Use the `pocketbase-hooks` skill. Shared code goes in `pb_hooks/lib/` and is loaded with `require(`${__hooks}/lib/x.js`)` inside handlers. Do not wrap `e.next()` in `runInTransaction`.
- **Schema changes need a new migration** in `pb_migrations/`; never edit a shipped one. Extend `scripts/test-workflow.cjs` for new rules.
- **UI:** mobile web 375 to 1440 px, touch targets of at least 44x44 px, semantic Tailwind tokens from `src/index.css`, one font, sentence case, no `transition-all`, no em dashes in copy.
- **Stopping the dev server:** find the PID by port (`Get-NetTCPConnection -LocalPort 8090`); never kill every `pocketbase.exe`, other projects (StudioFlow) run the same binary.
