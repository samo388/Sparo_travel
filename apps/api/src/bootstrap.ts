import { ConsoleLogger, RequestMethod, ValidationPipe, VersioningType } from "@nestjs/common";
import { HttpAdapterHost, NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { ApiExceptionFilter } from "./common/http/api-exception.filter";
import { requestLogging } from "./common/http/request-logging";
import { AUTH_CONFIG, type AuthConfig } from "./auth/auth.config";

export function createRequestValidationPipe() {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    validationError: { target: false, value: false },
  });
}

export async function createApplication() {
  const app = await NestFactory.create(AppModule, {
    abortOnError: false,
    logger: new ConsoleLogger({ json: true }),
  });

  const auth = app.get<AuthConfig>(AUTH_CONFIG);
  if (auth.trustedProxies.length) app.getHttpAdapter().getInstance().set("trust proxy", auth.trustedProxies);
  app.enableCors({
    origin: auth.origins,
    credentials: true,
    allowedHeaders: ["Content-Type", "X-CSRF-Token"],
    exposedHeaders: ["X-Request-Id"],
  });
  app.use(requestLogging);
  app.setGlobalPrefix("api", {
    exclude: [
      { path: "health", method: RequestMethod.GET },
      { path: "health/ready", method: RequestMethod.GET },
    ],
  });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: "1" });
  app.useGlobalPipes(createRequestValidationPipe());
  app.useGlobalFilters(new ApiExceptionFilter(app.get(HttpAdapterHost)));
  app.enableShutdownHooks();

  const config = new DocumentBuilder().setTitle("SPARO Travel API").setVersion("1").build();
  SwaggerModule.setup("api/docs", app, () => SwaggerModule.createDocument(app, config), {
    jsonDocumentUrl: "api/docs/openapi.json",
    raw: ["json"],
  });

  return app;
}
