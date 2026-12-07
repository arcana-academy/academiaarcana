/* eslint-disable @typescript-eslint/no-require-imports */
"use strict";

/**
 * P0 #536: read-only comparison of a sanitized Render service metadata snapshot
 * against the canonical Git-backed build contract.
 *
 * This does NOT isolate secrets or authorize a deploy. Never print metadata,
 * variable names, secret values, or raw errors from provider responses.
 */
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");

const SERVICE_ID = "srv-dauor697lnhs739cicag";
const WORKSPACE_ID = "tea-daa6v6tg1s2s73cb5gi0";
const REPOSITORY = "https://github.com/arcana-academy/academiaarcana";
const GUARD = "node scripts/security/assert-build-secret-isolation-536.cjs";

/**
 * Fail closed when the Render service metadata cannot be matched to the
 * canonical, versioned build contract.
 */
const refuse = () => {
  throw new Error("P0 #536: Render build contract NOT VERIFIED; NO-GO.");
};

/** Return true only when the blueprint explicitly keeps automatic deploys off. */
const hasReleaseFreeze = (renderYaml) =>
  /^\s*autoDeployTrigger:\s*"off"\s*$/m.test(renderYaml);

/** Extract all buildCommand declarations so duplicate YAML keys are rejected. */
const getBuildCommandDirectives = (renderYaml) =>
  [...renderYaml.matchAll(/^\s*buildCommand:\s*(\S[^\r\n]*)\s*$/gm)];

/** Require the credential guard before install/build and the canonical final build step. */
const hasProtectedBuildSequence = (command) =>
  command.startsWith(`${GUARD} && `) &&
  command.includes("npm ci --ignore-scripts") &&
  command.endsWith(" && npm run build");

/** Read the single safe build command declared by the canonical Render blueprint. */
const declaredBuildCommand = (renderYaml) => {
  if (typeof renderYaml !== "string" || !hasReleaseFreeze(renderYaml)) refuse();

  const directives = getBuildCommandDirectives(renderYaml);
  if (directives.length !== 1) refuse();

  const command = directives[0][1].trim();
  // The guard must precede *all* installation, rebuild and compilation steps.
  if (!hasProtectedBuildSequence(command)) refuse();

  return command;
};

/** Return whether the input is a plain metadata object rather than null or an array. */
const isMetadataObject = (service) =>
  service !== null && typeof service === "object" && !Array.isArray(service);

/** Check the service identity, deployment freeze, runtime, plan and health path. */
const matchesExpectedService = (service) => {
  if (!isMetadataObject(service)) return false;

  const actualValues = [
    service.id,
    service.ownerId,
    service.name,
    service.repo,
    service.branch,
    service.autoDeploy,
    service.autoDeployTrigger,
    service.serviceDetails?.runtime,
    service.serviceDetails?.plan,
    service.serviceDetails?.healthCheckPath,
  ];
  const expectedValues = [
    SERVICE_ID,
    WORKSPACE_ID,
    "academiaarcana",
    REPOSITORY,
    "main",
    "no",
    "off",
    "node",
    "free",
    "/api/health",
  ];

  return actualValues.every((value, index) => value === expectedValues[index]);
};

/** Require the live service command to match the entire canonical command. */
const hasExpectedBuildCommand = (service, declared) => {
  const actual = service.serviceDetails?.envSpecificDetails?.buildCommand;
  return typeof actual === "string" && actual === declared;
};

/**
 * Compare sanitized service metadata with render.yaml.
 * This validates configuration parity only; it does not attest secret isolation.
 */
const verifyLiveBuildContract = (service, renderYaml) => {
  const declared = declaredBuildCommand(renderYaml);
  const validService = matchesExpectedService(service);
  const validCommand = validService && hasExpectedBuildCommand(service, declared);

  if (!validCommand) refuse();

  return true;
};

module.exports = { declaredBuildCommand, verifyLiveBuildContract };

if (require.main === module) {
  try {
    const metadata = JSON.parse(readFileSync(0, "utf8"));
    const renderYaml = readFileSync(resolve(__dirname, "../../render.yaml"), "utf8");
    verifyLiveBuildContract(metadata, renderYaml);
    process.stdout.write("P0 #536: Render Git-backed build contract MATCH. Secret isolation NOT attested.\n");
  } catch {
    process.stderr.write("P0 #536: Render Git-backed build contract NOT VERIFIED; NO-GO.\n");
    process.exitCode = 1;
  }
}
