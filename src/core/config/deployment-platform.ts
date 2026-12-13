export const DEPLOYMENT_PLATFORM = "render" as const;

export const DEPLOYMENT_CONTRACT = {
  platform: DEPLOYMENT_PLATFORM,
  serviceType: "web",
  runtime: "node",
  branch: "main",
  buildCommand: "/bin/sh scripts/security/render-build-536.sh",
  startCommand: "npm start",
  healthCheckPath: "/api/health",
  // NO-GO: merges cannot initiate production deployment.
  // Production Smoke remains post-deployment verification.
  autoDeployTrigger: "off",
} as const;
