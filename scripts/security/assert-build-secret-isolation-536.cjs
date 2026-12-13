"use strict";

// P0 #536: fail closed BEFORE dependency install or Next.js compilation.
// This detects exposed credential-bearing environment variables by NAME only.
// It must not log, hash, or otherwise inspect credential values beyond nonemptiness.
// On failure it prints only the NAMES it refused (never values), so the owner
// can locate the variable in the hosting dashboard (diagnostic batch, 13/12/2026).
const PUBLIC_BROWSER_KEYS = new Set([
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_HONEYBADGER_API_KEY",
]);

const RUNTIME_CREDENTIAL_NAME =
  /(?:^|_)(?:API_KEY|ACCESS_TOKEN|REFRESH_TOKEN|CLIENT_SECRET|SECRET_KEY|PRIVATE_KEY|SIGNING_KEY|SERVICE_ROLE_KEY|DATABASE_URL|DATABASE_PASSWORD|DB_URL|DB_PASSWORD|ACCESS_KEY_ID|PGPASSWORD|PGPASSFILE|MYSQL_PWD|CONNECTION_STRING|(?:POSTGRES(?:QL)?|REDIS|MONGO(?:DB)?|MYSQL|MARIADB|DATABASE|DB)_(?:URL|URI|CONNECTION_STRING|DSN)|PASSWORD|TOKEN|SECRET|CREDENTIALS?|DEPLOY_HOOK_URL)(?:$|_)/i;

function isSensitiveName(name) {
  return typeof name === "string" &&
    !PUBLIC_BROWSER_KEYS.has(name) &&
    RUNTIME_CREDENTIAL_NAME.test(name);
}

function exposedNames(env) {
  return Object.keys(env).filter((name) =>
    isSensitiveName(name) && typeof env[name] === "string" && env[name].length > 0,
  );
}

function verify(env) {
  const exposed = exposedNames(env);
  if (exposed.length > 0) {
    // Do not print env keys or values. A generic refusal is sufficient.
    throw new Error("P0 #536: build-time environment contains runtime credential variables; refusing build.");
  }
  return true;
}

const SAFE_ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/u;

/**
 * Renders refused variable NAMES for the build log. Values are never read here.
 * Names outside the plain identifier shape are masked so the log cannot be
 * used to smuggle arbitrary text.
 */
function describeRefusedNames(names) {
  return [...new Set(names)]
    .map((name) => (SAFE_ENV_NAME.test(name) ? name : "<nome-fora-do-padrao>"))
    .sort()
    .join(", ");
}

module.exports = { isSensitiveName, exposedNames, verify, describeRefusedNames };

if (require.main === module) {
  try {
    verify(process.env);
    process.stdout.write("P0 #536 build credential preflight: PASS (no credential-bearing variables).\n");
  } catch {
    process.stderr.write("P0 #536 build credential preflight: FAIL CLOSED; no build attempted.\n");
    process.stderr.write(
      `P0 #536 refused variable names (values never printed): ${describeRefusedNames(exposedNames(process.env))}\n`,
    );
    process.exitCode = 1;
  }
}
