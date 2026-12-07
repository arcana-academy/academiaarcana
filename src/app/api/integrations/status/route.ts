import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

import { getIntegrationStatusSnapshot } from "@/infrastructure/integrations/status";

export const dynamic = "force-dynamic";

// Shared diagnostics use server configuration, never user-owned credentials.
const getCachedSnapshot = unstable_cache(async () => {
  const snapshot = await getIntegrationStatusSnapshot();
  const redact = (entry: (typeof snapshot.entries)[number]) => ({ ...entry, verification: null });
  return {
    ...snapshot,
    entries: snapshot.entries.map(redact),
    runtimeIntegrations: snapshot.runtimeIntegrations.map((entry) => ({ ...entry, verification: null })),
    serverRuntimeIntegrations: snapshot.serverRuntimeIntegrations.map(redact),
  };
}, ["integration-diagnostics-v1"], { revalidate: 60 });

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) {
      return NextResponse.json({ error: "authentication_required" }, {
        status: 401, headers: { "Cache-Control": "private, no-store" },
      });
    }
    const snapshot = await getCachedSnapshot();

    return NextResponse.json(snapshot, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    // Runtime/provider failures must not expose internal diagnostics.
    return NextResponse.json(
      { status: "unavailable" },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }
}
