import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateSession: vi.fn(
    async (
      _request?: unknown,
      _headers?: Headers,
      _options?: { requireSession?: boolean },
    ) => ({
      headers: new Headers(),
    }),
  ),
  next: vi.fn((_options?: { request?: { headers?: Headers } }) => ({
    headers: new Headers(),
  })),
}));

vi.mock("next/server", () => ({
  NextResponse: { next: mocks.next },
}));
vi.mock("@/lib/supabase/proxy", () => ({
  updateSession: mocks.updateSession,
}));

import { REQUEST_ID_HEADER } from "@/lib/observability/request-id";

import { config, proxy } from "./proxy";

const request = (pathname: string) => ({
  method: "GET",
  headers: new Headers({ "x-request-id": "synthetic" }),
  nextUrl: { pathname, origin: "https://app.example" },
}) as Parameters<typeof proxy>[0];

describe("proxy liveness isolation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateSession.mockImplementation(async () => ({
      headers: new Headers(),
    }));
  });

  it("bypasses Supabase session checks only for exact /api/health", async () => {
    const response = await proxy(request("/api/health"));
    expect(mocks.updateSession).not.toHaveBeenCalled();
    expect(mocks.next).toHaveBeenCalledTimes(1);
    expect(response.headers.get("Content-Security-Policy")).toContain("script-src");
  });

  it("keeps nonce and CSP in forwarded and response headers for liveness", async () => {
    const response = await proxy(request("/api/health"));
    const forwarded = mocks.next.mock.calls[0]?.[0]?.request?.headers;
    expect(forwarded?.get("x-nonce")).toBeTruthy();
    expect(forwarded?.get("x-request-id")).toBe("synthetic");
    expect(forwarded?.get("Content-Security-Policy")).toBe(
      response.headers.get("Content-Security-Policy"),
    );
  });

  it("liveness does not wait for a stalled session refresh", async () => {
    mocks.updateSession.mockImplementation(
      () => new Promise<{ headers: Headers }>(() => {}),
    );
    await expect(proxy(request("/api/health"))).resolves.toBeDefined();
    expect(mocks.updateSession).not.toHaveBeenCalled();
  });

  it("continues checking session for readiness and protected routes", async () => {
    await proxy(request("/api/ready"));
    await proxy(request("/santuario"));
    expect(mocks.updateSession).toHaveBeenCalledTimes(2);
    expect(mocks.next).not.toHaveBeenCalled();
  });

  it("does not bypass authentication for similarly named routes", async () => {
    await proxy(request("/api/health/private"));
    await proxy(request("/api/healthy"));
    expect(mocks.updateSession).toHaveBeenCalledTimes(2);
  });

  it("requires a session for gated routes before the shell is streamed", async () => {
    await proxy(request("/santuario"));
    await proxy(request("/pratica"));
    await proxy(request("/integracoes/asana"));

    expect(
      mocks.updateSession.mock.calls.map((call) => call[2]),
    ).toEqual([
      { requireSession: true },
      { requireSession: true },
      { requireSession: true },
    ]);
  });

  it("leaves public routes without a session requirement", async () => {
    for (const path of [
      "/",
      "/login",
      "/cadastro",
      "/recuperar-senha",
      "/integracoes",
      "/integracoes/ia-aberta",
    ]) {
      await proxy(request(path));
    }

    expect(
      mocks.updateSession.mock.calls.every(
        (call) => (call[2] as { requireSession?: boolean }).requireSession === false,
      ),
    ).toBe(true);
  });

  it("does not gate look-alike paths or health/readiness endpoints", async () => {
    await proxy(request("/santuarios"));
    await proxy(request("/api/ready"));

    expect(
      mocks.updateSession.mock.calls.map((call) => call[2]),
    ).toEqual([{ requireSession: false }, { requireSession: false }]);
  });

  it("returns the login redirect produced by the session guard", async () => {
    mocks.updateSession.mockImplementation(async () => {
      const headers = new Headers();
      headers.set("Location", "https://academia.example.org/login");
      return { headers } as unknown as { headers: Headers };
    });

    const response = await proxy(request("/santuario"));

    expect(response.headers.get("Location")).toBe(
      "https://academia.example.org/login",
    );
    // The nonce policy is still applied to the redirect itself.
    expect(response.headers.get("Content-Security-Policy")).toContain("script-src");
  });

  it("does not swallow session failures on protected routes", async () => {
    mocks.updateSession.mockRejectedValue(new Error("auth unavailable"));
    await expect(proxy(request("/santuario"))).rejects.toThrow("auth unavailable");
    expect(mocks.next).not.toHaveBeenCalled();
  });

  it("does not crash on a request without nextUrl or a valid URL", async () => {
    const malformed = { headers: new Headers() } as never;

    const response = await proxy(malformed);

    expect(response.headers.get("Content-Security-Policy")).toContain("script-src");
    expect(
      (mocks.updateSession.mock.calls[0]?.[2] as { requireSession?: boolean })
        .requireSession,
    ).toBe(false);
  });

  it("reads the pathname from the URL when nextUrl is absent", async () => {
    const urlOnly = {
      headers: new Headers(),
      url: "https://academia.example.org/santuario",
    } as never;

    await proxy(urlOnly);

    expect(
      (mocks.updateSession.mock.calls[0]?.[2] as { requireSession?: boolean })
        .requireSession,
    ).toBe(true);
  });

  it("keeps existing non-asset matcher coverage for health and protected paths", () => {
    // Next.js anchors matcher patterns to the start of the pathname.
    const matcher = new RegExp(`^${config.matcher[0]}`);
    expect(matcher.test("/api/health")).toBe(true);
    expect(matcher.test("/santuario")).toBe(true);
    expect(matcher.test("/_next/static/chunk.js")).toBe(false);
  });
});

describe("proxy request id (GAP-F6-12)", () => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  const withRequestId = (pathname: string, requestId?: string) => ({
    method: "GET",
    headers: new Headers(requestId === undefined ? {} : { "x-request-id": requestId }),
    nextUrl: { pathname, origin: "https://app.example" },
  }) as Parameters<typeof proxy>[0];

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.updateSession.mockImplementation(async () => ({
      headers: new Headers(),
    }));
  });

  it("creates an id, forwards it to the app and returns it in the response", async () => {
    const response = await proxy(withRequestId("/santuario"));
    const forwarded = mocks.updateSession.mock.calls[0]?.[1];
    const id = response.headers.get(REQUEST_ID_HEADER);

    expect(id).toMatch(UUID);
    expect(forwarded?.get(REQUEST_ID_HEADER)).toBe(id);
  });

  it("returns the id on liveness responses too", async () => {
    const response = await proxy(withRequestId("/api/health"));
    expect(response.headers.get(REQUEST_ID_HEADER)).toMatch(UUID);
  });

  it("gives each request its own id", async () => {
    const first = await proxy(withRequestId("/"));
    const second = await proxy(withRequestId("/"));
    expect(first.headers.get(REQUEST_ID_HEADER)).not.toBe(
      second.headers.get(REQUEST_ID_HEADER),
    );
  });

  it("reuses a safe incoming id so a report can be traced end to end", async () => {
    const response = await proxy(withRequestId("/", "render-abc_123.def"));
    expect(response.headers.get(REQUEST_ID_HEADER)).toBe("render-abc_123.def");
  });

  it.each([
    ["too short", "abc"],
    ["too long", "a".repeat(129)],
    ["log injection", "abcdefgh\"level=error"],
    ["markup", "<script>alert(1)</script>"],
    ["spaces", "abcd efgh"],
    ["empty", ""],
  ])("replaces an unsafe incoming id (%s)", async (_label, incoming) => {
    const response = await proxy(withRequestId("/", incoming));
    expect(response.headers.get(REQUEST_ID_HEADER)).toMatch(UUID);
  });
});
