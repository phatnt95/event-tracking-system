# Architecture — Baby Tracker (`event-tracking-system`)

## 1. Tổng quan dự án

**Baby Tracker** là ứng dụng web **mobile-first** giúp phụ huynh và người chăm sóc ghi nhận, theo dõi và tổng hợp các hoạt động hằng ngày của trẻ nhỏ (cho ăn, thay tã, theo dõi tăng trưởng, giấc ngủ, thuốc, tiêm chủng) trên một dòng thời gian thống nhất.

Hệ thống được thiết kế theo mô hình **Extensible Event Engine**: mọi hoạt động đều có một bản ghi gốc `Event` (lưu `type`, `occurredAt`, `note`, `babyId`, `createdBy`) và mở rộng chi tiết theo từng loại thông qua các bảng quan hệ `1:1` (`FeedEvent`, `DiaperEvent`, `GrowthEvent`), giúp bổ sung loại sự kiện mới mà không phải thiết kế lại cấu trúc lõi.

---

## 2. Tech Stack

| Thành phần                           | Công nghệ / Phiên bản                                                                                             | Vai trò                                                                                     |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| **Monorepo & Package Manager**       | `pnpm` workspaces, TypeScript `^5.7.3`, Node.js `v20+` / `v24` (Docker)                                           | Quản lý đa package (`apps/*`, `packages/*`), chia sẻ types đồng bộ                          |
| **Backend (`apps/api`)**             | NestJS `^11.0.1`, Express, `@nestjs/config` `^4.0.0`, `@nestjs/jwt` `^11.0.2`, `@nestjs/swagger` `^11.0.3`        | RESTful API server, OpenAPI docs tại `/docs`, JWT Auth, Validation                          |
| **ORM & Database**                   | Prisma ORM `^6.3.0` (`@prisma/client`), PostgreSQL (Aiven Cloud / Docker)                                         | Truy xuất dữ liệu an toàn kiểu, migration quản lý schema                                    |
| **Security & Validation (API)**      | `bcrypt` `^6.0.0`, `class-validator` `^0.14.1`, `class-transformer` `^0.5.1`                                      | Hash mật khẩu, DTO validation, serialization                                                |
| **Frontend (`apps/web`)**            | Next.js `^15.1.7` (App Router), React `^19.0.0`, Tailwind CSS `^3.4.17`                                           | Giao diện mobile-first, client-side data fetching                                           |
| **State & Form (Web)**               | `@tanstack/react-query` `^5.66.0`, `react-hook-form` `^7.54.2`, `zod` `^3.24.1`, `lucide-react` `^0.475.0`        | Cache/sync server state, validate form, icon UI                                             |
| **Shared (`packages/shared-types`)** | TypeScript (`@baby-tracker/shared-types`)                                                                         | Chia sẻ enums, request/response interfaces giữa API và Web                                  |
| **Testing & Code Quality**           | Jest `^29.7.0`, Supertest `^7.0.0`, ESLint `^9.20.0` (`--max-warnings=0`), Prettier `^3.5.0`, Husky + lint-staged | Unit test backend (`*.spec.ts`), kiểm tra kiểu nghiêm ngặt (`strict: true`), format tự động |
| **Containerization**                 | Docker (`apps/api/Dockerfile`, `apps/web/Dockerfile`), `docker-compose.yml`                                       | Chạy đồng bộ môi trường dev/production                                                      |

---

## 3. Kiến trúc tổng thể

```mermaid
flowchart LR
    Browser["Trình duyệt (Mobile / Desktop)"] -->|"HTTP :3001"| Web["Next.js Web (apps/web)"]
    Browser -->|"REST JSON /api/* (:3000)"| Api["NestJS API (apps/api)"]
    Api -->|"Prisma Client (connection_limit=5)"| DB[("PostgreSQL (Aiven / Local)")]
    Shared["@baby-tracker/shared-types"] -.->|"Types & Enums"| Web
    Shared -.->|"Types & Enums"| Api
```

### Luồng xử lý một Request trên API

1. **CORS & Global Prefix**: Toàn bộ endpoint API có prefix `/api` (trừ Swagger tại `/docs`), cấu hình CORS theo `CORS_ORIGIN` và `NODE_ENV`.
2. **Authentication (`JwtAuthGuard`)**: Trích xuất `Bearer <accessToken>` từ header `Authorization`, xác thực qua `ITokenService` (`JwtTokenService`), gắn `user` vào `request`.
3. **Validation (`ValidationPipe`)**: Bật `whitelist: true`, `transform: true`, `forbidNonWhitelisted: true` với `enableImplicitConversion: true`.
4. **Controller → Use Case → Repository**:
   - Controller nhận request, trích xuất `@CurrentUser()`, gọi Use Case.
   - Use Case kiểm tra quyền sở hữu bé qua `BabyOwnershipService.assertOwnership(babyId, ownerId)` và xử lý nghiệp vụ.
   - Repository (`Prisma*Repository`) giao tiếp với PostgreSQL qua `PrismaService` (`@Global()`).
5. **Response & Exception Handling**:
   - Thành công: `TransformInterceptor` chuẩn hóa response thành `{ success: true, data, meta: { timestamp, path } }`.
   - Lỗi: `AllExceptionsFilter` bắt mọi exception, ánh xạ lỗi Aiven/Prisma qua `mapDatabaseException` (`503`/`504`/`409`/`404`/`400`), ghi log đầy đủ ở server và trả `{ success: false, error: { statusCode, message, code, details }, meta }`.

---

## 4. Cấu trúc thư mục Monorepo

```text
event-tracking-system/
├── apps/
│   ├── api/
│   │   ├── Dockerfile                 # Multi-stage: base, development, builder, production
│   │   ├── prisma/
│   │   │   ├── schema.prisma          # Định nghĩa models & enums PostgreSQL
│   │   │   └── migrations/            # Lịch sử SQL migrations
│   │   └── src/
│   │       ├── auth/                  # Đăng ký, đăng nhập, JWT + Refresh Token Rotation
│   │       ├── babies/                # Hồ sơ bé & BabyOwnershipService
│   │       ├── events/                # Timeline hợp nhất, CRUD event & GrowthEvent
│   │       ├── feed/                  # Sự kiện cho ăn (bú mẹ, bình sữa mẹ, sữa công thức)
│   │       ├── diaper/                # Sự kiện thay tã (tiểu, đại tiện, chi tiết phân)
│   │       ├── dashboard/             # Tổng hợp chỉ số trong ngày & lần gần nhất
│   │       ├── prisma/                # PrismaModule (@Global) & PrismaService
│   │       ├── common/                # Config env validation, AllExceptionsFilter, TransformInterceptor, AppLogger
│   │       ├── app.controller.ts      # GET /api/health (200 UP / 503 DOWN)
│   │       ├── app.module.ts
│   │       └── main.ts                # Bootstrap, CORS, Swagger, ShutdownHooks
│   └── web/
│       ├── Dockerfile                 # Multi-stage: base, development, builder, production
│       └── src/
│           ├── app/
│           │   ├── page.tsx           # Dashboard chính
│           │   ├── login/page.tsx     # Đăng nhập
│           │   ├── register/page.tsx  # Đăng ký
│           │   └── babies/            # Danh sách, tạo mới, chi tiết & /babies/[id]/events
│           ├── components/            # Header, QuickLogActions, FeedFormModal, DiaperFormModal
│           ├── lib/api.ts             # apiFetch, single-flight refresh lock, error mapping
│           └── providers/             # QueryClientProvider
├── packages/
│   └── shared-types/src/index.ts      # Enums & DTO/Response interfaces dùng chung
├── docs/
│   ├── project-context.md             # Ngữ cảnh dự án cho đội agent
│   └── specs/                         # Đặc tả tính năng (SPEC-*.md) và báo cáo (SPEC-*.report.md)
├── docker-compose.yml                 # Chạy api (:3000) và web (:3001)
└── .env.example                       # Biến môi trường mẫu
```

---

## 5. Kiến trúc Backend (`apps/api`)

Backend áp dụng **Clean Architecture theo Feature Module**. Mỗi module nghiệp vụ (`auth`, `babies`, `events`, `feed`, `diaper`, `dashboard`) được tách thành 4 lớp:

- **`domain/`**: Entity thuần TypeScript, domain exceptions (`BabyNotFoundException`, `ForbiddenBabyAccessException`, v.v.), và Repository Interface (`Symbol` injection token).
- **`application/`**: DTOs (`class-validator` + `@nestjs/swagger`), Use Cases (`*UseCase` đơn nhiệm), và shared services (`BabyOwnershipService`).
- **`infrastructure/`**: Cài đặt Repository bằng Prisma (`Prisma*Repository`), guards (`JwtAuthGuard`), hashing (`BcryptPasswordHasher`), token service (`JwtTokenService`).
- **`presentation/`**: Controllers RESTful (`/api/auth`, `/api/babies`, `/api/babies/:babyId/events`, `/api/babies/:babyId/feeds`, `/api/babies/:babyId/diapers`, `/api/dashboard`) và decorators (`@CurrentUser`).

### Các cơ chế nổi bật

- **Refresh Token Rotation (RTR)**: Bảng `RefreshToken` lưu token, `expiresAt`, `isRevoked`. `JWT_SECRET` và `JWT_REFRESH_SECRET` được tách biệt hoàn toàn (không fallback).
- **Environment Validation**: `validateEnv` trong `apps/api/src/common/config/env.validation.ts` kiểm tra bắt buộc `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET` và `PORT` ngay khi boot.
- **Database Error Mapping**: `prisma-exception.mapper.ts` chuyển mã lỗi PostgreSQL/Prisma (`too many clients`/`P2037`, `P1000–P1017`, `P2024`, `P2002`, `P2003`, `P2025`, `PrismaClientValidationError`) thành HTTP status chuẩn (`503`, `504`, `409`, `404`, `400`) và thông báo an toàn cho UI.
- **Healthcheck & Graceful Shutdown**: `GET /api/health` kiểm tra `SELECT 1` trên PostgreSQL (trả `200` khi `UP`, `503` khi `DOWN`); `main.ts` bật `app.enableShutdownHooks()` để `PrismaService.onModuleDestroy()` ngắt kết nối sạch khi dừng container.

---

## 6. Kiến trúc Frontend (`apps/web`)

- **Routing**: Sử dụng Next.js App Router:
  - Public: `/login`, `/register`.
  - Protected (có `<Header />`): `/` (Dashboard), `/babies` (Danh sách bé), `/babies/new`, `/babies/[id]`, `/babies/[id]/events` (Timeline + Quick Log + Create/Edit/Delete modal).
- **API Client (`apps/web/src/lib/api.ts`)**:
  - Tự động đính kèm `Authorization: Bearer <accessToken>` từ `localStorage`.
  - **Single-flight Refresh Lock (`refreshPromise`)**: Khi nhiều request cùng nhận `401`, chỉ 1 request `POST /auth/refresh` được gửi; các request khác chờ chung kết quả và retry tối đa 1 lần.
  - **Auth Redirect**: Nếu thiếu cả `accessToken` và `refreshToken` khi vào trang bảo vệ, hoặc `/auth/me` trả `401`/`403`, `clearAuthAndRedirect()` tự động xóa token và điều hướng về `/login`.
  - **Network & Non-JSON Fallback**: Bắt lỗi kết nối mạng (`NETWORK_ERROR`) và response lỗi non-JSON (`503`/`504`) để hiển thị thông báo rõ ràng trên UI.
- **Quick Log & Edit Activity**:
  - `QuickLogActions` dùng chung giữa Dashboard và Events Timeline với 6 loại chuẩn (`Feed`, `Diaper`, `Sleep`, `Medicine`, `Growth`, `Vaccine`).
  - Từ Dashboard bấm action sẽ điều hướng sang `/babies/[id]/events?type=<TYPE>` và tự mở modal tương ứng.
  - Trên Timeline hỗ trợ Edit/Delete cho mọi loại sự kiện (`FeedFormModal`, `DiaperFormModal`, và modal Event hỗ trợ `Weight (kg)` / `Height (cm)` cho `GROWTH`).

---

## 7. Mô hình dữ liệu (PostgreSQL / Prisma)

- **`User`**: Tài khoản người dùng (`email`, `password` bcrypt hash, `displayName`).
- **`RefreshToken`**: Token làm mới phục vụ RTR (`token`, `userId`, `expiresAt`, `isRevoked`).
- **`Baby`**: Hồ sơ bé (`name`, `nickname`, `gender`, `birthday`, `birthWeight`, `birthHeight`, `archived`, `ownerId`).
- **`Event`**: Bảng sự kiện trung tâm (`babyId`, `type` thuộc `EventType`, `occurredAt`, `note`, `createdBy`), có index theo `babyId`, `(babyId, type)`, `(babyId, occurredAt)`, `occurredAt`.
- **`FeedEvent`** _(1:1 với `Event`)_: `feedType` (`BREASTFEEDING`, `BREAST_MILK_BOTTLE`, `FORMULA`), `leftDuration`, `rightDuration`, `preparedVolume`, `consumedVolume`, `brand`, `stage`.
- **`DiaperEvent`** _(1:1 với `Event`)_: `status` (`PEE`, `POOP`, `BOTH`), `poopColor`, `poopConsistency`, `poopAmount`, `hasBlood`, `hasMucus`.
- **`GrowthEvent`** _(1:1 với `Event`)_: `weight` (ánh xạ tới cột `weightKg` bắt buộc), `height` (ánh xạ tới cột `heightCm` tùy chọn).
- **Models dự phòng cho roadmap**: `EventAuditLog`, `EventAttachment` (đã khai báo trong `schema.prisma`, chưa mở module API).

---

## 8. Quy trình vận hành & Kiểm thử

- **Biến môi trường**: Docker Compose (`docker-compose.yml`) đọc cấu hình từ `.env.example` qua `env_file` cho service `api`, và cấu hình `NEXT_PUBLIC_API_URL` (`http://localhost:3000/api`) cho `web`. Khi dùng DB gói nhỏ (như Aiven free tier), `DATABASE_URL` giới hạn pool qua `?sslmode=require&connection_limit=5&pool_timeout=10`.
- **Kiểm tra chất lượng**:
  - TypeScript strict (`"strict": true`) trên cả 3 package (`shared-types`, `api`, `web`).
  - Lint: `eslint . --max-warnings=0`.
  - Unit tests API: Jest (`28` test suites, `129` tests).
  - Build: `pnpm build` (`shared-types` → `nest build` → `next build`).

---

## 9. Cách thức Deploy

### 9.1. Chạy Local / Development với Docker Compose

`docker-compose.yml` sử dụng stage `development` từ `apps/api/Dockerfile` và `apps/web/Dockerfile` (mount code trực tiếp để hot-reload):

```bash
# Khởi tạo và chạy cả api (:3000) và web (:3001)
docker compose up -d --build

# Nếu có thay đổi dependencies hoặc schema.prisma trong container api
docker compose down -v && docker compose up -d --build
```

- Service `api` đọc biến môi trường từ `.env.example` (qua `env_file`).
- Service `web` mặc định dùng `NEXT_PUBLIC_API_URL=http://localhost:3000/api` để trình duyệt gọi tới API.

### 9.2. Deploy Production lên VPS (Docker)

Cả hai Dockerfile đều đã có sẵn multi-stage `production` tối ưu kích thước image:

- **`apps/api/Dockerfile` (`target: production`)**: chỉ cài `prod` dependencies, copy `dist` + Prisma Client đã generate, và khi khởi động tự chạy `prisma migrate deploy && pnpm --filter api start:prod`.
- **`apps/web/Dockerfile` (`target: production`)**: nhận `ARG NEXT_PUBLIC_API_URL` lúc `next build` để nhúng URL API public vào frontend bundle, sau đó chạy `pnpm --filter web start`.

#### Bước 1: Chuẩn bị biến môi trường `.env` trên VPS

```env
NODE_ENV=production
PORT=3000
CORS_ORIGIN=https://your-domain.com
DATABASE_URL="postgresql://user:password@host:5432/baby_tracker?sslmode=require&connection_limit=5&pool_timeout=10"
JWT_SECRET="replace-with-strong-random-secret-1"
JWT_REFRESH_SECRET="replace-with-strong-random-secret-2"
JWT_EXPIRES_IN="1d"
JWT_REFRESH_EXPIRES_IN="7d"
```

> **Lưu ý**: `JWT_SECRET` và `JWT_REFRESH_SECRET` phải khác nhau; `CORS_ORIGIN` bắt buộc phải khai báo ở `production`. Nếu dùng Aiven free tier giữ `connection_limit=5`; nếu tự host Postgres trên VPS có thể tăng lên `connection_limit=15`.

#### Bước 2: Build Docker image production

```bash
# Build API image
docker build -f apps/api/Dockerfile --target production -t baby-tracker-api:latest .

# Build Web image (bắt buộc truyền NEXT_PUBLIC_API_URL lúc build)
docker build -f apps/web/Dockerfile --target production \
  --build-arg NEXT_PUBLIC_API_URL=https://your-domain.com/api \
  -t baby-tracker-web:latest .
```

#### Bước 3: Chạy container & Reverse Proxy (HTTPS)

- Chạy `baby-tracker-api` (port nội bộ `3000`) với `--env-file .env` và `baby-tracker-web` (port nội bộ `3000` / map `3001:3000`).
- Đặt **Caddy** hoặc **Nginx** phía trước để cấp SSL (Let's Encrypt) và định tuyến:
  - `https://your-domain.com/api/*` và `/docs` → `api:3000`
  - `https://your-domain.com/*` → `web:3000`
- Cấu hình healthcheck trỏ về `GET /api/health` (trả `200` khi DB `UP`, `503` khi DB `DOWN`).

#### Lưu ý khi Deploy Migration & Tự host DB

- **Thứ tự deploy khi có migration mới**: Stage `production` của API tự động chạy `prisma migrate deploy` trước khi start app. Đảm bảo chỉ dùng migration tăng tiến (additive-only) để không ảnh hưởng dữ liệu cũ.
- **Nếu tự host PostgreSQL trên VPS** (khuyến nghị VPS tối thiểu **2 vCPU / 4 GB RAM / 40 GB SSD**):
  - Không expose port `5432` ra `0.0.0.0` (chỉ giao tiếp qua mạng Docker nội bộ, dùng SSH tunnel khi cần quản trị).
  - Gắn named volume bền vững cho `/var/lib/postgresql/data` và thiết lập cron `pg_dump` backup định kỳ ra ngoài VPS.
