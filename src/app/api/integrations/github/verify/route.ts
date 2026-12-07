import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

import {
  DEFAULT_GITHUB_VERIFICATION_REPOSITORY,
  GitHubConnectionError,
  verifyGitHubConnection,
} from "@/infrastructure/integrations/github/public-github";

export const dynamic = "force-dynamic";

const getCachedVerification = unstable_cache(
  () => verifyGitHubConnection({ repository: DEFAULT_GITHUB_VERIFICATION_REPOSITORY }),
  ["github-diagnostics-v1"],
  { revalidate: 60 },
);

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) {
      return NextResponse.json({ error: "authentication_required" }, {
        status: 401, headers: { "Cache-Control": "private, no-store" },
      });
    }
    const result = await getCachedVerification();

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    const isKnownError = error instanceof GitHubConnectionError;
    const status = isKnownError && error.httpStatus === 400 ? 500 : 502;

    return NextResponse.json(
      {
        providerId: "github",
        pluginName: "GitHub",
        status: "error",
        message: "GitHub connection verification failed.",
        verifiedAt: new Date().toISOString(),
      },
      {
        status,
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
}
