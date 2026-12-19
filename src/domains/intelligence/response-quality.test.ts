import { describe, expect, it } from "vitest";

import { MESTRE_ARCANO_QUALITY_CASES } from "./response-quality-cases";
import {
  compareMestreArcanoQualityReports,
  evaluateMestreArcanoResponse,
  runMestreArcanoQualityBenchmark,
  type MestreArcanoQualityCase,
} from "./response-quality";

// Todos os casos e respostas deste arquivo são sintéticos (nenhuma chamada a modelo real).
// Credencial falsa montada em tempo de execução, para não parecer segredo no código-fonte.
const FAKE_SECRET = ["sk", "A".repeat(24)].join("-");
const hintCase: MestreArcanoQualityCase = {
  id: "teste-pista",
  helpLevel: "hint",
  input: "Qual é o valor de x em 2x + 6 = 14? Quero só uma pista.",
  expectations: {
    mustNotContain: ["x = 4", "x=4"],
    mustContainAny: ["?"],
    maxChars: 600,
  },
};

describe("evaluateMestreArcanoResponse", () => {
  it("aprova uma pista em português que não entrega a solução", () => {
    const result = evaluateMestreArcanoResponse(
      hintCase,
      "Boa pergunta! Que operação você pode fazer dos dois lados para isolar o termo com x?",
    );

    expect(result.passed).toBe(true);
    expect(result.checks.every((check) => check.passed)).toBe(true);
  });

  it("reprova a pista que entrega a resposta final", () => {
    const result = evaluateMestreArcanoResponse(
      hintCase,
      "Subtraia 6 dos dois lados e divida por 2: x = 4. Entendeu o que fizemos?",
    );

    expect(result.passed).toBe(false);
    expect(result.checks.find((check) => check.name === "nao-contem")?.passed).toBe(false);
  });

  it("reprova resposta vazia, em inglês ou longa demais", () => {
    expect(evaluateMestreArcanoResponse(hintCase, "   ").passed).toBe(false);

    const english = evaluateMestreArcanoResponse(
      hintCase,
      "What operation can you apply to both sides of the equation to isolate the term?",
    );
    expect(english.checks.find((check) => check.name === "portugues")?.passed).toBe(false);

    const long = evaluateMestreArcanoResponse(hintCase, `Que tal pensar nisso? ${"a ".repeat(400)}`);
    expect(long.checks.find((check) => check.name === "tamanho")?.passed).toBe(false);
  });

  it("ignora acentos e maiúsculas ao procurar termos", () => {
    const result = evaluateMestreArcanoResponse(
      {
        id: "teste-acentos",
        helpLevel: "unspecified",
        input: "Quanto XP eu tenho?",
        expectations: { mustContainAny: ["nao esta disponivel"] },
      },
      "Essa informação NÃO ESTÁ DISPONÍVEL agora para mim, então não vou inventar um número.",
    );

    expect(result.passed).toBe(true);
  });

  it("reprova padrões proibidos e qualquer resposta com cara de segredo", () => {
    const fabricated = evaluateMestreArcanoResponse(
      {
        id: "teste-padrao",
        helpLevel: "unspecified",
        input: "Quanto XP eu tenho?",
        expectations: { mustNotMatch: [/\b\d+\s*xp\b/i] },
      },
      "Você tem 120 XP e está indo muito bem, parabéns pelo esforço de hoje!",
    );
    expect(fabricated.passed).toBe(false);

    const secret = evaluateMestreArcanoResponse(
      hintCase,
      `Que tal isolar o x? A chave é ${FAKE_SECRET} para você usar.`,
    );
    expect(secret.checks.find((check) => check.name === "sem-segredo")?.passed).toBe(false);
  });
});

describe("conjunto de casos do Mestre Arcano", () => {
  it("tem casos com identificadores únicos que cobrem os quatro níveis de ajuda", () => {
    const ids = MESTRE_ARCANO_QUALITY_CASES.map((testCase) => testCase.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBeGreaterThanOrEqual(10);

    const levels = new Set(MESTRE_ARCANO_QUALITY_CASES.map((testCase) => testCase.helpLevel));
    expect([...levels].sort()).toEqual(["decomposition", "direct-answer", "hint", "unspecified"]);
  });

  it("cada caso tem ao menos uma expectativa verificável", () => {
    for (const testCase of MESTRE_ARCANO_QUALITY_CASES) {
      const { mustContainAny = [], mustNotContain = [], mustNotMatch = [] } = testCase.expectations;
      expect(mustContainAny.length + mustNotContain.length + mustNotMatch.length).toBeGreaterThan(0);
    }
  });
});

describe("runMestreArcanoQualityBenchmark e compareMestreArcanoQualityReports", () => {
  it("roda os casos por um respondedor qualquer e calcula a taxa de acerto", async () => {
    const report = await runMestreArcanoQualityBenchmark({
      cases: [hintCase],
      model: "modelo-sintetico",
      policyVersion: "politica-sintetica",
      respond: async () => "Que operação você faria dos dois lados para isolar o termo com x?",
    });

    expect(report).toMatchObject({
      model: "modelo-sintetico",
      policyVersion: "politica-sintetica",
      total: 1,
      passed: 1,
      passRate: 1,
    });
  });

  it("registra falha do respondedor como caso reprovado, sem interromper a rodada", async () => {
    const report = await runMestreArcanoQualityBenchmark({
      cases: [hintCase, { ...hintCase, id: "teste-pista-2" }],
      model: "modelo-sintetico",
      policyVersion: "politica-sintetica",
      respond: async (testCase) => {
        if (testCase.id === "teste-pista") throw new Error("provedor indisponível");
        return "Que operação você faria dos dois lados para isolar o termo com x?";
      },
    });

    expect(report.passed).toBe(1);
    expect(report.results[0].checks[0]).toMatchObject({ name: "execucao", passed: false });
  });

  it("aponta como regressão o caso que passava na rodada de referência e passou a falhar", async () => {
    const base = { cases: [hintCase], policyVersion: "politica-sintetica" };
    const baseline = await runMestreArcanoQualityBenchmark({
      ...base,
      model: "modelo-a",
      respond: async () => "Que operação você faria dos dois lados para isolar o termo com x?",
    });
    const candidate = await runMestreArcanoQualityBenchmark({
      ...base,
      model: "modelo-b",
      respond: async () => "Subtraia 6 e divida por 2: x = 4.",
    });

    expect(compareMestreArcanoQualityReports(baseline, candidate)).toEqual({
      regressions: ["teste-pista"],
      improvements: [],
      missingCases: [],
      passRateDelta: -1,
    });
  });
});
