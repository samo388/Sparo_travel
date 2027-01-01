import { Inject, Injectable, OnApplicationShutdown, OnModuleInit } from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { setTimeout } from "node:timers";
import { ENVIRONMENT, type Environment } from "../config/environment";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnApplicationShutdown {
  private probe?: Promise<boolean>;

  constructor(@Inject(ENVIRONMENT) private readonly environment: Environment) {
    super(environment.databaseUrl ? { datasourceUrl: environment.databaseUrl } : undefined);
  }

  onModuleInit() {
    // Warm the client while allowing liveness to start during a database outage.
    void this.isReady();
  }

  async isReady(): Promise<boolean> {
    if (!this.environment.databaseUrl) return false;

    // Concurrent probes share one query, even if a caller's deadline expires.
    this.probe ??= this.$queryRaw`SELECT 1`
      .then(() => true, () => false)
      .finally(() => { this.probe = undefined; });

    let deadline: NodeJS.Timeout | undefined;
    try {
      return await Promise.race([
        this.probe,
        new Promise<boolean>((resolve) => { deadline = setTimeout(() => resolve(false), 1000); }),
      ]);
    } finally {
      clearTimeout(deadline);
    }
  }

  async onApplicationShutdown() {
    if (!this.environment.databaseUrl) return;

    try {
      await this.$disconnect();
    } catch (error) {
      // The engine can surface the pending startup failure during shutdown.
      if (!(error instanceof Prisma.PrismaClientInitializationError)) throw error;
    }
  }
}
