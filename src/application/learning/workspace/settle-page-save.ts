import type {
  PageConditionalUpdateResult,
  PageSaveActionResult,
  PageSaveUnconfirmed,
} from "@/domains/learning";

/**
 * A missing/invalid acknowledgement cannot prove that a CAS write did not land.
 * Do not retry here: leave the learner's draft intact for manual reconciliation.
 */
export async function settleWorkspacePageSave(
  requestedPageId: string,
  expectedRevision: number,
  attempt: () => Promise<PageConditionalUpdateResult>,
  revalidate: () => void,
): Promise<PageSaveActionResult> {
  /** Build the serializable outcome used whenever persistence is unproven. */
  const unknown = (): PageSaveUnconfirmed => ({
    status: "unconfirmed",
    pageId: requestedPageId,
  });
  try {
    const result = await attempt();
    if (result.status === "conflict") {
      // The server is authoritative only for the exact requested page.
      return result.pageId === requestedPageId ? result : unknown();
    }
    if (result.status !== "updated" ||
        result.page.id !== requestedPageId ||
        !Number.isSafeInteger(result.page.revision) ||
        (result.page.revision ?? -1) < expectedRevision) {
      return unknown();
    }
    // Revalidation failing after the write cannot justify an automatic retry.
    revalidate();
    return result.page;
  } catch {
    return unknown();
  }
}
