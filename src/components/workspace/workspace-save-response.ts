/** Correlate successful writes, CAS conflicts and uncertain outcomes. */
export function isMatchingPageSaveResponse(
  response: { id: string } | { status: "conflict" | "unconfirmed"; pageId: string } | null | undefined,
  requestedPageId: string,
): boolean {
  if (!response) return false;
  if ("status" in response) {
    return (response.status === "conflict" || response.status === "unconfirmed") &&
      response.pageId === requestedPageId;
  }
  return response.id === requestedPageId;
}
