import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import { digest } from "./session-cookie";

@Injectable()
export class AuthRateLimitService {
  constructor(private readonly prisma: PrismaService) {}

  private async consume(identity: string, limit: number) {
    const key = digest(identity);
    const rows = await this.prisma.$queryRaw<{ attempts: number }[]>`
      INSERT INTO "AuthRateLimit" ("key", "attempts", "expiresAt")
      VALUES (${key}, 1, statement_timestamp() + interval '15 minutes')
      ON CONFLICT ("key") DO UPDATE SET
        "attempts" = CASE WHEN "AuthRateLimit"."expiresAt" <= statement_timestamp()
          THEN 1 ELSE "AuthRateLimit"."attempts" + 1 END,
        "expiresAt" = CASE WHEN "AuthRateLimit"."expiresAt" <= statement_timestamp()
          THEN EXCLUDED."expiresAt" ELSE "AuthRateLimit"."expiresAt" END
      WHERE "AuthRateLimit"."expiresAt" <= statement_timestamp() OR "AuthRateLimit"."attempts" < ${limit}
      RETURNING "attempts"`;
    if (!rows.length) throw new HttpException("Too many attempts. Try again later.", HttpStatus.TOO_MANY_REQUESTS);
  }

  async login(ip: string, email: string) {
    await this.consume("login:ip:" + ip, 40);
    await this.consume("login:account:" + email, 12);
  }

  async registration(ip: string) {
    await this.consume("register:ip:" + ip, 10);
  }
}
