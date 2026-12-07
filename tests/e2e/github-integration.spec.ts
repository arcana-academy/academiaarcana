import { expect, test } from "@playwright/test";

test("requires authentication before GitHub diagnostics", async ({ request }) => {
  const response = await request.get("/api/integrations/github/verify");
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: "authentication_required" });
  expect(response.headers()["cache-control"]).toBe("private, no-store");
});
