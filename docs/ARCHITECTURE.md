
# SPARO Travel architecture

| Workspace | Responsibility |
| --- | --- |
| `apps/web` | Customer-facing Next.js App Router application |
| `apps/admin` | Separate administration Next.js App Router application |
| `apps/api` | NestJS REST API, Prisma Client, PostgreSQL schema, and migrations |
| `packages/ui` | Shared Tailwind v4 brand theme, shadcn/ui configuration, and UI primitives |
| `packages/types` | Shared API contracts |
| `packages/config` | Shared TypeScript profiles and ESLint baseline |
| `infrastructure/docker` | Local PostgreSQL 17 Compose service and persistent volume |

The apps have separate scripts, ports, and build outputs. They run on the host for local watch mode. Docker binds PostgreSQL to loopback. Both frontend apps compile shared UI source and use the six master-spec colors. Nginx and deployment infrastructure are scheduled for Phase 10.

## Customer homepage

- The App Router renders one homepage at `/en` and `/ar` with document-level language and direction. `/` redirects to English. `home/messages.ts` supplies shared UI translations. The locale helper formats EGP and calendar dates using `Intl`.
- Shared UI provides button, card, input, select, badge, section heading, empty-state, and skeleton primitives. The homepage composes server-rendered sections with client components for local trip filtering, mobile navigation, and the account dialog. The theme uses navy `#020D1D`, deep blue `#102B4B`, orange `#FF8A00`, gold `#FFB800`, white `#FFFFFF`, and gray `#B8C4D2`.
- The supplied original square JPEG is served through Next.js Image. The cover informed the palette and photographic treatment. The smaller destination assets and hero are generated destination illustrations stored as WebP. The hero is preloaded, card images load on demand, and fonts use local system stacks.
- `HomeContentSource` supplies typed editorial homepage data and ordered sections. The homepage reads featured destinations, accommodation, and the destination picker from the public catalog API. Example packages and offers are separate from the published catalog. The date and trip type remain planning inputs. A future CMS adapter can map approved hero assets, bilingual copy, and section order to the existing content contract.
- `SPARO_SITE_URL` sets the origin for canonical URLs, language alternates, and Open Graph image URLs. Homepage indexing and sitemap publication require `SPARO_ENABLE_INDEXING=true`, production mode, and a request Host matching the configured public HTTPS origin. Preserve the public Host when proxying production requests. Local previews and other locale pages retain noindex. `SPARO_CONTACT_EMAIL` enables the contact link.
- IN Trip's search-first flow and destination discovery informed the homepage hierarchy. Richter was inaccessible during the reference review. [IN Trip](https://in-trip.com/)

## Backend modules

- `config` owns environment parsing and dependency injection.
- `database` exports a single Prisma service for domain modules. The service warms the connection asynchronously and disconnects on application shutdown.
- `health` owns the version-neutral `GET /health` liveness and `GET /health/ready` readiness probes. Readiness shares one in-flight Prisma query and bounds each probe's wait. It reports database connectivity.
- `auth` owns credential verification, customer registration, sessions, login throttling, and the global session and permission guards.
- `identity` owns administrative account and role management and the explicit initial Super Admin command. `customers` owns the authenticated customer's profile.
- `common/http` holds request logging, the exception filter, and list-query pagination and text filtering. Filter queries have bounded page sizes and escape LIKE wildcards.
- `bootstrap.ts` configures URI versioning for application routes under `/api/v1`, Swagger UI at `/api/docs`, and OpenAPI JSON at `/api/docs/openapi.json`. Global validation transforms DTOs and rejects undeclared fields. Error responses use `{ error: { status, message, requestId } }`. Operational probes retain their status-only bodies. JSON logs correlate requests using `X-Request-Id` and omit request bodies, query strings, and connection details.

`catalog` owns public reads, administrative catalog writes, seasonal rate estimates, and media storage and publication. Booking and CMS stay at the schema stage.

## Database relationships and constraints

| Domain | Relationships and constraints |
| --- | --- |
| Identity and RBAC | Users default to `CUSTOMER`. A one-to-one customer profile links to a customer account. User-role and role-permission joins have composite primary keys. Typed foreign keys and checks restrict role assignments to administrative accounts and profiles to customer accounts. The migration creates the system role `SUPER_ADMIN`. |
| Catalog | Destinations and hotels are many-to-many. A package belongs to one destination, and its hotel options must be linked to that destination. Hotels own room types and room types own seasonal prices. PostgreSQL excludes overlapping room price periods using half-open date ranges `[startsOn, endsBefore)`. Publication enums support draft, published, and archived states. |
| Trips and offers | Packages have bilingual itineraries, services, add-ons, and media. Schedules belong to fixed-date packages and carry a manual booking flag and internal capacity. Fixed-date requests must select an open schedule matching their dates. On-demand requests supply dates. New requests also require an open package. Capacity has no effect on that decision. Offer-package links define eligibility. At insertion, PostgreSQL checks offers have published status and that the statement time is in `[startsAt, endsAt)`. Percentage discounts are capped at 100. |
| Booking history | A request may reference a registered customer and always stores contact details. Composite foreign keys verify the selected package, destination, hotel, room, schedule, offer, and add-ons agree. Referenced records are protected from hard deletion. Booking status can change independently of history, and a customer link can be cleared. |
| Content and operations | Media assets can be reused in catalog galleries and localized CMS content. Homepage section types are enumerated, with visibility and ordering on sections and one content row per locale. Settings persist JSON values. Audit events store actor and entity references and are indexed for lookup. |

Catalog text uses explicit Arabic and English fields. CMS content uses `AR` and `EN` rows. Prices use `Decimal(14,2)` and the currency enum currently supports only EGP. Travel dates use PostgreSQL `date`. Offer windows and event timestamps use `timestamptz`.

The immutable version-1 booking snapshot stores selections, included services, selected add-ons, and offer details. The pricing columns retain price per traveler, discount, and estimated total. A future booking writer will create the request and its add-on rows in one transaction. The `addOns` array must be sorted by add-on UUID and match the stored rows, with each item carrying `addOnId`, `quantity`, `nameAr`, `nameEn`, and a two-decimal `unitPrice` string. Deferred constraints check the match at commit. PostgreSQL triggers prevent rewriting or deleting historical pricing and selections. The booking phase owns server-side price calculation and construction of the snapshot from live catalog data.

## Database workflow and configuration

- Set `SPARO_POSTGRES_PASSWORD` before starting Compose, then create the dedicated local database with `docker compose -f infrastructure/docker/compose.yaml exec -T postgres createdb -U sparo sparo_phase1_dev`. The creation command is needed once per volume. Follow the [PowerShell setup in the README](../README.md#getting-started-on-windows) to configure the password and connection URL.
- Copy `apps/api/.env.example` to `apps/api/.env` for development. `DATABASE_URL` selects the target PostgreSQL database. It is required in production. Local liveness remains available with the variable unset. `API_HOST` defaults to `127.0.0.1` and `API_PORT` to `4000`.
- Run `pnpm db:validate`, `pnpm db:generate`, and `pnpm db:deploy`. Deploy applies pending migrations without reset. Use `pnpm --filter @sparo/api exec prisma migrate status` to verify the target. Author future migrations on a development database using `pnpm db:migrate --name <name>`.
- The initial migration includes PostgreSQL checks, triggers, and the `btree_gist` extension for date-range exclusion. The migration role needs permission to install the trusted extension in its target database.
- After `pnpm --filter @sparo/api build`, run `pnpm --filter @sparo/api test` for the API checks. Set `TEST_DATABASE_URL` to the dedicated migrated database to include live readiness. Run `pnpm --filter @sparo/api test:db` with the same URL for database constraint tests. Test fixtures are rolled back.

## Authentication and authorization

Passwords use Argon2id with 19 MiB memory, two iterations, and one lane. New credentials require a strong passphrase of at least 15 characters. Login validates the expected account kind and uses the same error for unknown, invalid, disabled, and wrong-kind credentials. Customer registration returns the same accepted response for a new or existing address and requires a separate login. The database enforces the customer/admin distinction.

Login generates a fresh random session token and revokes the session previously held by that browser. The database stores its SHA-256 digest and expiration. The browser receives an HTTP-only, host-only, SameSite=Lax cookie. Production additionally uses HTTPS, Secure, and the `__Host-` cookie prefix. Sessions expire after a fixed lifetime and are checked against revocation and current account status on every request. Logout, owner-scoped session deletion, logout-all, and account deactivation invalidate sessions server-side.

Unsafe API requests require an exact trusted Origin. Session-authenticated writes also require the session-bound `X-CSRF-Token`. Login and `GET /api/v1/auth/me` provide the CSRF value. Clients keep it in memory and send requests with credentials included. The session secret stays in the cookie and is never returned in JSON. Keep browser clients and the API on the same site for SameSite cookies. Use the same local hostname across services.

PostgreSQL shares authentication limits across API instances. Login allows up to 40 requests per source IP and 12 per normalized account in a 15-minute window. Registration allows 10 per IP. The API trusts the socket address unless configured with exact reverse-proxy addresses. Configure ingress so clients cannot connect through a trusted proxy address without passing through that proxy. Expired throttle and expired or revoked session rows can be purged by database maintenance.

Routes are denied by default. Public routes opt in explicitly, customer routes require the customer kind, and administrative routes declare granular permissions. Each protected request reads current assignments. The system role `SUPER_ADMIN` grants full administrative access. Other administrators can delegate only permissions they hold and cannot assign themselves roles or modify permissions on a role they hold. Privilege changes recheck the acting session and serialize in PostgreSQL so concurrent requests cannot bypass last-Super-Admin protections. Administrative mutations and initial provisioning write audit events without credentials.

| Environment variable | Purpose |
| --- | --- |
| `AUTH_ALLOWED_ORIGINS` | Comma-separated exact browser origins. Defaults to local ports 3000, 3001, and 4000 on localhost and 127.0.0.1. Required with HTTPS origins in production. |
| `AUTH_SESSION_HOURS` | Absolute session lifetime in hours. Defaults to 24, allowed range 1–168. |
| `AUTH_TRUSTED_PROXY_IPS` | Optional comma-separated IP addresses for trusted reverse proxies. |
| `SPARO_SUPER_ADMIN_EMAIL`, `SPARO_SUPER_ADMIN_NAME`, `SPARO_SUPER_ADMIN_PASSWORD` | One-time provisioning inputs. Supply them only to the explicit command. |

The [README provisioning instructions](../README.md#initial-super-admin) cover the command and credential handling. Password and CSRF design references are the [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html).

## Catalog publication and media

Destinations, hotels, and room types start as drafts. Unpublishing returns a record to draft. Archiving retains the record, closes hotel or room enquiries, and removes it from public views. A published hotel is visible only through an active link to a published destination. A published room inherits hotel visibility. Room inventory stays internal. Unlinking toggles the association's `isActive` flag, preserving existing package and booking references. Catalog mutations use the existing permission and CSRF guards and write audit events in the same transaction as the change.

Public lists return `{ items, page, pageSize, total }` and use deterministic ordering. Public reads select explicit DTO fields, including both languages. The hotel details page can request a date-specific room estimate. PostgreSQL rejects overlapping rates. Each estimate clips the stored half-open date ranges to the requested stay, sums with Prisma Decimal, and returns a decimal string only when every night is priced. An estimate describes price only. Public visibility and estimates are fetched on request so publication changes take effect without rebuilding the site.

Catalog media uploads use multipart form data with a `file` part and optional `altAr`, `altEn`, and `cover` fields. Images are signature-checked and re-encoded as WebP with bounded decode dimensions. MP4 and WebM are recognized by signature and served with explicit media types, byte-range support, `nosniff`, and sandbox headers. Uploads are capped at 20 MiB. A generated UUID and server-selected extension identify the binary in the configurable `CatalogStorage` adapter. Its local implementation writes outside the web root. PostgreSQL stores metadata and relationships. Detaching a shared asset removes its public visibility when no published association remains. Retained binaries allow reference-aware storage maintenance.

The web fetches catalog content server-side using `SPARO_CATALOG_API_URL`. The same-origin `/catalog-media/:id` route forwards permitted media responses and range requests while preserving publication checks. Listings, detail pages, galleries, room cards, and pricing support both locales. Empty data and service failures show distinct states. See the [README API guide](../README.md#api-documentation).

Media hardening reference. [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
