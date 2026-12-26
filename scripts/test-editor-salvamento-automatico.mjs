import assert from "node:assert/strict";
import test from "node:test";

import {
  esperaSalvamentoAutomatico,
  LIMITE_SEM_SALVAR_MS,
  PAUSA_MS,
} from "../src/lib/editor/salvamento-automatico.ts";

const base = {
  alterado: true,
  impedido: false,
  titulo: "Poções",
  falhas: 0,
  semSalvarMs: 0,
};
const espera = (mudancas) =>
  esperaSalvamentoAutomatico({ ...base, ...mudancas });

test("salva depois da pausa na digitação", () => {
  assert.equal(espera({}), PAUSA_MS);
});

test("sem alteração, com impedimento ou sem título, não salva", () => {
  assert.equal(espera({ alterado: false }), null);
  assert.equal(espera({ impedido: true }), null);
  assert.equal(espera({ impedido: true, falhas: 1 }), null);
  assert.equal(espera({ titulo: "   " }), null);
});

test("quem digita sem parar também tem o texto salvo", () => {
  assert.equal(espera({ semSalvarMs: LIMITE_SEM_SALVAR_MS - 1_000 }), 1_000);
  assert.equal(espera({ semSalvarMs: LIMITE_SEM_SALVAR_MS + 1 }), 0);
});

test("depois de falhas, tenta de novo com intervalos maiores", () => {
  const esperas = [1, 2, 3, 50].map((falhas) =>
    espera({ falhas, semSalvarMs: LIMITE_SEM_SALVAR_MS * 2 })
  );
  assert.deepEqual(esperas, [10_000, 30_000, 60_000, 60_000]);
});
