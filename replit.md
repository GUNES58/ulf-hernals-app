# ULF Hernals — Workspace

## Overview

pnpm workspace monorepo using TypeScript. This is a full-stack German-language web app for Wiener Linien tram workers to digitally report leaking motor gearboxes (Motorgetriebe undicht).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (ESM bundle)
- **Frontend**: React + Vite + Tailwind v4 + Framer Motion

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080)
│   └── ulf-hernals/        # React frontend (Vite, path: /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks + fetch client
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## App Features

- **Auth**: Email/password auth with session cookies (express-session + connect-pg-simple)
- **Train selection**: ULF (1–100), Normal (101–699 + 799–999 excl. 805), Sonder (805)
- **Meldung form**: Multi-select portals 2–5 with independent Türseite/Fensterseite checkboxes each
- **Photo upload**: Multer stores images in `uploads/`, served at `/api/uploads/<filename>`
- **Meldungen list**: Filter by Zugnummer, Kategorie, Status, Datum
- **Admin role**: Admins can change status (offen/erledigt) and delete entries

## Database Schema

### `users`
- `id` (serial PK), `email` (unique), `passwortHash`, `name`, `isAdmin` (bool), `erstelltAm`

### `meldungen`
- `id` (serial PK), `zugnummer`, `kategorie` (ulf/normal/sonder), `portale` (JSON array), `kommentar`, `fotoUrl`, `status` (offen/erledigt), `erstelltVonId` (FK users), `erstelltAm`, `aktualisiertAm`

### `sessions` (connect-pg-simple)
- Created manually via SQL (connect-pg-simple `createTableIfMissing` has issues with dist paths in dev)

## API Routes

- `POST /api/auth/register` — register new user
- `POST /api/auth/login` — login, sets session cookie
- `POST /api/auth/logout` — logout, destroys session
- `GET /api/auth/me` — get current user (requires auth)
- `GET /api/meldungen` — list all meldungen with optional filters
- `POST /api/meldungen` — create new meldung (requires auth)
- `PATCH /api/meldungen/:id` — update status/comment (admin only)
- `DELETE /api/meldungen/:id` — delete (admin only)
- `POST /api/meldungen/upload-foto` — upload photo

## Frontend Pages

- `/login` — login page with tram background
- `/registrieren` — registration page
- `/` — dashboard with tabs: "Neue Meldung" (form) and "Übersicht" (list + filters)

## Key Files

- `lib/api-spec/openapi.yaml` — OpenAPI spec
- `lib/db/src/schema/users.ts` — users table
- `lib/db/src/schema/meldungen.ts` — meldungen table
- `artifacts/api-server/src/routes/auth.ts` — auth routes
- `artifacts/api-server/src/routes/meldungen.ts` — meldungen routes
- `artifacts/api-server/src/app.ts` — express app setup
- `artifacts/api-server/src/lib/session.ts` — session middleware
- `artifacts/ulf-hernals/src/components/meldung-form.tsx` — report form
- `artifacts/ulf-hernals/src/components/meldung-list.tsx` — list with filters
- `artifacts/ulf-hernals/src/components/train-selector.tsx` — train dropdown search

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`. Always typecheck from root: `pnpm run typecheck`.

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively builds all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API client from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes

## Known Issues / Decisions

- `connect-pg-simple` with `createTableIfMissing: true` fails in dev (cannot find `table.sql` in dist). Sessions table was created manually with SQL. The option is disabled in `session.ts`.
- Generated API client URL builder (`lib/api-client-react/src/generated/api.ts`) was patched to skip `null` values instead of serializing them as the string `"null"`.
