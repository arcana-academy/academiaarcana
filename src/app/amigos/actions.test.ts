import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  requireAuthenticatedUser: vi.fn(),
  createClient: vi.fn(),
  updateConnectionStatus: vi.fn(),
  deleteConnection: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/auth/require-authenticated-user", () => ({
  requireAuthenticatedUser: mocks.requireAuthenticatedUser,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/infrastructure/supabase/social/social-repository", () => ({
  SupabaseSocialRepository: vi.fn(function () {
    return {
      updateConnectionStatus: mocks.updateConnectionStatus,
      deleteConnection: mocks.deleteConnection,
    };
  }),
}));

import {
  acceptFriendRequestAction,
  cancelFriendRequestAction,
  declineFriendRequestAction,
  removeFriendConnectionAction,
} from "./actions";

function connectionFormData(connectionId = "connection-1") {
  const formData = new FormData();
  formData.set("connectionId", connectionId);
  return formData;
}

describe("friend connection actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAuthenticatedUser.mockResolvedValue({ sub: "user-1" });
    mocks.createClient.mockResolvedValue({ client: true });
    mocks.updateConnectionStatus.mockResolvedValue(undefined);
    mocks.deleteConnection.mockResolvedValue(undefined);
  });

  it("accepts a pending request as the authenticated recipient", async () => {
    await acceptFriendRequestAction(connectionFormData());

    expect(mocks.updateConnectionStatus).toHaveBeenCalledWith(
      "user-1",
      "connection-1",
      "accepted",
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/amigos");
  });

  it.each([
    [
      "declines a received pending request as recipient",
      declineFriendRequestAction,
      { status: "pending", role: "recipient" },
    ],
    [
      "cancels an outgoing pending request as requester",
      cancelFriendRequestAction,
      { status: "pending", role: "requester" },
    ],
    [
      "removes an accepted connection as participant",
      removeFriendConnectionAction,
      { status: "accepted", role: "participant" },
    ],
  ])("%s through the scoped delete boundary", async (_label, action, expectedFilter) => {
    await action(connectionFormData());

    expect(mocks.deleteConnection).toHaveBeenCalledWith(
      "user-1",
      "connection-1",
      expectedFilter,
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/amigos");
  });

  it("rejects an empty connection identifier before mutation", async () => {
    await expect(
      acceptFriendRequestAction(connectionFormData("  ")),
    ).rejects.toThrow("A conexão social é obrigatória.");

    expect(mocks.requireAuthenticatedUser).not.toHaveBeenCalled();
    expect(mocks.updateConnectionStatus).not.toHaveBeenCalled();
  });
});
