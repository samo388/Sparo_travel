import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from "@nestjs/common";
import { HttpAdapterHost } from "@nestjs/core";
import { STATUS_CODES, type ServerResponse } from "node:http";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const response = http.getResponse<ServerResponse>();
    const requestId = response.getHeader("X-Request-Id");
    const status = exception instanceof HttpException ? exception.getStatus() : 500;

    if (status >= 500) {
      this.logger.error({ event: "request_error", status, requestId, errorType: exception instanceof Error ? exception.name : "Unknown" });
    }

    const payload = exception instanceof HttpException ? exception.getResponse() : undefined;
    const details = typeof payload === "object" && "message" in payload ? payload.message : payload;
    const reason = STATUS_CODES[status] ?? "Request failed";
    const message = status < 500 && (typeof details === "string" || Array.isArray(details))
      ? details
      : reason;

    const adapter = this.adapterHost.httpAdapter;
    if (!adapter.isHeadersSent(response)) {
      adapter.reply(response, { error: { status, message, requestId } }, status);
    }
  }
}
