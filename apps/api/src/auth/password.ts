import { Algorithm, hash, verify } from "@node-rs/argon2";
import { randomBytes } from "node:crypto";

const options = { algorithm: Algorithm.Argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 };
let dummyHash: Promise<string> | undefined;

export function strongPassword(password: string): boolean {
  const simplified = password.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const weak = /password|qwerty|letmein|changeme|superadmin|sparotravel|123456|abcdef/;
  return password.length >= 15 && password.length <= 128
    && new Set(simplified).size >= 6 && !weak.test(simplified)
    && !/^(.{1,6})\1+$/u.test(simplified);
}

export function hashPassword(password: string) {
  return hash(password, options);
}

export async function verifyPassword(password: string, passwordHash?: string | null) {
  dummyHash ??= hashPassword(randomBytes(32).toString("base64url"));
  const fallback = await dummyHash;
  const valid = await verify(passwordHash ?? fallback, password).catch(() => false);
  return Boolean(passwordHash && valid);
}
