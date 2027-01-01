import { ForbiddenException, SetMetadata } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Request } from "express";

export const SUPER_ADMIN = "SUPER_ADMIN";
export const ACCESS = Symbol("ACCESS");
export const Public = () => SetMetadata(ACCESS, { kind: "public" } as const);
export const Authenticated = () => SetMetadata(ACCESS, { kind: "session" } as const);
export const CustomerOnly = () => SetMetadata(ACCESS, { kind: "customer" } as const);
export const RequirePermissions = (...permissions: [string, ...string[]]) =>
  SetMetadata(ACCESS, { kind: "permissions", permissions } as const);

export type AccessPolicy =
  | { kind: "public" | "session" | "customer" }
  | { kind: "permissions"; permissions: readonly string[] };

const userAccessSelect = {
  id: true,
  kind: true,
  email: true,
  displayName: true,
  isActive: true,
  roles: { select: { role: { select: {
    id: true, code: true, isSystem: true,
    permissions: { select: { permission: { select: { code: true } } } },
  } } } },
} satisfies Prisma.UserSelect;

export const accountSelection = { select: userAccessSelect };
type AccessUser = Prisma.UserGetPayload<typeof accountSelection>;

export function describeAccess(user: AccessUser) {
  const roles = user.roles.map(({ role }) => role);
  const isSuperAdmin = user.kind === "ADMIN" && roles.some((role) => role.code === SUPER_ADMIN && role.isSystem);
  const permissions = user.kind === "ADMIN"
    ? [...new Set(roles.flatMap((role) => role.permissions.map(({ permission }) => permission.code)))].sort()
    : [];
  return {
    id: user.id, kind: user.kind, email: user.email, displayName: user.displayName,
    isActive: user.isActive, isSuperAdmin, permissions,
    roles: roles.map(({ id, code }) => ({ id, code })),
  };
}

export type Principal = ReturnType<typeof describeAccess> & { sessionId: string };
export type AuthRequest = Request & { principal: Principal };

export async function sessionPrincipal(db: Prisma.TransactionClient, selector: { id: string } | { tokenHash: string }) {
  const session = await db.authSession.findFirst({
    where: { ...selector, revokedAt: null, expiresAt: { gt: new Date() }, user: { isActive: true } },
    select: { id: true, user: accountSelection },
  });
  return session ? { ...describeAccess(session.user), sessionId: session.id } : null;
}

export function requirePermissions(actor: Principal, permissions: readonly string[]) {
  if (actor.kind !== "ADMIN" || (!actor.isSuperAdmin && !permissions.every((code) => actor.permissions.includes(code)))) {
    throw new ForbiddenException();
  }
}

// All privilege changes and session issuance serialize before re-reading authority.
export async function lockIdentity(tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(41107, 2)`;
}

export const publicUserSelect = {
  id: true, kind: true, email: true, displayName: true, isActive: true, createdAt: true,
} satisfies Prisma.UserSelect;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
