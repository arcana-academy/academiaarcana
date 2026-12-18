import { describe, expect, it } from "vitest";
import { isMatchingPageSaveResponse } from "./workspace-save-response";

describe("Workspace save response correlation", () => {
  it("accepts the requested page", () => {
    expect(isMatchingPageSaveResponse({ id: "page-a" }, "page-a")).toBe(true);
  });
  it("refuses another page and missing responses", () => {
    expect(isMatchingPageSaveResponse({ id: "page-b" }, "page-a")).toBe(false);
    expect(isMatchingPageSaveResponse(undefined, "page-a")).toBe(false);
  });
  it("accepts a CAS conflict only when it names the requested page", () => {
    expect(isMatchingPageSaveResponse({ status: "conflict", pageId: "page-a" }, "page-a")).toBe(true);
    expect(isMatchingPageSaveResponse({ status: "conflict", pageId: "page-b" }, "page-a")).toBe(false);
  });
});
