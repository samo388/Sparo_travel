import "reflect-metadata";
import "dotenv/config";
import { ConsoleLogger } from "@nestjs/common";
import { createApplication } from "./bootstrap";
import { ENVIRONMENT, type Environment } from "./config/environment";

async function bootstrap() {
  const app = await createApplication();
  try {
    const { host, port } = app.get<Environment>(ENVIRONMENT);
    await app.listen(port, host);
  } catch (error) {
    await app.close();
    throw error;
  }
}

void bootstrap().catch((error: unknown) => {
  const logger = new ConsoleLogger("Bootstrap", { json: true });
  logger.error(error instanceof Error ? error.message : "Application startup failed");
  process.exitCode = 1;
});
