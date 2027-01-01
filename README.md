# SPARO Travel

**Adventure Has a Name.**

SPARO Travel is a bilingual platform for domestic tourism in Egypt. Its customer website supports English left-to-right and Arabic right-to-left layouts, with published destinations, hotels, rooms, and seasonal pricing in EGP.

## What is implemented

- Responsive customer website with a branded homepage, destination and hotel listings, detail pages, and image and video galleries.
- Destination, hotel, room, and seasonal price management APIs with publication, archival, and search. PostgreSQL prevents overlapping room rates and preserves historical booking references when catalog associations change.
- Public catalog reads and date-specific room price estimates. Public responses omit inventory counts.
- Administrative login, customer registration and login, customer profiles, session management, and role-based access control.
- PostgreSQL and Prisma migrations, secured media uploads and delivery, health checks, and Swagger/OpenAPI documentation.

The admin Next.js application is a working shell. The dashboard UI and customer sign-in pages are planned. Homepage package and offer cards use labeled sample content. Package and offer management, booking requests, and the CMS are planned.

## Technology stack

| Technology | Version in this repository |
| --- | --- |
| Node.js | 24.x, validated with 24.11.1 |
| pnpm | 11.25.0 |
| TypeScript and ESLint | 5.9.3 and 9.39.5 |
| Next.js App Router and React | 16.5.3 and 19.3.1 |
| Tailwind CSS | 4.3.5, with shadcn/ui foundations in source |
| NestJS and NestJS Swagger | 11.2.16 and 11.4.8 |
| Prisma CLI and Client | 6.19.3 |
| PostgreSQL | 17, validated with 17.12 |
| Argon2id implementation | @node-rs/argon2 2.2.2 |
| Media validation and image processing | file-type 21.3.4 and Sharp 0.34.5 in the API |
| Docker Compose | Validated with v5.1.4 |

Dependency resolutions are recorded in [pnpm-lock.yaml](pnpm-lock.yaml).

## Repository structure

| Path | Responsibility |
| --- | --- |
| [apps/web](apps/web) | Customer website and server-side public catalog integration |
| [apps/admin](apps/admin) | Independently buildable administrative application shell |
| [apps/api](apps/api) | NestJS REST API, identity and catalog services, Prisma schema, and migrations |
| [packages](packages) | Shared UI primitives, TypeScript contracts, lint, and compiler configuration |
| [infrastructure](infrastructure) | Docker Compose configuration for the development database |
| [docs](docs) | [Project specification](docs/PROJECT_SPEC.md), [architecture](docs/ARCHITECTURE.md), and [implementation progress](docs/IMPLEMENTATION_PROGRESS.md) |

## Getting started on Windows

Install Git, Node.js 24, PowerShell 7, and Docker Desktop with Linux containers and the Docker Compose plugin. Start Docker Desktop. If you already have the checkout, open its root in PowerShell and skip the clone.

```powershell
git clone https://github.com/samo388/Sparo_travel.git
Set-Location Sparo_travel
npm install --global pnpm@11.25.0
pnpm install --frozen-lockfile
```

### Configure local development

Copy the examples if local environment files do not already exist. The commands below keep the database password in the current PowerShell session.

```powershell
foreach ($appName in 'api', 'web', 'admin') {
    if (-not (Test-Path "apps/$appName/.env")) {
        Copy-Item "apps/$appName/.env.example" "apps/$appName/.env"
    }
}

$env:SPARO_POSTGRES_PASSWORD = Read-Host 'Local PostgreSQL password' -MaskInput
$escapedDbPassword = [Uri]::EscapeDataString($env:SPARO_POSTGRES_PASSWORD)
$devDatabaseUrl = "postgresql://sparo:${escapedDbPassword}@127.0.0.1:5432/sparo_phase1_dev?schema=public"
$env:DATABASE_URL = $devDatabaseUrl
```

On a new setup, choose a unique local password and save it in your credential manager. On an existing setup, enter the password for the current PostgreSQL volume. Setting the Compose variable does not rotate an existing database password. Re-enter the same value when switching to a new PowerShell session, or set the API connection URL in the ignored `apps/api/.env` file.

### Start the database and run migrations

```powershell
docker compose -f infrastructure/docker/compose.yaml up -d --wait
docker compose -f infrastructure/docker/compose.yaml exec -T postgres createdb -U sparo sparo_phase1_dev
pnpm db:deploy
pnpm dev
```

Run `createdb` once per volume. If the database already exists, continue with `pnpm db:deploy`. The development database has a historical name and runs all migrations through Phase 4. PostgreSQL binds to `127.0.0.1:5432`.

| Service | Local address |
| --- | --- |
| English website | [localhost:3000/en](http://localhost:3000/en) |
| Arabic website | [localhost:3000/ar](http://localhost:3000/ar) |
| Admin shell | [localhost:3001](http://localhost:3001) |
| Swagger UI | [127.0.0.1:4000/api/docs](http://127.0.0.1:4000/api/docs) |
| OpenAPI JSON | [127.0.0.1:4000/api/docs/openapi.json](http://127.0.0.1:4000/api/docs/openapi.json) |
| Health and readiness | [Liveness](http://127.0.0.1:4000/health), [Readiness](http://127.0.0.1:4000/health/ready) |

Use `pnpm --filter @sparo/api dev`, `pnpm --filter @sparo/web dev`, or `pnpm --filter @sparo/admin dev` to start one service. Stop PostgreSQL with `docker compose -f infrastructure/docker/compose.yaml down`. The named volume persists.

## Environment variables

| Variable | Where used | Purpose |
| --- | --- | --- |
| `SPARO_POSTGRES_PASSWORD` | Compose, required | Initializes the local PostgreSQL role password on a new volume |
| `DATABASE_URL` | API and Prisma | PostgreSQL connection URL for migrations and database-backed features |
| `API_HOST`, `API_PORT` | API | Bind address and port, defaulting to `127.0.0.1:4000` |
| `AUTH_ALLOWED_ORIGINS` | API | Comma-separated exact browser origins. Required as HTTPS origins in production |
| `AUTH_SESSION_HOURS` | API | Absolute session lifetime, defaulting to 24 hours |
| `AUTH_TRUSTED_PROXY_IPS` | API | Optional allowlist of reverse-proxy IP addresses |
| `CATALOG_MEDIA_DIR` | API | Local upload storage root, defaulting to `apps/api/.catalog-media` |
| `SPARO_CATALOG_API_URL` | Web server | Public catalog API origin, defaulting to `http://127.0.0.1:4000` |
| `SPARO_SITE_URL` | Web server | Confirmed public origin for canonical URLs and language alternates |
| `SPARO_ENABLE_INDEXING` | Web server | Explicit opt-in. Homepage indexing requires `true`, a production build, and a request host matching the configured public HTTPS origin. |
| `SPARO_CONTACT_EMAIL` | Web server | Optional published contact address |
| `NEXT_PUBLIC_API_URL` | Web and admin examples | Reserved for browser API requests. Current web catalog reads run on the server |
| `NODE_ENV` | API runtime | Production mode requires a database URL and enables Secure cookies |
| `SPARO_SUPER_ADMIN_EMAIL`, `SPARO_SUPER_ADMIN_NAME`, `SPARO_SUPER_ADMIN_PASSWORD` | Provisioning command | One-time administrator inputs |
| `TEST_DATABASE_URL`, `AUTH_TEST_DATABASE_URL`, `CATALOG_TEST_DATABASE_URL` | API tests | Data sources for health/database, auth, and catalog suites |

Keep upload storage outside public static directories. Commit the `.env.example` templates and keep populated environment files local.

## Build and test

From the repository root, with `DATABASE_URL` set to your local development database:

```powershell
pnpm db:validate
pnpm db:generate
pnpm typecheck
pnpm lint
pnpm build
pnpm --filter @sparo/web test
pnpm --filter @sparo/api test
```

For the PostgreSQL integration test and live readiness check, point `TEST_DATABASE_URL` at the migrated development database. The database test rolls back its fixtures.

```powershell
$env:TEST_DATABASE_URL = $env:DATABASE_URL
pnpm --filter @sparo/api test
pnpm --filter @sparo/api test:db
```

The auth and catalog suites require separate local databases with the exact names below. Run the creation commands once per volume, or skip creation if the databases already exist.

```powershell
docker compose -f infrastructure/docker/compose.yaml exec -T postgres createdb -U sparo sparo_phase2_test_dev
docker compose -f infrastructure/docker/compose.yaml exec -T postgres createdb -U sparo sparo_phase4_test_dev

$env:AUTH_TEST_DATABASE_URL = "postgresql://sparo:${escapedDbPassword}@127.0.0.1:5432/sparo_phase2_test_dev?schema=public"
$env:CATALOG_TEST_DATABASE_URL = "postgresql://sparo:${escapedDbPassword}@127.0.0.1:5432/sparo_phase4_test_dev?schema=public"
try {
    $env:DATABASE_URL = $env:AUTH_TEST_DATABASE_URL
    pnpm db:deploy
    if ($LASTEXITCODE -ne 0) { throw 'Auth test database migration failed' }
    $env:DATABASE_URL = $env:CATALOG_TEST_DATABASE_URL
    pnpm db:deploy
    if ($LASTEXITCODE -ne 0) { throw 'Catalog test database migration failed' }
} finally {
    $env:DATABASE_URL = $devDatabaseUrl
}

pnpm --filter @sparo/api test:auth
pnpm --filter @sparo/api test:catalog
```

To author a future migration locally use `pnpm db:migrate --name <migration-name>`. Use `pnpm db:deploy` to apply committed migrations.

## API documentation

Open [Swagger UI](http://127.0.0.1:4000/api/docs) or use the [OpenAPI document](http://127.0.0.1:4000/api/docs/openapi.json) after starting the API. Application endpoints are versioned under `/api/v1`. The operational health endpoints are version-neutral.

Public catalog routes live under `/api/v1/catalog`. Lists share a response with items, page, page size, and total.

| Public route | Use |
| --- | --- |
| `GET /destinations` and `GET /destinations/:slug` | List or retrieve published destinations. Lists accept `search`, `featured`, `page`, and `pageSize`. |
| `GET /hotels` and `GET /hotels/:slug` | List or retrieve published hotels. Lists accept `search`, `destination`, `page`, and `pageSize`. |
| `GET /hotels/:slug/rooms` | List published room types for a hotel. |
| `GET /hotels/:slug/rooms/:code/pricing` | Estimate a 1–366 night stay using `startsOn` and `endsBefore` in `YYYY-MM-DD` format. |
| `GET /media/:id` | Read published media, including byte ranges for video. |

Administrative catalog routes live under `/api/v1/admin`. Destination and hotel routes use resource-specific read, create, update, and delete permissions. Rooms require `rooms.manage`, pricing requires `pricing.manage`, and media writes require `media.manage` plus write permission for the owning record.

## Initial Super Admin

Verify that `DATABASE_URL` points at the intended database, apply migrations, and build the API. Provisioning is explicit and runs once per database. Supply the administrator's email, display name, and a strong passphrase using the following prompts.

```powershell
pnpm db:deploy
pnpm --filter @sparo/api build

$env:SPARO_SUPER_ADMIN_EMAIL = Read-Host 'Administrator email'
$env:SPARO_SUPER_ADMIN_NAME = Read-Host 'Administrator display name'
$env:SPARO_SUPER_ADMIN_PASSWORD = Read-Host 'Administrator passphrase' -MaskInput
try {
    pnpm --filter @sparo/api auth:provision
} finally {
    Remove-Item Env:SPARO_SUPER_ADMIN_EMAIL, Env:SPARO_SUPER_ADMIN_NAME, Env:SPARO_SUPER_ADMIN_PASSWORD
}
```

Use `POST /api/v1/auth/admin/login` for administrative accounts and `POST /api/v1/auth/customer/login` for customers. Session-authenticated writes require a trusted Origin and the `X-CSRF-Token` issued at login or returned from `GET /api/v1/auth/me`.

## Development status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Monorepo setup and architecture | Complete |
| 1 | Database schema and backend foundation | Complete |
| 2 | Authentication and RBAC | Complete |
| 3 | Design system and customer homepage | Complete |
| 4 | Destinations, hotels, and room management | Complete |
| 5 | Packages, seasonal pricing, and offers | Planned |
| 6 | Booking request workflow | Planned |
| 7 | Admin dashboard and CMS | Planned |
| 8 | Localization and responsive refinement | Planned |
| 9 | Testing, security, and performance | Planned |
| 10 | VPS deployment and CI/CD | Planned |

## Deployment

The repository includes local development infrastructure. Production deployment is neither configured nor approved. See [implementation progress](docs/IMPLEMENTATION_PROGRESS.md) for the completed scope.

## Security

- Argon2id password hashing, PostgreSQL-backed authentication throttling, and generic login failures.
- HTTP-only, host-only session cookies. Production adds Secure and uses the `__Host-` prefix. PostgreSQL stores token digests. The API enforces session expiry and revocation.
- Origin validation and session-bound CSRF tokens for authenticated writes. Permissions are checked server-side, with safeguards for the last Super Admin and audit logs for privileged changes.
- Media uploads require permissions, enforce file and size limits, validate signatures, and re-encode images. The API uses generated storage keys and serves only media linked to published catalog data.

## License

Licensing has not yet been specified.
