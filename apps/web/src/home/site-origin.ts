export function siteOrigin(value = process.env.SPARO_SITE_URL) {
  const url = value ? URL.parse(value) : null;
  return url && ["http:", "https:"].includes(url.protocol) && url.href === url.origin + "/"
    ? url : undefined;
}

export function indexingOrigin(
  requestHost: string | null,
  origin = siteOrigin(),
  enabled = process.env.SPARO_ENABLE_INDEXING,
  environment = process.env.NODE_ENV,
) {
  if (environment !== "production" || enabled !== "true" || origin?.protocol !== "https:"
      || requestHost?.toLowerCase() !== origin.host) return undefined;
  const publicHostname = /\.[a-z]{2,}$/i.test(origin.hostname)
    && !/\.(?:localhost|local|internal|lan|home|corp|test|invalid|example)$/i.test(origin.hostname)
    && !/^(?:[^.]+\.)*example\.(?:com|net|org)$/i.test(origin.hostname);
  return publicHostname ? origin : undefined;
}
