import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const pasta = join(raiz, ".claude", "skills");

const CATALOGO = [
  "governance", "orchestrator", "continuity", "cost-control", "token-saver",
  "architecture", "frontend", "backend", "supabase", "editor", "grimorios", "backup",
  "design-system", "flonts", "learning", "gamification", "accessibility",
  "security", "testing", "debugging", "performance", "audit",
  "git", "deploy", "documentation",
].map((nome) => `arcana-${nome}`);

// Atalhos que a Fundadora digita. `/arcana-security` é a própria Skill da área.
const COMANDOS = [
  "arcana", "team",
  ...[
    "status", "sync", "review", "skills", "design", "qa", "focus", "economy",
    "debug", "simplify", "resume", "handoff", "deploy-check", "stop",
  ].map((nome) => `arcana-${nome}`),
];

const SECOES = [
  "Objetivo", "Condições de ativação", "Escopo", "Pré-requisitos",
  "Fontes de verdade", "Procedimento operacional", "Restrições",
  "Critérios de aceitação", "Validações obrigatórias", "Tratamento de erros",
  "Condições de interrupção", "Evidências esperadas",
  "Formato do relatório final", "Relação com outras Skills",
];

const ler = (...partes) =>
  readFileSync(join(raiz, ...partes), "utf8").replaceAll("\r\n", "\n");

const skills = CATALOGO.filter((nome) => existsSync(join(pasta, nome, "SKILL.md")))
  .map((nome) => {
    const texto = ler(".claude", "skills", nome, "SKILL.md");
    const cabecalho = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(texto);
    return { nome, texto, cabecalho };
  });

const documentos = [
  { onde: ".", nome: "CLAUDE.md" },
  { onde: ".", nome: "AGENTS.md" },
  { onde: "docs", nome: "agentes.md" },
  { onde: join("docs", "continuity"), nome: "SKILLS_REGISTRY.md" },
  { onde: join("docs", "continuity"), nome: "MEMORIA.md" },
  ...readdirSync(join(raiz, ".claude", "agents")).map((nome) => ({
    onde: join(".claude", "agents"),
    nome,
  })),
  ...[...CATALOGO, ...COMANDOS].flatMap((skill) =>
    existsSync(join(pasta, skill))
      ? readdirSync(join(pasta, skill))
          .filter((arquivo) => arquivo.endsWith(".md"))
          .map((nome) => ({ onde: join(".claude", "skills", skill), nome }))
      : []
  ),
].map((doc) => ({ ...doc, texto: ler(doc.onde, doc.nome) }));

test("o catálogo tem as 25 Skills, sem sobra", () => {
  const encontradas = readdirSync(pasta).filter((nome) => /^(arcana|team$)/.test(nome));
  assert.deepEqual(encontradas.sort(), [...CATALOGO, ...COMANDOS].sort());
  assert.equal(skills.length, 25);
});

test("cabeçalho válido, com nome da pasta e descrição curta", () => {
  for (const { nome, cabecalho } of skills) {
    assert.ok(cabecalho, `${nome}: cabeçalho inválido`);
    assert.equal(cabecalho[1], nome);
    assert.match(cabecalho[2], /^Use quando /, nome);
    assert.ok(cabecalho[2].length <= 220, `${nome}: descrição longa`);
    assert.doesNotMatch(cabecalho[2], /[<>]|: | #/, nome);
  }
});

test("comandos enxutos, só da Fundadora e ligados às regras comuns", () => {
  for (const nome of COMANDOS) {
    const texto = ler(".claude", "skills", nome, "SKILL.md");
    const cabecalho =
      /^---\nname: (.+)\ndescription: (.+)\n(?:argument-hint: ".+"\n)?disable-model-invocation: true\n---\n/.exec(texto);
    assert.ok(cabecalho, `${nome}: cabeçalho inválido`);
    assert.equal(cabecalho[1], nome);
    assert.ok(cabecalho[2].length <= 120, `${nome}: descrição longa`);
    assert.ok(texto.includes("comum.md)"), `${nome}: sem as regras comuns`);
    assert.ok(texto.split("\n").length <= 25, `${nome}: longo demais`);
  }
});

test("cada Skill tem as 14 seções preenchidas, na ordem", () => {
  for (const { nome, texto } of skills) {
    const partes = texto.split(/^## /m).slice(1);
    assert.deepEqual(
      partes.map((parte) => parte.split("\n", 1)[0]),
      SECOES.map((secao, indice) => `${indice + 1}. ${secao}`),
      nome
    );
    for (const parte of partes) {
      assert.ok(parte.split("\n").slice(1).join("").trim(), `${nome}: seção vazia`);
    }
    assert.ok(texto.split("\n").length <= 200, `${nome}: longa demais`);
  }
});

test("Skills, links e caminhos citados existem", () => {
  // docs/agentes.md cita de propósito os nomes antigos e caminhos ausentes.
  for (const { onde, nome, texto } of documentos.filter((doc) => !doc.onde.startsWith("docs"))) {
    const lugar = join(onde, nome);
    for (const [, skill] of texto.matchAll(/`(arcana-[a-z-]+)`/g)) {
      if (skill === "arcana-backup-completo" || skill.startsWith("arcana-agente-")) continue;
      assert.ok([...CATALOGO, ...COMANDOS].includes(skill), `${lugar}: ${skill}`);
    }
    for (const [, link] of texto.matchAll(/\]\(([^)#]+)\)/g)) {
      assert.ok(existsSync(join(raiz, onde, link)), `${lugar}: ${link}`);
    }
    for (const [, caminho] of texto.matchAll(
      /`((?:src|scripts|tests|database|docs|\.claude)\/[^`]*)`/g
    )) {
      // Arquivo da Fundadora que pode ainda não estar na main.
      if (/[<*]|NNN/.test(caminho) || caminho.endsWith("image-backup-reader.ts")) continue;
      assert.ok(existsSync(join(raiz, caminho)), `${lugar}: ${caminho}`);
    }
  }
});

test("CLAUDE.md importa AGENTS.md e lista todas as Skills", () => {
  const claude = ler("CLAUDE.md");
  assert.ok(claude.startsWith("@AGENTS.md\n"));
  for (const nome of CATALOGO) assert.ok(claude.includes(`\`${nome}\``), nome);
});

test("agentes leves, com Skills que existem e sem repasse a outros agentes", () => {
  const agentes = documentos.filter(({ onde }) => onde.endsWith("agents"));
  assert.equal(agentes.length, 17);
  const equipe = ler(".claude", "skills", "team", "equipe.md");
  for (const { nome, texto } of agentes) {
    const cabecalho =
      /^---\nname: (arcana-agente-([a-z-]+))\ndescription: (.+)\ntools: (.+)\n(?:skills:\n((?: {2}- .+\n)+))?---\n/.exec(texto);
    assert.ok(cabecalho, `${nome}: cabeçalho inválido`);
    assert.equal(`${cabecalho[1]}.md`, nome);
    assert.ok(equipe.includes(cabecalho[2]), `${nome}: fora da equipe`);
    assert.ok(cabecalho[3].length <= 120, `${nome}: descrição longa`);
    assert.doesNotMatch(cabecalho[4], /Agent|mcp__|Web/, nome);
    for (const [, skill] of (cabecalho[5] ?? "").matchAll(/- (.+)/g)) {
      assert.ok(existsSync(join(pasta, skill, "SKILL.md")), `${nome}: ${skill}`);
    }
    assert.ok(texto.length <= 1200, `${nome}: longo demais`);
  }
});

test("a memória continua enxuta", () => {
  assert.ok(ler("docs", "continuity", "MEMORIA.md").split("\n").length <= 60);
});

test("nenhum dado pessoal, segredo ou link privado", () => {
  for (const { onde, nome, texto } of documentos) {
    assert.doesNotMatch(
      texto,
      /[\w.+-]+@[\w-]+\.[a-z]{2,}|[A-Z]:\\Users\\|\/Users\/|sb_secret_|sb_publishable_\w|eyJ[\w-]{10}|(?:docs|drive)\.google\.com/i,
      join(onde, nome)
    );
  }
});
