function stripTrailingApiSegment(input) {
  return input.replace(/\/api\/?$/, "");
}

function normalizePath(path) {
  if (typeof path !== "string" || path.length === 0) {
    throw new Error("path must be a non-empty string");
  }

  if (/^https?:\/\//i.test(path)) {
    throw new Error("path must be relative, not a full URL");
  }

  return path.startsWith("/") ? path : `/${path}`;
}

export function buildApiUrl({ baseUrl, path, query }) {
  const rawBase = (baseUrl || "http://localhost:8000").trim();
  const normalizedBase = stripTrailingApiSegment(rawBase);
  const normalizedPath = normalizePath(path);

  const url = new URL(`/api${normalizedPath}`, normalizedBase);

  if (query && typeof query === "object") {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null) continue;
      if (Array.isArray(value)) {
        for (const item of value) {
          if (item === undefined || item === null) continue;
          url.searchParams.append(key, String(item));
        }
      } else {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

export async function callFrappeApi({
  baseUrl,
  authToken,
  method,
  path,
  query,
  body,
  headers,
}) {
  const upperMethod = (method || "GET").toUpperCase();
  const url = buildApiUrl({ baseUrl, path, query });

  const requestHeaders = {
    ...(headers || {}),
  };

  if (authToken && !requestHeaders.Authorization) {
    requestHeaders.Authorization = authToken;
  }

  const init = {
    method: upperMethod,
    headers: requestHeaders,
  };

  if (body !== undefined) {
    if (!init.headers["Content-Type"] && !init.headers["content-type"]) {
      init.headers["Content-Type"] = "application/json";
    }
    init.body = typeof body === "string" ? body : JSON.stringify(body);
  }

  const response = await fetch(url, init);
  const responseHeaders = Object.fromEntries(response.headers.entries());
  const contentType = response.headers.get("content-type") || "";

  let data;
  if (contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  return {
    ok: response.ok,
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
    data,
  };
}
