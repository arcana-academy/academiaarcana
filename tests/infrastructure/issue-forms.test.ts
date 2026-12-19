import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Etapa 5, lote L2 (GAP-F6-18 / GAP-F6-19): os formulários de incidente e de
// publicação precisam continuar válidos para o GitHub e avisar que o
// repositório é público. O teste lê o YAML como texto, sem depender de
// bibliotecas que o projeto não declara.

const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8").replaceAll("\r\n", "\n");

type Field = { type: string; id?: string; required: boolean; text: string };

function parseForm(source: string) {
  const [header, bodySection = ""] = source.split(/^body:\n/m);
  const topLevel = Object.fromEntries(
    header
      .split("\n")
      .filter((line) => /^[a-z_]+:/.test(line))
      .map((line) => {
        const [key, ...rest] = line.split(":");
        return [key, rest.join(":").trim().replace(/^"|"$/g, "")];
      }),
  );
  const fields: Field[] = bodySection
    .split(/^ {2}- type: /m)
    .slice(1)
    .map((block) => ({
      type: block.split("\n")[0].trim(),
      id: block.match(/^ {4}id: (\S+)$/m)?.[1],
      required: /^ {6}required: true$/m.test(block),
      text: block,
    }));
  return { topLevel, fields };
}

const forms = {
  incidente: {
    path: ".github/ISSUE_TEMPLATE/incidente.yml",
    title: "[INCIDENTE] ",
    required: ["ensaio", "gravidade", "inicio", "o-que-aconteceu", "afetados", "dados-pessoais"],
  },
  publicacao: {
    path: ".github/ISSUE_TEMPLATE/publicacao.yml",
    title: "[PUBLICAÇÃO] ",
    required: ["sha", "deploy", "autorizacao", "mudancas", "smoke", "resultado", "rollback"],
  },
} as const;

describe.each(Object.entries(forms))("formulário de issue %s", (_name, spec) => {
  const source = read(spec.path);
  const { topLevel, fields } = parseForm(source);

  it("tem a estrutura que o GitHub exige", () => {
    expect(source).not.toMatch(/\t/);
    expect(topLevel.name).toBeTruthy();
    expect(topLevel.description).toBeTruthy();
    expect(topLevel.title).toBe(spec.title);
    expect(fields.length).toBeGreaterThan(spec.required.length);
    const allowed = new Set(["markdown", "input", "textarea", "dropdown", "checkboxes"]);
    for (const field of fields) {
      expect(allowed.has(field.type)).toBe(true);
      expect(field.text).toMatch(/^ {4}attributes:$/m);
      if (field.type !== "markdown") {
        expect(field.id).toMatch(/^[a-z0-9-]+$/);
        expect(field.text).toMatch(/^ {6}label: \S/m);
      }
      if (field.type === "dropdown") expect(field.text).toMatch(/^ {6}options:\n {8}- /m);
    }
  });

  it("não repete ids e torna obrigatórios os campos essenciais", () => {
    const ids = fields.flatMap((field) => (field.id ? [field.id] : []));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of spec.required) {
      expect(fields.find((field) => field.id === id)?.required, id).toBe(true);
    }
  });

  it("avisa que o repositório é público e proíbe segredos e dados pessoais", () => {
    const intro = fields[0];
    expect(intro.type).toBe("markdown");
    expect(intro.text).toContain("Este repositório é público");
    expect(intro.text).toMatch(/senhas, chaves, tokens/);
    expect(intro.text).toContain("dados pessoais");
  });

  it("não aplica rótulos que o repositório ainda não tem", () => {
    // Criar rótulos é mudança administrativa e depende do sim da Fundadora.
    expect(source).not.toMatch(/^labels:/m);
  });
});

describe("canal privado para segurança", () => {
  it("o formulário de incidente manda falhas de segurança para o aviso privado", () => {
    const incidente = read(forms.incidente.path);
    expect(incidente).toContain("Report a vulnerability");
    expect(incidente).toContain("SECURITY.md");
    expect(incidente).toMatch(/LGPD, art\. 48/);
  });

  it("o config.yml mantém issues livres e aponta o aviso privado de segurança", () => {
    const config = read(".github/ISSUE_TEMPLATE/config.yml");
    expect(config).toMatch(/^blank_issues_enabled: true$/m);
    expect(config).toContain("https://github.com/arcana-academy/academiaarcana/security/advisories/new");
  });
});

describe("modelo de relatório pós-incidente", () => {
  const path = "docs/operacao/modelo-pos-incidente.md";

  it("existe e é o arquivo indicado pelo formulário de incidente", () => {
    expect(existsSync(resolve(process.cwd(), path))).toBe(true);
    expect(read(forms.incidente.path)).toContain(path);
  });

  it("cobre linha do tempo, causa, prazos, ações e encerramento", () => {
    const model = read(path);
    for (const heading of ["## 2. Linha do tempo", "## 3. Causa", "## 6. Prazos de resposta", "## 7. Ações", "## 8. Verificação de encerramento"]) {
      expect(model).toContain(heading);
    }
    expect(model).toContain("O repositório é público");
  });
});
