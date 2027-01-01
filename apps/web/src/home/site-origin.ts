export function siteOrigin(value = process.env.SPARO_SITE_URL) {
  const url = value ? URL.parse(value) : null;
  return url && ["http:", "https:"].includes(url.protocol) && url.href === url.origin + "/"
    ? url : undefined;
}
