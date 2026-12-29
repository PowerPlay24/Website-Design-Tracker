# API Contract — Website Design Tracker

Dokumen ini mendefinisikan kontrak REST API untuk aplikasi **Website Design Tracker**.

## Konvensi Umum

- **Base URL**: `/api`
- **Content-Type**: `application/json`
- **Autentikasi**: JWT disimpan di HttpOnly cookie (ditandatangani dengan `jose` menggunakan `JWT_SECRET`).
- **Keamanan**:
  - `passwordHash` **tidak pernah** dikembalikan pada response API maupun log.
  - Validasi sesi, role, dan ownership wajib dilakukan di server.
  - Server **tidak pernah** mempercayai `role`, `status`, `assignerId`, atau flag approval dari request body client.
- **Format Error Seragam**:
  ```json
  {
    "error": "Pesan error yang jelas"
  }
  ```
- **Kode Status Umum**:
  - `400 Bad Request` — validasi input gagal (Zod) atau transisi status tidak valid
  - `401 Unauthorized` — belum login / sesi tidak valid / kredensial salah
  - `403 Forbidden` — role atau ownership tidak diizinkan
  - `404 Not Found` — resource tidak ditemukan
  - `409 Conflict` — konflik data (misal email sudah terdaftar)

### Akun Demo Seed (Lokal / Pengujian)
Dibuat oleh `prisma/seed.ts` (password dapat dioverride via env `SEED_DEMO_PASSWORD`, default `DemoPass123!`):
- `admin@exercise.demo` — `ADMIN`
- `staf@exercise.demo` — `STAF`
- `client@exercise.demo` — `PEMESAN`

---

## 1. Auth Endpoints

### `POST /api/auth/register`
Registrasi akun publik. Role **wajib di-hardcode** sebagai `PEMESAN` di server.

- **Role diizinkan**: Publik (tanpa login)
- **Request Body**:
  ```json
  {
    "name": "Budi Santoso",
    "email": "budi@example.com",
    "password": "Password123!"
  }
  ```
- **Response `201 Created`** (set HttpOnly cookie):
  ```json
  {
    "user": {
      "id": "cm5abc123...",
      "name": "Budi Santoso",
      "email": "budi@example.com",
      "role": "PEMESAN",
      "discordUserId": null,
      "createdAt": "2026-12-28T14:00:00.000Z"
    }
  }
  ```
- **Error**: `400` (input tidak valid), `409` (email sudah terdaftar)

### `POST /api/auth/login`
Login menggunakan email dan password.

- **Role diizinkan**: Publik (tanpa login)
- **Request Body**:
  ```json
  {
    "email": "admin@exercise.demo",
    "password": "DemoPass123!"
  }
  ```
- **Response `200 OK`** (set HttpOnly cookie):
  ```json
  {
    "user": {
      "id": "cm5admin123...",
      "name": "Demo Admin",
      "email": "admin@exercise.demo",
      "role": "ADMIN",
      "discordUserId": null,
      "createdAt": "2026-12-28T14:00:00.000Z"
    }
  }
  ```
- **Error**: `400` (input tidak valid), `401` (email atau password salah)

### `POST /api/auth/logout`
Menghapus sesi HttpOnly cookie.

- **Role diizinkan**: Semua (autentikasi opsional)
- **Response `200 OK`**:
  ```json
  {
    "message": "Logged out"
  }
  ```

### `GET /api/auth/me`
Mengambil profil user yang sedang login dari sesi cookie.

- **Role diizinkan**: `ADMIN`, `STAF`, `PEMESAN`
- **Response `200 OK`**:
  ```json
  {
    "user": {
      "id": "cm5admin123...",
      "name": "Demo Admin",
      "email": "admin@exercise.demo",
      "role": "ADMIN",
      "discordUserId": null,
      "createdAt": "2026-12-28T14:00:00.000Z"
    }
  }
  ```
- **Error**: `401` (belum login / token tidak valid)

---

## 2. Users Endpoint

### `GET /api/users?role=ADMIN|STAF|PEMESAN`
Daftar user berdasarkan role untuk kebutuhan dropdown assign/pemesan (diurutkan `name` ascending).

- **Role diizinkan**: `ADMIN`
- **Query Params**:
  - `role` (opsional): `ADMIN`, `STAF`, atau `PEMESAN`
- **Response `200 OK`**:
  ```json
  {
    "users": [
      {
        "id": "cm5staf123...",
        "name": "Demo Staf",
        "email": "staf@exercise.demo",
        "role": "STAF",
        "discordUserId": null,
        "createdAt": "2026-12-28T14:00:00.000Z"
      }
    ]
  }
  ```
- **Error**: `400` (query `role` tidak valid), `401`, `403` (bukan `ADMIN`)

---

## 3. Tasks Endpoints

### `GET /api/tasks`
Mengambil daftar task sesuai cakupan role:
- `ADMIN`: semua task
- `STAF`: hanya task dengan `assigneeId === session.userId`
- `PEMESAN`: hanya task dengan `pemesanId === session.userId`

- **Role diizinkan**: `ADMIN`, `STAF`, `PEMESAN`
- **Query Params**:
  - `status` (opsional): salah satu dari 6 `TaskStatus`
  - `assigneeId` (opsional, efektif untuk `ADMIN`): filter berdasarkan ID staf
  - `search` (opsional): pencarian case-insensitive pada `title` / `brief`
- **Response `200 OK`**:
  ```json
  {
    "tasks": [
      {
        "id": "seed-demo-task-001",
        "title": "Desain Banner Campaign Q1",
        "brief": "Buatkan banner utama...",
        "deadline": "2027-01-04T14:00:00.000Z",
        "linkDesign": null,
        "status": "WAITING_FOR_ASSIGNEE",
        "assignerId": "cm5admin123...",
        "pemesanId": "cm5client123...",
        "assigneeId": null,
        "currentRound": 1,
        "adminReviewed": false,
        "pemesanReviewed": false,
        "adminApproved": false,
        "pemesanApproved": false,
        "createdAt": "2026-12-28T14:00:00.000Z",
        "updatedAt": "2026-12-28T14:00:00.000Z",
        "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
        "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
        "assignee": null
      }
    ]
  }
  ```
- **Error**: `400` (filter `status` tidak valid), `401`

### `POST /api/tasks`
Membuat task baru (status awal selalu `WAITING_FOR_ASSIGNEE`, `currentRound: 1`).
- Jika dibuat oleh `PEMESAN`: `pemesanId` dan `assignerId` diambil dari `session.userId`.
- Jika dibuat oleh `ADMIN`: `assignerId` diambil dari `session.userId`, dan `pemesanId` wajib diisi dengan ID user ber-role `PEMESAN` agar dual approval tetap berjalan.

- **Role diizinkan**: `ADMIN`, `PEMESAN`
- **Request Body**:
  ```json
  {
    "title": "Desain Banner Campaign Q1",
    "brief": "Buatkan banner utama ukuran 1920x1080.",
    "deadline": "2027-01-04T14:00:00.000Z",
    "pemesanId": "cm5client123..."
  }
  ```
  *(Field `deadline` menerima format ISO datetime maupun `YYYY-MM-DD`. Field `pemesanId` wajib saat caller adalah `ADMIN`, diabaikan/diambil dari sesi saat caller adalah `PEMESAN`.)*
- **Response `201 Created`**:
  ```json
  {
    "task": {
      "id": "cm5task001...",
      "title": "Desain Banner Campaign Q1",
      "brief": "Buatkan banner utama ukuran 1920x1080.",
      "deadline": "2027-01-04T14:00:00.000Z",
      "linkDesign": null,
      "status": "WAITING_FOR_ASSIGNEE",
      "assignerId": "cm5admin123...",
      "pemesanId": "cm5client123...",
      "assigneeId": null,
      "currentRound": 1,
      "adminReviewed": false,
      "pemesanReviewed": false,
      "adminApproved": false,
      "pemesanApproved": false,
      "createdAt": "2026-12-28T14:00:00.000Z",
      "updatedAt": "2026-12-28T14:00:00.000Z",
      "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
      "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
      "assignee": null
    }
  }
  ```
- **Error**: `400` (input tidak valid / `pemesanId` kosong untuk `ADMIN` / `pemesanId` bukan user `PEMESAN`), `401`, `403` (`STAF` tidak boleh membuat task), `404` (`pemesanId` tidak ditemukan)

### `GET /api/tasks/[id]`
Mengambil detail satu task beserta relasi user dan `logs` (`TaskLog[]`).

- **Role diizinkan**:
  - `ADMIN`: semua task
  - `STAF`: hanya jika `task.assigneeId === session.userId`
  - `PEMESAN`: hanya jika `task.pemesanId === session.userId`
- **Response `200 OK`**:
  ```json
  {
    "task": {
      "id": "seed-demo-task-001",
      "title": "Desain Banner Campaign Q1",
      "brief": "Buatkan banner utama...",
      "deadline": "2027-01-04T14:00:00.000Z",
      "linkDesign": "https://figma.com/file/example",
      "status": "WAITING_FOR_REVIEW",
      "assignerId": "cm5admin123...",
      "pemesanId": "cm5client123...",
      "assigneeId": "cm5staf123...",
      "currentRound": 1,
      "adminReviewed": true,
      "pemesanReviewed": false,
      "adminApproved": false,
      "pemesanApproved": false,
      "createdAt": "2026-12-28T14:00:00.000Z",
      "updatedAt": "2026-12-28T14:05:00.000Z",
      "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
      "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
      "assignee": { "id": "cm5staf123...", "name": "Demo Staf", "email": "staf@exercise.demo", "role": "STAF" },
      "logs": [
        {
          "id": "cm5log001...",
          "taskId": "seed-demo-task-001",
          "userId": "cm5admin123...",
          "round": 1,
          "action": "REVIEW",
          "note": "Layout sudah sesuai brief.",
          "createdAt": "2026-12-28T14:05:00.000Z",
          "user": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" }
        }
      ]
    }
  }
  ```
- **Error**: `401`, `403` (bukan pemilik/assignee), `404` (task tidak ditemukan)

### `PATCH /api/tasks/[id]/assign`
Menugaskan atau mengganti assignee task ke user ber-role `STAF`.
- Jika `status === WAITING_FOR_ASSIGNEE`: set `assigneeId` dan ubah `status` menjadi `ASSIGNED`.
- Jika `status === ASSIGNED` atau `ON_PROGRESS`: ganti `assigneeId`, pertahankan status saat ini.
- Jika `status === WAITING_FOR_REVIEW` atau `REVIEWED`: ganti `assigneeId`, kembalikan `status` ke `ASSIGNED`, dan reset 4 flag (`adminReviewed`, `pemesanReviewed`, `adminApproved`, `pemesanApproved`) ke `false` *(asumsi sementara menunggu konfirmasi mentor)*.
- Jika `status === COMPLETED`: ditolak dengan `409 Conflict`.

- **Role diizinkan**: `ADMIN`
- **Request Body**:
  ```json
  {
    "assigneeId": "cm5staf123..."
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "task": {
      "id": "seed-demo-task-001",
      "title": "Desain Banner Campaign Q1",
      "brief": "Buatkan banner utama...",
      "deadline": "2027-01-04T14:00:00.000Z",
      "linkDesign": null,
      "status": "ASSIGNED",
      "assignerId": "cm5admin123...",
      "pemesanId": "cm5client123...",
      "assigneeId": "cm5staf123...",
      "currentRound": 1,
      "adminReviewed": false,
      "pemesanReviewed": false,
      "adminApproved": false,
      "pemesanApproved": false,
      "createdAt": "2026-12-28T14:00:00.000Z",
      "updatedAt": "2026-12-28T14:05:00.000Z",
      "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
      "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
      "assignee": { "id": "cm5staf123...", "name": "Demo Staf", "email": "staf@exercise.demo", "role": "STAF" }
    }
  }
  ```
- **Error**: `400` (`assigneeId` tidak valid / bukan `STAF`), `401`, `403`, `404` (task atau user assignee tidak ditemukan), `409` (task berstatus `COMPLETED`)

---

## 4. Workflow Endpoints

Urutan 6 status:
`WAITING_FOR_ASSIGNEE` -> `ASSIGNED` -> `ON_PROGRESS` -> `WAITING_FOR_REVIEW` -> `REVIEWED` -> `COMPLETED`

> **Catatan Response**: Seluruh 4 endpoint workflow di bawah mengembalikan objek `task` lengkap (sama dengan shape `GET /api/tasks/[id]`, mencakup relasi `assigner`, `pemesan`, `assignee` tanpa `passwordHash`, serta array `logs` beserta `logs.user` tanpa `passwordHash`).

### `PATCH /api/tasks/[id]/link`
Menyimpan/memperbarui `linkDesign` oleh `STAF` yang ditugaskan. URL wajib valid dengan protokol `http:` atau `https:` (divalidasi menggunakan `new URL()`).

- **Role diizinkan**: `STAF` (hanya jika `task.assigneeId === session.userId`)
- **Status yang diizinkan**: `ASSIGNED` atau `ON_PROGRESS` (status lain ditolak dengan `409 Conflict`)
- **Request Body**:
  ```json
  {
    "linkDesign": "https://figma.com/file/abc123/banner-q1"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "task": {
      "id": "seed-demo-task-001",
      "title": "Desain Banner Campaign Q1",
      "brief": "Buatkan banner utama...",
      "deadline": "2027-01-04T14:00:00.000Z",
      "linkDesign": "https://figma.com/file/abc123/banner-q1",
      "status": "ON_PROGRESS",
      "assignerId": "cm5admin123...",
      "pemesanId": "cm5client123...",
      "assigneeId": "cm5staf123...",
      "currentRound": 1,
      "adminReviewed": false,
      "pemesanReviewed": false,
      "adminApproved": false,
      "pemesanApproved": false,
      "createdAt": "2026-12-28T14:00:00.000Z",
      "updatedAt": "2026-12-28T14:05:00.000Z",
      "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
      "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
      "assignee": { "id": "cm5staf123...", "name": "Demo Staf", "email": "staf@exercise.demo", "role": "STAF" },
      "logs": []
    }
  }
  ```
- **Error**: `400` (URL kosong atau bukan `http:`/`https:`), `401`, `403`, `404`, `409` (status bukan `ASSIGNED` atau `ON_PROGRESS`)

### `PATCH /api/tasks/[id]/status`
Memindahkan status pengerjaan oleh `STAF` yang ditugaskan:
- `ASSIGNED` -> `ON_PROGRESS`
- `ON_PROGRESS` -> `WAITING_FOR_REVIEW` (**wajib ditolak `400` jika `linkDesign` kosong atau bukan URL `http:`/`https:` yang valid**; mendukung field opsional `linkDesign` di body agar bisa disimpan sekaligus)

- **Role diizinkan**: `STAF` (hanya jika `task.assigneeId === session.userId`)
- **Request Body**:
  ```json
  {
    "status": "WAITING_FOR_REVIEW",
    "linkDesign": "https://figma.com/file/abc123/banner-q1"
  }
  ```
  *(Field `linkDesign` bersifat opsional jika sudah tersimpan sebelumnya melalui `PATCH /api/tasks/[id]/link`.)*
- **Response `200 OK`**:
  ```json
  {
    "task": {
      "id": "seed-demo-task-001",
      "title": "Desain Banner Campaign Q1",
      "brief": "Buatkan banner utama...",
      "deadline": "2027-01-04T14:00:00.000Z",
      "linkDesign": "https://figma.com/file/abc123/banner-q1",
      "status": "WAITING_FOR_REVIEW",
      "assignerId": "cm5admin123...",
      "pemesanId": "cm5client123...",
      "assigneeId": "cm5staf123...",
      "currentRound": 1,
      "adminReviewed": false,
      "pemesanReviewed": false,
      "adminApproved": false,
      "pemesanApproved": false,
      "createdAt": "2026-12-28T14:00:00.000Z",
      "updatedAt": "2026-12-28T14:06:00.000Z",
      "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
      "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
      "assignee": { "id": "cm5staf123...", "name": "Demo Staf", "email": "staf@exercise.demo", "role": "STAF" },
      "logs": []
    }
  }
  ```
- **Error**: `400` (input tidak valid atau `linkDesign` kosong/bukan URL `http:`/`https:` saat ke `WAITING_FOR_REVIEW`), `401`, `403`, `404`, `409` (transisi status tidak valid dari status saat ini)

### `POST /api/tasks/[id]/review`
Menandai review pada status `WAITING_FOR_REVIEW` secara atomik menggunakan `prisma.$transaction` (update kondisional flag review + insert `TaskLog` dengan `action: "REVIEW"`).
- `ADMIN` mengubah `adminReviewed = true`.
- `PEMESAN` (hanya pemilik `task.pemesanId === session.userId`) mengubah `pemesanReviewed = true`.
- **Dual Approval (Logika AND)**: jika setelah update `adminReviewed && pemesanReviewed` bernilai `true`, status otomatis naik ke `REVIEWED`.

- **Role diizinkan**: `ADMIN`, `PEMESAN` (pemilik task)
- **Status yang diizinkan**: `WAITING_FOR_REVIEW`
- **Request Body**:
  ```json
  {
    "note": "Sudah dicek, warna dan tipografi sesuai brief."
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "task": {
      "id": "seed-demo-task-001",
      "title": "Desain Banner Campaign Q1",
      "brief": "Buatkan banner utama...",
      "deadline": "2027-01-04T14:00:00.000Z",
      "linkDesign": "https://figma.com/file/abc123/banner-q1",
      "status": "REVIEWED",
      "assignerId": "cm5admin123...",
      "pemesanId": "cm5client123...",
      "assigneeId": "cm5staf123...",
      "currentRound": 1,
      "adminReviewed": true,
      "pemesanReviewed": true,
      "adminApproved": false,
      "pemesanApproved": false,
      "createdAt": "2026-12-28T14:00:00.000Z",
      "updatedAt": "2026-12-28T14:10:00.000Z",
      "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
      "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
      "assignee": { "id": "cm5staf123...", "name": "Demo Staf", "email": "staf@exercise.demo", "role": "STAF" },
      "logs": [
        {
          "id": "cm5log002...",
          "taskId": "seed-demo-task-001",
          "userId": "cm5client123...",
          "round": 1,
          "action": "REVIEW",
          "note": "Sudah dicek, warna dan tipografi sesuai brief.",
          "createdAt": "2026-12-28T14:10:00.000Z",
          "user": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" }
        }
      ]
    },
    "log": {
      "id": "cm5log002...",
      "taskId": "seed-demo-task-001",
      "userId": "cm5client123...",
      "round": 1,
      "action": "REVIEW",
      "note": "Sudah dicek, warna dan tipografi sesuai brief.",
      "createdAt": "2026-12-28T14:10:00.000Z"
    }
  }
  ```
- **Error**: `400` (`note` kosong / input tidak valid), `401`, `403`, `404`, `409` (status bukan `WAITING_FOR_REVIEW` atau sudah review pada putaran ini)

### `POST /api/tasks/[id]/decision`
Keputusan akhir (`APPROVE` atau `REVISE`) pada status `REVIEWED` secara atomik menggunakan `prisma.$transaction` (update kondisional status/flag + insert `TaskLog`).

- **Role diizinkan**: `ADMIN`, `PEMESAN` (pemilik task)
- **Status yang diizinkan**: `REVIEWED`
- **Request Body**:
  ```json
  {
    "decision": "APPROVE",
    "note": "Siap dipublikasikan."
  }
  ```
  *(Field `note` bersifat opsional saat `APPROVE`; jika kosong/tidak dikirim otomatis tersimpan sebagai `"Disetujui."`.)*

  Atau untuk revisi:
  ```json
  {
    "decision": "REVISE",
    "note": "Tolong perbesar ukuran logo di pojok kanan atas."
  }
  ```
  *(Field `note` wajib diisi min 1 karakter saat `REVISE`.)*
- **Aturan Bisnis**:
  1. **`APPROVE` (Dual Approval — Logika AND)**:
     - `ADMIN` mengubah `adminApproved = true`.
     - `PEMESAN` mengubah `pemesanApproved = true`.
     - Catat `TaskLog` dengan `action: "APPROVE"` pada `currentRound`.
     - Jika `adminApproved && pemesanApproved` bernilai `true`, status otomatis berubah menjadi `COMPLETED`.
  2. **`REVISE` (Single Veto)**:
     - **Satu** keputusan `REVISE` (dari `ADMIN` ataupun `PEMESAN`) saat status `REVIEWED` langsung:
       - Mengembalikan `status` ke `ON_PROGRESS`
       - Me-reset 4 flag (`adminReviewed`, `pemesanReviewed`, `adminApproved`, `pemesanApproved`) ke `false`
       - Menambah `currentRound` (`currentRound + 1`)
       - Menyimpan alasan (`note`, wajib diisi) ke `TaskLog` dengan `action: "REVISE"` (mencatat `round` sebelum increment).
- **Response `200 OK`**:
  ```json
  {
    "task": {
      "id": "seed-demo-task-001",
      "title": "Desain Banner Campaign Q1",
      "brief": "Buatkan banner utama...",
      "deadline": "2027-01-04T14:00:00.000Z",
      "linkDesign": "https://figma.com/file/abc123/banner-q1",
      "status": "ON_PROGRESS",
      "assignerId": "cm5admin123...",
      "pemesanId": "cm5client123...",
      "assigneeId": "cm5staf123...",
      "currentRound": 2,
      "adminReviewed": false,
      "pemesanReviewed": false,
      "adminApproved": false,
      "pemesanApproved": false,
      "createdAt": "2026-12-28T14:00:00.000Z",
      "updatedAt": "2026-12-28T14:15:00.000Z",
      "assigner": { "id": "cm5admin123...", "name": "Demo Admin", "email": "admin@exercise.demo", "role": "ADMIN" },
      "pemesan": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" },
      "assignee": { "id": "cm5staf123...", "name": "Demo Staf", "email": "staf@exercise.demo", "role": "STAF" },
      "logs": [
        {
          "id": "cm5log003...",
          "taskId": "seed-demo-task-001",
          "userId": "cm5client123...",
          "round": 1,
          "action": "REVISE",
          "note": "Tolong perbesar ukuran logo di pojok kanan atas.",
          "createdAt": "2026-12-28T14:15:00.000Z",
          "user": { "id": "cm5client123...", "name": "Demo Pemesan", "email": "client@exercise.demo", "role": "PEMESAN" }
        }
      ]
    },
    "log": {
      "id": "cm5log003...",
      "taskId": "seed-demo-task-001",
      "userId": "cm5client123...",
      "round": 1,
      "action": "REVISE",
      "note": "Tolong perbesar ukuran logo di pojok kanan atas.",
      "createdAt": "2026-12-28T14:15:00.000Z"
    }
  }
  ```
- **Error**: `400` (`decision` bukan `APPROVE`/`REVISE` atau `note` kosong saat `REVISE`), `401`, `403`, `404`, `409` (status bukan `REVIEWED` atau sudah `APPROVE` pada putaran ini)
