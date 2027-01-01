export type SearchParams = Record<string, string | string[] | undefined>;

export function queryValue(query: SearchParams, key: string, maxLength: number) {
  const value = query[key];
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function pageValue(query: SearchParams, key = "page") {
  const value = queryValue(query, key, 7);
  return /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 1_000_000 ? Number(value) : 1;
}
