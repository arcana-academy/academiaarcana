import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// GAP-F6-13 — ensaio de restauração, Fase A (só estrutura, sem dados).
// Estes testes protegem as garantias de segurança do workflow e do SQL do
// usuário só de leitura. Eles não rodam o ensaio.

const root = process.cwd();
const read = (path: string) => readFileSync(resolve(root, path), "utf8").replaceAll("\r\n", "\n");

const workflowPath = ".github/workflows/restore-drill-schema.yml";
const sqlPath = "docs/operacao/restauracao/aa_restore_leitura.sql";
const guidePath = "docs/operacao/restauracao/ensaio-fase-a.md";

const workflow = read(workflowPath);
const sql = read(sqlPath);
// Só os comandos que rodam de fato: sem comentários de linha.
const sqlCommands = sql
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .toLowerCase();

describe("Ensaio de restauração — Fase A (workflow)", () => {
  it("só roda à mão, nunca em push, pull request ou agenda", () => {
    const triggers = workflow.match(/^on:\n([\s\S]*?)^permissions:/m)?.[1] ?? "";
    expect(triggers).toContain("  workflow_dispatch:");
    expect(triggers).not.toMatch(/^ {2}(push|pull_request|pull_request_target|schedule|workflow_run|repository_dispatch):/m);
  });

  it("exige a confirmação digitada antes de qualquer outro passo", () => {
    const firstStep = workflow.indexOf("- name: Require explicit confirmation");
    const checkout = workflow.indexOf("- name: Checkout");
    expect(firstStep).toBeGreaterThan(-1);
    expect(firstStep).toBeLessThan(checkout);
    expect(workflow).toContain('if [ "$CONFIRMACAO" != "ENSAIO-SO-ESTRUTURA" ]');
  });

  it("tem só permissão de leitura do repositório", () => {
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n/m);
    expect(workflow).not.toMatch(/:\s*write\b/);
  });

  it("usa apenas o segredo do usuário só de leitura, e só em variáveis de ambiente", () => {
    const secretRefs = [...workflow.matchAll(/secrets\.([A-Z0-9_]+)/g)].map((match) => match[1]);
    expect(secretRefs.length).toBeGreaterThan(0);
    expect(new Set(secretRefs)).toEqual(new Set(["SUPABASE_RESTORE_READONLY_DB_URL"]));
    for (const line of workflow.split("\n").filter((l) => l.includes("secrets."))) {
      expect(line).toMatch(/^\s+RESTORE_DB_URL: \$\{\{ secrets\.SUPABASE_RESTORE_READONLY_DB_URL \}\}$/);
    }
    expect(workflow).toContain("*aa_restore_leitura*)");
  });

  it("copia só a estrutura de public e private, e para se vier dado", () => {
    expect(workflow).toContain('supabase db dump --db-url "$RESTORE_DB_URL" --schema public,private -f');
    expect(workflow).not.toMatch(/--data-only|--use-copy|--role-only/);
    expect(workflow).toContain("grep -Eq '^(COPY |INSERT INTO )'");
  });

  it("nunca tira a cópia do runner nem a imprime", () => {
    expect(workflow).not.toMatch(/upload-artifact|actions\/cache|gh release|curl |wget /);
    expect(workflow).not.toMatch(/cat "\$RUNNER_TEMP\/drill\/schema\.sql"/);
    expect(workflow).not.toMatch(/set -x/);
  });

  it("apaga os arquivos do ensaio e desliga os bancos locais mesmo em falha", () => {
    const destroy = workflow.slice(workflow.indexOf("- name: Destroy drill files"));
    expect(destroy).toMatch(/if: always\(\)/);
    expect(destroy).toContain('rm -rf "$RUNNER_TEMP/drill"');
    const stop = workflow.slice(workflow.indexOf("- name: Stop disposable Supabase"));
    expect(stop).toMatch(/^\s+if: always\(\)/m);
  });

  it("não fala com o banco de produção a não ser pela cópia da estrutura", () => {
    const productionUses = workflow.split("\n").filter((line) => line.includes("$RESTORE_DB_URL"));
    // Verificação do valor (vazio e usuário certo) + a cópia da estrutura.
    expect(productionUses.every((line) => /-z "\$RESTORE_DB_URL"|case "\$RESTORE_DB_URL"|supabase db dump/.test(line))).toBe(true);
    expect(workflow).not.toMatch(/db push|migration up --linked|--linked/);
  });
});

describe("Ensaio de restauração — Fase A (usuário só de leitura)", () => {
  it("fica fora da pasta de migrações (nunca é aplicado sozinho)", () => {
    const migrations = readdirSync(resolve(root, "supabase/migrations"));
    expect(migrations.some((name) => name.includes("restore"))).toBe(false);
    expect(existsSync(resolve(root, sqlPath))).toBe(true);
  });

  it("cria um usuário sem poderes especiais, com validade e limite de conexões", () => {
    expect(sqlCommands).toContain("create role aa_restore_leitura");
    for (const flag of ["nosuperuser", "nocreatedb", "nocreaterole", "noreplication", "nobypassrls"]) {
      expect(sqlCommands).toContain(flag);
    }
    expect(sqlCommands).toMatch(/connection limit 2/);
    expect(sqlCommands).toMatch(/valid until '\d{4}-\d{2}-\d{2}'/);
    expect(sqlCommands).toContain("set default_transaction_read_only = on");
  });

  it("não dá permissão de ler conteúdo nem de gravar", () => {
    expect(sqlCommands).not.toMatch(/grant\s+(select|insert|update|delete|truncate|all)\b/);
    expect(sqlCommands).not.toMatch(/pg_read_all_data|pg_write_all_data|(?<![a-z_])bypassrls/);
    expect(sqlCommands).not.toMatch(/\bgrant\s+\w+\s+to\s+aa_restore_leitura/);
    expect(sqlCommands).toContain("grant maintain on all tables in schema public to aa_restore_leitura");
  });

  it("não traz senha real, só o marcador para trocar", () => {
    const passwords = [...sql.matchAll(/password '([^']*)'/gi)].map((match) => match[1]);
    expect(passwords).toEqual(["TROQUE_PELA_SENHA_GERADA"]);
  });

  it("tem o passo a passo com o desligamento do acesso", () => {
    const guide = read(guidePath);
    expect(guide).toContain("NÃO EXECUTADO");
    expect(guide).toContain("alter role aa_restore_leitura nologin;");
    expect(guide).toContain("SUPABASE_RESTORE_READONLY_DB_URL");
    expect(sql).toContain("alter role aa_restore_leitura nologin;");
  });
});
