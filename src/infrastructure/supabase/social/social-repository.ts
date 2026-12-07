import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  DeleteFriendConnectionFilter,
  FriendConnection,
  FriendConnectionStatus,
  SocialRepository,
} from "@/domains/social";

type FriendConnectionRow = {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: FriendConnectionStatus;
  created_at: string;
  updated_at: string;
};

function toFriendConnection(row: FriendConnectionRow): FriendConnection {
  return {
    id: row.id,
    requesterId: row.requester_id,
    recipientId: row.recipient_id,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseSocialRepository implements SocialRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async listConnections(participantId: string): Promise<FriendConnection[]> {
    const { data, error } = await this.supabase
      .from("friend_connections")
      .select(
        "id, requester_id, recipient_id, status, created_at, updated_at",
      )
      .or(
        `requester_id.eq.${participantId},recipient_id.eq.${participantId}`,
      )
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []).map((row) =>
      toFriendConnection(row as FriendConnectionRow),
    );
  }

  async updateConnectionStatus(
    recipientId: string,
    connectionId: string,
    status: Exclude<FriendConnectionStatus, "pending">,
  ): Promise<void> {
    const { data, error } = await this.supabase
      .from("friend_connections")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .eq("id", connectionId)
      .eq("recipient_id", recipientId)
      // A recipient may accept only an outstanding invitation. In particular,
      // a blocked or revoked connection must never be reactivated this way.
      .eq("status", "pending")
      .select("id")
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) {
      throw new Error("A solicitação não está mais disponível para aceitação.");
    }
  }

  async deleteConnection(
    participantId: string,
    connectionId: string,
    filter: DeleteFriendConnectionFilter,
  ): Promise<void> {
    const baseQuery = this.supabase
      .from("friend_connections")
      .delete()
      .eq("id", connectionId)
      // Scope deletion to the intended non-blocked workflow state and role so
      // cancel/decline/unfriend actions cannot clear a blocked row or another state.
      .eq("status", filter.status);

    const { error } =
      filter.role === "requester"
        ? await baseQuery.eq("requester_id", participantId)
        : filter.role === "recipient"
          ? await baseQuery.eq("recipient_id", participantId)
          : await baseQuery.or(
              `requester_id.eq.${participantId},recipient_id.eq.${participantId}`,
            );

    if (error) {
      throw new Error(error.message);
    }
  }
}
