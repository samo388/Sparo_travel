import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Request, Response } from "express";
import type { AuthConfig } from "./auth.config";

export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function readSessionCookie(request: Request, config: AuthConfig) {
  const prefix = config.cookieName + "=";
  const matches = request.headers.cookie?.split(";").map((part) => part.trim())
    .filter((part) => part.startsWith(prefix));
  if (matches?.length !== 1) return undefined;
  const token = matches[0].slice(prefix.length);
  return /^[A-Za-z0-9_-]{43}$/.test(token) ? token : undefined;
}

export function csrfToken(sessionToken: string) {
  return createHmac("sha256", sessionToken).update("sparo:csrf:v1").digest("base64url");
}

export function validCsrf(sessionToken: string, candidate: string | undefined) {
  return !!candidate && /^[A-Za-z0-9_-]{43}$/.test(candidate)
    && timingSafeEqual(Buffer.from(csrfToken(sessionToken)), Buffer.from(candidate));
}

function cookieOptions(config: AuthConfig) {
  return { httpOnly: true, secure: config.secure, sameSite: "lax" as const, path: "/" };
}

export function issueCookie(response: Response, config: AuthConfig, token: string, expires: Date) {
  response.cookie(config.cookieName, token, { ...cookieOptions(config), expires });
}

export function clearCookie(response: Response, config: AuthConfig) {
  response.clearCookie(config.cookieName, cookieOptions(config));
}
