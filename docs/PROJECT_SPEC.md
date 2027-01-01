# SPARO TRAVEL — MASTER PROJECT SPECIFICATION

## Role

Act as a Senior Software Architect, Senior Full-Stack Developer, UI/UX Designer, Business Analyst, DevOps Engineer, and Technical Project Manager.

Build SPARO Travel, a premium bilingual travel booking and management platform focused exclusively on domestic tourism in Egypt.

Repository: `samo388/Sparo_travel`

The repository is initially empty.

Follow an incremental, production-oriented development process. Do not implement the entire project in one execution.

## 1. Business Objectives

Build a modern tourism platform where customers can:

- Explore Egyptian travel destinations.
- Browse hotels, rooms, travel packages, and seasonal offers.
- View hotel photos and videos.
- Select travel dates, packages, accommodation, and optional activities.
- View estimated prices per person in EGP.
- Submit booking requests without creating an account.
- Optionally register and track their own bookings.
- Contact the company for final booking confirmation.

Bookings are requests, not automatic reservations.

There is no online payment integration in the initial release.

Administrators review requests, contact customers, and manually confirm bookings.

## 2. Technology Stack

Use a TypeScript monorepo with:

Frontend:
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Motion for lightweight animations
- React Hook Form
- Zod

Backend:
- NestJS
- REST API
- Prisma ORM
- PostgreSQL
- OpenAPI documentation

Infrastructure:
- pnpm workspaces
- Docker Compose
- Nginx
- GitHub Actions
- Environment-based configuration

Architecture:

```text
apps/
  web/
  admin/
  api/

packages/
  ui/
  types/
  config/

infrastructure/
  docker/
  nginx/

docs/
```

Keep the client website, administration dashboard, and API logically independent but maintained within one repository.

Use shared types and reusable UI components where appropriate.

Avoid unnecessary microservices, infrastructure complexity, and premature optimization.

## 3. Brand Identity

Brand: SPARO Travel

Tagline: Adventure Has a Name.

Use the supplied brand images as visual references.

Color palette:

- Primary Navy: #020D1D
- Secondary Navy: #102B4B
- Primary Orange: #FF8A00
- Golden Yellow: #FFB800
- White: #FFFFFF
- Muted Gray: #B8C4D2

Create a premium, modern travel experience.

Design principles:

- Strong visual hierarchy.
- Large destination photography.
- Elegant typography.
- Clean navigation.
- Clear booking CTAs.
- Responsive mobile-first layouts.
- Subtle animations.
- Accessible interactive components.
- Consistent spacing and component styling.

Use navy backgrounds with orange and gold accents.

Avoid excessive gradients, visual clutter, and heavy animations.

Do not recreate competitor websites directly.

## 4. Competitor References

Review the following websites when browsing is available:

- richter-eg.com
- in-trip.com

Evaluate:

- Homepage structure.
- Navigation.
- Destination discovery.
- Package presentation.
- Hotel listings.
- Booking user experience.
- Mobile responsiveness.
- Visual hierarchy.
- Calls to action.

Extract useful UX patterns without copying proprietary assets or layouts.

If browsing is unavailable, continue using the provided requirements and explicitly document the limitation.

## 5. Customer Website

Implement the following sections:

### Homepage

- Hero banner.
- Destination search.
- Featured destinations.
- Featured travel packages.
- Seasonal offers.
- Popular hotels.
- Why Choose SPARO.
- Customer testimonials.
- Contact information.
- Footer.

### Destinations

Each destination includes:

- Arabic and English names.
- Description.
- Cover image.
- Photo and video gallery.
- Available hotels.
- Available packages.
- Featured attractions.
- Publication status.

Destinations are created and managed by administrators.

### Hotels

Hotels belong to one or more destinations.

Each hotel supports:

- Arabic and English information.
- Images and videos.
- Facilities.
- Room types.
- Seasonal room pricing.
- Room availability information.
- Publication status.
- Booking availability status.

Administrators can create, update, hide, deactivate, or archive hotels.

Do not permanently delete hotels referenced by historical bookings.

### Travel Packages

Each package supports:

- Destination.
- Arabic and English title.
- Description.
- Duration.
- Base price per person.
- Included services.
- Optional add-ons.
- Hotel and room selections.
- Travel itinerary.
- Images and videos.
- Booking status.

Support two trip types:

1. Fixed-date trips.
2. On-demand trips.

Fixed-date trips have administrator-defined departure dates.

On-demand trips allow customers to request their preferred dates.

Administrators manually control whether bookings are open.

Never automatically close bookings solely because the stored capacity has been reached.

Do not expose internal capacity or remaining-seat counts to customers.

### Offers

Administrators can create promotional offers.

Each offer supports:

- Title.
- Description.
- Images.
- Discount type.
- Discount value.
- Start date.
- End date.
- Eligible packages.
- Publication status.

Offers must respect their configured validity periods.

Expired offers must not be applied to new booking requests.

## 6. Booking System

Allow guest and registered-customer booking requests.

Booking steps:

1. Select destination.
2. Select package.
3. Select travel date.
4. Select hotel.
5. Select room type.
6. Select number of travelers.
7. Select optional add-ons.
8. Review estimated total.
9. Enter contact information.
10. Submit booking request.

The displayed estimate must be calculated server-side.

Persist a booking snapshot containing selected services, applicable prices, and offer details.

Historical bookings must not change when administrators update prices or packages.

Suggested booking statuses:

- Pending
- Contacted
- Quoted
- Confirmed
- Cancelled
- Completed

A submitted booking does not guarantee availability.

Display a clear confirmation message explaining that SPARO Travel will contact the customer.

## 7. Authentication and Authorization

Customer registration is optional.

Customers may:

- Manage their own profiles.
- View their own booking requests.
- Update permitted personal information.

Customers must never access administrative functionality.

Start with one Super Admin.

Implement extensible role-based access control.

The Super Admin can:

- Create administrative users.
- Create roles.
- Assign permissions.
- Revoke permissions.
- Manage all platform resources.

Enforce authorization on the backend.

Never rely exclusively on hidden frontend controls for security.

## 8. Administration Dashboard

Build a separate administration application.

Required modules:

- Dashboard overview.
- Destinations management.
- Hotels management.
- Room types management.
- Seasonal pricing.
- Travel packages.
- Fixed trip schedules.
- On-demand trip configuration.
- Offers management.
- Booking requests.
- Customer management.
- Media library.
- Website CMS.
- Users and roles.
- Platform settings.

Use searchable tables, filters, pagination, validated forms, and clear status indicators.

Administrative changes to published content should become visible on the customer website through appropriate cache invalidation.

## 9. Content Management System

Build a section-based CMS.

The Super Admin can:

- Upload homepage banners.
- Replace hero images.
- Upload and manage videos.
- Create promotional sections.
- Edit Arabic and English text.
- Feature destinations.
- Feature packages.
- Change section ordering.
- Show or hide sections.
- Manage testimonials.
- Update company contact information.

Use structured section types rather than allowing arbitrary executable code.

Maintain consistent visual styling regardless of administrator-created content.

## 10. Localization

Support:

- Arabic.
- English.
- RTL layouts.
- LTR layouts.

Store translatable content in a maintainable structure.

Use EGP as the only initial currency.

Display prices consistently and correctly for both languages.

## 11. Security Requirements

Implement:

- Secure authentication.
- HTTP-only cookies.
- Password hashing.
- Backend authorization.
- Input validation.
- Rate limiting.
- Secure file uploads.
- File size and MIME validation.
- CSRF protection where applicable.
- Security headers.
- Audit logging for important administrative actions.
- Protection against unauthorized booking access.
- Safe secrets management.

Never commit credentials or production environment files.

## 12. Deployment

Target a Linux VPS.

Use Docker Compose to run:

- Client website.
- Admin dashboard.
- Backend API.
- PostgreSQL.
- Nginx.

Provide:

- Production Dockerfiles.
- Health checks.
- Environment examples.
- Database migration workflow.
- Deployment documentation.
- GitHub Actions CI/CD.
- Database backup strategy.
- Rollback instructions.

Do not deploy automatically to production until explicitly authorized.

## 13. Development Phases

Phase 0: Monorepo setup and architecture.

Phase 1: Database schema and backend foundation.

Phase 2: Authentication and RBAC.

Phase 3: Design system and homepage.

Phase 4: Destinations, hotels, and room management.

Phase 5: Packages, seasonal pricing, and offers.

Phase 6: Booking request workflow.

Phase 7: Admin dashboard and CMS.

Phase 8: Localization and responsive refinement.

Phase 9: Testing, security, and performance.

Phase 10: VPS deployment and CI/CD.

Complete and validate each phase before beginning the next.

## 14. Acceptance Criteria

Every completed phase must:

- Compile successfully.
- Follow the agreed architecture.
- Avoid unnecessary dependencies.
- Include appropriate validation.
- Preserve existing functionality.
- Include tests for important business rules.
- Avoid hardcoded production credentials.
- Document required configuration.
- Provide a concise implementation summary.

## 15. Token Efficiency Rules

Minimize unnecessary token consumption.

- Inspect only relevant files.
- Do not scan node_modules.
- Do not scan generated build output.
- Do not repeatedly print large files.
- Avoid verbose explanations.
- Reuse existing components.
- Do not rewrite unrelated modules.
- Implement one phase at a time.
- Summarize changes concisely.
- Report only important errors and decisions.
- Ask questions only when essential information is missing.

Maintain:

`docs/PROJECT_SPEC.md`

`docs/IMPLEMENTATION_PROGRESS.md`

Use these documents to preserve architectural decisions and implementation progress across sessions.

## 16. Execution Rules

Before implementing a phase:

1. Read the project specification.
2. Review implementation progress.
3. Inspect only relevant source files.
4. Identify dependencies.
5. Implement the requested phase.
6. Run relevant validation.
7. Update progress documentation.
8. Stop and wait for the next instruction.

Do not implement future phases without authorization.
