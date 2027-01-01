import { PrismaClient } from "@prisma/client";
import { plainToInstance } from "class-transformer";
import { validateSync } from "class-validator";
import { lockIdentity, normalizeEmail, SUPER_ADMIN } from "../auth/access";
import { CreateAccountDto } from "../auth/auth.dto";
import { hashPassword, strongPassword } from "../auth/password";

export const PROVISIONED_KEY = "auth.initialSuperAdminProvisioned";
export class ProvisioningError extends Error {}

export async function provisionSuperAdmin(prisma: PrismaClient, source: NodeJS.ProcessEnv) {
  const input = plainToInstance(CreateAccountDto, {
    email: source.SPARO_SUPER_ADMIN_EMAIL,
    displayName: source.SPARO_SUPER_ADMIN_NAME,
    password: source.SPARO_SUPER_ADMIN_PASSWORD,
  });
  if (validateSync(input).length || !strongPassword(input.password)) {
    throw new ProvisioningError("Supply a valid email and display name and a strong passphrase of at least 15 characters");
  }

  const email = normalizeEmail(input.email);
  const passwordHash = await hashPassword(input.password);
  return prisma.$transaction(async (tx) => {
    await lockIdentity(tx);
    const role = await tx.role.findUnique({
      where: { code: SUPER_ADMIN },
      select: { id: true, isSystem: true, _count: { select: { users: true } } },
    });
    if (!role?.isSystem) throw new ProvisioningError("Apply the database migrations first");
    if (role._count.users || await tx.platformSetting.findUnique({ where: { key: PROVISIONED_KEY } })) {
      throw new ProvisioningError("Initial Super Admin provisioning has already been performed");
    }
    if (await tx.user.findUnique({ where: { email }, select: { id: true } })) {
      throw new ProvisioningError("Provisioning requires an unused administrator email");
    }
    const user = await tx.user.create({
      data: {
        email, displayName: input.displayName, kind: "ADMIN", passwordHash,
        roles: { create: { roleId: role.id } },
      },
      select: { id: true },
    });
    await tx.platformSetting.create({ data: { key: PROVISIONED_KEY, value: { userId: user.id } } });
    await tx.auditLog.create({ data: { action: "admin.initial_provisioned", entityType: "User", entityId: user.id } });
    return user.id;
  });
}
