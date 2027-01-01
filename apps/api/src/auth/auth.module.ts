import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { PrismaModule } from "../database/prisma.module";
import { AuthRateLimitService } from "./auth-rate-limit.service";
import { AUTH_CONFIG, readAuthConfig } from "./auth.config";
import { AuthController } from "./auth.controller";
import { PermissionGuard, SessionGuard } from "./auth.guards";
import { AuthService } from "./auth.service";

@Module({
  imports: [PrismaModule],
  controllers: [AuthController],
  providers: [
    { provide: AUTH_CONFIG, useFactory: () => readAuthConfig(process.env) },
    AuthService,
    AuthRateLimitService,
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
  ],
})
export class AuthModule {}
