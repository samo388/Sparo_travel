import { isIP } from "node:net";

export interface Environment {
  host: string;
  port: number;
  databaseUrl?: string;
}

export const ENVIRONMENT = Symbol("ENVIRONMENT");

export function readEnvironment(source: NodeJS.ProcessEnv): Environment {
  const portValue = source.API_PORT ?? "4000";
  const port = Number(portValue);
  if (!/^\d+$/.test(portValue) || port < 1 || port > 65535) {
    throw new Error("API_PORT must be an integer between 1 and 65535");
  }

  const host = source.API_HOST ?? "127.0.0.1";
  if (!isIP(host) && !/^[a-z\d](?:[a-z\d.-]*[a-z\d])?$/i.test(host)) {
    throw new Error("API_HOST must be an IP address or hostname");
  }

  const databaseUrl = source.DATABASE_URL;
  if (!databaseUrl) {
    if (source.NODE_ENV === "production") {
      throw new Error("DATABASE_URL is required in production");
    }
    return { host, port };
  }

  const url = URL.parse(databaseUrl);
  if (!url || !["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.pathname.length < 2) {
    throw new Error("DATABASE_URL must be a PostgreSQL URL with a host and database name");
  }
  if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "2");
  if (!url.searchParams.has("pool_timeout")) url.searchParams.set("pool_timeout", "2");

  return { host, port, databaseUrl: url.toString() };
}
