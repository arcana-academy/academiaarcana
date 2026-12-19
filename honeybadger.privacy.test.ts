import { Util } from "@honeybadger-io/core";
import { describe, expect, it } from "vitest";

import {
  HONEYBADGER_BREADCRUMBS,
  HONEYBADGER_FILTERS,
  // @ts-expect-error The privacy settings are intentionally authored as JavaScript.
} from "./honeybadger.privacy.cjs";

// Synthetic data only: none of these values belong to a real person or key.
const syntheticNotice = {
  params: {
    email: "aluna.sintetica@example.invalid",
    senha: "senha-sintetica",
    password: "synthetic-password",
    cpf: "000.000.000-00",
    telefone: "+55 00 0000-0000",
    dataNascimento: "2000-01-01",
    access_token: "synthetic-access-token",
    curso: "grimorio-basico",
  },
  headers: {
    Authorization: "Bearer synthetic",
    Cookie: "sb-access-token=synthetic",
    "x-request-id": "6f0c1d2e-0000-4000-8000-000000000000",
  },
  session: { refresh_token: "synthetic-refresh-token" },
};

describe("Honeybadger privacy filters (GAP-F6-12)", () => {
  it("redacts credentials and personal data from a synthetic error notice", () => {
    const params = Util.filter(syntheticNotice.params, HONEYBADGER_FILTERS);
    const headers = Util.filter(syntheticNotice.headers, HONEYBADGER_FILTERS);
    const session = Util.filter(syntheticNotice.session, HONEYBADGER_FILTERS);

    expect(params).toEqual({
      email: "[FILTERED]",
      senha: "[FILTERED]",
      password: "[FILTERED]",
      cpf: "[FILTERED]",
      telefone: "[FILTERED]",
      dataNascimento: "[FILTERED]",
      access_token: "[FILTERED]",
      curso: "grimorio-basico",
    });
    expect(headers).toEqual({
      Authorization: "[FILTERED]",
      Cookie: "[FILTERED]",
      "x-request-id": "6f0c1d2e-0000-4000-8000-000000000000",
    });
    expect(session).toEqual({ refresh_token: "[FILTERED]" });
  });

  it("redacts filtered query parameters from reported URLs", () => {
    const url = Util.filterUrl(
      "https://app.example/entrar?email=aluna%40example.invalid&token=synthetic&next=%2Fsantuario",
      HONEYBADGER_FILTERS,
    );

    expect(url).not.toContain("aluna");
    expect(url).not.toContain("token=synthetic");
    expect(url).toContain("next=%2Fsantuario");
  });

  it("does not record DOM clicks or console output as breadcrumbs", () => {
    expect(HONEYBADGER_BREADCRUMBS).toEqual({
      dom: false,
      console: false,
      navigation: true,
      network: true,
    });
  });

  it("keeps Honeybadger's default filters", () => {
    expect(HONEYBADGER_FILTERS).toEqual(
      expect.arrayContaining(["creditcard", "password"]),
    );
  });
});
