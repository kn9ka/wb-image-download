import assert from "node:assert/strict";
import { test } from "node:test";

import worker from "./worker.ts";

await test("only the supported route and methods can reach Wildberries", async (context) => {
  const upstream = context.mock.method(globalThis, "fetch", () => {
    throw new Error("Unexpected upstream request");
  });

  const missing = await worker.fetch(new Request("https://app.test/api/missing"));
  assert.equal(missing.status, 404);

  const unsupported = await worker.fetch(
    new Request("https://app.test/api/wb/cards/v4/detail", { method: "POST" }),
  );
  assert.equal(unsupported.status, 405);
  assert.equal(unsupported.headers.get("Allow"), "GET, HEAD");
  assert.equal(upstream.mock.callCount(), 0);
});

await test("proxies query parameters without forwarding browser credentials", async (context) => {
  const upstream = context.mock.method(
    globalThis,
    "fetch",
    async (input: string | URL | Request, options?: RequestInit) => {
      const url = input instanceof Request ? input.url : input instanceof URL ? input.href : input;
      assert.equal(url, "https://card.wb.ru/cards/v4/detail?nm=123456&curr=rub");
      assert.equal(options?.method, "GET");
      assert.deepEqual(options?.headers, { Accept: "application/json" });
      assert.equal(options?.redirect, "error");
      assert.ok(options?.signal instanceof AbortSignal);
      return Response.json({ products: [{ id: 123456, pics: 2 }] });
    },
  );

  const response = await worker.fetch(
    new Request("https://app.test/api/wb/cards/v4/detail?nm=123456&curr=rub", {
      headers: { Authorization: "test-only", Cookie: "test-only" },
    }),
  );

  assert.equal(upstream.mock.callCount(), 1);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { products: [{ id: 123456, pics: 2 }] });
});

await test("preserves upstream errors without passing upstream cookies", async (context) => {
  context.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("Rate limited", {
        status: 429,
        headers: { "Content-Type": "text/plain", "Set-Cookie": "test-only" },
      }),
  );

  const response = await worker.fetch(new Request("https://app.test/api/wb/cards/v4/detail"));
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Content-Type"), "text/plain");
  assert.equal(response.headers.get("Set-Cookie"), null);
  assert.equal(await response.text(), "Rate limited");
});

await test("returns a gateway error when the upstream is unreachable", async (context) => {
  context.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("Network failure");
  });
  context.mock.method(console, "error", () => {});

  const response = await worker.fetch(new Request("https://app.test/api/wb/cards/v4/detail"));
  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: "Не удалось получить карточку" });
});
