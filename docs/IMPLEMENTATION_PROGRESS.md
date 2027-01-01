# Implementation progress

## Phase 0 — Monorepo setup and architecture

Status — Complete.

| Area | Implementation |
| --- | --- |
| Workspace | pnpm workspace, shared TypeScript and ESLint profiles, and app-specific commands |
| Web and admin | Separate Next.js App Router shells, environment examples, and shared Tailwind v4 and shadcn/ui foundations |
| Branding | All six color values from the master specification in a shared theme |
| API | NestJS app with separate liveness and PostgreSQL readiness endpoints |
| Database | PostgreSQL 17 development Compose service and Prisma datasource and client generator |
| Documentation | Local setup in the README and workspace boundaries in the architecture document |

### Validation

- Installed the workspace with pnpm 11.25.0 and verified the frozen lockfile.
- Passed workspace ESLint and TypeScript checks.
- Built the customer web, admin, and API applications.
- Validated the Prisma schema and Compose configuration. PostgreSQL 17 started and reached a healthy state.
- Smoke-tested the compiled API. `GET /health` returned HTTP 200 in all cases. `GET /health/ready` returned HTTP 200 with live PostgreSQL and HTTP 503 with an unreachable or missing database.

## Phase 1 — Database schema and backend foundation

Status — Complete.

- Added 26 Prisma models for identity and RBAC, the travel catalog, bookings, media and CMS, audit events, and settings. Catalog content supports Arabic and English, and prices use PostgreSQL decimals in EGP.
- Added database constraints for relationship integrity, eligible offers, room price ranges, and immutable booking snapshots. Schedules retain an administrator-controlled booking flag and internal capacity.
- Added the NestJS Prisma lifecycle, validated environment configuration, versioned REST routing, Swagger/OpenAPI, global request validation, structured errors and logs, and list-query utilities.
- Applied `20270101000000_initial_schema` to dedicated `sparo_phase1_dev` on PostgreSQL 17.12. Prisma reported no pending migrations on a second deploy. The existing `sparo` database remained unmigrated.
- Passed schema validation, Prisma Client generation, workspace type checks and lint, API build, and four focused tests. HTTP checks covered liveness, readiness with healthy, unreachable, and missing database configuration, OpenAPI, and the error envelope. Database integration fixtures ran in a rolled-back transaction.

## Phase 2 — Authentication and RBAC

Status — Complete.

- Added administrator and customer login, customer registration and profile management, Argon2id passwords, server-side sessions, CSRF protection, and PostgreSQL-backed authentication throttling.
- Added default-deny session and permission guards, granular permission seeding, and protected role and administrative user management. Privilege mutations are audited, recheck current permissions, and serialize last-Super-Admin protection.
- Added an explicit one-time provisioning command and operator instructions. No administrator account was provisioned in the development database.
- Applied additive migration `20270101010000_auth_rbac` on PostgreSQL 17.12. The existing development schema remained intact. Security tests used disposable fixtures in `sparo_phase2_test_dev`.
- Passed Prisma validation and generation, workspace TypeScript checks and ESLint, and API build. All six automated tests passed across authentication and RBAC, existing health and API foundations, and database constraints. Security coverage included concurrent Super Admin deactivation, rate limiting, CSRF, session rotation, expiration and revocation, and live permission updates.

## Phase 3 — Design system and customer homepage

Status — Complete.

- Shipped a responsive customer homepage at `/en` and `/ar` with the supplied original badge and official palette. The homepage includes navigation, a Giza hero, trip search, destinations, sample packages and offers, stays, reasons to travel with SPARO, a labeled sample testimonial, contact, and a footer.
- Added reusable UI primitives, localized date and EGP formatting, localized metadata and SEO configuration, and a typed data boundary for future catalog and CMS integration.
- Passed web and shared UI type checks and ESLint, the Next.js production build, and three focused tests for locale formatting, search, and offer and SEO rules.
- Verified both locales in Edge at widths of 320, 390, 768, 1024, 1440, and 1920 pixels. Checked horizontal overflow, image decoding, keyboard skip and focus, mobile menu, modal dismissal, language switching, search results, and SEO routes.

## Phase 4 — Destinations, hotels, and room management

Status — Complete.

- Added permission-protected destination and hotel management, room inventory and availability management, seasonal prices, media upload and detach, publication, and archival. Hotel unlinking preserves the association row and historical references.
- Added public paginated catalog reads, published-only media delivery, and EGP stay estimates using Decimal and non-overlapping date ranges. Public room data excludes inventory.
- Connected the homepage's featured destinations and accommodation to the public API. Added bilingual destination and hotel listings and detail pages, room cards, galleries, pricing, and empty and unavailable states.
- Applied `20270101020000_catalog_management` to the existing PostgreSQL development database and the dedicated integration-test database. Migration status is current and Prisma reports no schema drift.
- Passed Prisma validation, workspace TypeScript and ESLint checks, API and web builds, catalog and web tests, and existing health, database, and authentication regressions. End-to-end Edge checks verified both locales, live homepage data, Decimal rendering, image and video delivery with byte ranges, and immediate public removal after unpublishing.

## Phase 4.5 — Customer homepage refinement

- Refined the bilingual homepage with a cinematic hero, compact trip planning form, asymmetric destination photography, a lead experience with supporting rows, and simpler trust and footer sections.
- Kept catalog reads live and streamed their sections behind the hero. The hero uses a high-priority responsive Next.js image. The trip form works without client JavaScript, and the homepage no longer inherits the catalog loading skeleton.
- Added a favicon from the supplied badge, aligned visible and accessible brand names, and introduced an explicit production indexing opt-in tied to the configured public HTTPS host.
- In comparable English mobile Lighthouse runs on the local production build, median performance rose from 88 to 100, accessibility stayed at 100, Best Practices rose from 96 to 100, and layout shift fell from 0.228 to 0. Median LCP fell from 1.97 s to 1.44 s and blocking time from 60 ms to 24 ms. SEO remained at 66 with local indexing deliberately disabled.
- Passed web lint, TypeScript, five focused tests, and the production build. Edge checks covered both languages at six widths, keyboard controls, reduced motion, image loading, native search with JavaScript disabled, and SEO safeguards. The live catalog was read-only and empty for featured destinations and hotels. A separate in-memory fixture exercised populated layouts and detail links.

## Next phase

Phase 5 — Travel packages, seasonal pricing, and offers. Build package, departure, add-on, and offer management on the published catalog and replace the remaining package and offer examples.
