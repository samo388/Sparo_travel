import { CanActivate, ExecutionContext, ForbiddenException, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Response } from "express";
import { PrismaService } from "../database/prisma.service";
import { ACCESS, type AccessPolicy, type AuthRequest, requirePermissions, sessionPrincipal } from "./access";
import { AUTH_CONFIG, type AuthConfig } from "./auth.config";
import { digest, readSessionCookie, validCsrf } from "./session-cookie";

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  async canActivate(context: ExecutionContext) {
    const policy = this.reflector.getAllAndOverride<AccessPolicy>(ACCESS, [context.getHandler(), context.getClass()]);
    const http = context.switchToHttp();
    const request = http.getRequest<AuthRequest>();
    http.getResponse<Response>().setHeader("Cache-Control", "no-store");
    const unsafe = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    if (unsafe && !this.config.origins.includes(request.get("origin") ?? "")) throw new ForbiddenException();
    if (policy?.kind === "public") return true;

    const token = readSessionCookie(request, this.config);
    const principal = token ? await sessionPrincipal(this.prisma, { tokenHash: digest(token) }) : null;
    if (!principal || !token) throw new UnauthorizedException();
    if (unsafe && !validCsrf(token, request.get("x-csrf-token"))) throw new ForbiddenException();
    request.principal = principal;
    return true;
  }
}

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const policy = this.reflector.getAllAndOverride<AccessPolicy>(ACCESS, [context.getHandler(), context.getClass()]);
    if (policy?.kind === "public" || policy?.kind === "session") return true;
    const { principal } = context.switchToHttp().getRequest<AuthRequest>();
    if (policy?.kind === "customer" && principal.kind === "CUSTOMER") return true;
    if (policy?.kind === "permissions") {
      requirePermissions(principal, policy.permissions);
      return true;
    }
    throw new ForbiddenException();
  }
}
