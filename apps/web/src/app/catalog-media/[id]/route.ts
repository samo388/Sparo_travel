import { catalogEndpoint } from "../../../catalog/api";

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i;
const allowedHeaders = ["accept-ranges", "content-length", "content-range", "content-type"];
const allowedTypes = new Set(["image/webp", "image/jpeg", "image/png", "video/mp4", "video/webm"]);

async function proxy(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!uuid.test(id)) return new Response(null, { status: 404 });
  try {
    const headers = new Headers();
    const range = request.headers.get("range");
    if (range) headers.set("Range", range);
    const response = await fetch(catalogEndpoint("media/" + id), {
      method: request.method, headers, redirect: "error", cache: "no-store", signal: request.signal,
    });
    const output = new Headers({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    });
    if (response.status === 416) {
      await response.body?.cancel();
      const range = response.headers.get("content-range");
      if (range) output.set("Content-Range", range);
      return new Response(null, { status: 416, headers: output });
    }
    if (!response.ok || !allowedTypes.has(response.headers.get("content-type") ?? "")) {
      await response.body?.cancel();
      return new Response(null, { status: response.status === 404 ? 404 : 502, headers: output });
    }
    for (const key of allowedHeaders) {
      const value = response.headers.get(key);
      if (value) output.set(key, value);
    }
    return new Response(response.body, { status: response.status, headers: output });
  } catch {
    return new Response(null, { status: 502 });
  }
}

export const GET = proxy;
export const HEAD = proxy;
