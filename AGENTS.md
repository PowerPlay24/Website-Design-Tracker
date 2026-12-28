<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project Rules — Website Design Tracker

## 1. Fixed Tech Stack
- **Framework**: Next.js (App Router, TypeScript strict)
- **Styling**: Tailwind CSS
- **ORM & DB**: Prisma ORM `7.10.1` + PostgreSQL (Supabase)
- **Validation & Auth**: `zod`, `bcryptjs`, `jose` (HttpOnly cookie JWT)
- **Dilarang** menginstal dependency baru atau menambahkan fitur di luar permintaan (misalnya Google OAuth, Discord Bot, Redux, Redis) tanpa izin eksplisit.

## 2. File Ownership / Scope
- Scope backend (Raffa) **hanya** mencakup:
  - `prisma/**`
  - `src/app/api/**`
  - `src/lib/**`
  - `src/types/**`
  - `docs/**`
- **Jangan sentuh** halaman UI, `src/components/**`, `src/app/globals.css`, atau `src/app/layout.tsx` kecuali diminta secara eksplisit.

## 3. Security & RBAC
- Validasi sesi, role, dan ownership wajib dilakukan di server:
  - `401` — belum login / sesi tidak valid
  - `403` — role atau pemilik tidak sesuai
  - `400` — input atau transisi status tidak valid
  - `404` — resource tidak ditemukan
- Jangan pernah mempercayai `role`, `status`, `assignerId`, atau flag approval dari request body client.
- Endpoint register publik wajib melakukan hardcode `role: 'PEMESAN'`.
- Jangan pernah mengembalikan `passwordHash` di response API maupun log.
- Jangan membaca atau melakukan commit file `.env`.

## 4. Domain Rules — Design Tracker
- Tepat **6 status** task:
  1. `WAITING_FOR_ASSIGNEE`
  2. `ASSIGNED`
  3. `ON_PROGRESS`
  4. `WAITING_FOR_REVIEW`
  5. `REVIEWED`
  6. `COMPLETED`
- Pisahkan `assignerId` dan `pemesanId` di tabel `Task` agar mekanisme dual approval tetap berjalan saat `ADMIN` membuat tugas.
- Wajib menggunakan `prisma.$transaction` saat mengupdate status atau flag approval bersamaan dengan insert `TaskLog`.
- Transisi `ON_PROGRESS -> WAITING_FOR_REVIEW` wajib ditolak dengan `400` jika `linkDesign` kosong atau bukan URL valid (`http`/`https` saja).
- Dual approval memakai logika **AND** untuk:
  - `WAITING_FOR_REVIEW -> REVIEWED`
  - `REVIEWED -> COMPLETED`
- Satu keputusan `REVISE` saat `REVIEWED`:
  - Mengembalikan status langsung ke `ON_PROGRESS`
  - Me-reset 4 flag review/approval ke `false`
  - Menambah (`increment`) `currentRound`
  - Mencatat perubahan ke `TaskLog`

## 5. Anti-Slop & Verification
- Dilarang menggunakan `any`, `@ts-ignore`, `// TODO`, atau mock data di route handler.
- Wajib menggunakan validasi **Zod** untuk input dan format error JSON seragam:
  ```json
  { "error": "pesan jelas" }
  ```
- Sebelum menyatakan tugas selesai, wajib menjalankan:
  - `npx tsc --noEmit`
  - `npm run lint`
  - `npx prisma validate` (jika skema Prisma berubah)
- Setiap selesai mengerjakan task, laporkan:
  - Daftar file yang diubah
  - Contoh tes manual termasuk negative case (`400` / `401` / `403`)
