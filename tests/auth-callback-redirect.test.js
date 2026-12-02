import { describe, expect, it } from "vitest";
import { TestDriver } from "testdriverai/vitest/hooks";

describe("OAuth and Callback Redirects", () => {
  it("redirects missing code in callback to login with auth error", async (context) => {
    const testdriver = TestDriver(context);

    await testdriver.provision.chrome({
      url: "https://moved-laboratory-continuing-increased.trycloudflare.com",
    });

    await testdriver.find("Entrar na Academia button in the header").click();
    await testdriver.find("Chrome browser address bar").click();
    await testdriver.pressKeys(["ctrl", "a"]);
    await testdriver.type("https://moved-laboratory-continuing-increased.trycloudflare.com/auth/callback");
    await testdriver.pressKeys(["enter"]);

    const assertResult = await testdriver.assert(
      "The URL in the address bar is /login?error=auth and the login form is visible",
    );
    expect(assertResult).toBeTruthy();
  });
});
