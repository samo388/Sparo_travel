import { isIP } from "node:net";

export const AUTH_CONFIG = Symbol("AUTH_CONFIG");

export function readAuthConfig(source: NodeJS.ProcessEnv) {
  const secure = source.NODE_ENV === "production";
  const configuredOrigins = source.AUTH_ALLOWED_ORIGINS?.split(",").map((origin) => origin.trim());
  if (secure && !configuredOrigins?.length) throw new Error("AUTH_ALLOWED_ORIGINS is required in production");
  const defaults = ["localhost", "127.0.0.1"].flatMap((host) =>
    [3000, 3001, 4000].map((port) => `http://${host}:${port}`),
  );
  const origins = configuredOrigins ?? defaults;
  for (const origin of origins) {
    const url = URL.parse(origin);
    if (!url || url.origin !== origin || !(secure ? ["https:"] : ["http:", "https:"]).includes(url.protocol)) {
      throw new Error("AUTH_ALLOWED_ORIGINS must contain exact HTTP origins (HTTPS in production)");
    }
  }

  const hours = source.AUTH_SESSION_HOURS ?? "24";
  if (!/^\d+$/.test(hours) || Number(hours) < 1 || Number(hours) > 168) {
    throw new Error("AUTH_SESSION_HOURS must be an integer between 1 and 168");
  }
  const trustedProxies = source.AUTH_TRUSTED_PROXY_IPS?.split(",").map((ip) => ip.trim()) ?? [];
  if (trustedProxies.some((ip) => !isIP(ip))) throw new Error("AUTH_TRUSTED_PROXY_IPS must contain IP addresses");
  return {
    origins,
    trustedProxies,
    secure,
    cookieName: secure ? "__Host-sparo_session" : "sparo_session",
    sessionMs: Number(hours) * 60 * 60 * 1000,
  };
}

export type AuthConfig = ReturnType<typeof readAuthConfig>;
