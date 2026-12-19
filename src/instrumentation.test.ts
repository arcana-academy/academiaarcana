import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { onRequestError } from "./instrumentation";

const context = {
  routerKind: "App Router",
  routePath: "/santuario",
  routeType: "render",
  revalidateReason: undefined,
} as const;

describe("onRequestError (GAP-F6-12)", () => {
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    log = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    log.mockRestore();
  });

  const logged = () => JSON.parse(String(log.mock.calls[0]?.[0]));

  it("logs the request id, digest and route without personal data", async () => {
    // Synthetic error whose message and URL carry fake personal data.
    const error = Object.assign(
      new Error("falha para aluna.sintetica@example.invalid"),
      { digest: "1234567890" },
    );

    await onRequestError(
      error,
      {
        path: "/santuario?email=aluna.sintetica%40example.invalid",
        method: "GET",
        headers: {
          "x-request-id": "6f0c1d2e-0000-4000-8000-000000000000",
          cookie: "sb-access-token=synthetic",
        },
      },
      context,
    );

    expect(log).toHaveBeenCalledOnce();
    expect(logged()).toEqual({
      event: "request_error",
      requestId: "6f0c1d2e-0000-4000-8000-000000000000",
      digest: "1234567890",
      method: "GET",
      path: "/santuario",
      routePath: "/santuario",
      routeType: "render",
    });
    const line = String(log.mock.calls[0]?.[0]);
    expect(line).not.toContain("example.invalid");
    expect(line).not.toContain("synthetic");
  });

  it("drops an unsafe or missing request id and a missing digest", async () => {
    await onRequestError(
      "not an error object",
      { path: "/", method: "POST", headers: { "x-request-id": ["<b>x</b>", "y"] } },
      context,
    );

    expect(logged()).toMatchObject({ requestId: null, digest: null, path: "/" });
  });
});
