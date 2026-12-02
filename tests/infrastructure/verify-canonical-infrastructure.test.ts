import { execFileSync, spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const repositoryRoot = process.cwd();
const script = resolve(
  repositoryRoot,
  "scripts/verify-canonical-infrastructure.cjs",
);

const SUCCESS_LINE =
  "Canonical infrastructure contract verified: GitHub + GitHub Actions + Render + Supabase.\n";

/** Everything the guard reads, so a copy behaves like the repository. */
const GUARDED_SURFACES = [
  ".github/workflows",
  ".gitignore",
  ".env.example",
  "package.json",
  "next.config.ts",
  "render.yaml",
  "src/core/config/deployment-platform.ts",
] as const;

const fixtures: string[] = [];

/** Copies the guarded surfaces into a disposable directory. */
const createRepositoryCopy = (): string => {
  const directory = mkdtempSync(join(tmpdir(), "aa-canonical-infra-"));
  fixtures.push(directory);

  for (const surface of GUARDED_SURFACES) {
    const destination = join(directory, surface);
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(resolve(repositoryRoot, surface), destination, { recursive: true });
  }

  return directory;
};

/** Runs the guard with `directory` as the repository root. */
const runGuard = (directory: string) =>
  spawnSync(process.execPath, [script], {
    cwd: directory,
    encoding: "utf8",
  });

afterEach(() => {
  for (const directory of fixtures.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe("canonical infrastructure executable guard", () => {
  it("passes against the repository's active infrastructure configuration", () => {
    const output = execFileSync(process.execPath, [script], {
      encoding: "utf8",
    });

    expect(output).toContain("GitHub + GitHub Actions + Render + Supabase");
    // A real line terminator, not the two characters backslash and "n".
    expect(output).toBe(SUCCESS_LINE);
  });

  it("passes against an unmodified copy of the guarded surfaces", () => {
    const directory = createRepositoryCopy();
    const workflows = readdirSync(join(directory, ".github/workflows"));

    // The negative cases below are only meaningful if the copy has workflows.
    expect(workflows.length).toBeGreaterThan(0);

    const result = runGuard(directory);

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toBe(SUCCESS_LINE);
  });

  // The workflow walk once matched no file at all, so excluded providers in
  // any workflow passed unnoticed. Each case plants one in a scanned file.
  it.each([
    {
      label: "an excluded runtime provider in a .yml workflow",
      file: ".github/workflows/planted-preview.yml",
      content: "name: Deploy preview to Netlify\n",
      violation:
        "Netlify found in active application-runtime surface: .github/workflows/planted-preview.yml",
    },
    {
      label: "an excluded CI provider in a .yaml workflow",
      file: ".github/workflows/planted-pipeline.yaml",
      content: "name: Mirror the pipeline to CircleCI\n",
      violation:
        "CircleCI found in active ci-cd surface: .github/workflows/planted-pipeline.yaml",
    },
    {
      label: "an excluded hosting URL in a nested workflow configuration",
      file: ".github/workflows/nested/planted-target.json",
      content: '{ "target": "https://academia.pages.dev" }\n',
      violation:
        "forbidden hosting URL pattern found in active runtime surface: .github/workflows/nested/planted-target.json",
    },
  ])("rejects $label", ({ file, content, violation }) => {
    const directory = createRepositoryCopy();
    const planted = join(directory, file);
    mkdirSync(dirname(planted), { recursive: true });
    writeFileSync(planted, content);

    const result = runGuard(directory);

    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain(
      `Canonical infrastructure contract violation: ${violation}`,
    );
  });

  it("ignores files that are not workflow configuration", () => {
    const directory = createRepositoryCopy();
    writeFileSync(
      join(directory, ".github/workflows/NOTES.md"),
      "Historical note: the project once evaluated Netlify.\n",
    );

    const result = runGuard(directory);

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toBe(SUCCESS_LINE);
  });

  it("permits only untracked host-generated artifacts, without relaxing other providers", () => {
    const fixture = mkdtempSync(
      join(dirname(repositoryRoot), "infrastructure-guard-"),
    );
    try {
      cpSync(repositoryRoot, fixture, {
        recursive: true,
        filter: (source) =>
          ![".git", "node_modules", ".next"].includes(basename(source)),
      });
      execFileSync("git", ["init", "--quiet"], { cwd: fixture });
      const commit = () =>
        execFileSync(
          "git",
          [
            "-c",
            "user.name=Fixture",
            "-c",
            "user.email=fixture@example.invalid",
            "commit",
            "--quiet",
            "-m",
            "test fixture",
          ],
          { cwd: fixture },
        );
      const run = (host: string) =>
        spawnSync(process.execPath, [script], {
          cwd: fixture,
          env: {
            ...process.env,
            VERCEL: host,
            GIT_CEILING_DIRECTORIES: dirname(fixture),
          },
          encoding: "utf8",
        });

      writeFileSync(join(fixture, "vercel.json"), "{}");
      // No HEAD yet: provenance cannot be established, so fail closed.
      expect(run("1").stderr).toContain(
        "forbidden provider configuration path exists: vercel.json",
      );
      execFileSync("git", ["add", "."], { cwd: fixture });
      execFileSync("git", ["rm", "--cached", "--ignore-unmatch", "vercel.json"], {
        cwd: fixture,
      });
      commit();
      expect(run("1").status).toBe(0);
      expect(run("").stderr).toContain(
        "forbidden provider configuration path exists: vercel.json",
      );

      execFileSync("git", ["add", "--force", "vercel.json"], { cwd: fixture });
      expect(run("1").stderr).toContain(
        "forbidden provider configuration path exists: vercel.json",
      );

      commit();
      execFileSync("git", ["rm", "--cached", "vercel.json"], { cwd: fixture });
      // A staged removal must not turn committed configuration into an artifact.
      expect(run("1").stderr).toContain(
        "forbidden provider configuration path exists: vercel.json",
      );
      commit();
      writeFileSync(join(fixture, "netlify.toml"), "");
      expect(run("1").stderr).toContain(
        "forbidden provider configuration path exists: netlify.toml",
      );

      rmSync(join(fixture, "netlify.toml"));
      rmSync(join(fixture, ".git"), { recursive: true });
      expect(run("1").stderr).toContain(
        "forbidden provider configuration path exists: vercel.json",
      );
    } finally {
      rmSync(fixture, { recursive: true, force: true });
    }
  });
});
