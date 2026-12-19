import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// GAP-F6-11 — vigia de disponibilidade (Etapa 5, lote L3, rascunho).
// Estes testes protegem as garantias do workflow. Eles não rodam a vigia.

const workflow = readFileSync(resolve(process.cwd(), ".github/workflows/uptime-check.yml"), "utf8").replaceAll(
  "\r\n",
  "\n",
);
const runLines = workflow.split("\n");

describe("Vigia de disponibilidade (uptime-check.yml)", () => {
  it("roda por agenda a cada 60 min e à mão, nunca em push ou pull request", () => {
    const triggers = workflow.match(/^on:\n([\s\S]*?)^permissions:/m)?.[1] ?? "";
    expect(triggers).toContain('    - cron: "17 * * * *"');
    expect(triggers).toContain("  workflow_dispatch:");
    expect(triggers).not.toMatch(/^ {2}(push|pull_request|pull_request_target|workflow_run|repository_dispatch):/m);
  });

  it("tem só as permissões mínimas", () => {
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n {2}issues: write\n\n/m);
    const writes = [...workflow.matchAll(/^\s+([a-z-]+): write$/gm)].map((m) => m[1]);
    expect(writes).toEqual(["issues"]);
  });

  it("não usa segredos além do GITHUB_TOKEN, nem checkout ou actions de terceiros", () => {
    const secrets = [...workflow.matchAll(/secrets\.([A-Z0-9_]+)/g)].map((m) => m[1]);
    expect(new Set(secrets)).toEqual(new Set(["GITHUB_TOKEN"]));
    expect(workflow).not.toMatch(/^\s+uses:/m);
    expect(workflow).not.toMatch(/set -x/);
  });

  it("só faz GET nos endereços de saúde do site real ou num endereço .invalid", () => {
    const hosts = [...workflow.matchAll(/https:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]);
    expect(new Set(hosts)).toEqual(new Set(["academiaarcana.onrender.com", "vigia-teste.academiaarcana.invalid"]));
    expect(workflow).toContain("for path in /api/health /api/ready; do");
    expect(workflow).not.toMatch(/curl[^\n]*(-X|--request|--data|-d )/);
  });

  it("espera o plano gratuito acordar antes de dar falha", () => {
    expect(workflow).toContain("--max-time 90");
    expect(workflow).toContain("sleep 120");
    // A segunda rodada só existe depois da primeira falhar.
    const first = workflow.indexOf("if round; then");
    const second = workflow.indexOf("if round; then", first + 1);
    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
  });

  it("só abre ou comenta a issue quando as duas rodadas falham", () => {
    const step = workflow.slice(workflow.indexOf("- name: Open or update incident issue"));
    expect(step).toMatch(/^\s+if: steps\.probe\.outputs\.healthy == 'false'$/m);
    expect(step).toContain('title="[INCIDENTE] Vigia: site sem resposta"');
    expect(step).toContain("issues/${existing}/comments");
    expect(step).not.toMatch(/labels/);
  });

  it("passa a escolha do alvo por variável de ambiente, não direto no script", () => {
    const inlineInputs = runLines.filter((l) => l.includes("${{ inputs.") && !/^\s+ALVO: /.test(l));
    expect(inlineInputs).toEqual([]);
    expect(workflow).toContain("*) echo \"Alvo desconhecido.\" >&2; exit 1 ;;");
  });
});
