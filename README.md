# Pictora
A QR-Based Pictorial Registration and Studio Queue Management System

Offline-first. One studio PC serves the app and the data over the studio Wi-Fi on a single port. Clients register from their phone, the cashier confirms payment, the photographer works the queue, and photos are released only when the balance is paid. Scope and background: `.Doc/QR_Based_Studio_Project.docx`. Structure and reasons: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Stack
React 19 + TypeScript + Vite + Tailwind v4, PocketBase 0.41 (database, auth, files, realtime, JS hooks). No other server.

## Run it
You need Windows, Node.js 22.13+ (build only) and `pocketbase.exe` (0.41) in this folder.

```powershell
npm ci
run.bat --build     # typecheck, build into pb_public\, start the server
run.bat             # later starts (no Node.js needed)
```

The window prints the address, for example `http://192.168.1.10:8090`. Open it from any device on the Wi-Fi. Save that address in the app under **Admin, Studio and QR** so QR code 2 opens the right page.

First run creates `admin`, `cashier` and `photographer` with the password `pictora123`. **Change them in Admin, Staff before real use.**

| Page | Address | Who |
|---|---|---|
| Registration | `/` or `/#/register` | Clients (no login) |
| Cashier | `/#/cashier` | cashier, admin |
| Photo queue | `/#/photographer` | photographer, admin |
| QR codes | `/#/qr` | cashier, admin |
| Admin | `/#/admin` | admin |
| Register a client (staff-assisted) | `/#/admin/register` | admin |
| PocketBase dashboard | `/_/` | superuser |

## Develop
```powershell
scripts\dev.bat          # PocketBase :8090 + Vite :5173
npm run typecheck
npm run lint
npm run build
npm run test:workflow    # starts a throwaway PocketBase on :8099
```

## Operations
`scripts\backup.bat`, `scripts\restore.bat` and `scripts\reset-for-handover.bat` (all need the server stopped). `pb_data\` holds the live database and signatures: never commit it and never copy it over a running studio's data.
