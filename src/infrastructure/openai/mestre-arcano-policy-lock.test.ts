import { createHash } from "node:crypto";

import { describe, expect, it } from "vitest";

import { MESTRE_ARCANO_HELP_LEVELS } from "@/domains/intelligence";

import {
  MESTRE_ARCANO_INSTRUCTION_POLICY_VERSION,
  buildMestreArcanoInstructions,
  buildMestreArcanoSourceComparisonInstructions,
} from "./mestre-arcano";

/**
 * Trava de versão das instruções do Mestre Arcano (GAP-F4-13).
 *
 * Cada versão da política pedagógica tem uma impressão digital (SHA-256) do texto
 * exato enviado ao modelo. Se o texto mudar, este teste falha até que alguém:
 * 1. aumente `MESTRE_ARCANO_INSTRUCTION_POLICY_VERSION`;
 * 2. registre aqui as novas impressões digitais dessa versão;
 * 3. rode o conjunto de casos de qualidade (`src/domains/intelligence/response-quality-cases.ts`)
 *    contra a versão nova e compare com a anterior.
 * Assim, nenhuma mudança de instrução chega ao modelo sem ser medida e versionada.
 */
const POLICY_FINGERPRINTS: Record<string, Record<string, string>> = {
  "2026-10-09-v1": {
    unspecified: "5f8ac62ff6b9a3e42ceb4e8d0f39bec5f8ecaa5c1afd42e2d0b9cd545e0801ec",
    hint: "dfb8962e356e4e7639ea88c1adaa07dd66b8602b1344e0b7a8583622abf76227",
    decomposition: "8ee54024caf6c983674aefa6d0262351a1e5b6d34b59960d45507eff3ce98546",
    "direct-answer": "3fd1905d0f07f10e03474eb93bb4ffe5a2756015e27dae0b2a6977d3fc889580",
    comparison: "ce6534bfc750fe31499856228bd38aed5b424641189142cb9537292275b89171",
  },
};

function fingerprint(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

describe("trava de versão das instruções do Mestre Arcano", () => {
  const recorded = POLICY_FINGERPRINTS[MESTRE_ARCANO_INSTRUCTION_POLICY_VERSION];

  it("tem impressões digitais registradas para a versão atual da política", () => {
    expect(recorded, `Registre as impressões digitais da versão ${MESTRE_ARCANO_INSTRUCTION_POLICY_VERSION}.`).toBeDefined();
  });

  it.each(MESTRE_ARCANO_HELP_LEVELS)(
    "o texto do nível %s só muda junto com a versão da política",
    (helpLevel) => {
      expect(fingerprint(buildMestreArcanoInstructions(helpLevel))).toBe(recorded?.[helpLevel]);
    },
  );

  it("o texto da comparação de fontes só muda junto com a versão da política", () => {
    expect(fingerprint(buildMestreArcanoSourceComparisonInstructions())).toBe(recorded?.comparison);
  });
});
