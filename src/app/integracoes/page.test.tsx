import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/infrastructure/integrations/status", () => ({
  getPublicIntegrationStatusSnapshot: vi.fn(async () => ({
    generatedAt: "2026-09-27T00:00:00.000Z",
    catalogSize: 120,
    connectedCount: 0,
    cataloguedCount: 120,
    errorCount: 0,
    serverRuntimeIntegrations: [
      {
        providerId: "parallel-web-research",
        name: "Parallel — Web Research do Mestre Arcano",
        source: "runtime",
        status: "catalogued",
        executionMode: "runtime",
        capabilities: ["search"],
        verification: null,
      },
      {
        providerId: "exa-web-research",
        name: "Exa — Web Research do Mestre Arcano",
        source: "runtime",
        status: "catalogued",
        executionMode: "runtime",
        capabilities: ["search"],
        verification: null,
      },
    ],
    runtimeIntegrations: [],
    entries: [
      {
        name: "1 Billion Brain Cells",
        source: "chatgpt-catalog",
        status: "catalogued",
        executionMode: "catalog-only",
        chatgptAppUrl:
          "https://chatgpt.com/plugins/plugin_asdk_app_69cd086370708191905606fa0641d238",
        verification: null,
      },
      {
        name: "A-Z Daily Word",
        source: "chatgpt-catalog",
        status: "catalogued",
        executionMode: "catalog-only",
        chatgptAppUrl:
          "https://chatgpt.com/plugins/plugin_asdk_app_69bd3c483c008191beb1e4cc0ce87b24",
        verification: null,
      },
      {
        name: "A-Z Dictionary",
        source: "chatgpt-catalog",
        status: "catalogued",
        executionMode: "catalog-only",
        chatgptAppUrl:
          "https://chatgpt.com/plugins/plugin_asdk_app_6960e92ebfa481918f4ccff0c8b219db",
        verification: null,
      },
      {
        name: "A-Z Holy Bible",
        source: "chatgpt-catalog",
        status: "catalogued",
        executionMode: "catalog-only",
        chatgptAppUrl:
          "https://chatgpt.com/plugins/plugin_asdk_app_69985bb469908191a8abda024bb692cb",
        verification: null,
      },
      {
        name: "Agentic Course Redesign",
        source: "chatgpt-catalog",
        status: "catalogued",
        executionMode: "chatgpt-hosted",
        providerId: "agentic-course-redesign",
        verification: null,
      },
      {
        name: "GitHub",
        source: "chatgpt-catalog",
        status: "catalogued",
        executionMode: "runtime",
        verification: null,
      },
      {
        name: "Trello",
        source: "runtime",
        status: "catalogued",
        executionMode: "runtime",
        providerId: "trello",
        capabilities: ["read", "write", "search", "metadata"],
        verification: null,
      },
      {
        name: "Spotify",
        source: "chatgpt-catalog",
        status: "catalogued",
        executionMode: "catalog-only",
        chatgptAppUrl:
          "https://chatgpt.com/plugins/plugin_asdk_app_68de829bf7648191acd70a907364c67c",
        verification: null,
      },
    ],
  })),
}));

import IntegracoesPage from "./page";

describe("IntegracoesPage", () => {
  it("renders the public catalog without account diagnostics", async () => {
    const html = renderToStaticMarkup(await IntegracoesPage());

    expect(html).toContain("120 integrações registradas");
    expect(html).toContain("Verificações neste catálogo");
    expect(html).toContain("1");
    expect(html).toContain("Ainda catalogados");
    expect(html).toContain("120");
    expect(html).toContain("Agentic Course Redesign");
    expect(html).toContain("Hospedado no ChatGPT");
    expect(html).toContain(
      "o site não possui uma API oficial para invocação direta",
    );
    expect(html).toContain("GitHub");
    expect(html).not.toContain("Verificado");
    expect(html).toContain("nenhuma conexão foi verificada nesta página");
    expect(html).toContain("Mestre Arcano");
    expect(html).toContain("SharePoint / OneDrive");
    expect(html).toContain("Gerenciar SharePoint");
    expect(html).toContain("Notion");
    expect(html).toContain("Gerenciar conexão do Notion");
    expect(html).toContain("Asana");
    expect(html).toContain("Gerenciar conexão do Asana");
    expect(html).toContain("Trello");
    expect(html).toContain("Gerenciar conexão do Trello");

    expect(html).toContain("OpenAI Agents");
    expect(html).toContain("Pesquisa web do Mestre Arcano");
    expect(html).toContain("Parallel — Web Research do Mestre Arcano");
    expect(html).toContain("Exa — Web Research do Mestre Arcano");
    expect(html).toContain("Configuração não consultada");
    expect(html).toContain("Catalogado — configuração e conexão não consultadas");
    expect(html).toContain("Catálogo gerado em:");
    expect(html).not.toContain("Última verificação:");
    expect(html).not.toContain("Modelo:");
    expect(html).toContain("Abrir documentação do OpenAI Agents");
    expect(html).toContain("https://platform.openai.com/docs/guides/agents");
    expect(html).toContain("1 Billion Brain Cells");
    expect(html).toContain("A-Z Daily Word");
    expect(html).toContain("A-Z Dictionary");
    expect(html).toContain("A-Z Holy Bible");
    expect(html).toContain("Spotify");
    expect(html).toContain(
      "plugin_asdk_app_68de829bf7648191acd70a907364c67c",
    );
    expect(html).toContain("Abrir no ChatGPT");
    expect(html).toContain("plugin_asdk_app_69cd086370708191905606fa0641d238");
    expect(html).toContain("plugin_asdk_app_69bd3c483c008191beb1e4cc0ce87b24");
    expect(html).toContain("plugin_asdk_app_6960e92ebfa481918f4ccff0c8b219db");
    expect(html).toContain("plugin_asdk_app_69985bb469908191a8abda024bb692cb");
  });
});
