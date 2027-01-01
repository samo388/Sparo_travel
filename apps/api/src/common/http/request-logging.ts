import { Logger } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { performance } from "node:perf_hooks";

const logger = new Logger("HTTP");

export function requestLogging(request: IncomingMessage, response: ServerResponse, next: () => void) {
  const requestId = randomUUID();
  const startedAt = performance.now();
  response.setHeader("X-Request-Id", requestId);
  response.once("finish", () => {
    logger.log({
      event: "request_completed",
      requestId,
      method: request.method,
      status: response.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
    });
  });
  next();
}
