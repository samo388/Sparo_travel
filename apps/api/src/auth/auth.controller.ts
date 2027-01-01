import {
  Body, Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Post, Query, Req, Res,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import type { UserKind } from "@prisma/client";
import { ListQuery } from "../common/http/list-query";
import { Authenticated, type AuthRequest, normalizeEmail, Public } from "./access";
import { AuthRateLimitService } from "./auth-rate-limit.service";
import { AUTH_CONFIG, type AuthConfig } from "./auth.config";
import { CreateAccountDto, LoginDto } from "./auth.dto";
import { AuthService } from "./auth.service";
import { clearCookie, csrfToken, issueCookie, readSessionCookie } from "./session-cookie";

@ApiTags("Authentication")
@Authenticated()
@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly limits: AuthRateLimitService,
    @Inject(AUTH_CONFIG) private readonly config: AuthConfig,
  ) {}

  @Public()
  @HttpCode(200)
  @Post("admin/login")
  adminLogin(@Body() input: LoginDto, @Req() request: AuthRequest, @Res({ passthrough: true }) response: Response) {
    return this.login(input, request, response, "ADMIN");
  }

  @Public()
  @HttpCode(200)
  @Post("customer/login")
  customerLogin(@Body() input: LoginDto, @Req() request: AuthRequest, @Res({ passthrough: true }) response: Response) {
    return this.login(input, request, response, "CUSTOMER");
  }

  @Public()
  @HttpCode(202)
  @Post("customer/register")
  async register(@Body() input: CreateAccountDto, @Req() request: AuthRequest) {
    await this.limits.registration(request.ip ?? request.socket.remoteAddress ?? "unknown");
    return this.auth.register(input);
  }

  private async login(input: LoginDto, request: AuthRequest, response: Response, kind: UserKind) {
    await this.limits.login(request.ip ?? request.socket.remoteAddress ?? "unknown", normalizeEmail(input.email));
    const { token, expiresAt } = await this.auth.login(input, kind, readSessionCookie(request, this.config));
    issueCookie(response, this.config, token, expiresAt);
    return { csrfToken: csrfToken(token), expiresAt };
  }

  @Get("me")
  me(@Req() request: AuthRequest) {
    const token = readSessionCookie(request, this.config);
    if (!token) throw new UnauthorizedException();
    const { id, kind, email, displayName, isSuperAdmin, permissions, roles } = request.principal;
    return { user: { id, kind, email, displayName, isSuperAdmin, permissions, roles }, csrfToken: csrfToken(token) };
  }

  @Get("sessions")
  sessions(@Req() request: AuthRequest, @Query() query: ListQuery) {
    return this.auth.sessions(request.principal, query);
  }

  @HttpCode(204)
  @Delete("sessions/:id")
  async revoke(
    @Param("id", new ParseUUIDPipe({ version: "4" })) id: string,
    @Req() request: AuthRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.auth.revoke(request.principal, id);
    if (id.toLowerCase() === request.principal.sessionId) clearCookie(response, this.config);
  }

  @HttpCode(204)
  @Post("logout")
  async logout(@Req() request: AuthRequest, @Res({ passthrough: true }) response: Response) {
    await this.auth.revoke(request.principal, request.principal.sessionId);
    clearCookie(response, this.config);
  }

  @HttpCode(204)
  @Post("logout-all")
  async logoutAll(@Req() request: AuthRequest, @Res({ passthrough: true }) response: Response) {
    await this.auth.logoutAll(request.principal);
    clearCookie(response, this.config);
  }
}
