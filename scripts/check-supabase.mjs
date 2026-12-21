const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

try {
  if (!url || !key?.startsWith("sb_publishable_")) {
    throw new Error("Configuração inválida.");
  }

  const endpoint = new URL("/auth/v1/settings", url);

  if (endpoint.protocol !== "https:") {
    throw new Error("HTTPS obrigatório.");
  }

  const response = await fetch(endpoint, {
    headers: {
      apikey: key,
    },
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });

  console.log(`SUPABASE_HTTP=${response.status}`);

  if (!response.ok) {
    process.exitCode = 1;
  } else {
    console.log("SUPABASE_CONNECTION=PASS");
  }
} catch {
  console.error("SUPABASE_CONNECTION=FAIL");
  process.exitCode = 1;
}