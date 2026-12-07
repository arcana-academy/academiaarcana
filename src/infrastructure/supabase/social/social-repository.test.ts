import { describe, expect, it, vi } from "vitest";

import { SupabaseSocialRepository } from "./social-repository";

function createSupabase(options?: {
  list?: {
    data: unknown[] | null;
    error: { message: string } | null;
  };
  mutationError?: { message: string } | null;
  updatedRow?: { id: string } | null;
}) {
  const listResult = options?.list ?? { data: [], error: null };
  const mutationResult = { error: options?.mutationError ?? null };

  const order = vi.fn(async () => listResult);
  const listOr = vi.fn(() => ({ order }));
  const select = vi.fn(() => ({ or: listOr }));

  const updateMaybeSingle = vi.fn(async () => ({
    data: options?.updatedRow === undefined ? { id: "connection-1" } : options.updatedRow,
    error: options?.mutationError ?? null,
  }));
  const updateSelect = vi.fn(() => ({ maybeSingle: updateMaybeSingle }));
  const updateStatusEq = vi.fn(() => ({ select: updateSelect }));
  const updateRecipientEq = vi.fn(() => ({ eq: updateStatusEq }));
  const updateIdEq = vi.fn(() => ({ eq: updateRecipientEq }));
  const update = vi.fn(() => ({ eq: updateIdEq }));

  const deleteParticipantOr = vi.fn(async () => mutationResult);
  const deleteRoleEq = vi.fn(async () => mutationResult);
  const deleteStatusEq = vi.fn(() => ({
    eq: deleteRoleEq,
    or: deleteParticipantOr,
  }));
  const deleteIdEq = vi.fn(() => ({ eq: deleteStatusEq }));
  const remove = vi.fn(() => ({ eq: deleteIdEq }));

  const from = vi.fn(() => ({
    select,
    update,
    delete: remove,
  }));

  return {
    client: { from },
    from,
    select,
    listOr,
    order,
    update,
    updateIdEq,
    updateRecipientEq,
    updateStatusEq,
    updateSelect,
    updateMaybeSingle,
    remove,
    deleteIdEq,
    deleteStatusEq,
    deleteRoleEq,
    deleteParticipantOr,
  };
}

describe("SupabaseSocialRepository", () => {
  it("lists participant connections using the social read boundary", async () => {
    const supabase = createSupabase({
      list: {
        data: [
          {
            id: "connection-1",
            requester_id: "user-1",
            recipient_id: "user-2",
            status: "accepted",
            created_at: "2026-10-07T12:00:00.000Z",
            updated_at: "2026-10-07T12:05:00.000Z",
          },
        ],
        error: null,
      },
    });

    const repository = new SupabaseSocialRepository(
      supabase.client as never,
    );

    await expect(repository.listConnections("user-1")).resolves.toEqual([
      {
        id: "connection-1",
        requesterId: "user-1",
        recipientId: "user-2",
        status: "accepted",
        createdAt: "2026-10-07T12:00:00.000Z",
        updatedAt: "2026-10-07T12:05:00.000Z",
      },
    ]);

    expect(supabase.from).toHaveBeenCalledWith("friend_connections");
    expect(supabase.listOr).toHaveBeenCalledWith(
      "requester_id.eq.user-1,recipient_id.eq.user-1",
    );
    expect(supabase.order).toHaveBeenCalledWith("created_at", {
      ascending: false,
    });
  });

  it("limits status transitions to the authenticated recipient", async () => {
    const supabase = createSupabase();
    const repository = new SupabaseSocialRepository(
      supabase.client as never,
    );

    await repository.updateConnectionStatus(
      "recipient-1",
      "connection-1",
      "accepted",
    );

    expect(supabase.update).toHaveBeenCalledWith({
      status: "accepted",
      updated_at: expect.any(String),
    });
    expect(supabase.updateIdEq).toHaveBeenCalledWith("id", "connection-1");
    expect(supabase.updateRecipientEq).toHaveBeenCalledWith(
      "recipient_id",
      "recipient-1",
    );
    expect(supabase.updateStatusEq).toHaveBeenCalledWith("status", "pending");
    expect(supabase.updateSelect).toHaveBeenCalledWith("id");
    expect(supabase.updateMaybeSingle).toHaveBeenCalledTimes(1);
  });

  it("rejects acceptance when no pending invitation is updated", async () => {
    const supabase = createSupabase({ updatedRow: null });
    const repository = new SupabaseSocialRepository(supabase.client as never);

    await expect(
      repository.updateConnectionStatus("recipient-1", "revoked-or-foreign", "accepted"),
    ).rejects.toThrow("A solicitação não está mais disponível para aceitação.");

    expect(supabase.updateIdEq).toHaveBeenCalledWith("id", "revoked-or-foreign");
    expect(supabase.updateRecipientEq).toHaveBeenCalledWith("recipient_id", "recipient-1");
    expect(supabase.updateStatusEq).toHaveBeenCalledWith("status", "pending");
    expect(supabase.updateSelect).toHaveBeenCalledWith("id");
    expect(supabase.updateMaybeSingle).toHaveBeenCalledTimes(1);
  });

  it("scopes deletion of an accepted friendship to either participant", async () => {
    const supabase = createSupabase();
    const repository = new SupabaseSocialRepository(
      supabase.client as never,
    );

    await repository.deleteConnection("user-1", "connection-1", {
      status: "accepted",
      role: "participant",
    });

    expect(supabase.remove).toHaveBeenCalledTimes(1);
    expect(supabase.deleteIdEq).toHaveBeenCalledWith("id", "connection-1");
    expect(supabase.deleteStatusEq).toHaveBeenCalledWith("status", "accepted");
    expect(supabase.deleteParticipantOr).toHaveBeenCalledWith(
      "requester_id.eq.user-1,recipient_id.eq.user-1",
    );
    expect(supabase.deleteRoleEq).not.toHaveBeenCalled();
  });

  it("scopes cancellation of a pending request to the requester", async () => {
    const supabase = createSupabase();
    const repository = new SupabaseSocialRepository(
      supabase.client as never,
    );

    await repository.deleteConnection("requester-1", "connection-1", {
      status: "pending",
      role: "requester",
    });

    expect(supabase.deleteIdEq).toHaveBeenCalledWith("id", "connection-1");
    expect(supabase.deleteStatusEq).toHaveBeenCalledWith("status", "pending");
    expect(supabase.deleteRoleEq).toHaveBeenCalledWith(
      "requester_id",
      "requester-1",
    );
    expect(supabase.deleteParticipantOr).not.toHaveBeenCalled();
  });

  it("scopes declining a pending request to the recipient", async () => {
    const supabase = createSupabase();
    const repository = new SupabaseSocialRepository(
      supabase.client as never,
    );

    await repository.deleteConnection("recipient-1", "connection-1", {
      status: "pending",
      role: "recipient",
    });

    expect(supabase.deleteIdEq).toHaveBeenCalledWith("id", "connection-1");
    expect(supabase.deleteStatusEq).toHaveBeenCalledWith("status", "pending");
    expect(supabase.deleteRoleEq).toHaveBeenCalledWith(
      "recipient_id",
      "recipient-1",
    );
    expect(supabase.deleteParticipantOr).not.toHaveBeenCalled();
  });

  it("propagates persistence failures instead of masking them", async () => {
    const supabase = createSupabase({
      list: {
        data: null,
        error: { message: "social read failed" },
      },
    });

    const repository = new SupabaseSocialRepository(
      supabase.client as never,
    );

    await expect(repository.listConnections("user-1")).rejects.toThrow(
      "social read failed",
    );
  });

  it("propagates mutation failures instead of masking them", async () => {
    const supabase = createSupabase({
      mutationError: { message: "social mutation failed" },
    });

    const repository = new SupabaseSocialRepository(
      supabase.client as never,
    );

    await expect(
      repository.updateConnectionStatus(
        "recipient-1",
        "connection-1",
        "accepted",
      ),
    ).rejects.toThrow("social mutation failed");

    await expect(
      repository.deleteConnection("user-1", "connection-1", {
        status: "accepted",
        role: "participant",
      }),
    ).rejects.toThrow("social mutation failed");
  });
});
