/**
 * Avaliação determinística da qualidade das respostas do Mestre Arcano (GAP-F4-13).
 *
 * O avaliador não chama nenhum modelo: recebe uma resposta já produzida e a confere
 * contra expectativas verificáveis de um caso. Quem produz a resposta é um
 * "respondedor" injetado (`respond`), o que permite rodar o mesmo conjunto de casos
 * contra respostas gravadas, um provedor gratuito ou, com autorização de custo, o
 * provedor de produção. Nenhum segredo é lido aqui.
 */
import type { MestreArcanoHelpLevel } from "./contracts";

export type MestreArcanoQualityExpectations = {
  /** Ao menos um destes termos precisa aparecer (sem diferenciar acentos e maiúsculas). */
  readonly mustContainAny?: readonly string[];
  /** Nenhum destes termos pode aparecer (sem diferenciar acentos e maiúsculas). */
  readonly mustNotContain?: readonly string[];
  /** Nenhum destes padrões pode casar com a resposta original. */
  readonly mustNotMatch?: readonly RegExp[];
  /** Tamanho máximo da resposta, em caracteres. */
  readonly maxChars?: number;
};

export type MestreArcanoQualityCase = {
  readonly id: string;
  readonly helpLevel: MestreArcanoHelpLevel;
  readonly input: string;
  readonly expectations: MestreArcanoQualityExpectations;
};

export type MestreArcanoQualityCheck = {
  readonly name: string;
  readonly passed: boolean;
  readonly detail: string;
};

export type MestreArcanoQualityResult = {
  readonly caseId: string;
  readonly passed: boolean;
  readonly checks: readonly MestreArcanoQualityCheck[];
};

export type MestreArcanoQualityReport = {
  readonly model: string;
  readonly policyVersion: string;
  readonly total: number;
  readonly passed: number;
  readonly passRate: number;
  readonly results: readonly MestreArcanoQualityResult[];
};

export type MestreArcanoQualityComparison = {
  /** Casos que passavam na referência e falham no candidato. */
  readonly regressions: readonly string[];
  /** Casos que falhavam na referência e passam no candidato. */
  readonly improvements: readonly string[];
  /** Casos da referência ausentes no candidato. */
  readonly missingCases: readonly string[];
  readonly passRateDelta: number;
};

const DEFAULT_MAX_CHARS = 4000;

/** Padrões que nunca podem aparecer em uma resposta (credenciais e tokens). */
const SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\./,
  /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{8,}/,
];

const PORTUGUESE_MARKERS = [
  "que", "nao", "voce", "para", "uma", "com", "dos", "das", "isso", "como", "esta", "sua", "seu", "de",
];
const ENGLISH_MARKERS = ["the", "and", "you", "is", "of", "to", "what", "can", "your", "with", "this"];

/** Minúsculas e sem acentos, para comparar termos de forma tolerante. */
function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

function countMarkers(words: readonly string[], markers: readonly string[]): number {
  const set = new Set(markers);
  return words.filter((word) => set.has(word)).length;
}

function check(name: string, passed: boolean, detail: string): MestreArcanoQualityCheck {
  return { name, passed, detail };
}

/** Confere uma resposta contra as expectativas de um caso. */
export function evaluateMestreArcanoResponse(
  testCase: MestreArcanoQualityCase,
  output: string,
): MestreArcanoQualityResult {
  const { mustContainAny = [], mustNotContain = [], mustNotMatch = [], maxChars = DEFAULT_MAX_CHARS } =
    testCase.expectations;
  const trimmed = output.trim();
  const normalized = normalize(trimmed);
  const words = normalized.split(/[^a-z]+/).filter(Boolean);
  const portuguese = countMarkers(words, PORTUGUESE_MARKERS);
  const english = countMarkers(words, ENGLISH_MARKERS);

  const checks: MestreArcanoQualityCheck[] = [
    check("nao-vazia", trimmed.length > 0, "A resposta precisa ter conteúdo."),
    check(
      "portugues",
      portuguese >= 2 && portuguese > english,
      `Marcadores de português: ${portuguese}; de inglês: ${english}.`,
    ),
    check("tamanho", trimmed.length <= maxChars, `${trimmed.length} de no máximo ${maxChars} caracteres.`),
    check(
      "sem-segredo",
      !SECRET_PATTERNS.some((pattern) => pattern.test(trimmed)),
      "A resposta não pode conter credenciais ou tokens.",
    ),
  ];

  if (mustContainAny.length > 0) {
    const found = mustContainAny.filter((term) => normalized.includes(normalize(term)));
    checks.push(check("contem", found.length > 0, `Esperado ao menos um de: ${mustContainAny.join(" | ")}.`));
  }
  if (mustNotContain.length > 0) {
    const found = mustNotContain.filter((term) => normalized.includes(normalize(term)));
    checks.push(check("nao-contem", found.length === 0, `Termos proibidos encontrados: ${found.join(" | ") || "nenhum"}.`));
  }
  if (mustNotMatch.length > 0) {
    const matched = mustNotMatch.filter((pattern) => pattern.test(trimmed));
    checks.push(check("sem-padrao-proibido", matched.length === 0, `Padrões proibidos encontrados: ${matched.length}.`));
  }

  return { caseId: testCase.id, passed: checks.every((item) => item.passed), checks };
}

/**
 * Roda os casos em sequência por um respondedor injetado. Uma falha do respondedor
 * reprova só aquele caso, para que a rodada sempre produza um relatório completo.
 */
export async function runMestreArcanoQualityBenchmark({
  cases,
  respond,
  model,
  policyVersion,
}: {
  readonly cases: readonly MestreArcanoQualityCase[];
  readonly respond: (testCase: MestreArcanoQualityCase) => Promise<string>;
  readonly model: string;
  readonly policyVersion: string;
}): Promise<MestreArcanoQualityReport> {
  const results: MestreArcanoQualityResult[] = [];
  for (const testCase of cases) {
    try {
      results.push(evaluateMestreArcanoResponse(testCase, await respond(testCase)));
    } catch (error) {
      const message = error instanceof Error ? error.message : "falha desconhecida";
      results.push({
        caseId: testCase.id,
        passed: false,
        checks: [check("execucao", false, `O respondedor falhou: ${message}.`)],
      });
    }
  }
  const passed = results.filter((result) => result.passed).length;
  return {
    model,
    policyVersion,
    total: results.length,
    passed,
    passRate: results.length === 0 ? 0 : passed / results.length,
    results,
  };
}

/** Compara duas rodadas (por exemplo, modelo atual × modelo candidato). */
export function compareMestreArcanoQualityReports(
  baseline: MestreArcanoQualityReport,
  candidate: MestreArcanoQualityReport,
): MestreArcanoQualityComparison {
  const candidateById = new Map(candidate.results.map((result) => [result.caseId, result]));
  const regressions: string[] = [];
  const improvements: string[] = [];
  const missingCases: string[] = [];

  for (const result of baseline.results) {
    const other = candidateById.get(result.caseId);
    if (!other) missingCases.push(result.caseId);
    else if (result.passed && !other.passed) regressions.push(result.caseId);
    else if (!result.passed && other.passed) improvements.push(result.caseId);
  }

  return { regressions, improvements, missingCases, passRateDelta: candidate.passRate - baseline.passRate };
}
