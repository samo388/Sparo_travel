import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import {
  accountSelection, describeAccess, lockIdentity, normalizeEmail, type Principal, publicUserSelect,
  requirePermissions, sessionPrincipal, SUPER_ADMIN,
} from "../auth/access";
import type { CreateAccountDto } from "../auth/auth.dto";
import { hashPassword, strongPassword } from "../auth/password";
import { type ListQuery, pagination, textFilter } from "../common/http/list-query";
import { PrismaService } from "../database/prisma.service";
import type { CreateRoleDto, UpdateRoleDto } from "./admin.dto";

export type AdminAction = { actor: Principal; requestId?: string };

const roleView = {
  id: true, code: true, name: true, description: true, isSystem: true,
  permissions: { select: { permission: { select: { code: true } } } },
} satisfies Prisma.RoleSelect;

type ManagedRole = Prisma.RoleGetPayload<{ select: typeof roleView }>;

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  roles(query: ListQuery) {
    return this.prisma.role.findMany({
      where: { name: textFilter(query.search) }, select: roleView, orderBy: { code: "asc" }, ...pagination(query),
    });
  }

  permissions(query: ListQuery) {
    return this.prisma.permission.findMany({
      where: { code: textFilter(query.search) },
      select: { code: true, description: true }, orderBy: { code: "asc" }, ...pagination(query),
    });
  }

  users(query: ListQuery) {
    return this.prisma.user.findMany({
      where: { kind: "ADMIN", email: textFilter(query.search) },
      select: { ...publicUserSelect, roles: { select: { role: { select: { id: true, code: true } } } } },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }], ...pagination(query),
    });
  }

  async createRole(action: AdminAction, input: CreateRoleDto) {
    if (input.code === SUPER_ADMIN) throw new ConflictException("Role code is reserved");
    return this.mutate(action, "roles.manage", async (tx) => {
      const role = await tx.role.create({
        data: { code: input.code, name: input.name, description: input.description }, select: roleView,
      });
      await this.audit(tx, action, "role.created", "Role", role.id);
      return role;
    });
  }

  async updateRole(action: AdminAction, id: string, input: UpdateRoleDto) {
    return this.mutate(action, "roles.manage", async (tx, actor) => {
      const role = await this.role(tx, id);
      this.canManageRole(actor, role, false);
      const updated = await tx.role.update({ where: { id }, data: input, select: roleView });
      await this.audit(tx, action, "role.updated", "Role", id);
      return updated;
    });
  }

  async setPermission(action: AdminAction, roleId: string, code: string, grant: boolean) {
    return this.mutate(action, "roles.manage", async (tx, actor) => {
      const role = await this.role(tx, roleId);
      this.canManageRole(actor, role, false);
      if (actor.roles.some(({ id }) => id === role.id)) throw new ForbiddenException();
      requirePermissions(actor, [code]);
      const permission = await tx.permission.findUnique({ where: { code }, select: { id: true } });
      if (!permission) throw new NotFoundException("Permission not found");
      const keys = { roleId, permissionId: permission.id };
      const changed = grant
        ? await tx.rolePermission.createMany({ data: keys, skipDuplicates: true })
        : await tx.rolePermission.deleteMany({ where: keys });
      if (changed.count) {
        await this.audit(tx, action, grant ? "role.permission_granted" : "role.permission_revoked", "Role", roleId, { code });
      }
    });
  }

  async createUser(action: AdminAction, input: CreateAccountDto) {
    if (!strongPassword(input.password)) throw new BadRequestException("Choose a stronger passphrase of at least 15 characters");
    const passwordHash = await hashPassword(input.password);
    return this.mutate(action, "users.manage", async (tx) => {
      const user = await tx.user.create({
        data: { kind: "ADMIN", email: normalizeEmail(input.email), displayName: input.displayName, passwordHash },
        select: publicUserSelect,
      });
      await this.audit(tx, action, "admin.created", "User", user.id);
      return user;
    });
  }

  async setRole(action: AdminAction, userId: string, roleId: string, grant: boolean) {
    return this.mutate(action, "users.manage", async (tx, actor) => {
      const target = await this.admin(tx, actor, userId);
      if (grant && actor.id === target.id) throw new ForbiddenException();
      const role = await this.role(tx, roleId);
      this.canManageRole(actor, role, true);
      if (!grant && role.code === SUPER_ADMIN && target.isActive && target.isSuperAdmin) {
        await this.requireAnotherSuperAdmin(tx, userId);
      }
      const keys = { userId, roleId };
      const changed = grant
        ? await tx.userRole.createMany({ data: keys, skipDuplicates: true })
        : await tx.userRole.deleteMany({ where: keys });
      if (changed.count) {
        await this.audit(tx, action, grant ? "admin.role_granted" : "admin.role_revoked", "User", userId, { roleId });
      }
    });
  }

  async setActive(action: AdminAction, userId: string, isActive: boolean) {
    return this.mutate(action, "users.manage", async (tx, actor) => {
      const target = await this.admin(tx, actor, userId);
      if (target.isActive === isActive) return;
      if (!isActive && target.isSuperAdmin) await this.requireAnotherSuperAdmin(tx, userId);
      await tx.user.update({ where: { id: userId }, data: { isActive }, select: { id: true } });
      if (!isActive) {
        await tx.authSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
      }
      await this.audit(tx, action, isActive ? "admin.activated" : "admin.deactivated", "User", userId);
    });
  }

  private async role(tx: Prisma.TransactionClient, id: string) {
    const role = await tx.role.findUnique({ where: { id }, select: roleView });
    if (!role) throw new NotFoundException();
    return role;
  }

  private canManageRole(actor: Principal, role: ManagedRole, assignment: boolean) {
    if (role.isSystem && (!assignment || !actor.isSuperAdmin)) throw new ForbiddenException();
    requirePermissions(actor, role.permissions.map(({ permission }) => permission.code));
  }

  private async admin(tx: Prisma.TransactionClient, actor: Principal, id: string) {
    const user = await tx.user.findFirst({ where: { id, kind: "ADMIN" }, ...accountSelection });
    if (!user) throw new NotFoundException();
    const target = describeAccess(user);
    if (target.isSuperAdmin && !actor.isSuperAdmin) throw new ForbiddenException();
    requirePermissions(actor, target.permissions);
    return target;
  }

  private async requireAnotherSuperAdmin(tx: Prisma.TransactionClient, userId: string) {
    const other = await tx.user.findFirst({
      where: {
        id: { not: userId }, kind: "ADMIN", isActive: true, passwordHash: { not: null },
        roles: { some: { role: { code: SUPER_ADMIN, isSystem: true } } },
      },
      select: { id: true },
    });
    if (!other) throw new ConflictException("The last active Super Admin cannot be removed or deactivated");
  }

  private async mutate<T>(
    action: AdminAction, permission: string,
    run: (tx: Prisma.TransactionClient, actor: Principal) => Promise<T>,
  ): Promise<T> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockIdentity(tx);
        const actor = await sessionPrincipal(tx, { id: action.actor.sessionId });
        if (!actor || actor.id !== action.actor.id) throw new UnauthorizedException();
        requirePermissions(actor, [permission]);
        return run(tx, actor);
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new ConflictException("Resource already exists");
      }
      throw error;
    }
  }

  private async audit(
    tx: Prisma.TransactionClient, action: AdminAction, name: string, entityType: string, entityId: string,
    metadata?: Prisma.InputJsonObject,
  ) {
    await tx.auditLog.create({ data: {
      actorId: action.actor.id, requestId: action.requestId, action: name, entityType, entityId, metadata,
    }, select: { id: true } });
  }
}
