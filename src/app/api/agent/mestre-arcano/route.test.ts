import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUserClaims: vi.fn(),
  executeMestreArcano: vi.fn(),
  runSourceComparison: vi.fn(),
  consume: vi.fn(),
  createClient: vi.fn(),
  toolContext: vi.fn(),
  decryptCredentials: vi.fn(),
  getValidCredentials: vi.fn(),
}));

vi.mock("@/lib/auth/get-authenticated-user-claims", () => ({
  getAuthenticatedUserClaims: mocks.getAuthenticatedUserClaims,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

vi.mock("@/application/intelligence/execute-mestre-arcano", () => ({
  executeMestreArcano: mocks.executeMestreArcano,
}));

vi.mock("@/infrastructure/openai/mestre-arcano", () => ({
  runMestreArcano: vi.fn(),
  runMestreArcanoSourceComparison: mocks.runSourceComparison,
}));

vi.mock("@/infrastructure/openai/mestre-arcano-tool-context", () => ({
  createMestreArcanoToolContext: mocks.toolContext,
}));

vi.mock("@/infrastructure/integrations/microsoft-sharepoint", () => ({
  MICROSOFT_SHAREPOINT_CREDENTIALS_COOKIE: "aa_sharepoint_credentials",
  decryptMicrosoftSharePointCredentials: mocks.decryptCredentials,
  encryptMicrosoftSharePointCredentials: vi.fn(),
  getValidMicrosoftSharePointCredentials: mocks.getValidCredentials,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: vi.fn() }),
}));

vi.mock(
  "@/infrastructure/supabase/security/api-rate-limit-repository",
  () => ({
    SupabaseApiRateLimitRepository: class {
      consume = mocks.consume;
    },
  }),
);

import { POST } from "./route";

/** Espelha BODY_READ_TIMEOUT_MS (privado) de ./route para o fake timer. */
const BODY_READ_TIMEOUT_MS = 10_000;

type ComparisonRow = {
  hash: string;
  status?: number;
  body?: unknown;
  retryAfter?: string | null;
};

function post(body: unknown) {
  return new Request("https://example.test/api/agent/mestre-arcano", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function beginComparisonRpc(
  id: string,
  row: ComparisonRow | undefined,
  inputHash: string,
  rows: Map<string, ComparisonRow>,
): Promise<unknown> {
  if (!row) {
    rows.set(id, { hash: inputHash });
    return Promise.resolve({ data: [{ state: "started" }], error: null });
  }
  if (row.hash !== inputHash) {
    return Promise.resolve({ data: [{ state: "conflict" }], error: null });
  }
  const result = row.status
    ? {
        state: "completed",
        response_status: row.status,
        response_body: row.body,
        retry_after: row.retryAfter,
      }
    : { state: "pending" };
  return Promise.resolve({ data: [result], error: null });
}

function finishComparisonRpc(
  row: ComparisonRow | undefined,
  args: Record<string, unknown>,
): Promise<unknown> {
  if (!row) return Promise.resolve({ data: null, error: { message: "failed" } });
  Object.assign(row, {
    status: args.p_status,
    body: args.p_body,
    retryAfter: args.p_retry_after,
  });
  return Promise.resolve({ data: true, error: null });
}

function createIdempotencyRpc(
  getCurrentUser: () => string,
  rows: Map<string, ComparisonRow>,
) {
  return vi.fn((name: string, args: Record<string, unknown>) => {
    const id = `${getCurrentUser()}:${String(args.p_key)}`;
    const row = rows.get(id);
    if (name === "begin_mestre_comparison") {
      return beginComparisonRpc(id, row, args.p_input_hash as string, rows);
    }
    if (name === "finish_mestre_comparison") {
      return finishComparisonRpc(row, args);
    }
    return Promise.resolve({ data: null, error: { message: "failed" } });
  });
}

describe("POST /api/agent/mestre-arcano", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAuthenticatedUserClaims.mockResolvedValue({
      sub: "97000000-0000-4000-8000-000000000001",
    });
    mocks.createClient.mockResolvedValue({ from: vi.fn() });
    mocks.decryptCredentials.mockResolvedValue(null);
    mocks.toolContext.mockReturnValue({ tools: [] });
    mocks.executeMestreArcano.mockResolvedValue({ answer: "O Círculo Dourado." });
    mocks.runSourceComparison.mockResolvedValue({
      output: "Comparação concluída.",
      responseId: null,
      model: "gpt-5.6-sol",
    });
    mocks.consume.mockResolvedValue({
      allowed: true,
      remaining: 9,
      retryAfterSeconds: 0,
    });
  });

  it("returns JSON 401 for anonymous callers without invoking the model", async () => {
    mocks.getAuthenticatedUserClaims.mockResolvedValueOnce(null);
    const response = await POST(post({ input: "Olá" }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Autenticação necessária." });
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });

  it("reaches the model only when the quota allows it", async () => {
    const response = await POST(post({ input: "O que é o Círculo Dourado?" }));

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      answer: "O Círculo Dourado.",
    });
    expect(mocks.consume).toHaveBeenCalledWith("mestre-arcano");
    expect(mocks.executeMestreArcano).toHaveBeenCalledTimes(1);
  });

  it("compares two required source texts without loading private or external tools", async () => {
    const response = await POST(post({
      mode: "source-comparison",
      sourceA: "  Texto da v1.0  ",
      sourceB: "Texto da v1.1",
      origin: "  Documento de referência  ",
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      output: "Comparação concluída.",
      responseId: null,
      model: "gpt-5.6-sol",
    });
    expect(mocks.consume).toHaveBeenCalledWith("mestre-arcano");
    expect(mocks.runSourceComparison).toHaveBeenCalledWith(JSON.stringify({
      task: "compare-source-texts",
      sources: [
        { id: "F01-A", title: "Seção 3.2 da v1.0", text: "Texto da v1.0" },
        { id: "F01-B", title: "Seção 3.2 da v1.1", text: "Texto da v1.1" },
      ],
      origin: "Documento de referência",
    }));
    expect(mocks.toolContext).not.toHaveBeenCalled();
    expect(mocks.decryptCredentials).not.toHaveBeenCalled();
  });

  it("allows source comparison without an origin", async () => {
    const response = await POST(post({
      mode: "source-comparison",
      sourceA: "Texto da v1.0",
      sourceB: "Texto da v1.1",
    }));

    // A comparação sem origem precisa ser aceita de ponta a ponta: status,
    // corpo com o resultado do modelo e nenhuma ferramenta carregada.
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    await expect(response.json()).resolves.toEqual({
      output: "Comparação concluída.",
      responseId: null,
      model: "gpt-5.6-sol",
    });
    expect(mocks.runSourceComparison).toHaveBeenCalledWith(JSON.stringify({
      task: "compare-source-texts",
      sources: [
        { id: "F01-A", title: "Seção 3.2 da v1.0", text: "Texto da v1.0" },
        { id: "F01-B", title: "Seção 3.2 da v1.1", text: "Texto da v1.1" },
      ],
    }));
    expect(mocks.toolContext).not.toHaveBeenCalled();
  });

  it.each([
    [
      "source text padded past the limit with whitespace",
      {
        mode: "source-comparison",
        sourceA: `${" ".repeat(100)}${"a".repeat(2990)}`,
        sourceB: "Texto B",
      },
    ],
    [
      "origin padded past the limit with whitespace",
      {
        mode: "source-comparison",
        sourceA: "Texto A",
        sourceB: "Texto B",
        origin: `${" ".repeat(100)}${"o".repeat(490)}`,
      },
    ],
  ])("rejects %s against the raw length before trimming", async (_label, payload) => {
    const response = await POST(post(payload));

    expect(response.status).toBe(413);
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.runSourceComparison).not.toHaveBeenCalled();
  });

  it("rejects a declared Content-Length above the limit without reading the body", async () => {
    const response = await POST(
      new Request("https://example.test/api/agent/mestre-arcano", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // A declaração já excede o teto; o corpo é pequeno de propósito
          // para provar que a rejeição veio do header, não da contagem.
          "Content-Length": "70000",
        },
        body: JSON.stringify({ input: "small" }),
        // @ts-expect-error -- undici requires duplex for stream bodies.
        duplex: "half",
      }),
    );

    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toEqual({
      error: "O corpo da requisição excede o limite permitido.",
    });
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });

  it("rejects a body stream that stalls past the read deadline", async () => {
    vi.useFakeTimers();
    try {
      const stalledBody = new ReadableStream<Uint8Array>({
        start() {
          // Nunca enfileira nem fecha: simula um upload que parou de avançar.
        },
      });

      const pendingResponse = POST(
        new Request("https://example.test/api/agent/mestre-arcano", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: stalledBody,
          // @ts-expect-error -- undici requires duplex for stream bodies.
          duplex: "half",
        }),
      );

      await vi.advanceTimersByTimeAsync(BODY_READ_TIMEOUT_MS + 100);
      const response = await pendingResponse;

      expect(response.status).toBe(408);
      await expect(response.json()).resolves.toEqual({
        error: "A leitura do corpo da requisição expirou.",
      });
      expect(mocks.consume).not.toHaveBeenCalled();
      expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("answers 400 when the body stream errors mid-read", async () => {
    const brokenBody = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"input":'));
        controller.error(new Error("connection reset"));
      },
    });

    const response = await POST(
      new Request("https://example.test/api/agent/mestre-arcano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: brokenBody,
        // @ts-expect-error -- undici requires duplex for stream bodies.
        duplex: "half",
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "O corpo da requisição não pôde ser lido.",
    });
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });

  it("rejects an oversized streamed body without Content-Length", async () => {
    const oversizedChunk = new TextEncoder().encode("x".repeat(16_384));
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let i = 0; i < 5; i += 1) controller.enqueue(oversizedChunk);
        controller.close();
      },
    });

    const response = await POST(
      new Request("https://example.test/api/agent/mestre-arcano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        // @ts-expect-error -- undici requires duplex for stream bodies.
        duplex: "half",
      }),
    );

    expect(response.status).toBe(413);
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });

  it.each([
    [{ mode: "source-comparison", sourceA: " ", sourceB: "Texto B" }, 400],
    [{ mode: "source-comparison", sourceA: "Texto A", sourceB: "" }, 400],
    [{ mode: "source-comparison", sourceA: "a".repeat(3001), sourceB: "Texto B" }, 413],
    [{ mode: "source-comparison", sourceA: "Texto A", sourceB: "Texto B", origin: "o".repeat(501) }, 413],
  ])("rejects invalid source comparison payloads with status %i", async (payload, expectedStatus) => {
    const response = await POST(post(payload));
    expect(response.status).toBe(expectedStatus);
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.runSourceComparison).not.toHaveBeenCalled();
  });

  it("refuses with 429 and never calls the model once the quota is exhausted", async () => {
    mocks.consume.mockResolvedValue({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 17,
    });

    const response = await POST(post({ input: "O que é o Círculo Dourado?" }));
    const payload = (await response.json()) as { error: string };

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("17");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(payload.error).not.toMatch(/mestre-arcano|quota|10/);
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
    expect(mocks.toolContext).not.toHaveBeenCalled();
  });

  it("stays fail-closed with 503 when the limiter cannot answer", async () => {
    mocks.consume.mockRejectedValue(new Error("permission denied for function"));

    const response = await POST(post({ input: "O que é o Círculo Dourado?" }));

    expect(response.status).toBe(503);
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });

  it("does not consume the quota for an empty message", async () => {
    const response = await POST(post({ input: "   " }));

    expect(response.status).toBe(400);
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });

  it("does not consume the quota for an oversized message", async () => {
    const response = await POST(post({ input: "a".repeat(8001) }));

    expect(response.status).toBe(413);
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });

  it("does not consume the quota for malformed JSON", async () => {
    const response = await POST(
      new Request("https://example.test/api/agent/mestre-arcano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.consume).not.toHaveBeenCalled();
  });
});

describe("Mestre Arcano POST JSON validation", () => {
  it.each([
    ["null", "null"],
    ["array", "[]"],
    ["numeric primitive", "42"],
    ["boolean primitive", "false"],
    ["string primitive", '"hello"'],
    ["missing input", "{}"],
    ["null input", '{"input":null}'],
    ["whitespace input", '{"input":"  "}'],
  ])("returns 400 for %s without accessing provider state", async (_name, raw) => {
    const response = await POST(
      new Request("https://example.test/api/agent/mestre-arcano", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: raw,
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Informe uma mensagem para o Mestre Arcano.",
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.consume).not.toHaveBeenCalled();
    expect(mocks.executeMestreArcano).not.toHaveBeenCalled();
  });
});

describe("source comparison idempotency", () => {
  const body = { mode: "source-comparison", sourceA: "A", sourceB: "B" };
  const key = "request-123";
  let rows: Map<string, ComparisonRow>;
  let user: string;
  let rpc: ReturnType<typeof vi.fn>;
  const request = (payload: unknown = body, requestKey = key) => new Request("https://example.test/api/agent/mestre-arcano", {
    method: "POST", headers: { "Content-Type": "application/json", "Idempotency-Key": requestKey }, body: JSON.stringify(payload),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    user = "user-a";
    rows = new Map();
    mocks.getAuthenticatedUserClaims.mockImplementation(() => Promise.resolve({ sub: user }));
    mocks.consume.mockResolvedValue({ allowed: true, remaining: 9, retryAfterSeconds: 0 });
    mocks.runSourceComparison.mockResolvedValue({ output: "Resultado", responseId: null, model: "model" });
    rpc = createIdempotencyRpc(() => user, rows);
    mocks.createClient.mockResolvedValue({ rpc });
  });

  // Real per-user isolation is enforced by PostgreSQL auth.uid() and verified in
  // supabase/tests/database/mestre_comparison_idempotency.test.sql. Here we also
  // check that input hashes are domain-separated by authenticated subject_id.
  it("replays a lost response without consuming quota or calling the model twice, and salts input hashes per user", async () => {
    const first = await POST(request());
    const replay = await POST(request());
    expect(replay.status).toBe(200);
    expect(replay.headers.get("Idempotency-Status")).toBe("completed");
    expect(await replay.json()).toEqual(await first.json());
    expect(mocks.consume).toHaveBeenCalledTimes(1);
    expect(mocks.runSourceComparison).toHaveBeenCalledTimes(1);
    const hashUserA = (rpc.mock.calls[0][1] as Record<string, unknown>).p_input_hash;

    user = "user-b";
    expect((await POST(request())).status).toBe(200);
    expect(mocks.runSourceComparison).toHaveBeenCalledTimes(2);
    const beginCalls = rpc.mock.calls.filter(([name]) => name === "begin_mestre_comparison");
    const hashUserB = (beginCalls[2][1] as Record<string, unknown>).p_input_hash;
    expect(hashUserB).not.toBe(hashUserA);
  });

  it("rejects another input with the same key and invalid keys before quota", async () => {
    await POST(request());
    expect((await POST(request({ ...body, sourceB: "different" }))).status).toBe(409);
    expect((await POST(request(body, "bad key"))).status).toBe(400);
    expect(mocks.consume).toHaveBeenCalledTimes(1);
  });

  it("does not run a concurrent retry while the first call is in flight", async () => {
    let resolve!: (value: unknown) => void;
    mocks.runSourceComparison.mockReturnValue(new Promise((r) => { resolve = r; }));
    const first = POST(request());
    await vi.waitFor(() => expect(mocks.runSourceComparison).toHaveBeenCalledTimes(1));
    const retry = await POST(request());
    expect(retry.status).toBe(409);
    expect(retry.headers.get("Idempotency-Status")).toBe("pending");
    expect(mocks.consume).toHaveBeenCalledTimes(1);
    resolve({ output: "ok" });
    expect((await first).status).toBe(200);
    expect((await POST(request())).status).toBe(200);
  });

  it("replays the quota decision and Retry-After", async () => {
    mocks.consume.mockResolvedValue({ allowed: false, remaining: 0, retryAfterSeconds: 17 });
    const first = await POST(request());
    const retry = await POST(request());
    expect(retry.status).toBe(429);
    expect(retry.headers.get("Retry-After")).toBe("17");
    expect(await retry.json()).toEqual(await first.json());
    expect(mocks.consume).toHaveBeenCalledTimes(1);
    expect(mocks.runSourceComparison).not.toHaveBeenCalled();
  });

  it("replays a model error instead of billing again", async () => {
    mocks.runSourceComparison.mockRejectedValue(new Error("provider failed"));
    expect((await POST(request())).status).toBe(502);
    expect((await POST(request())).status).toBe(502);
    expect(mocks.consume).toHaveBeenCalledTimes(1);
    expect(mocks.runSourceComparison).toHaveBeenCalledTimes(1);
  });

  it("finalizes oversized responses with a compact 502 instead of leaving the reservation pending", async () => {
    mocks.runSourceComparison.mockResolvedValue({
      output: "x".repeat(270_000),
      responseId: null,
      model: "model",
    });
    const first = await POST(request());
    expect(first.status).toBe(502);
    expect(first.headers.get("Idempotency-Status")).toBe("completed");
    const replay = await POST(request());
    expect(replay.status).toBe(502);
    expect(replay.headers.get("Idempotency-Status")).toBe("completed");
    expect(await replay.json()).toEqual(await first.json());
    expect(mocks.runSourceComparison).toHaveBeenCalledTimes(1);
  });

  it("finalizes with a compact 502 when PostgreSQL rejects a near-limit jsonb payload with 22023", async () => {
    const original = rpc.getMockImplementation() as (name: string, args: Record<string, unknown>) => Promise<unknown>;
    let rejectedOnce = false;
    rpc.mockImplementation((name: string, args: Record<string, unknown>) => {
      if (name === "finish_mestre_comparison" && !rejectedOnce) {
        rejectedOnce = true;
        return Promise.resolve({ data: null, error: { code: "22023", message: "Resposta inválida." } });
      }
      return original(name, args);
    });
    const first = await POST(request());
    expect(first.status).toBe(502);
    expect(first.headers.get("Idempotency-Status")).toBe("completed");
    expect((await POST(request())).status).toBe(502);
    expect(mocks.runSourceComparison).toHaveBeenCalledTimes(1);
  });

  it("fails closed if storage is unavailable or finalization fails", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "unavailable" } });
    expect((await POST(request())).status).toBe(503);
    expect(mocks.consume).not.toHaveBeenCalled();
    const original = rpc.getMockImplementation() as (name: string, args: Record<string, unknown>) => Promise<unknown>;
    rpc.mockImplementation((name: string, args: Record<string, unknown>) => name === "finish_mestre_comparison" ? Promise.resolve({ data: null, error: { message: "unavailable" } }) : original(name, args));
    expect((await POST(request())).status).toBe(503);
    expect((await POST(request())).status).toBe(409);
    expect(mocks.runSourceComparison).toHaveBeenCalledTimes(1);
  });
});
