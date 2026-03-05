import test from "node:test";
import assert from "node:assert/strict";

import { buildApiUrl, callFrappeApi } from "../../mcp/frappe-api.mjs";

test("buildApiUrl normalizes base URL and /api prefix", () => {
  const url = buildApiUrl({
    baseUrl: "http://localhost:8000/api/",
    path: "resource/ToDo",
    query: { limit_page_length: 5 },
  });

  assert.equal(
    url,
    "http://localhost:8000/api/resource/ToDo?limit_page_length=5",
  );
});

test("callFrappeApi sends auth header and parses JSON", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url, init) => {
    assert.equal(url, "http://localhost:8000/api/resource/ToDo");
    assert.equal(init.method, "GET");
    assert.equal(init.headers.Authorization, "token abc:def");

    return {
      ok: true,
      status: 200,
      statusText: "OK",
      headers: {
        entries() {
          return [["content-type", "application/json"]][Symbol.iterator]();
        },
        get(name) {
          if (name.toLowerCase() === "content-type") return "application/json";
          return null;
        },
      },
      async json() {
        return { data: [{ name: "TD-0001" }] };
      },
      async text() {
        return '{"data":[{"name":"TD-0001"}]}';
      },
    };
  };

  try {
    const result = await callFrappeApi({
      baseUrl: "http://localhost:8000",
      authToken: "token abc:def",
      method: "GET",
      path: "/resource/ToDo",
    });

    assert.equal(result.status, 200);
    assert.deepEqual(result.data, { data: [{ name: "TD-0001" }] });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
