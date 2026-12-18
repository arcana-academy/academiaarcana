import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// GAP-PRIV-588, Opção A (ratificada em 18/12/2026): a migração só pode trocar a
// ação ON DELETE da chave do feedback para CASCADE. O comportamento no banco é
// provado pelo pgTAP supabase/tests/database/feedback_fk_cascade_p0.test.sql,
// que roda na CI depois de aplicar todas as migrações locais.

const migrationsDir = resolve(process.cwd(), "supabase/migrations");
const fileName = "20261218140000_feedback_fk_cascade_option_a.sql";
const migration = readFileSync(resolve(migrationsDir, fileName), "utf8");
const code = migration
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("--"))
  .join("\n")
  .toLowerCase();

describe("migração da Opção A (GAP-PRIV-588)", () => {
  it("vem depois das migrações do feedback, sem reescrever a história", () => {
    const files = readdirSync(migrationsDir).filter((name) => name.endsWith(".sql")).sort();
    const feedbackMigrations = files.filter((name) => name.includes("feedback_hub"));
    expect(feedbackMigrations.length).toBeGreaterThan(0);
    for (const name of feedbackMigrations) expect(name < fileName).toBe(true);
    expect(files.filter((name) => name.startsWith("20261218140000"))).toEqual([fileName]);
  });

  it("recria a chave do feedback com ON DELETE CASCADE e valida as linhas", () => {
    expect(code).toContain("add constraint feedback_responses_user_id_fkey");
    expect(code).toMatch(/foreign key \(user_id\) references auth\.users\(id\)\s+on delete cascade/);
    expect(code).toContain("validate constraint feedback_responses_user_id_fkey");
  });

  it("não faz nada quando a chave já está correta", () => {
    expect(code).toMatch(/if current_action = 'c' and current_validated then[\s\S]*?return;/);
  });

  it("não apaga dados nem mexe em permissões, RLS ou colunas", () => {
    for (const forbidden of [
      /\bdelete\s+from\b/,
      /\btruncate\b/,
      /\bdrop\s+table\b/,
      /\bdrop\s+column\b/,
      /\bdrop\s+not\s+null\b/,
      /\bset\s+null\b/,
      /\bgrant\b/,
      /\brevoke\b/,
      /\bpolicy\b/,
      /\brow level security\b/,
      /\bupdate\s+public\./,
    ]) {
      expect(code, String(forbidden)).not.toMatch(forbidden);
    }
    // A única coisa removida é a própria chave, para ser recriada logo depois.
    expect(code.match(/drop constraint/g)).toHaveLength(1);
    expect(code).toContain("drop constraint feedback_responses_user_id_fkey");
  });

  it("deixa claro que não pode ir para produção sem autorização própria", () => {
    expect(migration).toContain("NÃO APLICAR EM PRODUÇÃO sem autorização própria");
  });
});
