import { BadRequestException, Inject, Injectable, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { Prisma, type UserKind } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { PrismaService } from "../database/prisma.service";
import { type ListQuery, pagination } from "../common/http/list-query";
import { lockIdentity, normalizeEmail, type Principal } from "./access";
import { AUTH_CONFIG, type AuthConfig } from "./auth.config";
import { type CreateAccountDto, type LoginDto } from "./auth.dto";
import { hashPassword, strongPassword, verifyPassword } from "./password";
import { digest } from "./session-cookie";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async register(input: CreateAccountDto) {
    if (!strongPassword(input.password)) throw new BadRequestException("Choose a stronger passphrase of at least 15 characters");
    const passwordHash = await hashPassword(input.password);
    try {
      await this.prisma.user.create({ data: {
        email: normalizeEmail(input.email), displayName: input.displayName, passwordHash,
        kind: "CUSTOMER", customer: { create: {} },
      }, select: { id: true } });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")) throw error;
    }
    return { status: "accepted" };
  }

  async login(input: LoginDto, kind: UserKind, previousToken?: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: normalizeEmail(input.email) },
      select: { id: true, kind: true, isActive: true, passwordHash: true },
    });
    const eligible = user?.kind === kind && user.isActive;
    const valid = await verifyPassword(input.password, eligible ? user.passwordHash : null);
    if (!eligible || !valid) throw new UnauthorizedException("Invalid credentials");

    const token = randomBytes(32).toString("base64url");
    const expiresAt = await this.prisma.$transaction(async (tx) => {
      await lockIdentity(tx);
      const current = await tx.user.findUnique({
        where: { id: user.id }, select: { isActive: true, kind: true, passwordHash: true },
      });
      if (!current?.isActive || current.kind !== kind || current.passwordHash !== user.passwordHash) {
        throw new UnauthorizedException("Invalid credentials");
      }
      const now = new Date();
      const expiry = new Date(now.getTime() + this.config.sessionMs);
      if (previousToken) {
        await tx.authSession.updateMany({
          where: { tokenHash: digest(previousToken), revokedAt: null }, data: { revokedAt: now },
        });
      }
      await tx.authSession.create({ data: {
        userId: user.id, tokenHash: digest(token), createdAt: now, expiresAt: expiry,
      }, select: { id: true } });
      return expiry;
    });
    return { token, expiresAt };
  }

  async sessions(actor: Principal, query: ListQuery) {
    const sessions = await this.prisma.authSession.findMany({
      where: { userId: actor.id, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, createdAt: true, expiresAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }], ...pagination(query),
    });
    return sessions.map((session) => ({ ...session, current: session.id === actor.sessionId }));
  }

  async revoke(actor: Principal, sessionId: string) {
    const result = await this.prisma.authSession.updateMany({
      where: { id: sessionId, userId: actor.id, revokedAt: null, expiresAt: { gt: new Date() } },
      data: { revokedAt: new Date() },
    });
    if (!result.count) throw new NotFoundException();
  }

  async logoutAll(actor: Principal) {
    await this.prisma.$transaction(async (tx) => {
      await lockIdentity(tx);
      await tx.authSession.updateMany({ where: { userId: actor.id, revokedAt: null }, data: { revokedAt: new Date() } });
    });
  }
}
