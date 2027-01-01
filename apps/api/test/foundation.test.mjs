
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { createApplication, createRequestValidationPipe } from "../dist/bootstrap.js";
import { ListQuery, pagination, textFilter } from "../dist/common/http/list-query.js";
import { readEnvironment } from "../dist/config/environment.js";

test("environment parsing uses safe defaults and rejects malformed configuration", () => {
  assert.deepEqual(readEnvironment({}), { host: "127.0.0.1", port: 4000 });
  for (const API_PORT of ["", "2.5", "0", "1e3", "65536"]) {
    assert.throws(() => readEnvironment({ API_PORT }), /API_PORT/);
  }
  assert.throws(() => readEnvironment({ API_HOST: "http://localhost" }), /API_HOST/);
  assert.throws(() => readEnvironment({ DATABASE_URL: "https://example.com/db" }), /DATABASE_URL/);
  assert.throws(() => readEnvironment({ NODE_ENV: "production" }), /DATABASE_URL/);
  const configured = readEnvironment({ DATABASE_URL: "postgresql://localhost/dev?pool_timeout=5" });
  const url = new URL(configured.databaseUrl);
  assert.equal(url.searchParams.get("pool_timeout"), "5");
  assert.equal(url.searchParams.get("connect_timeout"), "2");
});

test("query validation transforms pagination and rejects invalid or unlisted fields", async () => {
  const pipe = createRequestValidationPipe();
  const metadata = { type: "query", metatype: ListQuery };
  const defaults = await pipe.transform({}, metadata);
  assert.deepEqual(pagination(defaults), { skip: 0, take: 20 });
  const query = await pipe.transform({ page: "2", pageSize: "10", search: "  50%_العربية  " }, metadata);
  assert.deepEqual(pagination(query), { skip: 10, take: 10 });
  assert.deepEqual(textFilter(query.search), { contains: String.raw`50\%\_العربية`, mode: "insensitive" });
  for (const input of [{ page: ["1", "2"] }, { page: "0" }, { pageSize: "101" }, { sortBy: "secret" }]) {
    await assert.rejects(pipe.transform(input, metadata), { status: 400 });
  }
});

test("health routes, errors and OpenAPI work over HTTP", async (context) => {
  const previousUrl = process.env.DATABASE_URL;
  const previousNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "test";
  context.after(() => {
    if (previousUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousUrl;
    if (previousNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousNodeEnv;
  });

  const cases = [
    { url: "", expected: 503 },
    { url: "postgresql://127.0.0.1:1/unreachable", expected: 503 },
  ];
  if (process.env.TEST_DATABASE_URL) cases.push({ url: process.env.TEST_DATABASE_URL, expected: 200 });

  for (const scenario of cases) {
    process.env.DATABASE_URL = scenario.url;
    const app = await createApplication();
    try {
      await app.listen(0, "127.0.0.1");
      const base = await app.getUrl();
      const live = await fetch(base + "/health");
      assert.equal(live.status, 200);
      assert.deepEqual(await live.json(), { status: "ok" });

      const ready = await fetch(base + "/health/ready");
      assert.equal(ready.status, scenario.expected);
      assert.equal(ready.headers.get("cache-control"), "no-store");
      assert.deepEqual(await ready.json(), { status: scenario.expected === 200 ? "ok" : "unavailable" });

      const error = await fetch(base + "/api/v1/" + randomUUID());
      const requestId = error.headers.get("x-request-id");
      assert.match(requestId, /^[0-9a-f-]{36}$/);
      assert.equal(error.status, 404);
      const { error: body } = await error.json();
      assert.equal(body.status, 404);
      assert.equal(body.requestId, requestId);

      const openapi = await fetch(base + "/api/docs/openapi.json");
      assert.equal(openapi.status, 200);
      const { paths } = await openapi.json();
      assert.ok(paths["/health"].get.responses["200"]);
      assert.ok(paths["/health/ready"].get.responses["503"]);
    } finally {
      await app.close();
    }
  }
});
