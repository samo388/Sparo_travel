import { Controller, Get, Header, Res, VERSION_NEUTRAL } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from "@nestjs/swagger";
import type { HealthResponse } from "@sparo/types";
import type { ServerResponse } from "node:http";
import { PrismaService } from "../database/prisma.service";
import { Public } from "../auth/access";

const okSchema = {
  type: "object",
  properties: { status: { type: "string", enum: ["ok"] } },
  required: ["status"],
};

@ApiTags("Health")
@Public()
@Controller({ path: "health", version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly adapterHost: HttpAdapterHost,
  ) {}

  @Get()
  @Header("Cache-Control", "no-store")
  @ApiOkResponse({ schema: okSchema })
  liveness(): HealthResponse {
    return { status: "ok" };
  }

  @Get("ready")
  @Header("Cache-Control", "no-store")
  @ApiOkResponse({ schema: okSchema })
  @ApiServiceUnavailableResponse({
    schema: { ...okSchema, properties: { status: { type: "string", enum: ["unavailable"] } } },
  })
  async readiness(@Res() response: ServerResponse): Promise<void> {
    const ready = await this.prisma.isReady();
    const body: HealthResponse = { status: ready ? "ok" : "unavailable" };
    this.adapterHost.httpAdapter.reply(response, body, ready ? 200 : 503);
  }
}
