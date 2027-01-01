export function offerExpired(ends: string, now = new Date()) {
  return ends < now.toISOString().slice(0, 10);
}
